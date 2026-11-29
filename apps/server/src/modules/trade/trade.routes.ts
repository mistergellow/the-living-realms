import {
  boardIdSchema,
  boardPostSchema,
  mailCollectSchema,
  mailQuoteSchema,
  mailSendSchema,
} from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { requireAuth } from '../../plugins/auth.js';
import type { TradeService } from './trade.service.js';

const params = z.object({ id: z.uuid() });

/** Request #124: mail and the order board under /api/characters/:id/trade. */
export async function tradeRoutes(app: FastifyInstance, { trade }: { trade: TradeService }) {
  app.addHook('preHandler', requireAuth);
  const account = (r: { auth?: { account: { id: string } } | null }) => r.auth!.account.id;

  app.get('/:id/trade', async (request) => {
    const { id } = parse(params, request.params);
    return trade.get(account(request), id);
  });

  app.get('/:id/trade/mail/quote', async (request) => {
    const { id } = parse(params, request.params);
    const { to } = parse(mailQuoteSchema, request.query);
    return trade.quote(account(request), id, to);
  });

  app.post('/:id/trade/mail/send', async (request) => {
    const { id } = parse(params, request.params);
    return trade.send(account(request), id, parse(mailSendSchema, request.body));
  });

  app.post('/:id/trade/mail/collect', async (request) => {
    const { id } = parse(params, request.params);
    const { mailId } = parse(mailCollectSchema, request.body);
    return trade.collect(account(request), id, mailId);
  });

  app.post('/:id/trade/board/post', async (request) => {
    const { id } = parse(params, request.params);
    return trade.post(account(request), id, parse(boardPostSchema, request.body));
  });

  app.post('/:id/trade/board/cancel', async (request) => {
    const { id } = parse(params, request.params);
    const { requestId } = parse(boardIdSchema, request.body);
    return trade.cancel(account(request), id, requestId);
  });

  app.post('/:id/trade/board/fill', async (request) => {
    const { id } = parse(params, request.params);
    const { requestId } = parse(boardIdSchema, request.body);
    return trade.fill(account(request), id, requestId);
  });
}
