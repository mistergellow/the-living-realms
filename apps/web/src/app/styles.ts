/*
 * Every stylesheet of the app, loaded up front and in this order (request
 * #178). Pages load their code on demand (app/router.tsx), but their styles
 * must not: a page's stylesheet arriving later would land after theme.css and
 * win over it, and a style one page shares with another (the item tile in
 * sheet.css, for example) would be missing until that page was opened.
 *
 * Order matters: feature sheets first, then global.css, theme.css (which
 * overrides them) and game-feel.css. A new .css file goes here too;
 * test/styles.test.ts fails until it does.
 */
import '../features/items/item-text.css';
import '../shared/ui/toaster.css';
import '../shared/ui/back-button.css';
import '../shared/ui/effect-icons.css';
import '../shared/ui/ability-card.css';
import '../shared/ui/damage-type.css';
import '../shared/ui/tabs.css';
import '../features/characters/sheet/sheet.css';
import '../features/city/city.css';
import '../features/market/market.css';
import '../features/people/people.css';
import '../features/avatar/avatar.css';
import '../features/characters/attributes.css';
import '../features/professions/professions.css';
import '../features/characters/sheet/hero.css';
import '../features/combat/combat.css';
import '../features/rifts/rifts.css';
import '../features/rifts/rift-doors.css';
import '../features/housing/housing.css';
import '../features/guild/guild.css';
import '../features/exchange/exchange.css';
import '../features/game/game.css';
import '../features/game/hud/hud.css';
import '../features/social/allies.css';
import '../features/admin/admin.css';
import '../styles/global.css';
// Request #69: the gothic "Darkest" look (overrides the feature stylesheets).
import '../styles/theme.css';
import '../styles/game-feel.css'; // request #87
import '../shared/ui/filters.css'; // request #170: one search/filter look
