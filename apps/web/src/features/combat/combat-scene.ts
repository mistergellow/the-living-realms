import { COMBAT_RULES, getAbility, STATUS_NAMES, statusPolarity } from '@realms/game-core';
import type { CombatantView, CombatLogEntry, CombatView, StatusId } from '@realms/shared';
import {
  ColorMatrixFilter,
  Container,
  Graphics,
  Sprite,
  Text,
  type Application,
  type Texture,
  type Ticker,
} from 'pixi.js';
import { artFromAbilities } from '../avatar/weapon-art';
import { RIG, weaponTip, type OffhandArt, type WeaponArt } from '../avatar/CharacterAvatar';
import {
  characterTextures,
  enemyTexture,
  TEX_SCALE,
  type CharacterTextures,
} from '../render/avatar-textures';
import { glowTexture, verticalGradient, vignetteTexture } from '../render/svg-texture';
import type { PixiScene } from '../render/usePixiScene';
import { BOSS_HEIGHT, plateScale, UNIT_HEIGHT, type CombatLayout } from './combat-layout';
import { buildTimeline, type FxEvent, type FxStep } from './combat-timeline';

/*
 * Combat screen renderer (PixiJS, ADR-029). Draws the battlefield and plays
 * the combat log as animations. It never decides anything: the server's
 * CombatView is the truth, and input goes through the DOM overlay in
 * CombatStage.tsx (accessible buttons on top of the canvas).
 */

export interface CombatSceneInput {
  combat: CombatView;
  layout: CombatLayout;
  boss: boolean;
  targetIds: ReadonlySet<string>;
  /** Party slots the player may move to (Swap Position), or null. */
  swapSlots: ReadonlySet<number> | null;
  /** Units under the pointer (a whole column for column attacks). */
  hoverIds: ReadonlySet<string>;
}

const COLORS = {
  accent: 0xd0912f,
  accentStrong: 0xf0c06a,
  text: 0xe2d6bb,
  hp: 0xa3221a,
  hpBack: 0x000000,
  mana: 0x4f78b8,
  damage: '#ff8a7a',
  crit: '#ffd166',
  heal: '#7ee2a8',
  block: '#8fb0f5',
  status: '#f2d27a',
  tick: '#ff9f6b',
};

/** Colour of each status (chips use the same hues, see combat.css). */
/** Request #101: pace of the replayed turn (ms). */
const COMBAT_PACE = { maxBatchMs: 2400, minStepMs: 260 } as const;

const STATUS_COLORS: Record<StatusId, number> = {
  bleed: 0xd8334a,
  burn: 0xff8a2a,
  mark: 0xe8c45a,
  weaken: 0x9b7bff,
  stun: 0xd6dbe4,
  strength: 0xff6b4a,
  thorns: 0x8fd16a,
  intangible: 0xbfe8ff,
  ritual: 0xd06bff,
  fuse: 0xff5d5d,
  regen: 0x6fe0a2,
  chill: 0x8fd8ff,
  blind: 0x9aa3b2,
  impale: 0xe0a36b,
  taunt: 0xe47a62,
  // request #97 (C4)
  poison: 0x9be15d,
  vulnerable: 0xff9fb2,
  frozen: 0xa6e3ff,
  shock: 0xffe066,
  guard: 0x8fb0f5,
  counter: 0xf0c674,
  stun_immune: 0xd6dbe4,
  pinned: 0xc49a6c,
  rage: 0xff5d3a,
  last_stand: 0xffd66b,
  opportunist: 0x7fe0c0,
  // request #184
  staggered: 0xe0b45a,
  silenced: 0xa0a6c8,
  challenged: 0xe46a4a,
  ward: 0x9fc3ff,
  lifeline: 0xff8fb0,
  prism: 0xd7b8ff,
  mirror: 0xcfe8ff,
  coordinated: 0xf2d27a,
  empowered: 0xff7a4a,
  haste: 0x8ff0d0,
  slowed: 0x8a93a8,
  braced: 0xb8c2d0,
};

/** Request #76: from which upgrade weapons glow, and their colour by band. */
const UPGRADE_GLOW = { from: 3 } as const;
function upgradeColor(level: number): number {
  if (level >= 9) return 0xff5a3c; // +9 … +10: blood-fire
  if (level >= 6) return 0x9fd4ff; // +6 … +8: cold steel-blue
  return 0xf0c06a; // +3 … +5: warm gold
}

const FONT = '"Alegreya SC", "Alegreya", Georgia, serif';

const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Small deterministic RNG so a room's backdrop looks the same on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

interface Tween {
  t: number;
  dur: number;
  fn: (p: number) => void;
  done?: () => void;
}

interface Particle {
  s: Sprite;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  fade: number;
  shrink: boolean;
}

/* ------------------------------------------------------------------------ */

class UnitView {
  readonly root = new Container();
  readonly ring = new Graphics();
  readonly shadow = new Graphics();
  /** Moves for lunges and knock-back. */
  readonly body = new Container();
  /** The scaled artwork; rotates when the unit falls. */
  readonly figure = new Container();
  readonly plate = new Container();
  readonly marker = new Graphics();
  private readonly nameText: Text;
  private readonly hpText: Text;
  private readonly bars = new Graphics();

  private base?: Sprite;
  private weapon?: Sprite;
  private offhand?: Sprite;
  private head?: Sprite;
  private whole?: Sprite;
  private headTex?: Texture;
  private blinkTex?: Texture;
  /** Request #76: upgraded weapons (+3 … +10) glow and give off sparks. */
  private readonly sparks = new Container();
  private readonly sparkList: Array<{
    s: Sprite;
    vx: number;
    vy: number;
    life: number;
    age: number;
  }> = [];
  private sparkDebt = 0;
  private weaponGlow?: Sprite;
  private tip: { x: number; y: number } | null = null;
  private upgrade = 0;

  view: CombatantView;
  /** Displayed HP/downed (follows the animation, then the server). */
  shownHp: number;
  shownDowned: boolean;
  private barHp: number;
  private barMana: number;
  private lastHpLabel = '';

  homeX = 0;
  homeY = 0;
  scale = 1;
  plateScale = 1;
  /** Narrow screens: names would overlap; the HUD's unit card shows them. */
  showName = true;
  x = 0;
  y = 0;
  placed = false;
  offX = 0;
  offY = 0;
  fall = 0;
  flash = 0;
  spawn = 1;
  alpha = 1;
  /** Request #93: 1 = not part of the action being played (darkened). */
  dim = 0;
  private dimShown = 0;
  hover = 0;
  active = false;
  targetable = false;
  hovered = false;
  removing = false;

  private readonly phase = Math.random() * Math.PI * 2;
  private blinkAt = 1500 + Math.random() * 3000;
  private blinkUntil = 0;
  private readonly greyFilter = new ColorMatrixFilter();
  private readonly flashFilter = new ColorMatrixFilter();
  private filterKey = '';

