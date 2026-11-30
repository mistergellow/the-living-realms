import { createBrowserRouter, Link, Navigate } from 'react-router';
import { MarketPage } from '../features/city/CityPage';
import { PeoplePage } from '../features/city/Locals';
import { GuestOnly, RequireAuth } from '../features/auth/guards';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { CharacterCreatePage } from '../features/characters/CharacterCreatePage';
import { CharacterSelectPage } from '../features/characters/CharacterSelectPage';
import { CharacterSheetPage, HeroPage } from '../features/characters/CharacterSheetPage';
import { PlayEntry } from '../features/characters/PlayEntry';
import { WorldPage } from '../features/world/WorldPage';
import { RiftsPage } from '../features/rifts/RiftsPage';
import { RunPage } from '../features/rifts/RunPage';
import { ProfessionsPage } from '../features/professions/ProfessionsPage';
import { InspectPage } from '../features/professions/InspectPage';
import { WorldBossPage } from '../features/worldboss/WorldBossPage';
import { HousePage } from '../features/housing/HousePage';
import { CityPage } from '../features/city/CityPage';
import { LobbyPage } from '../features/rifts/LobbyPage';
import { GuildPage } from '../features/guild/GuildPage';
import { Screen } from '../shared/ui/Screen';
import { GameShell } from '../features/game/GameShell';
import { HomePage } from '../features/game/HomePage';
import { AdminPage } from '../features/admin/AdminPage';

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
      { path: '/characters', element: <CharacterSelectPage /> },
      { path: '/characters/new', element: <CharacterCreatePage /> },
      { path: '/characters/:id', element: <CharacterSheetPage /> },
      { path: '/admin', element: <AdminPage /> },
      {
        // In-game frame: world connection, top bar, bottom navigation.
        element: <GameShell />,
        children: [
          { path: '/home', element: <HomePage /> },
          { path: '/hero', element: <HeroPage /> },
          { path: '/world', element: <WorldPage /> },
          { path: '/rifts', element: <RiftsPage /> },
          // Request #145: friends are in the top-right Allies menu.
          { path: '/friends', element: <Navigate to="/home" replace /> },
          { path: '/guild', element: <GuildPage /> },
          // Request #162: the people of your hex, on their own screen.
          { path: '/people', element: <PeoplePage /> },
          // Request #166: the market on its own page.
          { path: '/market', element: <MarketPage /> },
          { path: '/professions', element: <ProfessionsPage /> },
          { path: '/professions/inspect/:name', element: <InspectPage /> },
          { path: '/world-boss', element: <WorldBossPage /> },
          { path: '/city/:tab', element: <CityPage /> },
          // Request #128: houses (yours, and visits).
          { path: '/house', element: <HousePage /> },
          { path: '/house/:owner', element: <HousePage /> },
        ],
      },
      { path: '/rifts/runs/:runId', element: <RunPage /> },
      { path: '/rifts/lobbies/:lobbyId', element: <LobbyPage /> },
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
]);
