import { z } from 'zod';
import type { ItemDto } from './api.js';

/*
 * Request #128 (D155): houses in the capitals' residential districts, built
 * in stages with materials, decorated Habbo style, visited by friends.
 */

export interface HouseCostDto {
  id: string;
  name: string;
  description: string;
  gold: number;
  materials: Array<{ item: ItemDto; qty: number; have: number }>;
}

export interface PlacedFurnitureDto {
  id: string;
  defId: string;
  name: string;
  x: number;
  y: number;
  rot: number;
  craftedBy: string | null;
}

export interface HouseDto {
  owner: string;
  mine: boolean;
  capital: string;
  /** Build stages done; `stages.length` = the house is finished. */
  stage: number;
  stages: Array<{ id: string; name: string; done: boolean }>;
  /** The next stage to build (null when the house is finished). */
  nextStage: HouseCostDto | null;
  room: { size: number; floor: string; wall: string };
  /** The next room size (null at the largest). */
  nextRoom: (HouseCostDto & { size: number }) | null;
  furniture: PlacedFurnitureDto[];
  maxFurniture: number;
  /** Request #129: asking price when it is for sale. */
  salePrice: number | null;
}

export interface HousingDto {
  /** The capital you stand in (null outside one). */
  capital: string | null;
  gold: number;
  plotPrice: number;
  /** Your house, if you have one (wherever it is). */
  house: HouseDto | null;
  /** You stand in your house's capital (you can build and decorate). */
  atHouse: boolean;
  /** Furniture in your bag (to place). */
  bag: ItemDto[];
  /** The furniture seller (in any capital). */
  shop: Array<{ item: ItemDto; price: number }>;
  /** Request #129: a finished house bought from the builders, for gold only. */
  readyHousePrice: number;
  /** Houses in this capital's district (to visit); `salePrice` when for sale. */
  district: Array<{
    owner: string;
    finished: boolean;
    friend: boolean;
    salePrice: number | null;
    roomSize: number;
    furniture: number;
  }>;
  floors: Array<{ id: string; name: string }>;
  walls: Array<{ id: string; name: string }>;
  message?: string;
}

export const housePlaceSchema = z.object({
  itemId: z.uuid(),
  x: z.number().int().min(0).max(31),
  y: z.number().int().min(0).max(31),
  rot: z.number().int().min(0).max(3),
});
export const houseMoveSchema = z.object({
  pieceId: z.uuid(),
  x: z.number().int().min(0).max(31),
  y: z.number().int().min(0).max(31),
  rot: z.number().int().min(0).max(3),
});
export const housePickupSchema = z.object({ pieceId: z.uuid() });
export const houseStyleSchema = z.object({
  floor: z.string().min(1).max(32),
  wall: z.string().min(1).max(32),
});
export const houseBuySchema = z.object({ defId: z.string().min(1).max(64) });

/** Request #129: put your house up for sale (price) or take it off (null). */
export const houseSellSchema = z.object({
  price: z.number().int().min(1).max(1_000_000).nullable(),
});
export const houseBuyHouseSchema = z.object({ owner: z.string().min(1).max(40) });
