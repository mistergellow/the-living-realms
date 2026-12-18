import { ROOM_TYPE_INFO } from '@realms/game-core';
import type { MapDto, MapNodeDto, RoomType, VoteView } from '@realms/shared';
import { ROOM_ICON } from '../../shared/art';

/*
 * The Rift map (request #186, replaces the blind doors of request #69 / D129):
 * the whole branching map is visible, as in Slay the Spire, so the route is a
 * real choice — an Elite now or a Campsite later. Rooms run left (entrance) to
 * right (the boss); the rooms you can enter now glow and are the only buttons
 * that act. Hidden secret rooms are never sent by the server.
 *
 * The painted icon of a room type is
 * packages/game-core/src/content/rooms/<type>/_room_icon_<type>.png
 * (docs/ICONS.md); until it exists, a drawn glyph in the room's colour.
 */

/** PLACEHOLDER glyphs (24×24 stroke paths) and colours, one per room type. */
export const ROOM_GLYPH: Record<RoomType, { color: string; path: string }> = {
  combat: {
    color: '#e3d6b6',
    path: 'M5 5l14 14M19 5 5 19M14.5 16.5l3-3M6.5 13.5l3 3M3 21l2.5-2.5M21 21l-2.5-2.5',
  },
  elite: {
    color: '#ef5b43',
    path: 'M12 3a7 7 0 0 0-7 7c0 2.5 1.3 4 3 5v3h8v-3c1.7-1 3-2.5 3-5a7 7 0 0 0-7-7ZM9 11h.01M15 11h.01M10 21v-3M14 21v-3',
  },
  campsite: {
    color: '#ff9b3d',
    path: 'M12 3c1 3.5 5 5 5 9.5a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1.5 3 2.5 3-1-2.5 0-5 .5-8ZM5 21l14-3M5 18l14 3',
  },
  event: {
    color: '#8fb8ff',
    path: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.3-1.5 2.4M12 18v.5M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Z',
  },
  loot: {
    color: '#f2c14e',
    path: 'M4 10h16v9H4ZM4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4M4 13.5h16M10.5 12h3v3.5h-3Z',
  },
  secret: { color: '#b08cff', path: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z' },
  boss: { color: '#ff3b2f', path: 'M4 19h16M4 19 3 7.5l5 4 4-6.5 4 6.5 5-4L20 19' },
};

/** A room type's icon: the painted one, else the glyph. */
export function RoomIcon({ type }: { type: RoomType }) {
  const painted = ROOM_ICON[type];
  return (
    <span
      className="room-icon"
      style={{ ['--room' as string]: ROOM_GLYPH[type].color }}
      aria-hidden
    >
      {painted ? (
        <img src={painted} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 24 24">
          <path d={ROOM_GLYPH[type].path} />
        </svg>
      )}
    </span>
  );
}

type NodeState = 'visited' | 'current' | 'available' | 'ahead' | 'closed';

/** Rooms still reachable from where the party stands (all of them before the first room). */
export function reachableRooms(map: MapDto): Set<string> {
  const current = map.nodes.find((n) => n.current);
  const start = current ? [current.id] : map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  const out = new Set<string>(start);
  const queue = [...start];
  while (queue.length) {
    const id = queue.shift()!;
    for (const [a, b] of map.edges)
      if (a === id && !out.has(b)) {
        out.add(b);
        queue.push(b);
      }
  }
  return out;
}

export function RiftMap({
  map,
  votes,
  nameOf,
  myVote,
  disabled,
  onChoose,
}: {
  map: MapDto;
  votes: VoteView[];
  nameOf: (characterId: string) => string;
  myVote: string | null;
  disabled: boolean;
  onChoose: (nodeId: string) => void;
}) {
  const reachable = reachableRooms(map);
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const stateOf = (n: MapNodeDto): NodeState =>
    n.current
      ? 'current'
      : n.visited
        ? 'visited'
        : n.available
          ? 'available'
          : reachable.has(n.id)
            ? 'ahead'
            : 'closed';
  // Rooms run left to right; lanes top to bottom. The boss sits in the middle.
  const pos = (n: MapNodeDto) => ({
    x: ((n.row + 0.5) / map.rows) * 100,
    y: n.type === 'boss' ? 50 : ((n.col + 0.5) / map.cols) * 100,
  });
  const edgeState = (a: MapNodeDto, b: MapNodeDto) =>
    (a.visited || a.current) && (b.visited || b.current)
      ? 'walked'
      : a.current && b.available
        ? 'next'
        : reachable.has(a.id) && reachable.has(b.id)
          ? 'ahead'
          : 'closed';
  const current = map.nodes.find((n) => n.current);
  const types = [...new Set(map.nodes.map((n) => n.type))].sort(
    (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b),
  );

  return (
    <div className="rift-map" data-testid="rift-map">
      <div className="rift-map-depth" aria-live="polite">
        Room {Math.min(current ? current.row + 2 : 1, map.rows)} / {map.rows}
      </div>
      <div className="rift-map-board" role="group" aria-label="Rift map">
        <svg
          className="rift-map-edges"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          {map.edges.map(([from, to]) => {
            const a = byId.get(from);
            const b = byId.get(to);
            if (!a || !b) return null;
            const p = pos(a);
            const q = pos(b);
            return (
              <line
                key={`${from}-${to}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                data-state={edgeState(a, b)}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {map.nodes.map((n) => {
          const state = stateOf(n);
          const voters = votes.filter((v) => v.optionId === n.id);
          const info = ROOM_TYPE_INFO[n.type];
          const p = pos(n);
          const canGo = state === 'available' && !disabled;
          return (
            <button
              key={n.id}
              type="button"
              className="map-room"
              data-testid={state === 'available' ? 'map-room' : undefined}
              data-type={n.type}
              data-state={state}
              data-mine={myVote === n.id}
              disabled={!canGo}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              title={`${info.name} — ${info.description}`}
              aria-label={`${info.name}${state === 'available' ? '' : ` (${state})`}${myVote === n.id ? ' (your vote)' : ''}`}
              onClick={() => canGo && onChoose(n.id)}
            >
              <RoomIcon type={n.type} />
              {voters.length > 0 && (
                <span className="map-room-votes">
                  {voters.map((v) => nameOf(v.characterId)).join(', ')}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <ul className="rift-map-legend" aria-label="Legend">
        {types.map((t) => (
          <li key={t} title={ROOM_TYPE_INFO[t].description}>
            <RoomIcon type={t} />
            {ROOM_TYPE_INFO[t].name}
          </li>
        ))}
      </ul>
    </div>
  );
}

const ORDER: RoomType[] = ['combat', 'elite', 'event', 'campsite', 'loot', 'secret', 'boss'];
