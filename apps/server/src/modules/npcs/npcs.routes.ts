import { npcInputSchema, npcPortraitInputSchema, type NpcListDto } from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { errors, parse } from '../../lib/errors.js';
import { requireAdmin, requireAuth } from '../../plugins/auth.js';
import type { NpcService } from './npcs.service.js';

const idParams = z.object({ id: z.string().min(1).max(80) });

/** Request #179: GET /api/npcs (every client fills its NPC registry) and portraits. */
export async function npcRoutes(app: FastifyInstance, { npcs }: { npcs: NpcService }) {
  app.get('/', { preHandler: requireAuth }, async (): Promise<NpcListDto> => npcs.list());

  // Public: <img> tags load it. The URL carries a version, so it can be cached for good.
  app.get('/:id/portrait', async (request, reply) => {
    const { id } = parse(idParams, request.params);
    const pic = await npcs.portrait(id);
    if (!pic) throw errors.notFound('Portrait');
    return reply
      .header('Content-Type', pic.mime)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .send(pic.data);
  });
}

/** Request #179: NPC editing under /api/admin/npcs (ADMIN_EMAILS only). */
export async function adminNpcRoutes(
  app: FastifyInstance,
  { npcs, adminEmails }: { npcs: NpcService; adminEmails: readonly string[] },
) {
  app.addHook('preHandler', requireAdmin(adminEmails));
  const adminId = (r: { auth: { account: { id: string } } | null }) => r.auth!.account.id;

  app.post('/', async (request, reply) => {
    const npc = await npcs.create(adminId(request), parse(npcInputSchema, request.body));
    return reply.status(201).send(npc);
  });

  app.put('/:id', async (request) => {
    const { id } = parse(idParams, request.params);
    return npcs.update(adminId(request), id, parse(npcInputSchema, request.body));
  });

  // Base64 makes the body ~4/3 of the image: allow a little over 2 MB of image.
  app.put('/:id/portrait', { bodyLimit: 4 * 1024 * 1024 }, async (request) => {
    const { id } = parse(idParams, request.params);
    const { dataUrl } = parse(npcPortraitInputSchema, request.body);
    return npcs.setPortrait(adminId(request), id, dataUrl);
  });

  app.delete('/:id/portrait', async (request) => {
    const { id } = parse(idParams, request.params);
    return npcs.removePortrait(id);
  });
}
