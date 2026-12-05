import { Page } from '../../shared/ui/Page';
import { Tabs } from '../../shared/ui/Tabs';
import { useToastMessage } from '../../shared/ui/toast';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { useActiveCharacter } from '../characters/active-character';
import '../characters/sheet/sheet.css';
import { useCity, useCityAction } from './api';
import './city.css';
import { BoardTab, MailTab } from './Trade';
import { Artisans } from './Artisans';
import { Blacksmith } from './Blacksmith';
import { Contracts } from './Contracts';
import { Healer } from './Healer';
import { Storage } from './Storage';

// Request #166: the general store is a person in People; the market has its own page.
type Tab = 'storage' | 'blacksmith' | 'artisans' | 'contracts' | 'mail' | 'board';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'storage', label: 'Storage' },
  { id: 'blacksmith', label: 'Blacksmith' },
  { id: 'artisans', label: 'Artisans' },
  { id: 'contracts', label: 'Missions' },
  // Request #124: paid mail and the order board.
  { id: 'mail', label: 'Mail' },
  { id: 'board', label: 'Order board' },
];

/**
 * Request #130: the city services in a few places instead of a long row —
 * each place has its own counters (sub-tabs) when it has more than one.
 */
const GROUPS: Array<{ id: string; label: string; tabs: Tab[] }> = [
  { id: 'workshops', label: 'Workshops', tabs: ['blacksmith', 'artisans'] },
  { id: 'missions', label: 'Adventurer missions', tabs: ['contracts'] },
  { id: 'square', label: 'Town square', tabs: ['board', 'mail'] },
  { id: 'storage', label: 'Storage', tabs: ['storage'] },
];
const groupOf = (tab: Tab) => GROUPS.find((g) => g.tabs.includes(tab)) ?? GROUPS[0]!;

/** City services in a capital (request #50): general store, storage, blacksmith. */
export function CityPage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  const params = useParams();
  const tab = (TABS.some((t) => t.id === params.tab) ? params.tab : 'storage') as Tab;
  const group = groupOf(tab);
  const navigate = useNavigate();
  const city = useCity(characterId);
  const action = useCityAction(characterId);
  // Request #165: what just happened, as a notice at the bottom.
  useToastMessage(city.data, city.data?.message);
  if (!characterId) return <Navigate to="/" replace />;
  const c = city.data;
  const run = (path: string, body: Record<string, unknown>) => action.mutate({ path, body });

  return (
    <Page
      title={c?.capital ?? 'City'}
      lead="Buy and sell, keep your things safe and have your weapons and armour upgraded."
      actions={
        c && (
          <span className="city-purse" data-testid="city-gold">
            <Icon name="coin" /> {c.sheet.gold} gold · bag {c.bag.used}/{c.bag.slots}
          </span>
        )
      }
      className="city"
      testId="city"
    >
      {c && !c.capital && (
        <p className="muted">
          City services are only in capitals. Travel to one on the{' '}
          <Link to="/world">world map</Link>.
        </p>
      )}
      <Tabs
        label="Places"
        value={group.id}
        onChange={(id) => navigate(`/city/${GROUPS.find((g) => g.id === id)!.tabs[0]}`)}
        items={GROUPS}
      />
      {group.tabs.length > 1 && (
        <Tabs
          label={group.label}
          size="sm"
          value={tab}
          onChange={(id) => navigate(`/city/${id}`)}
          items={TABS.filter((t) => group.tabs.includes(t.id))}
        />
      )}
      {/* Request #130: the healer only when you are hurt. */}
      {c?.capital && c.healer.lost >= 1 && <Healer city={c} busy={action.isPending} run={run} />}
      <FormError error={city.error ?? action.error} />
      {c && tab === 'storage' && <Storage city={c} busy={action.isPending} run={run} />}
      {c && tab === 'blacksmith' && <Blacksmith city={c} busy={action.isPending} run={run} />}
      {c && tab === 'artisans' && <Artisans city={c} busy={action.isPending} run={run} />}
      {c && tab === 'contracts' && <Contracts city={c} busy={action.isPending} run={run} />}
      {c?.capital && tab === 'mail' && <MailTab city={c} characterId={characterId} />}
      {c?.capital && tab === 'board' && <BoardTab characterId={characterId} />}
    </Page>
  );
}
