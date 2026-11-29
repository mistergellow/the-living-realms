import {
  houseBuySchema,
  houseBuyHouseSchema,
  houseSellSchema,
  houseMoveSchema,
  housePickupSchema,
  housePlaceSchema,
  houseStyleSchema,
} from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { requireAuth } from '../../plugins/auth.js';
import type { HousingService } from './housing.service.js';

const params = z.object({ id: z.uuid() });

/** Request #128: houses under /api/characters/:id/house. */
export async function housingRoutes(
  app: FastifyInstance,
  { housing }: { housing: HousingService },
) {
  app.addHook('preHandler', requireAuth);
  const account = (r: { auth?: { account: { id: string } } | null }) => r.auth!.account.id;

  app.get('/:id/house', async (request) => {
    const { id } = parse(params, request.params);
    return housing.get(account(request), id);
  });
  app.get('/:id/house/visit/:owner', async (request) => {
    const { id, owner } = parse(
      z.object({ id: z.uuid(), owner: z.string().min(1).max(40) }),
      request.params,
    );
    return housing.visit(account(request), id, owner);
  });
  app.post('/:id/house/plot', async (request) => {
    const { id } = parse(params, request.params);
    return housing.buyPlot(account(request), id);
  });
  // Request #129: houses for sale.
  app.post('/:id/house/ready', async (request) => {
    const { id } = parse(params, request.params);
    return housing.buyReady(account(request), id);
  });
  app.post('/:id/house/sell', async (request) => {
    const { id } = parse(params, request.params);
    const { price } = parse(houseSellSchema, request.body);
    return housing.sell(account(request), id, price);
  });
  app.post('/:id/house/buy-house', async (request) => {
    const { id } = parse(params, request.params);
    const { owner } = parse(houseBuyHouseSchema, request.body);
    return housing.buyHouse(account(request), id, owner);
  });
  app.post('/:id/house/build', async (request) => {
    const { id } = parse(params, request.params);
    return housing.build(account(request), id);
  });
  app.post('/:id/house/expand', async (request) => {
    const { id } = parse(params, request.params);
    return housing.expand(account(request), id);
  });
  app.post('/:id/house/style', async (request) => {
    const { id } = parse(params, request.params);
    const { floor, wall } = parse(houseStyleSchema, request.body);
    return housing.style(account(request), id, floor, wall);
  });
  app.post('/:id/house/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { defId } = parse(houseBuySchema, request.body);
    return housing.buyFurniture(account(request), id, defId);
  });
  app.post('/:id/house/place', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId, x, y, rot } = parse(housePlaceSchema, request.body);
    return housing.place(account(request), id, itemId, x, y, rot);
  });
  app.post('/:id/house/move', async (request) => {
    const { id } = parse(params, request.params);
    const { pieceId, x, y, rot } = parse(houseMoveSchema, request.body);
    return housing.move(account(request), id, pieceId, x, y, rot);
  });
  app.post('/:id/house/pickup', async (request) => {
    const { id } = parse(params, request.params);
    const { pieceId } = parse(housePickupSchema, request.body);
    return housing.pickup(account(request), id, pieceId);
  });
}
