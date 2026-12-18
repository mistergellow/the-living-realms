import { Loading } from '../../shared/ui/Loading';
import { useEffect } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { Screen } from '../../shared/ui/Screen';
import { useActiveCharacter } from '../characters/active-character';
import { useCharacterSheet } from '../characters/api';
import { useGuild } from '../guild/api';
import { useWorldConnection } from '../world/useWorldConnection';
import { useWorldStore } from '../world/world-store';
import { TradeWindow } from '../exchange/TradeWindow';

import './game.css';
import { HudTop } from './hud/HudTop';
import { VIEW_TRANSITIONS } from '../../lib/view-transitions';
import { NAV_HOTKEYS, navHotkey, type NavPath } from './nav-hotkeys';

const STATUS_LABEL = {
  idle: 'Idle',
  connecting: 'Connecting…',
  online: 'Online',
  reconnecting: 'Reconnecting…',
  replaced: 'Playing elsewhere',
  unauthenticated: 'Logged out',
  offline: 'Offline',
} as const;

/**
 * How much the painted backdrop is darkened. One value for every page
 * (request #70): a different value per page made the background pulse on
 * every navigation.
 */
const DIM = 0.55;

/**
 * The in-game frame shared by the hex screen, the world map, Rifts and Friends:
 * the world connection (you stay online while moving between them), the top
 * bar (portrait, name, status, reputation; switching character is a small
 * corner button, request #40) and the bottom navigation bar.
 * Pages render inside `.game-main`.
 */
export function GameShell() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const clearCharacter = useActiveCharacter((s) => s.clear);
  useWorldConnection(characterId);
  // Request #59: actions that spend AP (gathering, jobs, Rifts) refresh the
  // character; keep the header's AP in step with it right away.
  const sheet = useCharacterSheet(characterId);
  const updateSelf = useWorldStore((s) => s.updateSelf);
  useEffect(() => {
    if (sheet.data) updateSelf(sheet.data.character);
  }, [sheet.data, updateSelf]);
  const { status, self, world, tick, lastError, online } = useWorldStore(
    useShallow((s) => ({
      status: s.status,
      self: s.self,
      world: s.world,
      tick: s.tick,
      lastError: s.lastError,
      online: Object.keys(s.players).length,
    })),
  );

  if (!characterId) return <Navigate to="/" replace />;
  if (status === 'unauthenticated') return <Navigate to="/login" replace />;

  return (
    <Screen className="game" dim={DIM}>
      {/* Request #127: the face-to-face trade window, on any game screen. */}
      <TradeWindow />
      <HudTop
        characterId={characterId}
        status={status}
        statusLabel={STATUS_LABEL[status]}
        name={self?.name ?? null}
        nation={self?.nation ?? null}
        adventurerRank={self?.adventurerRank}
        appearance={self?.appearance ?? null}
        worldName={world?.name ?? 'The Living Realms'}
        tick={tick}
        online={online}
      />
      <main className="game-main">
        <Outlet />
      </main>
      <BottomNav characterId={characterId} />

      {status === 'replaced' ? (
        <div className="overlay">
          <div className="panel stack" style={{ maxWidth: '24rem', textAlign: 'center' }}>
            <h2>Playing elsewhere</h2>
            <p className="muted" style={{ margin: 0 }}>
              Your account entered the world from another tab or device. Only one character can be
              played at a time.
            </p>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Play here instead
            </button>
            <Link to="/characters" onClick={clearCharacter}>
              Back to characters
            </Link>
          </div>
        </div>
      ) : !self ? (
        <div className="overlay">
          <div className="stack" style={{ textAlign: 'center', alignItems: 'center' }}>
            {lastError ? (
              <>
                <div className="alert alert-error">{lastError}</div>
                <Link to="/characters" onClick={clearCharacter}>
                  Back to characters
                </Link>
              </>
            ) : (
              <Loading>Entering the world…</Loading>
            )}
          </div>
        </div>
      ) : null}
    </Screen>
  );
}

function BottomNav({ characterId }: { characterId: string }) {
  const guild = useGuild(characterId);
  const invites = guild.data?.invites.length ?? 0;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Request #185: a key per place, like a game (letters on the buttons).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const to = navHotkey(e.key);
      if (to) void navigate(to, { viewTransition: VIEW_TRANSITIONS });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
  // Request #69: five places, named for what you do there. Request #144: the
  // Guild has its own entry; friends moved to the top-right corner (#145).
  // Request #185: a centred dock of big icons; the name shows on hover.
  const items: Array<{
    to: NavPath;
    label: string;
    icon: IconName;
    badge?: number;
    testId?: string;
    also?: string[];
  }> = [
    { to: '/hero', label: 'Character', icon: 'hero' },
    { to: '/world', label: 'World', icon: 'compass' },
    {
      to: '/home',
      label: 'Here',
      icon: 'home',
      also: ['/city', '/rifts', '/world-boss', '/people', '/market'],
    },
    { to: '/professions', label: 'Crafts', icon: 'gear' },
    { to: '/guild', label: 'Guild', icon: 'banner', badge: invites, testId: 'guild-link' },
  ];
  return (
    <nav className="game-nav" aria-label="Main">
      {items.map((it) => (
        <NavLink
          viewTransition={VIEW_TRANSITIONS}
          key={it.label}
          to={it.to}
          className={({ isActive }) =>
            [
              'nav-item',
              isActive || it.also?.some((p) => pathname.startsWith(p)) ? 'is-active' : '',
            ].join(' ')
          }
          data-testid={it.testId}
          aria-keyshortcuts={NAV_HOTKEYS[it.to]}
        >
          <span className="nav-icon">
            <Icon name={it.icon} />
            {!!it.badge && <span className="badge-dot">{it.badge}</span>}
          </span>
          <kbd className="nav-key" aria-hidden>
            {NAV_HOTKEYS[it.to]}
          </kbd>
          <span className="nav-label">{it.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
