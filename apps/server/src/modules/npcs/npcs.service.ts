import { npcPortraits, npcs, worldEvents } from '@realms/db';
import { DEFAULT_NPCS, getItemDef, npcProblem, setNpcs } from '@realms/game-core';
import { publishControl } from '@realms/server-kit';
import { npcInputSchema, type NpcDto, type NpcInput, type NpcListDto } from '@realms/shared';
import { asc, eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import type { FastifyBaseLogger } from 'fastify';
import type { AppContext } from '../../context.js';
import { errors } from '../../lib/errors.js';

/** Largest portrait accepted (bytes, after decoding). */
export const MAX_PORTRAIT_BYTES = 2 * 1024 * 1024;

/** Image types accepted for portraits, recognised by their first bytes. */
const SIGNATURES: Array<{ mime: string; test: (b: Buffer) => boolean }> = [
  {
    mime: 'image/png',
    test: (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  { mime: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: 'image/webp',
    test: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
];

export const portraitUrl = (id: string, updatedAt: Date) =>
  `/api/npcs/${encodeURIComponent(id)}/portrait?v=${updatedAt.getTime()}`;

/**
 * Request #180: the world's NPCs. The database is the source of truth; this
 * service keeps the game-core NPC registry of this process in sync, seeds an
 * empty table with the default NPCs and tells the other instances to reload.
 */
export class NpcService {
  private current: NpcDto[] = [];

  constructor(
    private readonly ctx: AppContext,
    private readonly log: FastifyBaseLogger,
  ) {}

  /** What every client loads into its registry (and the admin page lists). */
  list(): NpcListDto {
    return { npcs: this.current };
  }

  /** Load every NPC from the database into the registry (seeding an empty table). */
  async reload(): Promise<void> {
    let rows = await this.ctx.db.select().from(npcs).orderBy(asc(npcs.createdAt), asc(npcs.id));
    if (!rows.length) {
      // Keep the default order: one created_at per row.
      const t0 = Date.now();
      await this.ctx.db
        .insert(npcs)
        .values(
          DEFAULT_NPCS.map(({ id, portrait: _p, ...def }, i) => ({
            id,
            kind: def.kind,
            definition: npcInputSchema.parse(def),
            createdAt: new Date(t0 + i),
            updatedAt: new Date(t0 + i),
          })),
        )
        .onConflictDoNothing();
      rows = await this.ctx.db.select().from(npcs).orderBy(asc(npcs.createdAt), asc(npcs.id));
    }
    const pics = await this.ctx.db
      .select({ npcId: npcPortraits.npcId, updatedAt: npcPortraits.updatedAt })
      .from(npcPortraits);
    const next: NpcDto[] = [];
    for (const row of rows) {
      const parsed = npcInputSchema.safeParse(row.definition);
      if (!parsed.success) {
        this.log.warn({ id: row.id }, 'skipping invalid NPC');
        continue;
      }
      const pic = pics.find((p) => p.npcId === row.id);
      next.push({
        ...parsed.data,
        id: row.id,
        portrait: pic ? portraitUrl(row.id, pic.updatedAt) : null,
      });
    }
    this.current = next;
    setNpcs(next);
  }

  async create(adminId: string, input: NpcInput): Promise<NpcDto> {
    const value = this.check(input);
    const id = `npc_${randomBytes(4).toString('hex')}`;
    await this.ctx.db.transaction(async (tx) => {
      await tx.insert(npcs).values({ id, kind: value.kind, definition: value });
      await tx.insert(worldEvents).values({
        worldId: this.ctx.world.id,
        type: 'admin.npc_created',
        actorAccountId: adminId,
        payload: { id, name: value.name },
      });
    });
    await this.changed();
    return this.get(id);
  }

  async update(adminId: string, id: string, input: NpcInput): Promise<NpcDto> {
    const value = this.check(input);
    const before = this.current.find((n) => n.id === id);
    if (!before) throw errors.notFound('NPC');
    // Ids carry friendship, orders and stock of one kind: the kind cannot change.
    if (before.kind !== value.kind)
      throw errors.validation('An NPC cannot change kind. Create a new one instead.');
    await this.ctx.db.transaction(async (tx) => {
      await tx
        .update(npcs)
        .set({ definition: value, updatedAt: new Date() })
        .where(eq(npcs.id, id));
      await tx.insert(worldEvents).values({
        worldId: this.ctx.world.id,
        type: 'admin.npc_updated',
        actorAccountId: adminId,
        payload: { id, name: value.name },
      });
    });
    await this.changed();
    return this.get(id);
  }

  /** Store a portrait sent as a data URL (PNG, WebP or JPEG). */
  async setPortrait(adminId: string, id: string, dataUrl: string): Promise<NpcDto> {
    if (!this.current.some((n) => n.id === id)) throw errors.notFound('NPC');
    const data = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    if (data.length > MAX_PORTRAIT_BYTES)
      throw errors.validation(`The image is too big (max ${MAX_PORTRAIT_BYTES / 1024 / 1024} MB).`);
    const mime = SIGNATURES.find((s) => s.test(data))?.mime;
    if (!mime) throw errors.validation('That is not a PNG, WebP or JPEG image.');
    await this.ctx.db
      .insert(npcPortraits)
      .values({ npcId: id, mime, data })
      .onConflictDoUpdate({
        target: npcPortraits.npcId,
        set: { mime, data, updatedAt: new Date() },
      });
    await this.ctx.db.insert(worldEvents).values({
      worldId: this.ctx.world.id,
      type: 'admin.npc_portrait',
      actorAccountId: adminId,
      payload: { id, bytes: data.length },
    });
    await this.changed();
    return this.get(id);
  }

  async removePortrait(id: string): Promise<NpcDto> {
    if (!this.current.some((n) => n.id === id)) throw errors.notFound('NPC');
    await this.ctx.db.delete(npcPortraits).where(eq(npcPortraits.npcId, id));
    await this.changed();
    return this.get(id);
  }

  async portrait(id: string): Promise<{ mime: string; data: Buffer } | null> {
    const [row] = await this.ctx.db
      .select({ mime: npcPortraits.mime, data: npcPortraits.data })
      .from(npcPortraits)
      .where(eq(npcPortraits.npcId, id));
    return row ?? null;
  }

  private get(id: string): NpcDto {
    const n = this.current.find((x) => x.id === id);
    if (!n) throw errors.notFound('NPC');
    return n;
  }

  private check(input: NpcInput): NpcInput {
    const value = npcInputSchema.parse(input);
    const problem = npcProblem(value, (id) => !!getItemDef(id));
    if (problem) throw errors.validation(problem);
    return value;
  }

  private async changed(): Promise<void> {
    await this.reload();
    await publishControl(this.ctx.redis, { kind: 'content.changed' });
  }
}
