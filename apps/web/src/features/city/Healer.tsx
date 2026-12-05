import './city.css';
import { type CityTabProps as Props } from './city-tab';

/** Request #102: the healer — all HP back for gold (dearer than a potion). */
export function Healer({ city, busy, run }: Props) {
  const { hp, max } = city.sheet.health;
  const { price, lost } = city.healer;
  return (
    <section className="panel city-healer" data-testid="healer">
      <span>
        <strong>Healer</strong> · {hp}/{max} HP
        {lost >= 1 ? ` · heal ${lost} HP for ${price} gold` : ' · you are at full health'}
      </span>
      <button
        className="btn btn-sm btn-primary"
        disabled={busy || lost < 1 || city.sheet.gold < price}
        onClick={() => run('healer/heal', {})}
      >
        Heal ({price} gold)
      </button>
    </section>
  );
}
