import { Tabs } from '../../shared/ui/Tabs';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Icon } from '../../shared/ui/Icon';
import { Screen } from '../../shared/ui/Screen';
import { useMe } from '../auth/api';
import { AbilityEditor } from './AbilityEditor';
import { useCustomContent } from './api';
import { CharacterTools } from './CharacterTools';
import { ItemEditor } from './ItemEditor';
import { NpcEditor } from './NpcEditor';
import './admin.css';

/*
 * Admin tools (request #41), /admin. Only for accounts listed in the server's
 * ADMIN_EMAILS; the server enforces it on every /api/admin call.
 */

const TABS = {
  characters: 'Characters',
  items: 'Items & weapons',
  abilities: 'Abilities',
  // Request #179: the world's NPCs (database).
  npcs: 'NPCs',
} as const;
type Tab = keyof typeof TABS;

export function AdminPage() {
  const me = useMe();
  const custom = useCustomContent(true);
  const [tab, setTab] = useState<Tab>('characters');
  if (!me.data?.isAdmin) return <Navigate to="/characters" replace />;

  return (
    <Screen>
      <header className="topbar">
        <Link className="btn btn-ghost btn-sm" to="/characters">
          <Icon name="back" />
          Characters
        </Link>
        <span className="logo">Admin</span>
        <Tabs
          label="Sections"
          value={tab}
          onChange={setTab}
          items={(Object.keys(TABS) as Tab[]).map((t) => ({ id: t, label: TABS[t] }))}
        />
        <span className="spacer" />
        <span className="muted" style={{ fontSize: '0.85rem' }}>
          {me.data.email}
        </span>
      </header>
      <main className="screen-body">
        <div className="contain">
          {tab === 'characters' && <CharacterTools custom={custom.data} />}
          {tab === 'items' && <ItemEditor custom={custom.data} />}
          {tab === 'abilities' && <AbilityEditor custom={custom.data} />}
          {tab === 'npcs' && <NpcEditor custom={custom.data} />}
        </div>
      </main>
    </Screen>
  );
}