  constructor(view: CombatantView) {
    this.view = view;
    this.shownHp = view.hp;
    this.shownDowned = view.downed;
    this.fall = view.downed ? 1 : 0;
    this.barHp = view.maxHp > 0 ? view.hp / view.maxHp : 0;
    this.barMana = view.maxMana > 0 ? view.mana / view.maxMana : 0;
    this.greyFilter.desaturate();
    this.greyFilter.brightness(0.6, true);

    this.nameText = new Text({
      text: view.name,
      style: {
        fontFamily: FONT,
        fontSize: 12,
        fontWeight: '700',
        fill: COLORS.text,
        stroke: { color: 0x000000, width: 3, join: 'round' },
      },
      resolution: 3,
    });
    this.nameText.anchor.set(0.5, 1);
    this.hpText = new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: 8,
        fontWeight: '700',
        fill: 0xffffff,
        stroke: { color: 0x000000, width: 2, join: 'round' },
      },
      resolution: 4,
    });
    this.hpText.anchor.set(0.5, 0.5);

    this.plate.addChild(this.bars, this.hpText, this.nameText, this.marker);
    this.body.addChild(this.figure);
    this.root.addChild(this.shadow, this.ring, this.body, this.plate);
    void this.loadArt();
  }

  get isBoss() {
    return this.view.isBoss;
  }
  get artHeight() {
    return (this.isBoss ? BOSS_HEIGHT : UNIT_HEIGHT) * this.scale;
  }
  /** +1 if the unit faces right (party), −1 if it faces left (enemies). */
  get dir() {
    return this.view.side === 'party' ? 1 : -1;
  }
  /** Chest point in scene coordinates (projectile target, effects). */
  chest() {
    return { x: this.x + this.offX, y: this.y - this.artHeight * 0.5 };
  }
  hand() {
    return {
      x: this.x + this.offX + this.dir * this.artHeight * 0.28,
      y: this.y - this.artHeight * 0.38,
    };
  }

  private async loadArt() {
    const k = 1 / TEX_SCALE;
    try {
      if (this.view.kind === 'player') {
        // Request #76: the weapons the player holds (older runs: guessed from abilities).
        const look = this.view.look;
        const art = look
          ? { weapon: look.weapon as WeaponArt, offhand: look.offhand as OffhandArt }
          : artFromAbilities(this.view.abilityIds);
        const tex: CharacterTextures = await characterTextures(this.view.appearance, art);
        this.upgrade = look?.upgrade ?? 0;
        this.tip = weaponTip(art.weapon);
        if (this.root.destroyed) return;
        // Request #72: layers of the articulated base hero, each turning at its joint.
        const at = (sp: Sprite, p: { x: number; y: number }) => {
          sp.anchor.set(p.x / 120, p.y / 160);
          sp.position.set(p.x - 60, p.y - 150);
        };
        this.base = new Sprite(tex.base);
        this.base.anchor.set(0.5, 150 / 160);
        this.weapon = new Sprite(tex.weapon);
        at(this.weapon, RIG.frontShoulder);
        this.offhand = new Sprite(tex.offhand);
        at(this.offhand, RIG.backShoulder);
        this.head = new Sprite(tex.head);
        at(this.head, RIG.neck);
        this.headTex = tex.head;
        this.blinkTex = tex.headBlink;
        for (const s of [this.base, this.weapon, this.offhand, this.head]) s.scale.set(k);
        // The back arm stands behind the body.
        this.figure.addChild(this.offhand, this.base, this.weapon, this.head);
        if (this.upgrade >= UPGRADE_GLOW.from && this.tip) {
          this.weaponGlow = new Sprite(glowTexture());
          this.weaponGlow.anchor.set(0.5);
          this.weaponGlow.blendMode = 'add';
          this.weaponGlow.tint = upgradeColor(this.upgrade);
          this.figure.addChild(this.weaponGlow, this.sparks);
        }
      } else {
        const tex = await enemyTexture(this.view.enemyDefId);
        if (this.root.destroyed) return;
        this.whole = new Sprite(tex);
        this.whole.anchor.set(0.5, 150 / 160);
        this.whole.scale.set(k);
        this.figure.addChild(this.whole);
      }
    } catch (err) {
      console.warn('Could not load unit art', err);
    }
  }

  /** Per-frame drawing. `t` is scene time in ms. */
  render(t: number, dt: number, reduced: boolean) {
    if (!this.placed) {
      this.x = this.homeX;
      this.y = this.homeY;
      this.placed = true;
    }
    // Ease towards the home position (slot changes, resizes).
    const follow = 1 - Math.exp(-dt / 90);
    this.x = lerp(this.x, this.homeX, follow);
    this.y = lerp(this.y, this.homeY, follow);
    this.root.position.set(this.x, this.y);
    this.root.zIndex = Math.round(this.homeY * 10) + (this.isBoss ? 1 : 0);
    // Players who left a group run stay on the field, faded.
    this.root.alpha = this.alpha * (this.view.left ? 0.45 : 1);
    // Request #93: units outside the current action step back into the dark.
    this.dimShown = lerp(this.dimShown, this.dim, 1 - Math.exp(-dt / 110));
    const v = Math.round(255 * (1 - 0.62 * this.dimShown));
    this.root.tint = (v << 16) | (v << 8) | v;

    const hoverTarget = this.hovered && this.targetable ? 1 : 0;
    this.hover = lerp(this.hover, hoverTarget, 1 - Math.exp(-dt / 70));

    // Figure: scale, idle breathing, fall.
    const s = (this.artHeight / 160) * (1 + 0.05 * this.hover) * (0.6 + 0.4 * this.spawn);
    this.figure.scale.set(s);
    this.body.position.set(this.offX, this.offY);
    this.figure.rotation = -this.dir * 1.36 * easeInOut(this.fall);
    this.figure.x = -this.dir * 26 * this.scale * easeInOut(this.fall);
    this.figure.y = -6 * this.scale * easeInOut(this.fall);

    const idle = reduced || this.fall > 0 ? 0 : 1;
    const w = (t / 2600) * Math.PI * 2 + this.phase;
    const breathe = Math.sin(w) * idle;
    if (this.base) {
      this.base.scale.set(1 / TEX_SCALE, (1 / TEX_SCALE) * (1 + 0.022 * breathe));
      // Shoulders and head ride the breathing chest; arms sway at the shoulder.
      const lift = 2.2 * breathe;
      this.head!.y = RIG.neck.y - 150 - lift;
      this.head!.rotation = (-1.5 * Math.PI * breathe) / 180;
      this.weapon!.rotation = (2.5 * Math.PI * breathe) / 180;
      this.weapon!.y = RIG.frontShoulder.y - 150 - lift * 0.8;
      this.offhand!.rotation = (-2.5 * Math.PI * breathe) / 180;
      this.offhand!.y = RIG.backShoulder.y - 150 - lift * 0.8;
      this.renderSparks(t, dt, reduced);
      // Blink.
      if (!reduced && this.headTex && this.blinkTex) {
        if (t >= this.blinkAt) {
          this.blinkUntil = t + 120;
          this.blinkAt = t + 2800 + Math.random() * 3200;
        }
        this.head!.texture = t < this.blinkUntil && this.fall === 0 ? this.blinkTex : this.headTex;
      }
    } else if (this.whole) {
      const we = (t / 2100) * Math.PI * 2 + this.phase;
      this.whole.y = -1.8 * Math.sin(we) * idle;
      this.whole.scale.set(1 / TEX_SCALE, (1 / TEX_SCALE) * (1 + 0.02 * Math.sin(we * 2) * idle));
    }

    // Filters: grey when down, white flash when hit.
    this.flash = Math.max(0, this.flash - dt / 160);
    const key = `${this.fall > 0.5 ? 'g' : ''}${this.flash > 0 ? 'f' : ''}`;
    if (key !== this.filterKey) {
      this.filterKey = key;
      const f = [];
      if (key.includes('g')) f.push(this.greyFilter);
      if (key.includes('f')) f.push(this.flashFilter);
      this.figure.filters = f.length ? f : null;
    }
    if (this.flash > 0) this.flashFilter.brightness(1 + 1.6 * this.flash, false);

    // Ground shadow + turn/target ring.
    const rx = this.artHeight * 0.3;
    this.shadow
      .clear()
      .ellipse(this.offX * 0.6, 0, rx, rx * 0.22)
      .fill({ color: 0x000000, alpha: 0.45 });
    this.ring.clear();
    const pulse = 0.5 + 0.5 * Math.sin(t / 220);
    if (this.active && !this.shownDowned) {
      this.ring
        .ellipse(this.offX * 0.6, 0, rx * 1.15, rx * 0.3)
        .fill({ color: COLORS.accent, alpha: 0.18 + 0.12 * pulse })
        .stroke({ width: 2, color: COLORS.accentStrong, alpha: 0.75 + 0.25 * pulse });
    }
    if (this.targetable) {
      this.ring.ellipse(this.offX * 0.6, 0, rx * 1.05, rx * 0.27).stroke({
        width: 2 + this.hover,
        color: 0xf0c06a,
        alpha: 0.45 + 0.35 * pulse + 0.2 * this.hover,
      });
    }

    this.renderPlate(t, dt);
  }

  /**
   * Request #76: weapons from +3 glow along the blade and give off sparks;
   * the higher the upgrade, the more sparks and the brighter (colour by band).
   */
  private renderSparks(t: number, dt: number, reduced: boolean) {
    if (!this.weaponGlow || !this.tip || !this.weapon) return;
    // The weapon turns with the front arm at the shoulder: follow it.
    const sh = RIG.frontShoulder;
    const rot = this.weapon.rotation;
    const lift = this.weapon.y - (sh.y - 150);
    const place = (p: { x: number; y: number }) => {
      const dx = p.x - sh.x;
      const dy = p.y - sh.y;
      return {
        x: sh.x - 60 + dx * Math.cos(rot) - dy * Math.sin(rot),
        y: sh.y - 150 + lift + dx * Math.sin(rot) + dy * Math.cos(rot),
      };
    };
    const hand = place(RIG.hand);
    const tip = place(this.tip);
    const level = Math.min(10, this.upgrade);
    const k = (level - UPGRADE_GLOW.from + 1) / (10 - UPGRADE_GLOW.from + 1); // 0..1
    const visible = this.fall === 0 && !this.shownDowned;
    // Glow: a soft light stretched along the weapon, breathing.
    const mid = { x: (hand.x + tip.x) / 2, y: (hand.y + tip.y) / 2 };
    const len = Math.hypot(tip.x - hand.x, tip.y - hand.y);
    this.weaponGlow.position.set(mid.x, mid.y);
    this.weaponGlow.rotation = Math.atan2(tip.y - hand.y, tip.x - hand.x);
    this.weaponGlow.scale.set((len * 1.5) / 128, (10 + 10 * k) / 128);
    this.weaponGlow.alpha = visible ? (0.4 + 0.4 * k) * (0.8 + 0.2 * Math.sin(t / 260)) : 0;
    if (reduced || !visible) return;
    // Sparks: from about 3 a second at +3 up to about 22 at +10.
    this.sparkDebt += (dt / 1000) * (3 + 19 * k);
    while (this.sparkDebt >= 1) {
      this.sparkDebt -= 1;
      const f = Math.random();
      const s = new Sprite(glowTexture());
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.tint = Math.random() < 0.25 ? 0xffffff : upgradeColor(level);
      s.position.set(hand.x + (tip.x - hand.x) * f, hand.y + (tip.y - hand.y) * f);
      s.scale.set((1.2 + Math.random() * (1.5 + 2 * k)) / 128);
      this.sparks.addChild(s);
      this.sparkList.push({
        s,
        vx: (Math.random() - 0.5) * 8,
        vy: -6 - Math.random() * (10 + 14 * k),
        life: 500 + Math.random() * 700,
        age: 0,
      });
    }
    for (let i = this.sparkList.length - 1; i >= 0; i--) {
      const p = this.sparkList[i]!;
      p.age += dt;
      const life = p.age / p.life;
      if (life >= 1) {
        p.s.destroy();
        this.sparkList.splice(i, 1);
        continue;
      }
      p.s.x += (p.vx * dt) / 1000;
      p.s.y += (p.vy * dt) / 1000;
      p.s.alpha = Math.sin(Math.PI * life);
    }
  }

  private renderPlate(t: number, dt: number) {
    const v = this.view;
    const ps = this.plateScale;
    this.plate.scale.set(ps);
    // Keep names readable when the plate shrinks on small screens.
    this.nameText.scale.set(Math.max(1, 0.85 / ps));
    this.plate.position.set(0, -this.artHeight * (1 - 0.06 * easeInOut(this.fall)) - 2);
    this.plate.alpha = this.shownDowned ? 0.55 : 1;

    const hpTarget = v.maxHp > 0 ? this.shownHp / v.maxHp : 0;
    const manaTarget = v.maxMana > 0 ? v.mana / v.maxMana : 0;
    const k = 1 - Math.exp(-dt / 140);
    this.barHp = lerp(this.barHp, hpTarget, k);
    this.barMana = lerp(this.barMana, manaTarget, k);

    const W = 84;
    const g = this.bars.clear();
    let y = 0;
    if (v.kind === 'player') {
      // Focus pips (diamonds).
      y -= 8;
      const n = COMBAT_RULES.focusMax;
      const gap = 9;
      const start = -((n - 1) * gap) / 2;
      for (let i = 0; i < n; i++) {
        const cx = start + i * gap;
        const cy = y + 3.5;
        const on = i < v.focus;
        g.rect(cx - 3, cy - 3, 6, 6)
          .fill({ color: on ? COLORS.accentStrong : 0x000000, alpha: on ? 1 : 0.6 })
          .stroke({ width: 1, color: on ? 0x3a2408 : 0xe2d6bb, alpha: on ? 1 : 0.3 });
      }
      if (v.maxMana > 0) {
        y -= 7;
        g.rect(-W / 2 - 1, y - 1, W + 2, 6).fill({ color: 0x000000, alpha: 0.85 });
        g.rect(-W / 2, y, Math.max(0, W * clamp01(this.barMana)), 4).fill(COLORS.mana);
      }
    }
    y -= 10;
    // Darkest Dungeon-like bars: hard edges, an ink frame, a thin highlight.
    g.rect(-W / 2 - 1.5, y - 1.5, W + 3, 10).fill({ color: 0x000000, alpha: 0.9 });
    g.rect(-W / 2, y, W, 7).fill({ color: 0x2a0a07, alpha: 0.9 });
    g.rect(-W / 2, y, Math.max(0, W * clamp01(this.barHp)), 7).fill(COLORS.hp);
    g.rect(-W / 2, y, Math.max(0, W * clamp01(this.barHp)), 2).fill({
      color: 0xff9f80,
      alpha: 0.25,
    });
    const label = `${Math.round(this.shownHp)}/${v.maxHp}`;
    if (label !== this.lastHpLabel) {
      this.hpText.text = label;
      this.lastHpLabel = label;
    }
    this.hpText.position.set(0, y + 4);
    this.nameText.position.set(0, y - 2);
    this.nameText.visible = this.showName;
    const name = v.left ? `${v.name} (left)` : v.name;
    if (this.nameText.text !== name) this.nameText.text = name;

    // Bouncing chevron over valid targets.
    this.marker.clear();
    if (this.targetable) {
      const my = y - 22 - 4 * Math.abs(Math.sin(t / 260)) - 3 * this.hover;
      this.marker
        .poly([-7, my - 7, 7, my - 7, 0, my + 2])
        .fill({ color: 0xf0c06a, alpha: 0.85 + 0.15 * this.hover })
        .stroke({ width: 1.5, color: 0x5a4210 });
    }
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

/* ------------------------------------------------------------------------ */

class Backdrop {
  readonly root = new Container();
  private readonly sky = new Sprite();
  private readonly ground = new Sprite();
  private readonly far = new Graphics();
  private readonly near = new Graphics();
  private readonly floorLines = new Graphics();
  private readonly floorGlow = new Sprite(glowTexture());
  private readonly riftGlow = new Sprite(glowTexture());
  private readonly rift = new Container();
  private readonly rings: Graphics[] = [];
  private readonly core = new Graphics();
  private readonly motes: Array<{ s: Sprite; vy: number; sway: number; ph: number }> = [];
  private readonly moteLayer = new Container();
  private readonly vignette = new Sprite(vignetteTexture());
  private layout: CombatLayout | null = null;
  private boss: boolean | null = null;

  constructor() {
    this.floorGlow.anchor.set(0.5);
    this.floorGlow.blendMode = 'add';
    this.riftGlow.anchor.set(0.5);
    this.riftGlow.blendMode = 'add';
    for (let i = 0; i < 3; i++) {
      const g = new Graphics();
      g.blendMode = 'add';
      this.rings.push(g);
      this.rift.addChild(g);
    }
    this.core.blendMode = 'add';
    this.rift.addChild(this.core);
    for (let i = 0; i < 24; i++) {
      const s = new Sprite(glowTexture());
      s.anchor.set(0.5);
      s.blendMode = 'add';
      this.motes.push({
        s,
        vy: 8 + Math.random() * 18,
        sway: 6 + Math.random() * 14,
        ph: Math.random() * 10,
      });
      this.moteLayer.addChild(s);
    }
    this.root.addChild(
      this.sky,
      this.far,
      this.near,
      this.ground,
      this.floorLines,
      this.floorGlow,
      this.riftGlow,
      this.rift,
      this.moteLayer,
      this.vignette,
    );
  }

  setup(layout: CombatLayout, boss: boolean, seed: number) {
    if (this.layout === layout && this.boss === boss) return;
    const resized = this.layout?.width !== layout.width || this.layout?.height !== layout.height;
    this.layout = layout;
    this.boss = boss;
    const { width: w, height: h, horizon } = layout;

    // Request #69: a Darkest Dungeon-like corridor — a stone wall with arches,
    // two torches, flagstones; boss rooms are lit red by a crack in the wall.
    this.sky.texture = verticalGradient(
      boss ? 'wall-boss' : 'wall',
      boss
        ? [
            [0, '#070404'],
            [0.55, '#1e0d0a'],
            [1, '#2e130d'],
          ]
        : [
            [0, '#060504'],
            [0.55, '#17120e'],
            [1, '#241c15'],
          ],
    );
    this.sky.position.set(0, 0);
    this.sky.width = w;
    this.sky.height = horizon + 2;

    this.ground.texture = verticalGradient(boss ? 'floor-boss' : 'floor', [
      [0, boss ? '#1c0f0b' : '#1a1510'],
      [1, '#040303'],
    ]);
    this.ground.position.set(0, horizon);
    this.ground.width = w;
    this.ground.height = h - horizon;

    // Arches along the wall: pillars and dark openings (seeded jitter).
    const rnd = seeded(seed);
    const far = this.far.clear();
    const bays = Math.max(3, Math.round(w / Math.max(220, h * 0.55)));
    const bayW = w / bays;
    const top = horizon * 0.18;
    for (let i = 0; i < bays; i++) {
      const x0 = i * bayW;
      const pw = bayW * 0.16;
      const ax = x0 + pw;
      const aw = bayW - pw;
      const archTop = top + horizon * (0.08 + 0.05 * rnd());
      far
        .moveTo(ax, horizon)
        .lineTo(ax, archTop + aw / 2)
        .arc(ax + aw / 2, archTop + aw / 2, aw / 2, Math.PI, 0)
        .lineTo(ax + aw, horizon)
        .closePath()
        .fill({ color: 0x000000, alpha: 0.55 });
      // stone courses on the pillar
      for (let y = top; y < horizon; y += h * 0.045) {
        far.moveTo(x0, y).lineTo(x0 + pw, y);
      }
    }
    far.stroke({ width: 1, color: 0xe2d6bb, alpha: 0.04 });

    // Skirting where wall meets floor.
    this.near
      .clear()
      .rect(0, horizon - h * 0.025, w, h * 0.03)
      .fill(boss ? 0x1a0c09 : 0x15110d)
      .rect(0, horizon - h * 0.025, w, 1)
      .fill({ color: 0xe2d6bb, alpha: 0.06 });

    // Flagstones in perspective.
    const fl = this.floorLines.clear();
    for (let i = 1; i <= 6; i++) {
      const y = horizon + (h - horizon) * (i / 7) ** 1.5;
      fl.moveTo(0, y).lineTo(w, y);
    }
    for (let i = -9; i <= 9; i++) {
      fl.moveTo(layout.riftX + i * w * 0.055, horizon).lineTo(layout.riftX + i * w * 0.2, h);
    }
    fl.stroke({ width: 1, color: 0xe2d6bb, alpha: 0.045 });

    const warm = boss ? 0xc8331f : 0xd0912f;
    this.riftGlow.tint = warm;
    this.riftGlow.position.set(layout.riftX, horizon * 0.55);
    this.riftGlow.scale.set((w * 0.9) / 128, (h * 0.9) / 128);
    this.floorGlow.tint = warm;
    this.floorGlow.position.set(layout.riftX, h * 0.82);
    this.floorGlow.scale.set((w * 0.85) / 128, (h * 0.3) / 128);
    this.rift.position.set(0, 0);

    // Two wall torches between the sides, and (boss) a burning crack.
    // High on the wall, between the sides: never behind a head or a name.
    const tx = [layout.riftX - w * 0.045, layout.riftX + w * 0.045];
    const ty = horizon * 0.26;
    const ts = Math.max(0.5, layout.base * 0.8);
    this.rings.forEach((g, i) => {
      g.clear();
      if (i < 2) {
        const x = tx[i]!;
        g.blendMode = 'normal';
        g.rect(x - 2.5 * ts, ty, 5 * ts, 22 * ts)
          .fill(0x0b0806)
          .poly([x - 8 * ts, ty, x + 8 * ts, ty, x + 4 * ts, ty + 8 * ts, x - 4 * ts, ty + 8 * ts])
          .fill(0x2a2018)
          .stroke({ width: 1, color: 0x000000 });
        g.poly([x - 6 * ts, ty, x, ty - 22 * ts, x + 6 * ts, ty])
          .fill({ color: 0xf0a040, alpha: 0.95 })
          .poly([x - 3 * ts, ty, x, ty - 12 * ts, x + 3 * ts, ty])
          .fill({ color: 0xfff0c0, alpha: 0.95 });
        g.pivot.set(x, ty);
        g.position.set(x, ty);
      } else if (boss) {
        const x = layout.riftX;
        const y0 = horizon * 0.15;
        g.blendMode = 'add';
        g.moveTo(x, y0)
          .lineTo(x - 10 * ts, y0 + horizon * 0.2)
          .lineTo(x + 6 * ts, y0 + horizon * 0.35)
          .lineTo(x - 4 * ts, y0 + horizon * 0.55)
          .lineTo(x + 3 * ts, horizon)
          .stroke({ width: 3 * ts, color: 0xc8331f, alpha: 0.9 });
        g.pivot.set(0, 0);
        g.position.set(0, 0);
      }
    });
    this.core.clear();
    for (const x of tx) {
      this.core.circle(x, ty - 8 * ts, 26 * ts).fill({ color: 0xd0912f, alpha: 0.12 });
    }

    for (const m of this.motes) {
      if (resized || m.s.x === 0) {
        m.s.position.set(
          layout.riftX + (Math.random() - 0.5) * w * 0.5,
          horizon * 0.3 + Math.random() * (h - horizon * 0.3),
        );
      }
      m.s.tint = boss ? 0xc8331f : Math.random() < 0.6 ? 0xd0912f : 0xf0c06a;
      const sc = 0.015 + Math.random() * 0.03;
      m.s.scale.set(sc);
      m.s.alpha = 0.2 + Math.random() * 0.45;
    }

    this.vignette.width = w;
    this.vignette.height = h;
  }

  animate(t: number, dt: number, reduced: boolean) {
    const l = this.layout;
    if (!l) return;
    // Torchlight flickers.
    const flick = 0.5 * Math.sin(t / 97) + 0.3 * Math.sin(t / 53 + 1.3) + 0.2 * Math.sin(t / 211);
    this.riftGlow.alpha = 0.2 + 0.03 * flick;
    this.floorGlow.alpha = 0.16 + 0.03 * flick;
    this.core.alpha = 0.8 + 0.2 * flick;
    if (!reduced) {
      this.rings.slice(0, 2).forEach((g, i) => {
        g.scale.set(1, 1 + 0.06 * Math.sin(t / (70 + i * 23) + i));
      });
      for (const m of this.motes) {
        m.s.y -= (m.vy * dt) / 1000;
        m.s.x += (Math.sin(t / 1000 + m.ph) * m.sway * dt) / 1000;
        if (m.s.y < l.height * 0.08) {
          m.s.y = l.height + 10;
          m.s.x = l.riftX + (Math.random() - 0.5) * l.width * 0.5;
        }
      }
    }
  }
}

/* ------------------------------------------------------------------------ */

export class CombatScene implements PixiScene {
  private readonly world = new Container();
  private readonly backdrop = new Backdrop();
  private readonly unitsLayer = new Container();
  private readonly slotMarks = new Graphics();
  private readonly fxLayer = new Container();
  private readonly units = new Map<string, UnitView>();
  private readonly tweens: Tween[] = [];
  private readonly timers: Array<{ at: number; fn: () => void }> = [];
  private readonly particles: Particle[] = [];
  private input: CombatSceneInput | null = null;
  private now = 0;
  private queueEnd = 0;
  private shake = 0;
  /*
   * Request #93 (Darkest Dungeon feel): every action is a close-up — the
   * camera moves in on who acts and who is hit, the rest of the field goes
   * dark, the action's name shows on top, impacts freeze time for a moment
   * (hit-stop) and a wound to a hero flashes the screen's edges red.
   */
  private cam = { zoom: 1, x: 0, y: 0 };
  private camTarget = { zoom: 1, x: 0, y: 0 };
  private focusToken = 0;
  private hitStop = 0;
  private readonly hurt = new Sprite(vignetteTexture(0.95));
  private hurtAlpha = 0;
  private banner: Text | null = null;
  /** Time per animation step; shrinks for long enemy turns (request #101). */
  private stepMs: number;
  private readonly baseStepMs: number;
  private destroyed = false;

  constructor(
    private readonly app: Application,
    _width: number,
    _height: number,
    private readonly opts: {
      reducedMotion: boolean;
      /** Called as each step starts, with the last log seq it shows. */
      onProgress?: (seq: number) => void;
      /** Called when everything queued by `play` has finished playing. */
      onIdle?: () => void;
    },
  ) {
    this.baseStepMs = opts.reducedMotion ? 420 : 650;
    this.stepMs = this.baseStepMs;
    this.unitsLayer.sortableChildren = true;
    this.slotMarks.zIndex = -1;
    this.unitsLayer.addChild(this.slotMarks);
    this.world.addChild(this.backdrop.root, this.unitsLayer, this.fxLayer);
    this.hurt.tint = 0xb3140c;
    this.hurt.alpha = 0;
    app.stage.addChild(this.world, this.hurt);
    app.stage.eventMode = 'none';
    app.ticker.add(this.tick);
  }

  private get busy() {
    return this.now < this.queueEnd;
  }

  resize(): void {
    // Layout comes from React with the new size (see update).
  }

  update(input: CombatSceneInput): void {
    if (this.destroyed) return;
    const first = this.input === null;
    this.input = input;
    const { combat, layout } = input;
    const seed = combat.combatants
      .filter((c) => c.side === 'enemies')
      .map((c) => c.id)
      .join('|')
      .split('')
      .reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    this.backdrop.setup(layout, input.boss, seed);

    const ids = new Set(combat.combatants.map((c) => c.id));
    for (const [id, u] of this.units) {
      if (ids.has(id) || u.removing) continue;
      u.removing = true;
      this.tween(
        320,
        (p) => (u.alpha = 1 - p),
        () => {
          u.destroy();
          this.units.delete(id);
        },
      );
    }
    const ps = plateScale(layout);
    for (const c of combat.combatants) {
      let u = this.units.get(c.id);
      if (!u || u.removing) {
        u = new UnitView(c);
        this.units.set(c.id, u);
        this.unitsLayer.addChild(u.root);
        if (!first) this.spawnIn(u);
      }
      u.view = c;
      const p = layout.place(c.side, c.slot);
      u.homeX = p.x;
      u.homeY = p.y;
      u.scale = p.scale;
      u.plateScale = ps;
      u.showName = layout.width >= 560;
      // Players still choosing their actions this round are highlighted.
      u.active =
        combat.phase === 'planning' &&
        c.side === 'party' &&
        !c.downed &&
        !c.stunned &&
        !combat.ready.includes(c.id);
      const swappable = c.side === 'party' && (input.swapSlots?.has(c.slot) ?? false);
      u.targetable = input.targetIds.has(c.id) || swappable;
      u.hovered = input.hoverIds.has(c.id);
    }
    if (!this.busy) this.syncShown();
    this.drawSlotMarks();
  }

  /**
   * Plays new log entries as animations (queued after anything still
   * playing). Returns how many ms (of animation time) until everything queued
   * has played, or 0 if there was nothing to play; `onIdle` fires at the end.
   */
  play(entries: ReadonlyArray<CombatLogEntry>): number {
    const steps = buildTimeline(entries);
    if (!steps.length) return 0;
    // Request #101: a long enemy turn (many attacks) plays faster, so it never
    // takes more than about COMBAT_PACE.maxBatchMs — 7–10 s felt like a freeze.
    this.stepMs = Math.max(
      COMBAT_PACE.minStepMs,
      Math.min(this.baseStepMs, COMBAT_PACE.maxBatchMs / steps.length),
    );
    const start = Math.max(this.now, this.queueEnd);
    steps.forEach((step, i) =>
      this.after(start - this.now + i * this.stepMs, () => this.runStep(step)),
    );
    this.queueEnd = start + steps.length * this.stepMs;
    this.after(this.queueEnd - this.now + 60, () => {
      if (this.busy) return; // more was queued meanwhile; its own callback will fire
      this.syncShown();
      this.opts.onIdle?.();
    });
    return this.queueEnd - this.now + 60;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.app.ticker?.remove(this.tick);
    for (const u of this.units.values()) u.destroy();
    this.units.clear();
  }

  /* -- internals ---------------------------------------------------------- */

  private syncShown() {
    for (const u of this.units.values()) {
      if (u.removing) continue;
      u.shownHp = u.view.hp;
      this.setDowned(u, u.view.downed);
    }
  }

  private setDowned(u: UnitView, downed: boolean) {
    if (u.shownDowned === downed) return;
    u.shownDowned = downed;
    const from = u.fall;
    const to = downed ? 1 : 0;
    this.tween(downed ? 520 : 420, (p) => (u.fall = lerp(from, to, easeOut(p))));
    if (downed) this.dust(u);
    else this.burst(u.chest().x, u.chest().y, 0xf0c06a, 14, 1);
  }

  private drawSlotMarks() {
    const g = this.slotMarks.clear();
    const input = this.input;
    if (!input?.swapSlots) return;
    const occupied = new Set(
      input.combat.combatants.filter((c) => c.side === 'party').map((c) => c.slot),
    );
    for (const slot of input.swapSlots) {
      if (occupied.has(slot)) continue;
      const p = input.layout.place('party', slot);
      const rx = UNIT_HEIGHT * p.scale * 0.32;
      g.ellipse(p.x, p.y, rx, rx * 0.28)
        .fill({ color: COLORS.accent, alpha: 0.12 })
        .stroke({ width: 2, color: COLORS.accent, alpha: 0.8 });
    }
  }

  private spawnIn(u: UnitView) {
    u.spawn = 0;
    u.alpha = 0;
    this.tween(450, (p) => {
      u.spawn = easeOut(p);
      u.alpha = p;
    });
    this.after(30, () => {
      const c = u.chest();
      this.burst(c.x, c.y, this.input?.boss ? 0xff6fbf : 0x9f8cff, 18, 1.2);
    });
  }

  private runStep(step: FxStep) {
    if (step.seq) this.opts.onProgress?.(step.seq);
    const actor = step.actorId ? this.units.get(step.actorId) : undefined;
    const targets = step.targetIds
      .map((id) => this.units.get(id))
      .filter((u): u is UnitView => !!u);
    const S = this.stepMs;
    const reduced = this.opts.reducedMotion;
    const impact = (delay: number) => this.after(delay, () => this.applyEvents(step.events, actor));

    if (!actor || step.kind === 'none' || step.kind === 'swap') {
      impact(step.kind === 'swap' ? S * 0.3 : 0);
      return;
    }
    this.focusOn(actor, targets, S);
    this.showBanner(step.abilityId, actor.view.side === 'party');

    if (step.kind === 'melee') {
      const tx = targets[0]?.x ?? actor.x + actor.dir * 120;
      const dist = Math.min(Math.abs(tx - actor.x) * 0.55, (this.input?.layout.width ?? 800) * 0.3);
      const reach = (reduced ? 18 : dist) * actor.dir;
      this.tween(
        S * 0.42,
        (p) => (actor.offX = reach * easeOut(p)),
        () => this.tween(S * 0.5, (p) => (actor.offX = reach * (1 - easeInOut(p)))),
      );
      this.after(S * 0.36, () => {
        for (const t of targets) this.slash(t, actor.dir);
      });
      impact(S * 0.42);
      return;
    }

    if (step.kind === 'heal' || step.kind === 'guard') {
      this.tween(S * 0.5, (p) => (actor.offY = -10 * Math.sin(p * Math.PI)));
      this.glowAt(
        actor.chest().x,
        actor.chest().y,
        step.kind === 'heal' ? 0x7ee2a8 : 0x6f9cff,
        0.9,
      );
      impact(S * 0.35);
      return;
    }

    // Ranged / magic: recoil, then a projectile to each target.
    const recoil = -8 * actor.dir;
    this.tween(S * 0.25, (p) => (actor.offX = recoil * Math.sin(p * Math.PI)));
    const flight = S * 0.32;
    this.after(S * 0.18, () => {
      const from = actor.hand();
      for (const t of targets)
        this.projectile(step.kind as 'ranged' | 'magic', actor, from, t.chest(), flight);
    });
    impact(S * 0.18 + flight);
  }

  private applyEvents(events: FxEvent[], actor: UnitView | undefined) {
    const stack = new Map<string, number>();
    for (const e of events) {
      const u = this.units.get(e.targetId);
      if (!u) continue;
      const n = stack.get(u.view.id) ?? 0;
      stack.set(u.view.id, n + 1);
      const c = u.chest();
      const fy = u.y - u.artHeight * 0.85 - n * 22;
      switch (e.t) {
        case 'damage': {
          const away = actor ? Math.sign(u.x - actor.x) || -u.dir : -u.dir;
          if (e.blocked > 0) {
            this.glowAt(c.x, c.y, 0x6f9cff, 0.7);
            this.float(u.x + 26 * u.dir, fy - 8, `${e.blocked} blocked`, COLORS.block, 14);
          }
          if (e.amount <= 0) {
            this.knock(u, away * 4);
            break;
          }
          u.shownHp = Math.max(0, u.shownHp - e.amount);
          u.flash = 1;
          // Request #93: freeze for a beat on impact; a wounded hero reddens the screen.
          // Request #101: a fast (long) turn also has shorter impact pauses.
          const pace = this.stepMs / this.baseStepMs;
          this.hitStop = Math.max(this.hitStop, (e.crit ? 120 : 65) * pace);
          if (u.view.side === 'party')
            this.hurtAlpha = Math.max(this.hurtAlpha, e.crit ? 0.85 : 0.55);
          this.knock(u, away * (e.crit ? 16 : 9));
          this.burst(c.x, c.y, e.crit ? 0xffd166 : 0xffb199, e.crit ? 22 : 11, e.crit ? 1.5 : 1);
          this.float(
            u.x,
            fy,
            `-${e.amount}`,
            e.crit ? COLORS.crit : COLORS.damage,
            e.crit ? 30 : 22,
          );
          // Request #99 (C3): a weakness or a resistance, said on the hit.
          // Request #120: reflected damage says where it came from.
          if (e.source)
            this.float(
              u.x + 30 * u.dir,
              fy - 14,
              e.source === 'thorns' ? 'Thorns' : 'Riposte',
              '#8fd16a',
              14,
            );
          if (e.hit === 'weak') this.float(u.x + 30 * u.dir, fy - 14, 'WEAK!', '#ff9b3d', 15);
          else if (e.hit === 'resist')
            this.float(u.x + 30 * u.dir, fy - 14, 'Resisted', '#9aa3b2', 13);
          if (e.crit) {
            this.float(u.x, fy - 26, 'CRITICAL', COLORS.crit, 13);
            this.shake = Math.max(this.shake, 9);
          } else this.shake = Math.max(this.shake, 3);
          break;
        }
        case 'block':
          this.glowAt(c.x, c.y, 0x6f9cff, 1.1);
          this.rise(c.x, u.y, 0x8fb0f5, 10);
          this.float(u.x, fy, `+${e.amount} Dodge`, COLORS.block, 16);
          break;
        case 'status': {
          // Request #97: the real name, with ▲ (buff, gold) or ▼ (debuff, red).
          const buff = statusPolarity(e.status) === 'buff';
          this.burst(c.x, c.y, STATUS_COLORS[e.status], 10, 0.8);
          this.float(
            u.x,
            fy,
            `${buff ? '▲' : '▼'} ${STATUS_NAMES[e.status]}`,
            buff ? COLORS.status : '#ff8f8f',
            16,
          );
          break;
        }
        case 'tick':
          u.shownHp = Math.max(0, u.shownHp - e.amount);
          u.flash = 0.7;
          this.rise(c.x, u.y, STATUS_COLORS[e.status], 12);
          this.float(u.x, fy, `-${e.amount}`, COLORS.tick, 20);
          break;
        case 'stunned':
          this.burst(u.x, u.y - u.artHeight * 0.95, 0xfff1a8, 12, 0.6);
          this.float(u.x, fy, 'Stunned', COLORS.status, 15);
          break;
        case 'heal':
          u.shownHp = Math.min(u.view.maxHp, u.shownHp + e.amount);
          this.rise(c.x, u.y, 0x7ee2a8, 16);
          this.float(u.x, fy, `+${e.amount}`, COLORS.heal, 22);
          break;
        case 'note':
          // Request #97: a rule kicked in (shatter, spread, riposte, guard…).
          this.float(u.x, fy - 10, e.text, COLORS.status, 14);
          break;
        case 'loot':
          // Request #97 (D140): a themed material drops.
          this.rise(c.x, u.y, 0xf0c06a, 10);
          this.float(u.x, fy - 20, `+ ${e.item}`, '#f0c06a', 15);
          break;
        case 'explode':
          // Request #44: a Volatile Mite's fuse ran out.
          this.burst(u.x, u.y - u.artHeight * 0.5, 0xff7a3d, 28, 1.2);
          this.float(u.x, fy, 'BOOM!', COLORS.status, 24);
          break;
        case 'downed':
          u.shownHp = 0;
          this.setDowned(u, true);
          break;
        case 'revived':
          u.shownHp = e.hp;
          this.setDowned(u, false);
          this.float(u.x, fy, `+${e.hp}`, COLORS.heal, 18);
          break;
      }
    }
  }

  /* -- effects ------------------------------------------------------------- */

  /** Close-up on an action: zoom between actor and targets, darken everyone else. */
  private focusOn(actor: UnitView, targets: UnitView[], dur: number) {
    const L = this.input?.layout;
    if (!L) return;
    const token = ++this.focusToken;
    const involved = new Set([actor, ...targets]);
    for (const u of this.units.values()) u.dim = involved.has(u) ? 0 : 1;
    if (!this.opts.reducedMotion) {
      const xs = [actor, ...targets].map((u) => u.x);
      const ys = [actor, ...targets].map((u) => u.y - u.artHeight * 0.45);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
      const spread = Math.max(...xs) - Math.min(...xs);
      const zoom = Math.max(1.06, Math.min(1.22, (L.width * 0.62) / Math.max(1, spread + 220)));
      this.camTarget = { zoom, x: cx, y: cy };
    }
    // Release a little after the step, unless another action took over.
    this.after(dur * 1.05, () => {
      if (token !== this.focusToken) return;
      for (const u of this.units.values()) u.dim = 0;
      this.camTarget = { zoom: 1, x: 0, y: 0 };
    });
  }

  /** The action's name, large on top (heroes in bone, enemies in blood). */
  private showBanner(abilityId: string | null, party: boolean) {
    const L = this.input?.layout;
    const name = abilityId ? getAbility(abilityId)?.name : undefined;
    if (!L || !name) return;
    this.banner?.destroy();
    const t = new Text({
      text: name,
      style: {
        fontFamily: FONT,
        fontSize: Math.round(Math.max(22, Math.min(40, L.width / 30))),
        fontWeight: '800',
        fill: party ? '#efe4cc' : '#ff8f73',
        stroke: { color: 0x000000, width: 6, join: 'round' },
        letterSpacing: 2,
      },
      resolution: 2,
    });
    t.anchor.set(0.5);
    t.position.set(L.width / 2, Math.max(40, L.height * 0.12));
    this.app.stage.addChild(t);
    this.banner = t;
    const reduced = this.opts.reducedMotion;
    this.tween(
      this.stepMs * 1.1,
      (p) => {
        // Request #97 (the freeze): the next action's banner may already have
        // destroyed this one; touching a destroyed Text throws.
        if (t.destroyed) return;
        t.alpha = p < 0.12 ? p / 0.12 : 1 - clamp01((p - 0.7) / 0.3);
        t.scale.set(reduced ? 1 : 0.9 + 0.1 * easeOut(clamp01(p / 0.2)));
      },
      () => {
        if (this.banner === t) this.banner = null;
        if (!t.destroyed) t.destroy();
      },
    );
  }

  private knock(u: UnitView, dx: number) {
    this.tween(this.stepMs * 0.4, (p) => {
      const k = Math.sin(p * Math.PI) * (1 - p * 0.3);
      u.offX = dx * k;
    });
  }

  private slash(target: UnitView, dir: number) {
    const c = target.chest();
    const r = target.artHeight * 0.32;
    const g = new Graphics();
    g.blendMode = 'add';
    g.position.set(c.x, c.y);
    g.rotation = dir > 0 ? -0.5 : 0.5 + Math.PI;
    this.fxLayer.addChild(g);
    this.tween(
      220,
      (p) => {
        const a0 = -1.1 + p * 1.6;
        g.clear()
          .arc(0, 0, r, a0, a0 + 1.4)
          .stroke({ width: 5 * (1 - p) + 1, color: 0xfff1cf, alpha: 1 - p * 0.8 });
      },
      () => g.destroy(),
    );
  }

  private projectile(
    kind: 'ranged' | 'magic',
    actor: UnitView,
    from: { x: number; y: number },
    to: { x: number; y: number },
    flight: number,
  ) {
    const party = actor.view.side === 'party';
    const color = kind === 'magic' ? (party ? 0x7fd3ff : 0xd08cff) : party ? 0xf0e2c0 : 0xc48cff;
    const node = new Container();
    const glow = new Sprite(glowTexture());
    glow.anchor.set(0.5);
    glow.blendMode = 'add';
    glow.tint = color;
    const shape = new Graphics();
    if (kind === 'magic') {
      glow.scale.set(0.42);
      shape.circle(0, 0, 5).fill(0xffffff);
    } else if (party) {
      glow.scale.set(0.18);
      shape
        .moveTo(-16, 0)
        .lineTo(8, 0)
        .stroke({ width: 2, color: 0x8a5a2e })
        .poly([8, -4, 15, 0, 8, 4])
        .fill(0xdfe6ee)
        .poly([-16, 0, -20, -4, -13, 0, -20, 4])
        .fill(0xe8e2d0);
    } else {
      glow.scale.set(0.26);
      shape.poly([-10, 0, 0, -4, 10, 0, 0, 4]).fill(0xe2d4ff);
    }
    node.addChild(glow, shape);
    this.fxLayer.addChild(node);
    const arc = kind === 'ranged' ? Math.min(60, Math.abs(to.x - from.x) * 0.12) : 10;
    let px = from.x;
    let py = from.y;
    this.tween(
      flight,
      (p) => {
        const x = lerp(from.x, to.x, p);
        const y = lerp(from.y, to.y, p) - Math.sin(p * Math.PI) * arc;
        node.rotation = Math.atan2(y - py, x - px);
        px = x;
        py = y;
        node.position.set(x, y);
        if (kind === 'magic' && Math.random() < 0.7) this.spark(x, y, color, 0.3, 0.6);
      },
      () => {
        node.destroy({ children: true });
        this.glowAt(to.x, to.y, color, kind === 'magic' ? 1 : 0.5);
      },
    );
  }

  private glowAt(x: number, y: number, color: number, size: number) {
    const s = new Sprite(glowTexture());
    s.anchor.set(0.5);
    s.blendMode = 'add';
    s.tint = color;
    s.position.set(x, y);
    this.fxLayer.addChild(s);
    this.tween(
      360,
      (p) => {
        s.scale.set(size * (0.4 + p * 0.9));
        s.alpha = 1 - p;
      },
      () => s.destroy(),
    );
  }

  private spark(x: number, y: number, color: number, speed: number, size: number) {
    const s = new Sprite(glowTexture());
    s.anchor.set(0.5);
    s.blendMode = 'add';
    s.tint = color;
    s.position.set(x, y);
    s.scale.set(0.05 * size + Math.random() * 0.05 * size);
    this.fxLayer.addChild(s);
    const a = Math.random() * Math.PI * 2;
    const v = (40 + Math.random() * 160) * speed;
    const life = 300 + Math.random() * 300;
    this.particles.push({
      s,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40 * speed,
      g: 260,
      life,
      max: life,
      fade: 1,
      shrink: true,
    });
  }

  private burst(x: number, y: number, color: number, count: number, power: number) {
    for (let i = 0; i < count; i++) this.spark(x, y, color, power, 1.2);
    this.glowAt(x, y, color, 0.6 * power);
  }

  private rise(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const s = new Sprite(glowTexture());
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.tint = color;
      s.scale.set(0.05 + Math.random() * 0.06);
      s.position.set(x + (Math.random() - 0.5) * 50, y - Math.random() * 40);
      this.fxLayer.addChild(s);
      const life = 700 + Math.random() * 500;
      this.particles.push({
        s,
        vx: (Math.random() - 0.5) * 20,
        vy: -50 - Math.random() * 60,
        g: 0,
        life,
        max: life,
        fade: 1,
        shrink: false,
      });
    }
  }

  private dust(u: UnitView) {
    for (let i = 0; i < 12; i++) {
      const s = new Sprite(glowTexture());
      s.anchor.set(0.5);
      s.tint = 0x8a8496;
      s.alpha = 0.5;
      s.scale.set(0.12 + Math.random() * 0.1);
      s.position.set(u.x - u.dir * (Math.random() * 50), u.y - 4);
      this.fxLayer.addChild(s);
      const life = 600 + Math.random() * 400;
      this.particles.push({
        s,
        vx: (Math.random() - 0.5) * 70,
        vy: -10 - Math.random() * 25,
        g: 0,
        life,
        max: life,
        fade: 0.5,
        shrink: false,
      });
    }
  }

  private float(x: number, y: number, text: string, color: string, size: number) {
    const t = new Text({
      text,
      style: {
        fontFamily: FONT,
        fontSize: size,
        fontWeight: '800',
        fill: color,
        stroke: { color: 0x000000, width: Math.max(3, size / 6), join: 'round' },
        letterSpacing: size < 15 ? 1.5 : 0,
      },
      resolution: 2,
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    t.zIndex = 10;
    this.fxLayer.addChild(t);
    const lift = this.opts.reducedMotion ? 10 : 42;
    this.tween(
      950,
      (p) => {
        t.y = y - lift * easeOut(p);
        t.alpha = p < 0.15 ? p / 0.15 : 1 - clamp01((p - 0.55) / 0.45);
        t.scale.set(p < 0.15 ? 0.7 + 2.6 * p : 1.09 - 0.09 * clamp01((p - 0.15) / 0.2));
      },
      () => t.destroy(),
    );
  }

  /* -- clock ---------------------------------------------------------------- */

  private tween(dur: number, fn: (p: number) => void, done?: () => void) {
    const tw: Tween = { t: 0, dur: Math.max(1, dur), fn, done };
    this.tweens.push(tw);
    fn(0);
  }

  private after(ms: number, fn: () => void) {
    this.timers.push({ at: this.now + Math.max(0, ms), fn });
  }

  /** Runs one animation callback; an error is reported once and skipped. */
  private safely(fn: () => void): boolean {
    try {
      fn();
      return true;
    } catch (e) {
      if (!this.reportedError) {
        this.reportedError = true;
        console.error('Combat animation error (skipped):', e);
      }
      return false;
    }
  }
  private reportedError = false;

  private readonly tick = (ticker: Ticker) => {
    if (this.destroyed) return;
    // Up to 100 ms per frame: slow devices still finish on time, a long pause does not skip ahead.
    const real = Math.min(ticker.deltaMS, 100);
    // Full frame rate only while something is playing; idle motion is fine at 30 fps.
    ticker.maxFPS = this.busy || this.tweens.length || this.particles.length ? 60 : 30;
    const reduced = this.opts.reducedMotion;
    // Request #93: hit-stop — the action freezes for a beat on impact.
    let dt = real;
    if (this.hitStop > 0 && !reduced) {
      this.hitStop -= real;
      dt = 0;
    } else this.hitStop = 0;
    this.now += dt;

    // Request #97 (the freeze): an error inside one animation must never stop
    // the clock — PixiJS stops its ticker for good when a tick throws, which
    // froze the battlefield in the middle of the enemies' turn.
    for (let i = 0; i < this.timers.length;) {
      const tm = this.timers[i]!;
      if (tm.at <= this.now) {
        this.timers.splice(i, 1);
        this.safely(tm.fn);
      } else i++;
    }
    for (let i = 0; i < this.tweens.length;) {
      const tw = this.tweens[i]!;
      tw.t += dt;
      const p = clamp01(tw.t / tw.dur);
      const failed = !this.safely(() => tw.fn(p));
      if (p >= 1 || failed) {
        this.tweens.splice(i, 1);
        if (tw.done) this.safely(tw.done);
      } else i++;
    }
    for (let i = 0; i < this.particles.length;) {
      const pt = this.particles[i]!;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.s.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      const s = dt / 1000;
      pt.vy += pt.g * s;
      pt.s.x += pt.vx * s;
      pt.s.y += pt.vy * s;
      const k = pt.life / pt.max;
      pt.s.alpha = k * pt.fade;
      if (pt.shrink) pt.s.scale.set(pt.s.scale.x * (0.985 + 0.015 * k));
      i++;
    }

    this.backdrop.animate(this.now, dt, reduced);
    for (const u of this.units.values()) u.render(this.now, dt, reduced);

    // Request #93: the close-up camera (eases in and out), kept inside the stage.
    const L = this.input?.layout;
    const k = 1 - Math.exp(-real / 140);
    this.cam.zoom = lerp(this.cam.zoom, this.camTarget.zoom, k);
    this.cam.x = lerp(this.cam.x, this.camTarget.zoom > 1 ? this.camTarget.x : this.cam.x, k);
    this.cam.y = lerp(this.cam.y, this.camTarget.zoom > 1 ? this.camTarget.y : this.cam.y, k);
    const z = this.cam.zoom;
    let px = 0;
    let py = 0;
    if (L && z > 1.001) {
      // Zoom about the focus point, then clamp so the edges never show.
      px = Math.min(0, Math.max(L.width - L.width * z, this.cam.x - this.cam.x * z));
      py = Math.min(0, Math.max(L.height - L.height * z, this.cam.y - this.cam.y * z));
    }
    this.world.scale.set(z);
    // Screen shake (impacts, crits).
    if (this.shake > 0.1 && !reduced) {
      this.world.position.set(
        px + (Math.random() - 0.5) * this.shake,
        py + (Math.random() - 0.5) * this.shake,
      );
      this.shake *= Math.exp(-real / 70);
    } else {
      this.shake = 0;
      this.world.position.set(px, py);
    }
    // A wounded hero: the screen's edges flash red.
    if (L) this.hurt.setSize(L.width, L.height);
    this.hurtAlpha *= Math.exp(-real / 260);
    this.hurt.alpha = reduced ? Math.min(0.35, this.hurtAlpha) : this.hurtAlpha;
  };
}
