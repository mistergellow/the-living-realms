import {
  exchangeInviteSchema,
  exchangeOfferSchema,
  exchangeReadySchema,
  exchangeRespondSchema,
} from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { requireAuth } from '../../plugins/auth.js';
import type { ExchangeService } from './exchange.service.js';

const params = z.object({ id: z.uuid() });

/** Request #127: face-to-face trades under /api/characters/:id/exchange. */
export async function exchangeRoutes(
  app: FastifyInstance,
  { exchange }: { exchange: ExchangeService },
) {
  app.addHook('preHandler', requireAuth);
  const account = (r: { auth?: { account: { id: string } } | null }) => r.auth!.account.id;

  app.get('/:id/exchange', async (request) => {
    const { id } = parse(params, request.params);
    return exchange.get(account(request), id);
  });
  app.post('/:id/exchange/invite', async (request) => {
    const { id } = parse(params, request.params);
    const { characterId } = parse(exchangeInviteSchema, request.body);
    return exchange.invite(account(request), id, characterId);
  });
  app.post('/:id/exchange/respond', async (request) => {
    const { id } = parse(params, request.params);
    const { accept } = parse(exchangeRespondSchema, request.body);
    return exchange.respond(account(request), id, accept);
  });
  app.post('/:id/exchange/offer', async (request) => {
    const { id } = parse(params, request.params);
    const { itemIds, gold } = parse(exchangeOfferSchema, request.body);
    return exchange.offer(account(request), id, itemIds, gold);
  });
  app.post('/:id/exchange/ready', async (request) => {
    const { id } = parse(params, request.params);
    const { ready } = parse(exchangeReadySchema, request.body);
    return exchange.ready(account(request), id, ready);
  });
  app.post('/:id/exchange/cancel', async (request) => {
    const { id } = parse(params, request.params);
    return exchange.cancel(account(request), id);
  });
}
