import {
  buySchema,
  itemActionSchema,
  contractTurnInSchema,
  itemsActionSchema,
  merchantBuySchema,
  caravanTradeSchema,
  supplyBuySchema,
  npcCollectSchema,
  npcOrderSchema,
  moveItemSchema,
  sortItemsSchema,
  upgradeSchema,
} from '@realms/shared';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { requireAuth } from '../../plugins/auth.js';
import type { CityService } from './city.service.js';

const params = z.object({ id: z.uuid() });

/** City services (request #50) under /api/characters/:id/city. */
export async function cityRoutes(app: FastifyInstance, { city }: { city: CityService }) {
  app.addHook('preHandler', requireAuth);
  const account = (r: { auth?: { account: { id: string } } | null }) => r.auth!.account.id;

  app.get('/:id/city', async (request) => {
    const { id } = parse(params, request.params);
    return city.get(account(request), id);
  });

  // Request #59: arrange the bag and storage (moving bag ↔ storage needs a capital).
  app.post('/:id/items/move', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId, to, slot, qty } = parse(moveItemSchema, request.body);
    return city.move(account(request), id, itemId, to, slot, qty);
  });

  app.post('/:id/items/sort', async (request) => {
    const { id } = parse(params, request.params);
    const { place } = parse(sortItemsSchema, request.body);
    return city.sort(account(request), id, place);
  });

  // Request #149: buy +20 slots for this capital's storage.
  app.post('/:id/city/storage/expand', async (request) => {
    const { id } = parse(params, request.params);
    return city.expandStorage(account(request), id);
  });

  app.post('/:id/city/storage/deposit', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId } = parse(itemActionSchema, request.body);
    return city.deposit(account(request), id, itemId);
  });

  app.post('/:id/city/storage/withdraw', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId } = parse(itemActionSchema, request.body);
    return city.withdraw(account(request), id, itemId);
  });

  // Request #94: several items at once.
  app.post('/:id/city/storage/deposit-many', async (request) => {
    const { id } = parse(params, request.params);
    const { itemIds } = parse(itemsActionSchema, request.body);
    return city.moveMany(account(request), id, itemIds, 'storage');
  });

  app.post('/:id/city/storage/withdraw-many', async (request) => {
    const { id } = parse(params, request.params);
    const { itemIds } = parse(itemsActionSchema, request.body);
    return city.moveMany(account(request), id, itemIds, 'bag');
  });

  // Request #109: the people on your hex (anywhere): gatherers and the wandering merchant.
  app.get('/:id/locals', async (request) => {
    const { id } = parse(params, request.params);
    return city.locals(account(request), id);
  });

  app.post('/:id/locals/supply/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { supplierId, defId, qty } = parse(supplyBuySchema, request.body);
    return city.supplyBuy(account(request), id, supplierId, defId, qty);
  });

  app.post('/:id/locals/poi', async (request) => {
    const { id } = parse(params, request.params);
    return city.poiUse(account(request), id);
  });

  // Request #110: daily contracts on the capital's board.
  app.post('/:id/city/contracts/turn-in', async (request) => {
    const { id } = parse(params, request.params);
    const { slot } = parse(contractTurnInSchema, request.body);
    return city.contractTurnIn(account(request), id, slot);
  });

  // Request #124: trade caravans on your hex.
  app.post('/:id/locals/caravan/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { caravanId, index, qty } = parse(caravanTradeSchema, request.body);
    return city.caravanTrade(account(request), id, caravanId, 'buy', index, qty);
  });
  app.post('/:id/locals/caravan/sell', async (request) => {
    const { id } = parse(params, request.params);
    const { caravanId, index, qty, grade } = parse(caravanTradeSchema, request.body);
    return city.caravanTrade(account(request), id, caravanId, 'sell', index, qty, grade);
  });

  // Request #166: the shopkeeper of a capital, in People.
  app.post('/:id/locals/shop/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { defId, qty } = parse(buySchema, request.body);
    return city.shopkeeperBuy(account(request), id, defId, qty);
  });
  app.post('/:id/locals/shop/sell', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId } = parse(itemActionSchema, request.body);
    return city.shopkeeperSell(account(request), id, itemId);
  });

  app.post('/:id/locals/merchant/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { index } = parse(merchantBuySchema, request.body);
    return city.merchantBuy(account(request), id, index);
  });

  // Request #105: NPC craftsmen — place an order, collect it when it is ready.
  app.post('/:id/city/artisans/order', async (request) => {
    const { id } = parse(params, request.params);
    const { npcId, activityId } = parse(npcOrderSchema, request.body);
    return city.npcOrder(account(request), id, npcId, activityId);
  });

  app.post('/:id/city/artisans/collect', async (request) => {
    const { id } = parse(params, request.params);
    const { orderId } = parse(npcCollectSchema, request.body);
    return city.npcCollect(account(request), id, orderId);
  });

  // Request #102: heal all HP at the capital's healer, for gold.
  app.post('/:id/city/healer/heal', async (request) => {
    const { id } = parse(params, request.params);
    return city.heal(account(request), id);
  });

  app.post('/:id/city/shop/buy', async (request) => {
    const { id } = parse(params, request.params);
    const { defId, qty } = parse(buySchema, request.body);
    return city.buy(account(request), id, defId, qty);
  });

  app.post('/:id/city/shop/sell', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId } = parse(itemActionSchema, request.body);
    return city.sell(account(request), id, itemId);
  });

  app.post('/:id/city/blacksmith/upgrade', async (request) => {
    const { id } = parse(params, request.params);
    const { itemId, blessing } = parse(upgradeSchema, request.body);
    return city.upgrade(account(request), id, itemId, blessing);
  });
}
