import { createBrowserRouter, Link, Navigate } from 'react-router';
import { GuestOnly, RequireAuth } from '../features/auth/guards';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { PlayEntry } from '../features/characters/PlayEntry';
import { Screen } from '../shared/ui/Screen';
import { GameShell } from '../features/game/GameShell';
import { FullPageMessage } from '../shared/ui/FullPageMessage';
import type { ComponentType } from 'react';

/**
 * Request #178: every page but the front door is its own chunk, loaded when
 * it is first opened (the first screen no longer downloads the whole game).
 */
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return async () => ({ Component: (await load())[name] });
}

/*
 * Route map
 *   /login, /register        guests only
 *   /                        front door: back into the game with the last character played
 *   /characters              account area: switch / create characters (secondary)
 *   /characters/new          character creation
 *   /characters/:id          character sheet of any of your characters (own screen)
 *   /hero                    the sheet of the hero you are playing (in GameShell, request #70)
 *   /home                    the hex you are on: its scene, actions and hex chat (in GameShell)
 *   /world                   exploration map (in GameShell)
 *   /rifts                   Rift list, lobbies (in GameShell)
 *   /rifts/runs/:runId       a Rift run: map/exploration screen, combat screen for fights
 *   /rifts/lobbies/:lobbyId  group lobby (up to 6)
 *   /friends                 → /home (friends: Allies menu, top right, request #145)
 *   /admin                   admin tools (ADMIN_EMAILS only): characters, custom items/abilities
 */
export const router = createBrowserRouter([
  {
    // Shown while the first page's chunk loads.
    hydrateFallbackElement: <FullPageMessage>Loading…</FullPageMessage>,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: '/', element: <PlayEntry /> },
          {
            path: '/characters',
            lazy: page(
              () => import('../features/characters/CharacterSelectPage'),
              'CharacterSelectPage',
            ),
          },
          {
            path: '/characters/new',
            lazy: page(
              () => import('../features/characters/CharacterCreatePage'),
              'CharacterCreatePage',
            ),
          },
          {
            path: '/characters/:id',
            lazy: page(
              () => import('../features/characters/CharacterSheetPage'),
              'CharacterSheetPage',
            ),
          },
          { path: '/admin', lazy: page(() => import('../features/admin/AdminPage'), 'AdminPage') },
          {
            // In-game frame: world connection, top bar, bottom navigation.
            element: <GameShell />,
            children: [
              { path: '/home', lazy: page(() => import('../features/game/HomePage'), 'HomePage') },
              {
                path: '/hero',
                lazy: page(() => import('../features/characters/CharacterSheetPage'), 'HeroPage'),
              },
              {
                path: '/world',
                lazy: page(() => import('../features/world/WorldPage'), 'WorldPage'),
              },
              {
                path: '/rifts',
                lazy: page(() => import('../features/rifts/RiftsPage'), 'RiftsPage'),
              },
              // Request #145: friends are in the top-right Allies menu.
              { path: '/friends', element: <Navigate to="/home" replace /> },
              {
                path: '/guild',
                lazy: page(() => import('../features/guild/GuildPage'), 'GuildPage'),
              },
              // Request #162: the people of your hex, on their own screen.
              {
                path: '/people',
                lazy: page(() => import('../features/people/PeoplePage'), 'PeoplePage'),
              },
              // Request #166: the market on its own page.
              {
                path: '/market',
                lazy: page(() => import('../features/market/MarketPage'), 'MarketPage'),
              },
              {
                path: '/professions',
                lazy: page(
                  () => import('../features/professions/ProfessionsPage'),
                  'ProfessionsPage',
                ),
              },
              {
                path: '/professions/inspect/:name',
                lazy: page(() => import('../features/professions/InspectPage'), 'InspectPage'),
              },
              {
                path: '/world-boss',
                lazy: page(() => import('../features/worldboss/WorldBossPage'), 'WorldBossPage'),
              },
              {
                path: '/city/:tab',
                lazy: page(() => import('../features/city/CityPage'), 'CityPage'),
              },
              // Request #128: houses (yours, and visits).
              {
                path: '/house',
                lazy: page(() => import('../features/housing/HousePage'), 'HousePage'),
              },
              {
                path: '/house/:owner',
                lazy: page(() => import('../features/housing/HousePage'), 'HousePage'),
              },
            ],
          },
          {
            path: '/rifts/runs/:runId',
            lazy: page(() => import('../features/rifts/RunPage'), 'RunPage'),
          },
          {
            path: '/rifts/lobbies/:lobbyId',
            lazy: page(() => import('../features/rifts/LobbyPage'), 'LobbyPage'),
          },
        ],
      },
      {
        path: '*',
        element: (
          <Screen>
            <main className="centered">
              <div className="panel stack" style={{ textAlign: 'center', alignItems: 'center' }}>
                <h1 className="logo" style={{ fontSize: '2rem' }}>
                  Lost in the mists
                </h1>
                <p className="muted" style={{ margin: 0 }}>
                  This place does not exist.
                </p>
                <Link className="btn btn-primary" to="/">
                  Return
                </Link>
              </div>
            </main>
          </Screen>
        ),
      },
    ],
  },
]);
