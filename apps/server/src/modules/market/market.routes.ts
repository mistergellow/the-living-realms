import {
  marketBuySchema,
  marketFillSchema,
  marketListingSchema,
  marketListSchema,
  marketOrderIdSchema,
  marketOrderSchema,
  marketSearchSchema,
} from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { requireAuth } from '../../plugins/auth.js';
import type { MarketService } from './market.service.js';

const params = z.object({ id: z.uuid() });

/** Player market (request #63) under /api/characters/:id/market. */
export async function marketRoutes(app: FastifyInstance, { market }: { market: MarketService }) {
  app.addHook('preHandler', requireAuth);
  const account = (r: { auth?: { account: { id: string } } | null }) => r.auth!.account.id;

  app.get('/:id/market', async (request) => {
    const { id } = parse(params, request.params);
    return market.get(account(request), id);
  });
  app.post('/:id/market/list', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId, price, quantity } = parse(marketListSchema, request.body);
    return market.list(account(request), id, itemId, price, quantity);
  });
  app.post('/:id/market/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { listingId, quantity } = parse(marketBuySchema, request.body);
    return market.buy(account(request), id, listingId, quantity);
  });
  app.post('/:id/market/cancel', async (request) => {
    const { id } = parse(params, request.params);
    const { listingId } = parse(marketListingSchema, request.body);
    return market.cancel(account(request), id, listingId);
  });
  // Request #189: search, buy orders ("Wanted").
  app.get('/:id/market/search', async (request) => {
    const { id } = parse(params, request.params);
    return market.search(account(request), id, parse(marketSearchSchema, request.query));
  });
  app.post('/:id/market/order', async (request) => {
    const { id } = parse(params, request.params);
    return market.order(account(request), id, parse(marketOrderSchema, request.body));
  });
  app.post('/:id/market/order/cancel', async (request) => {
    const { id } = parse(params, request.params);
    const { orderId } = parse(marketOrderIdSchema, request.body);
    return market.cancelOrder(account(request), id, orderId);
  });
  app.post('/:id/market/order/fill', async (request) => {
    const { id } = parse(params, request.params);
    const { orderId, itemId, quantity } = parse(marketFillSchema, request.body);
    return market.fill(account(request), id, orderId, itemId, quantity);
  });
}
