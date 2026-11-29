import {
  FLOORS,
  footprint,
  furnitureOf,
  WALLS,
  type FloorId,
  type FurnitureDef,
  type WallId,
} from '@realms/game-core';
import type { PlacedFurnitureDto } from '@realms/shared';

/*
 * Request #128: a Habbo-style isometric room drawn in SVG. The floor is a
 * grid of diamond tiles; two back walls; furniture is drawn from its data
 * (box, table, chair, bed, rug, plant, lamp…) as PLACEHOLDER art until real
 * pictures exist. Tiles and pieces are clickable for the editor.
 */

const TW = 64; // tile width on screen
const TH = 32; // tile height on screen
const UNIT = 34; // pixels per height unit
const WALL = 120; // wall height

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
function shade(n: number, f: number): string {
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)} ${ch(8)} ${ch(0)})`;
}

/** Screen point of the grid corner (x, y) at height z (in units). */
const pt = (x: number, y: number, z = 0) => ({
  sx: ((x - y) * TW) / 2,
  sy: ((x + y) * TH) / 2 - z * UNIT,
});
const poly = (ps: Array<{ sx: number; sy: number }>) => ps.map((p) => `${p.sx},${p.sy}`).join(' ');

/** An isometric box from (x, y) with size (w, d), from height z0 to z1. */
function Box(props: {
  x: number;
  y: number;
  w: number;
  d: number;
  z0?: number;
  z1: number;
  color: number;
  stroke?: string;
}) {
  const { x, y, w, d, z1, color } = props;
  const z0 = props.z0 ?? 0;
  const top = [pt(x, y, z1), pt(x + w, y, z1), pt(x + w, y + d, z1), pt(x, y + d, z1)];
  const left = [pt(x, y + d, z1), pt(x + w, y + d, z1), pt(x + w, y + d, z0), pt(x, y + d, z0)];
  const right = [pt(x + w, y, z1), pt(x + w, y + d, z1), pt(x + w, y + d, z0), pt(x + w, y, z0)];
  const stroke = props.stroke ?? 'rgb(0 0 0 / 0.45)';
  return (
    <g strokeWidth={1} stroke={stroke} strokeLinejoin="round">
      <polygon points={poly(left)} fill={shade(color, 0.72)} />
      <polygon points={poly(right)} fill={shade(color, 0.55)} />
      <polygon points={poly(top)} fill={shade(color, 1)} />
    </g>
  );
}

/** One piece of furniture at its place (x, y, rot). */
export function Piece({
  defId,
  x,
  y,
  rot,
  ghost,
  bad,
}: {
  defId: string;
  x: number;
  y: number;
  rot: number;
  ghost?: boolean;
  bad?: boolean;
}) {
  const def = furnitureOf(defId);
  if (!def) return null;
  const { w, d } = footprint(def, rot);
  const art = drawArt(def, x, y, w, d);
  return (
    <g opacity={ghost ? 0.6 : 1} filter={bad ? 'url(#bad)' : undefined}>
      {art}
    </g>
  );
}

function drawArt(def: FurnitureDef, x: number, y: number, w: number, d: number) {
  const accent = def.accent ?? def.color;
  const cx = x + w / 2;
  const cy = y + d / 2;
  const inset = 0.12;
  switch (def.art) {
    case 'rug':
      return (
        <g>
          <polygon
            points={poly([
              pt(x, y, 0.02),
              pt(x + w, y, 0.02),
              pt(x + w, y + d, 0.02),
              pt(x, y + d, 0.02),
            ])}
            fill={hex(accent)}
            stroke="rgb(0 0 0 / 0.4)"
          />
          <polygon
            points={poly([
              pt(x + 0.2, y + 0.2, 0.03),
              pt(x + w - 0.2, y + 0.2, 0.03),
              pt(x + w - 0.2, y + d - 0.2, 0.03),
              pt(x + 0.2, y + d - 0.2, 0.03),
            ])}
            fill={hex(def.color)}
          />
        </g>
      );
    case 'table':
      return (
        <g>
          {[
            [x + inset, y + inset],
            [x + w - inset - 0.1, y + inset],
            [x + inset, y + d - inset - 0.1],
            [x + w - inset - 0.1, y + d - inset - 0.1],
          ].map(([lx, ly], i) => (
            <Box key={i} x={lx!} y={ly!} w={0.1} d={0.1} z1={def.h - 0.1} color={def.color} />
          ))}
          <Box
            x={x + 0.05}
            y={y + 0.05}
            w={w - 0.1}
            d={d - 0.1}
            z0={def.h - 0.1}
            z1={def.h}
            color={def.color}
          />
        </g>
      );
    case 'chair':
      return (
        <g>
          <Box
            x={x + 0.2}
            y={y + 0.2}
            w={w - 0.4}
            d={d - 0.4}
            z1={Math.min(0.45, def.h)}
            color={def.color}
          />
          {def.h > 0.6 && (
            <Box x={x + 0.2} y={y + 0.2} w={w - 0.4} d={0.12} z0={0.45} z1={def.h} color={accent} />
          )}
        </g>
      );
    case 'bed':
      return (
        <g>
          <Box x={x + 0.05} y={y + 0.05} w={w - 0.1} d={d - 0.1} z1={def.h} color={def.color} />
          <Box
            x={x + 0.1}
            y={y + 0.1}
            w={w - 0.2}
            d={d * 0.3}
            z0={def.h}
            z1={def.h + 0.12}
            color={accent}
          />
          <Box
            x={x + 0.1}
            y={y + d * 0.42}
            w={w - 0.2}
            d={d * 0.52}
            z0={def.h}
            z1={def.h + 0.06}
            color={accent}
          />
        </g>
      );
    case 'shelf':
      return (
        <g>
          <Box x={x + 0.05} y={y + 0.05} w={w - 0.1} d={d - 0.1} z1={def.h} color={def.color} />
          {[0.5, 1, 1.5].map((z) => (
            <polygon
              key={z}
              points={poly([pt(x + 0.05, y + d - 0.05, z), pt(x + w - 0.05, y + d - 0.05, z)])}
              stroke={hex(accent)}
              strokeWidth={4}
            />
          ))}
        </g>
      );
    case 'plant': {
      const top = pt(cx, cy, def.h * 0.75);
      return (
        <g>
          <Box x={cx - 0.25} y={cy - 0.25} w={0.5} d={0.5} z1={0.4} color={def.color} />
          <ellipse
            cx={top.sx}
            cy={top.sy}
            rx={20}
            ry={18}
            fill={hex(accent)}
            stroke="rgb(0 0 0 / 0.4)"
          />
          <ellipse cx={top.sx - 6} cy={top.sy - 6} rx={8} ry={6} fill={shade(accent, 1.3)} />
        </g>
      );
    }
    case 'lamp':
    case 'fire': {
      const glow = pt(cx, cy, def.h);
      return (
        <g>
          {def.art === 'fire' ? (
            <Box x={cx - 0.35} y={cy - 0.35} w={0.7} d={0.7} z1={def.h * 0.7} color={def.color} />
          ) : (
            <>
              <Box x={cx - 0.3} y={cy - 0.3} w={0.6} d={0.6} z1={0.1} color={def.color} />
              <Box
                x={cx - 0.05}
                y={cy - 0.05}
                w={0.1}
                d={0.1}
                z0={0.1}
                z1={def.h - 0.15}
                color={def.color}
              />
            </>
          )}
          <circle cx={glow.sx} cy={glow.sy} r={18} fill={hex(accent)} opacity={0.25} />
          <circle cx={glow.sx} cy={glow.sy} r={7} fill={hex(accent)} />
        </g>
      );
    }
    case 'banner':
      return (
        <g>
          <Box x={cx - 0.05} y={cy - 0.05} w={0.1} d={0.1} z1={def.h} color={0x5a3a22} />
          <Box
            x={cx - 0.35}
            y={cy - 0.03}
            w={0.7}
            d={0.06}
            z0={def.h * 0.35}
            z1={def.h - 0.1}
            color={def.color}
          />
          <Box
            x={cx - 0.35}
            y={cy - 0.04}
            w={0.7}
            d={0.07}
            z0={def.h - 0.35}
            z1={def.h - 0.25}
            color={accent}
          />
        </g>
      );
    case 'trophy': {
      const head = pt(cx, cy, def.h * 0.85);
      return (
        <g>
          <Box x={cx - 0.35} y={cy - 0.35} w={0.7} d={0.7} z1={0.5} color={def.color} />
          <Box
            x={cx - 0.08}
            y={cy - 0.08}
            w={0.16}
            d={0.16}
            z0={0.5}
            z1={def.h * 0.7}
            color={def.color}
          />
          <polygon
            points={`${head.sx},${head.sy - 18} ${head.sx + 14},${head.sy} ${head.sx},${head.sy + 16} ${head.sx - 14},${head.sy}`}
            fill={hex(accent)}
            stroke="rgb(0 0 0 / 0.5)"
          />
        </g>
      );
    }
    default:
      return (
        <g>
          <Box x={x + 0.08} y={y + 0.08} w={w - 0.16} d={d - 0.16} z1={def.h} color={def.color} />
          {def.accent && (
            <Box
              x={x + 0.08}
              y={y + 0.08}
              w={w - 0.16}
              d={d - 0.16}
              z0={def.h * 0.45}
              z1={def.h * 0.55}
              color={def.accent}
            />
          )}
        </g>
      );
  }
}

export interface Ghost {
  defId: string;
  x: number;
  y: number;
  rot: number;
  ok: boolean;
}

export function IsoRoom({
  size,
  floor,
  wall,
  pieces,
  ghost,
  selectedId,
  hiddenId,
  onTile,
  onHover,
  onPiece,
  placing,
}: {
  size: number;
  floor: string;
  wall: string;
  pieces: PlacedFurnitureDto[];
  ghost?: Ghost | null;
  selectedId?: string | null;
  /** A piece being moved is drawn as the ghost instead. */
  hiddenId?: string | null;
  onTile?: (x: number, y: number) => void;
  onHover?: (x: number, y: number) => void;
  onPiece?: (id: string) => void;
  /** While placing or moving, clicks go to the tiles under the furniture. */
  placing?: boolean;
}) {
  const f = FLOORS[floor as FloorId] ?? FLOORS.planks;
  const w = WALLS[wall as WallId] ?? WALLS.plaster;
  const left = pt(0, size).sx - 10;
  const right = pt(size, 0).sx + 10;
  const topY = -WALL - 10;
  const bottom = pt(size, size).sy + 10;
  // Back to front: far pieces first; flat pieces (rugs) under everything.
  const order = [...pieces]
    .filter((p) => p.id !== hiddenId)
    .map((p) => {
      const def = furnitureOf(p.defId);
      const fp = def ? footprint(def, p.rot) : { w: 1, d: 1 };
      return { p, flat: !!def?.flat, depth: p.x + fp.w + p.y + fp.d };
    })
    .sort((a, b) => Number(b.flat) - Number(a.flat) || a.depth - b.depth);
  const tiles = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const odd = (x + y) % 2 === 1;
      tiles.push(
        <polygon
          key={`${x},${y}`}
          className="iso-tile"
          data-testid={`tile-${x}-${y}`}
          points={poly([pt(x, y), pt(x + 1, y), pt(x + 1, y + 1), pt(x, y + 1)])}
          fill={floor === 'checker' && odd ? '#3a332b' : shade(f.color, odd ? 0.93 : 1)}
          stroke={hex(f.line)}
          strokeWidth={1}
          onClick={() => onTile?.(x, y)}
          onPointerEnter={() => onHover?.(x, y)}
        />,
      );
    }
  return (
    <svg
      className="iso-room"
      viewBox={`${left} ${topY} ${right - left} ${bottom - topY}`}
      role="img"
      aria-label="Room"
    >
      <defs>
        <filter id="bad">
          <feColorMatrix type="matrix" values="1 0 0 0 0.4  0 0.4 0 0 0  0 0 0.4 0 0  0 0 0 1 0" />
        </filter>
      </defs>
      {/* Back walls (left along x = 0, right along y = 0). */}
      <polygon
        points={poly([
          pt(0, size),
          pt(0, 0),
          { sx: pt(0, 0).sx, sy: -WALL },
          { sx: pt(0, size).sx, sy: pt(0, size).sy - WALL },
        ])}
        fill={shade(w.color, 0.78)}
        stroke="rgb(0 0 0 / 0.5)"
      />
      <polygon
        points={poly([
          pt(0, 0),
          pt(size, 0),
          { sx: pt(size, 0).sx, sy: pt(size, 0).sy - WALL },
          { sx: 0, sy: -WALL },
        ])}
        fill={shade(w.color, 0.62)}
        stroke="rgb(0 0 0 / 0.5)"
      />
      {tiles}
      {order.map(({ p }) => (
        <g
          key={p.id}
          className="iso-piece"
          pointerEvents={placing ? 'none' : undefined}
          data-selected={p.id === selectedId || undefined}
          data-testid={`piece-${p.defId}`}
          onClick={(e) => {
            e.stopPropagation();
            onPiece?.(p.id);
          }}
        >
          <title>
            {p.name}
            {p.craftedBy ? ` — made by ${p.craftedBy}` : ''}
          </title>
          <Piece defId={p.defId} x={p.x} y={p.y} rot={p.rot} />
        </g>
      ))}
      {ghost && (
        <g pointerEvents="none">
          <Piece
            defId={ghost.defId}
            x={ghost.x}
            y={ghost.y}
            rot={ghost.rot}
            ghost
            bad={!ghost.ok}
          />
        </g>
      )}
    </svg>
  );
}

/** Request #128: a furniture piece drawn small, as its item icon. */
export function FurnitureIcon({ defId }: { defId: string }) {
  const def = furnitureOf(defId);
  if (!def) return null;
  const { w, d } = footprint(def, 0);
  const a = pt(0, d);
  const b = pt(w, 0);
  const top = pt(0, 0, Math.max(def.h, 0.4) + 0.6).sy;
  const bottom = pt(w, d).sy;
  const pad = 6;
  return (
    <svg
      className="furniture-icon"
      viewBox={`${a.sx - pad} ${top - pad} ${b.sx - a.sx + pad * 2} ${bottom - top + pad * 2}`}
      aria-hidden
    >
      <Piece defId={defId} x={0} y={0} rot={0} />
    </svg>
  );
}
