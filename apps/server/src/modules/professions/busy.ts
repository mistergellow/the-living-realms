import { professionJobs, type DbOrTx } from '@realms/db';
import { findActivity, getProfession } from '@realms/game-core';
import { ErrorCode } from '@realms/shared';
import { and, eq, gt } from 'drizzle-orm';
import { AppError } from '../../lib/errors.js';

/**
 * Request #142: while an activity runs (mining, crafting…) the character does
 * nothing else — no travel, no Rifts, no fights. They may cancel it at any
 * time (the reward is proportional to the time spent).
 */
export async function assertNotWorking(tx: DbOrTx, characterId: string): Promise<void> {
  const [job] = await tx
    .select()
    .from(professionJobs)
    .where(
      and(
        eq(professionJobs.characterId, characterId),
        eq(professionJobs.status, 'running'),
        gt(professionJobs.finishesAt, new Date()),
      ),
    );
  if (!job) return;
  const p = getProfession(job.professionId);
  const name = (p ? findActivity(p, job.activityId)?.name : undefined) ?? 'an activity';
  throw new AppError(
    409,
    ErrorCode.BUSY,
    `You are busy (${name}) until ${job.finishesAt.toISOString().slice(11, 16)} UTC. Cancel it first if you want to do something else.`,
  );
}
