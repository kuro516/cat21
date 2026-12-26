import Phaser from 'phaser';
import { getEndlessDepthTheme, type EndlessDepthTheme } from '../data/endless';

export interface SceneVisualState {
  mode: 'title' | 'hub' | 'battle';
  isEndless?: boolean;
  endlessFloor?: number;
  enemySpriteKey: string | null;
  enemyIsBoss: boolean;
  enemyEnraged: boolean;
  enemyCharging?: boolean;
  enemyThorns?: number;
  bossDefeating?: boolean;
  enemyDefeated?: boolean;
  playerReflect?: number;
  playerFortified?: boolean;
  playerStarlight?: number;
}

interface DustParticle {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
  baseColor: number;
}

interface MistRibbon {
  gfx: Phaser.GameObjects.Ellipse;
  speedX: number;
  baseYRatio: number;
  baseAlpha: number;
  phase: number;
  widthRatio: number;
  heightRatio: number;
}

interface SpecialAbyssParticle {
  gfx: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  rotSpeed: number;
  baseAlpha: number;
  phase: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
}

const NORMAL_PARTICLE_COUNT = 28;
const MAX_PARTICLE_POOL = 60;
const SPECIAL_PARTICLE_POOL = 24;

export class BattleCanvasScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private abyssWashRect?: Phaser.GameObjects.Rectangle;
  private abyssCoreGlow?: Phaser.GameObjects.Arc;
  private abyssCoreGlowInner?: Phaser.GameObjects.Arc;
  private abyssMistRibbons: MistRibbon[] = [];
  private abyssRuneOuter?: Phaser.GameObjects.Arc;
  private abyssRuneInner?: Phaser.GameObjects.Rectangle;
  private abyssRiftRing?: Phaser.GameObjects.Arc;
  private abyssShimmerBands: Phaser.GameObjects.Rectangle[] = [];
  private abyssVignetteTop?: Phaser.GameObjects.Rectangle;
  private abyssVignetteBottom?: Phaser.GameObjects.Rectangle;
  private specialAbyssParticles: SpecialAbyssParticle[] = [];
  private activeEndlessTheme: EndlessDepthTheme | null = null;
  private abyssLightningCooldown = 4.2;
  private heroSprite?: Phaser.GameObjects.Image;
  private heroShadow?: Phaser.GameObjects.Ellipse;
  private heroAura?: Phaser.GameObjects.Arc;
  private enemySprite?: Phaser.GameObjects.Image;
  private enemyShadow?: Phaser.GameObjects.Ellipse;
  private enemyAura?: Phaser.GameObjects.Arc;
  private enemyAuraInner?: Phaser.GameObjects.Arc;
  private dustParticles: DustParticle[] = [];
  private elapsed = 0;
  private bossDefeatAnimating = false;
  private defeatTimers: Phaser.Time.TimerEvent[] = [];
  private defeatObjects: Phaser.GameObjects.GameObject[] = [];
  private bossIntroTimers: Phaser.Time.TimerEvent[] = [];
  private bossIntroObjects: Phaser.GameObjects.GameObject[] = [];

  private heroBaseX = 0;
  private heroBaseY = 0;
  private heroBaseScale = 0.5;
  private enemyBaseX = 0;
  private enemyBaseY = 0;
  private enemyBaseScale = 0.5;

  private currentState: SceneVisualState = {
    mode: 'title',
    isEndless: false,
    endlessFloor: 0,
    enemySpriteKey: null,
    enemyIsBoss: false,
    enemyEnraged: false,
    bossDefeating: false,
    enemyDefeated: false,
  };

  private readyCallback?: () => void;

  constructor(onReady?: () => void) {
    super({ key: 'BattleCanvasScene' });
    this.readyCallback = onReady;
  }

  preload(): void {
    this.load.image('cave_bg', 'assets/backgrounds/cave_bg.png');
    this.load.image('abyss_bg', 'assets/backgrounds/abyss_bg.png');
    this.load.image('cat_hero', 'assets/sprites/cat_hero.png');
    this.load.image('enemy_slime', 'assets/sprites/enemy_slime.png');
    this.load.image('enemy_bat', 'assets/sprites/enemy_bat.png');
    this.load.image('enemy_golem', 'assets/sprites/enemy_golem.png');
    this.load.image('enemy_mage', 'assets/sprites/enemy_mage.png');
    this.load.image('enemy_dragon', 'assets/sprites/enemy_dragon.png');
    this.load.image('enemy_mimic', 'assets/sprites/enemy_mimic.png');
    this.load.image('enemy_spider', 'assets/sprites/enemy_spider.png');
    this.load.image('enemy_wraith', 'assets/sprites/enemy_wraith.png');
    this.load.image('enemy_reaper', 'assets/sprites/enemy_reaper.png');
    this.load.image('enemy_hound', 'assets/sprites/enemy_hound.png');
    this.load.image('enemy_berserker', 'assets/sprites/enemy_berserker.png');
    this.load.image('enemy_assassin', 'assets/sprites/enemy_assassin.png');
    this.load.image('enemy_mirror_angel', 'assets/sprites/enemy_mirror_angel.png');
    this.load.image('enemy_beetle', 'assets/sprites/enemy_beetle.png');
    this.load.image('enemy_titan', 'assets/sprites/enemy_titan.png');
    this.load.image('enemy_crystal_lizard', 'assets/sprites/enemy_crystal_lizard.png');
    this.load.image('enemy_mushroom', 'assets/sprites/enemy_mushroom.png');
    this.load.image('enemy_ash_moth', 'assets/sprites/enemy_ash_moth.png');
    this.load.image('enemy_void_owl', 'assets/sprites/enemy_void_owl.png');
    this.load.image('enemy_crimson_scorpion', 'assets/sprites/enemy_crimson_scorpion.png');
    this.load.image('enemy_blood_knight', 'assets/sprites/enemy_blood_knight.png');
    this.load.image('enemy_prism_mantis', 'assets/sprites/enemy_prism_mantis.png');
    this.load.image('enemy_mirage_fox', 'assets/sprites/enemy_mirage_fox.png');
    this.load.image('enemy_iron_turtle', 'assets/sprites/enemy_iron_turtle.png');
    this.load.image('enemy_aegis_sentinel', 'assets/sprites/enemy_aegis_sentinel.png');
    this.load.image('enemy_star_wisp', 'assets/sprites/enemy_star_wisp.png');
    this.load.image('enemy_astral_sentinel', 'assets/sprites/enemy_astral_sentinel.png');
    this.load.image('enemy_nebula_sphinx', 'assets/sprites/enemy_nebula_sphinx.png');
    this.load.image('enemy_star_sovereign', 'assets/sprites/enemy_star_sovereign.png');
    this.load.image('enemy_ash_collector', 'assets/sprites/enemy_ash_collector.png');
    this.load.image('enemy_blood_inquisitor', 'assets/sprites/enemy_blood_inquisitor.png');
  }

  create(): void {
    this.elapsed = 0;
    this.dustParticles = [];
    this.abyssMistRibbons = [];
    this.abyssShimmerBands = [];
    this.specialAbyssParticles = [];
    this.activeEndlessTheme = null;
    this.abyssLightningCooldown = 4.2;
    this.bossDefeatAnimating = false;
    this.defeatTimers = [];
    this.defeatObjects = [];
    this.bossIntroTimers = [];
    this.bossIntroObjects = [];

    this.bgImage = this.add.image(0, 0, 'cave_bg').setOrigin(0.5, 0.5).setDepth(0);

    const w = this.scale.width;
    const h = this.scale.height;

    // Dedicated Infinite Abyss atmospheric layers (hidden outside Infinite Abyss mode)
    this.abyssWashRect = this.add
      .rectangle(w * 0.5, h * 0.5, w, h, 0x0b1a3d, 0.18)
      .setDepth(1)
      .setVisible(false);

    this.abyssCoreGlow = this.add
      .circle(w * 0.5, h * 0.42, 220, 0x3b82f6, 0.14)
      .setDepth(1.2)
      .setVisible(false);
    this.abyssCoreGlowInner = this.add
      .circle(w * 0.5, h * 0.42, 118, 0x38bdf8, 0.12)
      .setDepth(1.25)
      .setVisible(false);

    // Slowly drifting subterranean mist ribbons
    const mistSpecs = [
      { yRatio: 0.54, wRatio: 0.65, hRatio: 0.14, speedX: 9, alpha: 0.16, phase: 0.4 },
      { yRatio: 0.46, wRatio: 0.52, hRatio: 0.12, speedX: -7, alpha: 0.14, phase: 2.1 },
      { yRatio: 0.62, wRatio: 0.78, hRatio: 0.16, speedX: 5.5, alpha: 0.18, phase: 4.0 },
    ];
    for (const spec of mistSpecs) {
      const gfx = this.add
        .ellipse(
          Phaser.Math.FloatBetween(w * 0.2, w * 0.8),
          h * spec.yRatio,
          w * spec.wRatio,
          h * spec.hRatio,
          0x1e3a8a,
          spec.alpha,
        )
        .setDepth(1.5)
        .setVisible(false);
      this.abyssMistRibbons.push({
        gfx,
        speedX: spec.speedX,
        baseYRatio: spec.yRatio,
        baseAlpha: spec.alpha,
        phase: spec.phase,
        widthRatio: spec.wRatio,
        heightRatio: spec.hRatio,
      });
    }

    // Subtle spatial shimmer distortion bands (active on deep floors 10+)
    for (let i = 0; i < 2; i++) {
      const band = this.add
        .rectangle(w * 0.5, h * (0.28 + i * 0.26), w, 18 + i * 10, 0xfb7185, 0.05)
        .setDepth(1.7)
        .setVisible(false);
      this.abyssShimmerBands.push(band);
    }

    // Subtle rotating ancient abyssal rune sigil & outer dimensional rift ring
    this.abyssRuneOuter = this.add
      .circle(w * 0.5, h * 0.4, 96, 0x000000, 0)
      .setStrokeStyle(2, 0x818cf8, 0.1)
      .setDepth(1.8)
      .setVisible(false);
    this.abyssRuneInner = this.add
      .rectangle(w * 0.5, h * 0.4, 112, 112, 0x000000, 0)
      .setStrokeStyle(1.5, 0x818cf8, 0.08)
      .setRotation(Math.PI / 4)
      .setDepth(1.85)
      .setVisible(false);
    this.abyssRiftRing = this.add
      .circle(w * 0.5, h * 0.4, 152, 0x000000, 0)
      .setStrokeStyle(2, 0xe879f9, 0.14)
      .setDepth(1.88)
      .setVisible(false);

    // Subtle dark edge framing bands in Infinite Abyss for crisp HUD & card legibility
    this.abyssVignetteTop = this.add
      .rectangle(w * 0.5, 0, w, Math.max(90, h * 0.16), 0x040712, 0.34)
      .setOrigin(0.5, 0)
      .setDepth(2.5)
      .setVisible(false);
    this.abyssVignetteBottom = this.add
      .rectangle(w * 0.5, h, w, Math.max(120, h * 0.26), 0x040712, 0.38)
      .setOrigin(0.5, 1)
      .setDepth(2.5)
      .setVisible(false);

    // Floating starlight / abyssal crystal dust particle pool
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      const isAmber = i % 4 === 0;
      const baseColor = isAmber ? 0xfbbf24 : 0x7dd3fc;
      const radius = Phaser.Math.FloatBetween(1.4, 3.6);
      const gfx = this.add
        .circle(
          Phaser.Math.FloatBetween(0, w),
          Phaser.Math.FloatBetween(0, h),
          radius,
          baseColor,
          0.6,
        )
        .setDepth(2)
        .setVisible(i < NORMAL_PARTICLE_COUNT);
      this.dustParticles.push({
        gfx,
        vx: Phaser.Math.FloatBetween(-8, 8),
        vy: Phaser.Math.FloatBetween(-18, -6),
        baseAlpha: Phaser.Math.FloatBetween(0.24, 0.74),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        baseColor,
      });
    }

    // Theme-specific deep-floor special particle pool (embers, crystal motes, void shards, warping stardust)
    for (let i = 0; i < SPECIAL_PARTICLE_POOL; i++) {
      const gfx = this.add
        .rectangle(
          Phaser.Math.FloatBetween(0, w),
          Phaser.Math.FloatBetween(0, h),
          5,
          10,
          0xc084fc,
          0.55,
        )
        .setDepth(2.2)
        .setVisible(false);
      this.specialAbyssParticles.push({
        gfx,
        vx: Phaser.Math.FloatBetween(-14, 14),
        vy: Phaser.Math.FloatBetween(-42, -16),
        rotSpeed: Phaser.Math.FloatBetween(-2.2, 2.2),
        baseAlpha: Phaser.Math.FloatBetween(0.32, 0.72),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        orbitAngle: Phaser.Math.FloatBetween(0, Math.PI * 2),
        orbitRadius: Phaser.Math.FloatBetween(90, 290),
        orbitSpeed: Phaser.Math.FloatBetween(0.28, 0.68) * (i % 2 === 0 ? 1 : -1),
      });
    }

    this.heroShadow = this.add.ellipse(0, 0, 120, 28, 0x050812, 0.55).setDepth(4);
    this.heroAura = this.add.circle(0, 0, 75, 0x38bdf8, 0.14).setDepth(4);
    this.heroSprite = this.add.image(0, 0, 'cat_hero').setOrigin(0.5, 0.92).setDepth(6);

    this.enemyShadow = this.add.ellipse(0, 0, 140, 32, 0x050812, 0.55).setDepth(4).setVisible(false);
    this.enemyAura = this.add.circle(0, 0, 102, 0xc084fc, 0.16).setDepth(4).setVisible(false);
    this.enemyAuraInner = this.add.circle(0, 0, 68, 0xf43f5e, 0.22).setDepth(5).setVisible(false);
    this.enemySprite = this.add
      .image(0, 0, 'enemy_slime')
      .setOrigin(0.5, 0.92)
      .setDepth(6)
      .setVisible(false);

    this.layoutScene(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.clearBossDefeatVfx();
      this.clearBossIntroVfx();
    });

    this.readyCallback?.();
  }

  public clearBossDefeatVfx(): void {
    this.bossDefeatAnimating = false;
    for (const t of this.defeatTimers) {
      t.remove(false);
    }
    this.defeatTimers = [];
    for (const obj of this.defeatObjects) {
      if (obj && obj.active) {
        obj.destroy();
      }
    }
    this.defeatObjects = [];
  }

  public clearBossIntroVfx(): void {
    for (const t of this.bossIntroTimers) {
      t.remove(false);
    }
    this.bossIntroTimers = [];
    for (const obj of this.bossIntroObjects) {
      if (obj && obj.active) {
        obj.destroy();
      }
    }
    this.bossIntroObjects = [];
    if (this.enemySprite && this.enemySprite.active && this.currentState.mode === 'battle') {
      this.enemySprite.setScale(this.enemyBaseScale);
      this.applyEnemyIdleTint();
    }
  }

  private applyBackgroundAndAtmosphere(next: SceneVisualState): void {
    if (!this.bgImage) return;

    const useAbyss = next.mode === 'battle' && Boolean(next.isEndless);
    const targetBgKey = useAbyss && this.textures.exists('abyss_bg') ? 'abyss_bg' : 'cave_bg';
    if (this.bgImage.texture.key !== targetBgKey) {
      this.bgImage.setTexture(targetBgKey);
    }

    if (useAbyss) {
      const theme = getEndlessDepthTheme(next.endlessFloor ?? 1);
      this.activeEndlessTheme = theme;
      this.bgImage.setTint(theme.bgTint).setTintMode(Phaser.TintModes.MULTIPLY);

      this.abyssWashRect?.setFillStyle(theme.washColor, theme.washAlpha).setVisible(true);
      this.abyssCoreGlow?.setFillStyle(theme.glowColor, theme.glowAlpha).setVisible(true);
      this.abyssCoreGlowInner
        ?.setFillStyle(theme.glowInnerColor, theme.glowAlpha * 0.85)
        .setVisible(true);
      this.abyssRuneOuter?.setStrokeStyle(2, theme.runeColor, theme.runeAlpha).setVisible(true);
      this.abyssRuneInner
        ?.setStrokeStyle(1.5, theme.runeColor, theme.runeAlpha * 0.85)
        .setVisible(true);
      if (this.abyssRiftRing) {
        const showRift = theme.depthLevel >= 2;
        this.abyssRiftRing
          .setStrokeStyle(theme.depthLevel >= 4 ? 3 : 2, theme.glowInnerColor, theme.runeAlpha * 1.05)
          .setVisible(showRift);
      }
      for (let i = 0; i < this.abyssShimmerBands.length; i++) {
        const band = this.abyssShimmerBands[i];
        const showBand = theme.depthLevel >= 2;
        band
          .setFillStyle(
            i % 2 === 0 ? theme.glowColor : theme.glowInnerColor,
            0.03 + theme.distortionIntensity * 0.04,
          )
          .setVisible(showBand);
      }
      this.abyssVignetteTop?.setVisible(true);
      this.abyssVignetteBottom?.setVisible(true);

      for (const m of this.abyssMistRibbons) {
        m.gfx.setFillStyle(theme.mistColor, theme.mistAlpha * (m.baseAlpha / 0.18)).setVisible(true);
      }
    } else {
      this.activeEndlessTheme = null;
      this.bgImage.clearTint();
      this.abyssWashRect?.setVisible(false);
      this.abyssCoreGlow?.setVisible(false);
      this.abyssCoreGlowInner?.setVisible(false);
      this.abyssRuneOuter?.setVisible(false);
      this.abyssRuneInner?.setVisible(false);
      this.abyssRiftRing?.setVisible(false);
      for (const band of this.abyssShimmerBands) {
        band.setVisible(false);
      }
      this.abyssVignetteTop?.setVisible(false);
      this.abyssVignetteBottom?.setVisible(false);
      for (const m of this.abyssMistRibbons) {
        m.gfx.setVisible(false);
      }
    }
  }

  private applyAmbientParticleStyle(next: SceneVisualState): void {
    const useAbyss = next.mode === 'battle' && Boolean(next.isEndless);
    const theme = useAbyss ? (this.activeEndlessTheme ?? getEndlessDepthTheme(next.endlessFloor ?? 1)) : null;
    const activeCount = useAbyss && theme ? theme.particleCount : NORMAL_PARTICLE_COUNT;

    for (let i = 0; i < this.dustParticles.length; i++) {
      const p = this.dustParticles[i];
      const shouldShow = i < activeCount;
      p.gfx.setVisible(shouldShow);
      if (!shouldShow) continue;

      if (next.mode === 'battle' && next.enemyDefeated) {
        p.gfx.setFillStyle(i % 2 === 0 ? 0xfbbf24 : 0x7dd3fc, Math.min(0.9, p.baseAlpha + 0.15));
      } else if (next.mode === 'battle' && next.enemyEnraged) {
        p.gfx.setFillStyle(i % 3 === 0 ? 0xfbbf24 : i % 2 === 0 ? 0xf43f5e : 0xd946ef, p.baseAlpha);
      } else if (useAbyss && theme) {
        const col = theme.particleColors[i % theme.particleColors.length];
        p.gfx.setFillStyle(col, Math.min(0.82, p.baseAlpha * 0.95));
      } else {
        p.gfx.setFillStyle(p.baseColor, p.baseAlpha);
      }
    }

    // Configure theme-specific deep-floor particles (Floor 5+)
    const specialMode = useAbyss && theme ? theme.specialParticleMode : 'none';
    const specialCount =
      specialMode === 'crystal_motes'
        ? 12
        : specialMode === 'embers'
          ? 18
          : specialMode === 'void_shards'
            ? 20
            : specialMode === 'warping_stardust'
              ? SPECIAL_PARTICLE_POOL
              : 0;

    for (let i = 0; i < this.specialAbyssParticles.length; i++) {
      const sp = this.specialAbyssParticles[i];
      const visible = i < specialCount;
      sp.gfx.setVisible(visible);
      if (!visible || !theme) continue;

      const col = theme.particleColors[i % theme.particleColors.length];
      if (specialMode === 'crystal_motes') {
        sp.gfx.setSize(6.5, 6.5).setFillStyle(col, sp.baseAlpha * 0.85);
      } else if (specialMode === 'embers') {
        const emberCol = i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xf97316 : 0xf43f5e;
        sp.gfx.setSize(3.2, 11).setFillStyle(emberCol, sp.baseAlpha * 0.92);
      } else if (specialMode === 'void_shards') {
        const shardCol = i % 3 === 0 ? 0x2dd4bf : i % 2 === 0 ? 0xe879f9 : 0xa855f7;
        sp.gfx.setSize(4.2, 14).setFillStyle(shardCol, sp.baseAlpha * 0.85);
      } else if (specialMode === 'warping_stardust') {
        const starCol = i % 4 === 0 ? 0xfbbf24 : i % 3 === 0 ? 0x67e8f9 : i % 2 === 0 ? 0xf43f5e : 0xd946ef;
        sp.gfx.setSize(2.6, 18).setFillStyle(starCol, sp.baseAlpha * 0.88);
      }
    }
  }

  public setVisualState(next: SceneVisualState): void {
    this.currentState = { ...next };
    if (!this.scene.isActive() || !this.heroSprite || !this.enemySprite) return;

    this.applyBackgroundAndAtmosphere(next);

    if (next.mode !== 'battle') {
      this.clearBossDefeatVfx();
      this.clearBossIntroVfx();
    }

    if (next.mode === 'battle' && next.bossDefeating) {
      // Keep the boss defeat explosion animation undisturbed
      return;
    }

    if (next.mode === 'battle' && next.enemyDefeated) {
      this.bossDefeatAnimating = false;
      this.enemySprite.setVisible(false).setAlpha(1).setRotation(0);
      this.enemyShadow?.setVisible(false);
      this.enemyAura?.setVisible(false);
      this.enemyAuraInner?.setVisible(false);
      this.applyAmbientParticleStyle(next);
      this.layoutScene(this.scale.width, this.scale.height);
      return;
    }

    if (next.mode === 'battle' && next.enemySpriteKey && this.textures.exists(next.enemySpriteKey)) {
      this.bossDefeatAnimating = false;
      this.enemySprite.setTexture(next.enemySpriteKey).setVisible(true).setAlpha(1).setRotation(0);
      this.applyEnemyIdleTint();
      this.enemyShadow?.setVisible(true);
      if (next.enemyCharging) {
        this.enemyAura?.setFillStyle(0xef4444, 0.28).setStrokeStyle(4, 0xfef08a, 0.9).setVisible(true);
        this.enemyAuraInner?.setFillStyle(0xf97316, 0.3).setVisible(true);
      } else if (next.enemyEnraged) {
        this.enemyAura?.setFillStyle(0xec4899, 0.24).setStrokeStyle(0, 0xec4899, 0).setVisible(true);
        this.enemyAuraInner?.setFillStyle(0xf43f5e, 0.26).setVisible(true);
      } else if ((next.enemyThorns ?? 0) > 0) {
        this.enemyAura?.setFillStyle(0x10b981, 0.2).setStrokeStyle(3, 0x6ee7b7, 0.85).setVisible(true);
        this.enemyAuraInner?.setVisible(false);
      } else if (next.enemyIsBoss) {
        this.enemyAura?.setFillStyle(0xf59e0b, 0.14).setStrokeStyle(0, 0xf59e0b, 0).setVisible(true);
        this.enemyAuraInner?.setVisible(false);
      } else {
        this.enemyAura?.setStrokeStyle(0, 0xc084fc, 0).setVisible(false);
        this.enemyAuraInner?.setVisible(false);
      }
    } else {
      this.enemySprite.setVisible(false).setAlpha(1).setRotation(0);
      this.enemyShadow?.setVisible(false);
      this.enemyAura?.setVisible(false);
      this.enemyAuraInner?.setVisible(false);
    }

    this.applyAmbientParticleStyle(next);

    // Subtle hero aura cue when Reflect, Fortify, or high Starlight is active
    if (this.heroAura) {
      if (next.mode === 'battle' && (next.playerReflect ?? 0) > 0) {
        this.heroAura.setFillStyle(0x38bdf8, 0.22).setStrokeStyle(3, 0xfef08a, 0.72);
      } else if (next.mode === 'battle' && next.playerFortified) {
        this.heroAura.setFillStyle(0xf59e0b, 0.2).setStrokeStyle(3, 0xfde68a, 0.65);
      } else if (next.mode === 'battle' && (next.playerStarlight ?? 0) >= 3) {
        this.heroAura.setFillStyle(0x818cf8, 0.24).setStrokeStyle(3, 0xfde047, 0.78);
      } else {
        this.heroAura.setFillStyle(0x38bdf8, 0.14).setStrokeStyle(0, 0x38bdf8, 0);
      }
    }

    this.layoutScene(this.scale.width, this.scale.height);
  }

  /**
   * Brief atmospheric descent effect when entering or descending to the next floor
   * in Infinite Abyss mode: depth-tinted fade-in, subtle camera zoom settle, and
   * upward-rushing abyssal light streaks evoking dropping deeper underground.
   */
  public playEndlessFloorTransition(floor: number, isZoneShift: boolean): void {
    if (!this.scene.isActive()) return;
    const theme = getEndlessDepthTheme(floor);
    const [r, g, b] = theme.fadeRgb;
    this.cameras.main.fadeIn(isZoneShift ? 560 : 420, r, g, b);

    // Subtle camera depth settle & depth-scaled micro-shake
    const zoomStart = isZoneShift ? 1.07 + theme.depthLevel * 0.008 : 1.04 + theme.depthLevel * 0.006;
    this.cameras.main.setZoom(zoomStart);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: 1,
      duration: isZoneShift ? 720 : 540,
      ease: 'Cubic.easeOut',
    });

    if (theme.depthLevel >= 1 || isZoneShift) {
      const shakeAmp = isZoneShift
        ? 0.006 + theme.depthLevel * 0.0022
        : 0.0022 + theme.depthLevel * 0.0012;
      this.cameras.main.shake(isZoneShift ? 300 : 180, shakeAmp);
    }

    const w = this.scale.width;
    const h = this.scale.height;
    const streakCount = (isZoneShift ? 22 : 14) + theme.depthLevel * 3;
    for (let i = 0; i < streakCount; i++) {
      const sx = Phaser.Math.FloatBetween(w * 0.06, w * 0.94);
      const startY = Phaser.Math.FloatBetween(h * 0.45, h * 1.05);
      const streakH = Phaser.Math.FloatBetween(26, 74 + theme.depthLevel * 10);
      const col = theme.particleColors[i % theme.particleColors.length];
      const streak = this.add
        .rectangle(sx, startY, Phaser.Math.FloatBetween(1.6, 3.2), streakH, col, 0.58)
        .setDepth(3);
      this.tweens.add({
        targets: streak,
        y: startY - Phaser.Math.FloatBetween(h * 0.35, h * 0.68),
        alpha: 0,
        duration: Phaser.Math.Between(420, 740),
        delay: Phaser.Math.Between(0, 140),
        ease: 'Cubic.easeOut',
        onComplete: () => streak.destroy(),
      });
    }

    if (isZoneShift || theme.depthLevel >= 2) {
      const pulse = this.add
        .circle(w * 0.5, h * 0.42, 48, theme.glowColor, isZoneShift ? 0.2 : 0.1)
        .setStrokeStyle(isZoneShift ? 3.5 : 2, theme.runeColor, isZoneShift ? 0.8 : 0.48)
        .setDepth(3.2);
      this.tweens.add({
        targets: pulse,
        scale: isZoneShift ? 5.6 : 4.2,
        alpha: 0,
        duration: isZoneShift ? 800 : 620,
        ease: 'Cubic.easeOut',
        onComplete: () => pulse.destroy(),
      });

      if (isZoneShift && theme.depthLevel >= 2) {
        this.time.delayedCall(120, () => {
          if (!this.scene.isActive()) return;
          const outerPulse = this.add
            .circle(w * 0.5, h * 0.42, 62, theme.glowInnerColor, 0.14)
            .setStrokeStyle(3, 0xffffff, 0.55)
            .setDepth(3.15);
          this.tweens.add({
            targets: outerPulse,
            scale: 6.2,
            alpha: 0,
            duration: 740,
            ease: 'Cubic.easeOut',
            onComplete: () => outerPulse.destroy(),
          });
        });
      }
    }
  }

  private applyEnemyIdleTint(): void {
    if (!this.enemySprite || !this.enemySprite.active) return;
    if (this.currentState.enemyCharging) {
      this.enemySprite.setTint(0xffb4a2).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (this.currentState.enemyEnraged) {
      this.enemySprite.setTint(0xff9eb5).setTintMode(Phaser.TintModes.MULTIPLY);
    } else {
      this.enemySprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
  }

  public layoutScene(width: number, height: number): void {
    if (!this.bgImage || !this.heroSprite || !this.enemySprite) return;

    // Cover-scale background
    const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
    this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(bgScale);

    const isPortrait = height > width;
    const minDim = Math.min(width, height);

    // Position Infinite Abyss atmospheric layers cleanly across desktop & mobile
    this.abyssWashRect?.setPosition(width * 0.5, height * 0.5).setSize(width, height);
    const chasmY = height * (isPortrait ? 0.36 : 0.4);
    const glowScale = Phaser.Math.Clamp(minDim / 560, 0.65, 1.55);
    this.abyssCoreGlow?.setPosition(width * 0.5, chasmY).setScale(glowScale);
    this.abyssCoreGlowInner?.setPosition(width * 0.5, chasmY).setScale(glowScale);
    this.abyssRuneOuter?.setPosition(width * 0.5, chasmY).setScale(glowScale * 0.95);
    this.abyssRuneInner?.setPosition(width * 0.5, chasmY).setScale(glowScale * 0.95);
    this.abyssRiftRing?.setPosition(width * 0.5, chasmY).setScale(glowScale * 1.05);
    for (let i = 0; i < this.abyssShimmerBands.length; i++) {
      this.abyssShimmerBands[i].setPosition(width * 0.5, height * (0.28 + i * 0.24)).setSize(width, 16 + i * 10);
    }
    this.abyssVignetteTop?.setPosition(width * 0.5, 0).setSize(width, Math.max(84, height * 0.15));
    this.abyssVignetteBottom
      ?.setPosition(width * 0.5, height)
      .setSize(width, Math.max(115, height * 0.25));
    for (const m of this.abyssMistRibbons) {
      m.gfx.setSize(width * m.widthRatio, height * m.heightRatio);
      m.gfx.y = height * m.baseYRatio;
    }

    if (this.currentState.mode === 'title') {
      this.heroBaseX = width * 0.5;
      this.heroBaseY = height * (isPortrait ? 0.74 : 0.8);
      this.heroBaseScale = Phaser.Math.Clamp((minDim * 0.42) / 512, 0.28, 0.6);
      this.heroSprite.setVisible(true).setAlpha(1);
      this.heroShadow?.setVisible(true);
      this.heroAura?.setVisible(true);
    } else if (this.currentState.mode === 'hub') {
      this.heroBaseX = width * 0.16;
      this.heroBaseY = height * 0.86;
      this.heroBaseScale = Phaser.Math.Clamp((minDim * 0.34) / 512, 0.22, 0.46);
      this.heroSprite.setVisible(false);
      this.heroShadow?.setVisible(false);
      this.heroAura?.setVisible(false);
    } else {
      // Battle mode: frame cat hero left, enemy right, clear of top HUD & bottom card tray
      const groundY = height * (isPortrait ? 0.54 : 0.61);
      this.heroBaseX = width * (isPortrait ? 0.27 : 0.28);
      this.heroBaseY = groundY;
      this.heroBaseScale = Phaser.Math.Clamp((minDim * (isPortrait ? 0.4 : 0.42)) / 512, 0.24, 0.56);

      const largeEnemyKeys = new Set([
        'enemy_dragon',
        'enemy_golem',
        'enemy_reaper',
        'enemy_berserker',
        'enemy_mirror_angel',
        'enemy_titan',
        'enemy_void_owl',
        'enemy_blood_knight',
        'enemy_iron_turtle',
        'enemy_aegis_sentinel',
        'enemy_astral_sentinel',
        'enemy_nebula_sphinx',
        'enemy_star_sovereign',
        'enemy_ash_collector',
        'enemy_blood_inquisitor',
      ]);
      const isLargeEnemy =
        this.currentState.enemySpriteKey !== null &&
        (largeEnemyKeys.has(this.currentState.enemySpriteKey) || this.currentState.enemyIsBoss);
      this.enemyBaseX = width * (isPortrait ? 0.73 : 0.72);
      this.enemyBaseY = groundY;
      this.enemyBaseScale = Phaser.Math.Clamp(
        (minDim * (isLargeEnemy ? 0.5 : 0.42)) / 512,
        0.26,
        isLargeEnemy ? 0.64 : 0.56,
      );

      this.heroSprite.setVisible(true).setAlpha(1);
      this.heroShadow?.setVisible(true);
      this.heroAura?.setVisible(true);
    }

    this.heroSprite.setPosition(this.heroBaseX, this.heroBaseY).setScale(this.heroBaseScale);
    this.heroShadow
      ?.setPosition(this.heroBaseX + 6 * this.heroBaseScale, this.heroBaseY - 4)
      .setScale(this.heroBaseScale * 1.25, this.heroBaseScale * 1.0);
    this.heroAura?.setPosition(this.heroBaseX, this.heroBaseY - 140 * this.heroBaseScale);

    this.enemySprite.setPosition(this.enemyBaseX, this.enemyBaseY).setScale(this.enemyBaseScale);
    this.enemyShadow
      ?.setPosition(this.enemyBaseX, this.enemyBaseY - 4)
      .setScale(this.enemyBaseScale * 1.6, this.enemyBaseScale * 1.2);
    this.enemyAura?.setPosition(this.enemyBaseX, this.enemyBaseY - 160 * this.enemyBaseScale);
    this.enemyAuraInner?.setPosition(this.enemyBaseX, this.enemyBaseY - 160 * this.enemyBaseScale);
  }

  public playBossIntroEffect(): void {
    if (!this.enemySprite || !this.scene.isActive()) return;
    this.cameras.main.shake(280, 0.009);
    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 150 * this.enemyBaseScale;
    const ring = this.add
      .circle(cx, cy, 40, 0xf59e0b, 0.22)
      .setStrokeStyle(5, 0xfde68a, 0.95)
      .setDepth(13);
    this.tweens.add({
      targets: ring,
      scale: 3.1,
      alpha: 0,
      duration: 560,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private trackIntroObj<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.bossIntroObjects.push(obj);
    return obj;
  }

  private scheduleIntro(delayMs: number, fn: () => void): void {
    const timer = this.time.delayedCall(delayMs, () => {
      if (!this.scene.isActive()) return;
      fn();
    });
    this.bossIntroTimers.push(timer);
  }

  private spawnLightningBolt(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    color: number,
    depth = 15,
    alpha = 0.95,
    trackForIntro = false,
  ): void {
    const gfx = this.add.graphics().setDepth(depth);
    if (trackForIntro) {
      this.trackIntroObj(gfx);
    }
    const segments = 9;
    const pts: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 34;
      pts.push({
        x: Phaser.Math.Linear(startX, endX, t) + Phaser.Math.FloatBetween(-jitter, jitter),
        y: Phaser.Math.Linear(startY, endY, t) + Phaser.Math.FloatBetween(-8, 8),
      });
    }
    pts.push({ x: endX, y: endY });

    // Outer colored glow stroke
    gfx.lineStyle(7, color, alpha * 0.45);
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
    gfx.strokePath();

    // Crisp bright white-gold core stroke
    gfx.lineStyle(2.6, 0xffffff, alpha);
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
    gfx.strokePath();

    this.tweens.add({
      targets: gfx,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => gfx.destroy(),
    });
  }

  /**
   * Spectacular Infinite Abyss Boss Entrance VFX (every 5 floors):
   * - Multi-stage heavy camera shake + depth-tinted flash
   * - Descending pillar of light onto the boss
   * - Jagged lightning strikes
   * - 3 staggered expanding shockwave rings
   * - Boss silhouette-to-illuminated slam & radial energy burst
   */
  public playEndlessBossIntroEffect(floor: number, isMajorBoss: boolean): void {
    if (!this.enemySprite || !this.scene.isActive()) return;
    this.clearBossIntroVfx();

    const theme = getEndlessDepthTheme(floor);
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 150 * this.enemyBaseScale;
    const accent = theme.glowColor;
    const innerAccent = theme.glowInnerColor;

    // 1) Heavy camera shake + depth-tinted flash + subtle zoom impact
    const r = (accent >> 16) & 0xff;
    const g = (accent >> 8) & 0xff;
    const b = accent & 0xff;
    this.cameras.main.flash(isMajorBoss ? 400 : 300, Math.min(255, r + 40), Math.min(255, g + 30), Math.min(255, b + 40));
    this.cameras.main.shake(isMajorBoss ? 480 : 360, isMajorBoss ? 0.022 : 0.016);
    this.cameras.main.setZoom(isMajorBoss ? 1.09 : 1.06);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: 1,
      duration: 680,
      ease: 'Cubic.easeOut',
    });

    // 2) Descending Pillar of Light / 光の柱
    const pillarOuter = this.trackIntroObj(
      this.add.rectangle(cx, h * 0.5, isMajorBoss ? 175 : 135, h * 1.1, accent, 0.34).setDepth(12),
    );
    const pillarCore = this.trackIntroObj(
      this.add.rectangle(cx, h * 0.5, isMajorBoss ? 56 : 42, h * 1.1, 0xffffff, 0.72).setDepth(12.5),
    );
    pillarOuter.setScale(0.25, 1);
    pillarCore.setScale(0.2, 1);
    this.tweens.add({
      targets: [pillarOuter, pillarCore],
      scaleX: 1.45,
      alpha: 0,
      duration: 640,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        pillarOuter.destroy();
        pillarCore.destroy();
      },
    });

    // 3) Boss silhouette surge -> slam reveal
    this.enemySprite.setTint(0x090414).setTintMode(Phaser.TintModes.FILL);
    this.enemySprite.setScale(this.enemyBaseScale * 1.24);
    this.tweens.add({
      targets: this.enemySprite,
      scaleX: this.enemyBaseScale,
      scaleY: this.enemyBaseScale,
      duration: 360,
      ease: 'Back.easeOut',
    });
    this.scheduleIntro(190, () => {
      if (!this.enemySprite?.active) return;
      this.enemySprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.cameras.main.shake(240, isMajorBoss ? 0.016 : 0.011);
    });
    this.scheduleIntro(320, () => {
      this.applyEnemyIdleTint();
    });

    // 4) Jagged Lightning Bolts striking around the boss
    const boltOffsets = isMajorBoss ? [-72, 0, 74] : [-46, 48];
    boltOffsets.forEach((dx, idx) => {
      this.scheduleIntro(idx * 105, () => {
        this.spawnLightningBolt(
          cx + dx * 0.8 + Phaser.Math.FloatBetween(-24, 24),
          0,
          cx + dx * 0.45,
          this.enemyBaseY - 24,
          idx % 2 === 0 ? accent : 0xfef08a,
          15,
          0.95,
          true,
        );
      });
    });

    // 5) 3 Staggered Expanding Shockwave Rings
    const ringSpecs = [
      { delay: 0, fill: accent, stroke: 0xffffff, scale: isMajorBoss ? 4.8 : 3.9, dur: 560 },
      { delay: 130, fill: innerAccent, stroke: 0xfef08a, scale: isMajorBoss ? 5.6 : 4.5, dur: 640 },
      { delay: 250, fill: accent, stroke: theme.runeColor, scale: isMajorBoss ? 6.2 : 5.0, dur: 700 },
    ];
    for (const rs of ringSpecs) {
      this.scheduleIntro(rs.delay, () => {
        const ring = this.trackIntroObj(
          this.add.circle(cx, cy, 42, rs.fill, 0.28).setStrokeStyle(6, rs.stroke, 0.96).setDepth(14),
        );
        this.tweens.add({
          targets: ring,
          scale: rs.scale,
          alpha: 0,
          duration: rs.dur,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      });
    }

    // 6) Radial abyssal sparks + horizontal shock-flare
    const flare = this.trackIntroObj(
      this.add.rectangle(w * 0.5, cy, w * 1.1, isMajorBoss ? 18 : 12, 0xfef08a, 0.82).setDepth(14.5),
    );
    this.tweens.add({
      targets: flare,
      scaleY: 0.08,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => flare.destroy(),
    });

    const sparkCount = isMajorBoss ? 28 : 20;
    const sparkPalette = [...theme.particleColors, 0xfef08a, 0xffffff];
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + Phaser.Math.FloatBetween(-0.14, 0.14);
      const dist = Phaser.Math.FloatBetween(110, isMajorBoss ? 290 : 230);
      const sp = this.trackIntroObj(
        this.add
          .circle(cx, cy, Phaser.Math.FloatBetween(3.2, 6.6), sparkPalette[i % sparkPalette.length], 0.95)
          .setDepth(15.5),
      );
      this.tweens.add({
        targets: sp,
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        scale: 0.15,
        alpha: 0,
        duration: Phaser.Math.Between(460, 780),
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }
  }

  /** Crisp dramatic entrance burst when an Elite enemy appears in Infinite Abyss. */
  public playEndlessEliteIntroEffect(floor: number): void {
    if (!this.enemySprite || !this.scene.isActive()) return;
    const theme = getEndlessDepthTheme(floor);
    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 145 * this.enemyBaseScale;

    this.cameras.main.shake(220, 0.009 + theme.depthLevel * 0.0015);
    this.spawnLightningBolt(cx + 18, 0, cx, this.enemyBaseY - 30, theme.glowColor, 14, 0.85, false);

    const ring = this.add
      .circle(cx, cy, 38, theme.glowColor, 0.24)
      .setStrokeStyle(4, 0xfef08a, 0.9)
      .setDepth(13);
    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 500,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  /**
   * Subtle atmospheric pulse & micro-shake on player turn start in deep Infinite Abyss floors (Floor 5+).
   * Designed to heighten tension without ever obstructing card selection.
   */
  public playAbyssTurnStartPulse(floor: number): void {
    if (!this.scene.isActive()) return;
    const theme = getEndlessDepthTheme(floor);
    if (theme.depthLevel <= 0) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w;
    const chasmY = h * (isPortrait ? 0.36 : 0.4);

    // Subtle micro-shake scaling gently with depth
    this.cameras.main.shake(110 + theme.depthLevel * 22, 0.0018 + theme.depthLevel * 0.0008);

    // Expanding background chasm ripple ring (kept behind sprites at depth 2.1)
    const ring = this.add
      .circle(w * 0.5, chasmY, 54, theme.glowColor, 0.08 + theme.depthLevel * 0.015)
      .setStrokeStyle(2, theme.runeColor, 0.34 + theme.depthLevel * 0.06)
      .setDepth(2.1);
    this.tweens.add({
      targets: ring,
      scale: 3.8 + theme.depthLevel * 0.45,
      alpha: 0,
      duration: 540,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  public playBossPhase2Transition(): void {
    if (!this.enemySprite || !this.scene.isActive()) return;

    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 155 * this.enemyBaseScale;

    // Intense crimson screen flash & heavy multi-stage camera shake
    this.cameras.main.flash(560, 239, 28, 52);
    this.cameras.main.shake(640, 0.024);
    this.time.delayedCall(340, () => {
      if (!this.scene.isActive()) return;
      this.cameras.main.flash(320, 220, 38, 38, false);
      this.cameras.main.shake(260, 0.012);
    });

    // Boss sprite power-up surge & crimson-white flare
    this.enemySprite.setTint(0xffccd5).setTintMode(Phaser.TintModes.FILL);
    this.tweens.add({
      targets: this.enemySprite,
      scaleX: this.enemyBaseScale * 1.22,
      scaleY: this.enemyBaseScale * 1.22,
      duration: 240,
      ease: 'Back.easeOut',
      yoyo: true,
      onComplete: () => {
        if (this.enemySprite && this.enemySprite.active) {
          this.enemySprite.setScale(this.enemyBaseScale * 1.06);
          this.applyEnemyIdleTint();
        }
      },
    });
    this.time.delayedCall(220, () => {
      this.applyEnemyIdleTint();
    });

    // Expanding crimson-magenta-gold shockwave rings
    const ringConfigs = [
      { color: 0xef4444, stroke: 0xfecaca, delay: 0, targetScale: 4.0, duration: 560 },
      { color: 0xe11d48, stroke: 0xfda4af, delay: 110, targetScale: 4.6, duration: 620 },
      { color: 0xd946ef, stroke: 0xfef08a, delay: 220, targetScale: 5.1, duration: 680 },
    ];
    for (const cfg of ringConfigs) {
      this.time.delayedCall(cfg.delay, () => {
        if (!this.scene.isActive()) return;
        const ring = this.add
          .circle(cx, cy, 44, cfg.color, 0.34)
          .setStrokeStyle(6, cfg.stroke, 0.96)
          .setDepth(15);
        this.tweens.add({
          targets: ring,
          scale: cfg.targetScale,
          alpha: 0,
          duration: cfg.duration,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      });
    }

    // Radial crimson energy sparks bursting from the transforming boss
    const sparkColors = [0xef4444, 0xf43f5e, 0xfbbf24, 0xfecaca, 0xe879f9];
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + Phaser.Math.FloatBetween(-0.12, 0.12);
      const dist = Phaser.Math.FloatBetween(125, 250);
      const spark = this.add
        .circle(cx, cy, Phaser.Math.FloatBetween(3.8, 7.2), sparkColors[i % sparkColors.length], 0.96)
        .setDepth(16);
      this.tweens.add({
        targets: spark,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        scale: 0.18,
        alpha: 0,
        duration: Phaser.Math.Between(440, 720),
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private trackDefeatObj<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.defeatObjects.push(obj);
    return obj;
  }

  private scheduleDefeat(delayMs: number, fn: () => void): void {
    const timer = this.time.delayedCall(delayMs, () => {
      if (!this.scene.isActive()) return;
      fn();
    });
    this.defeatTimers.push(timer);
  }

  /**
   * Dramatic multi-stage defeat explosion for phase-changing bosses:
   * - Stage 0 (0-180ms): Hit-stop white-gold flash, fatal slash, boss violent shiver & energy swell
   * - Stage 1 (180-620ms): 4 staggered chain mini-explosions around the boss
   * - Stage 2 (680-1650ms): Cataclysmic final detonation, heavy shake, 3 shockwave rings,
   *   sunburst light beams, shattering aura crystal shards, and multi-layered celebratory sparks
   */
  public playBossDefeatExplosion(): void {
    if (!this.enemySprite || !this.scene.isActive()) return;

    this.clearBossDefeatVfx();
    this.bossDefeatAnimating = true;

    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 155 * this.enemyBaseScale;
    const baseScale = this.enemyBaseScale;

    // Ensure boss is visible for the explosion sequence
    this.enemySprite.setVisible(true).setAlpha(1).setRotation(0);

    // --- Stage 0: Hit-stop impact flash & violent shiver ---
    this.cameras.main.flash(240, 255, 248, 224);
    this.cameras.main.shake(190, 0.014);
    this.enemySprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

    // Fatal X-slash across the boss
    const slashAngles = [-0.68, 0.68];
    for (const ang of slashAngles) {
      const slash = this.trackDefeatObj(
        this.add.rectangle(cx, cy, 240, 14, 0xfef08a, 0.96).setRotation(ang).setDepth(18),
      );
      this.tweens.add({
        targets: slash,
        scaleX: 1.85,
        scaleY: 0.1,
        alpha: 0,
        duration: 320,
        ease: 'Cubic.easeOut',
        onComplete: () => slash.destroy(),
      });
    }

    // Converging core energy swell
    const core = this.trackDefeatObj(
      this.add.circle(cx, cy, 28, 0xfef08a, 0.72).setStrokeStyle(4, 0xffffff, 0.95).setDepth(17),
    );
    this.tweens.add({
      targets: core,
      scale: 2.8,
      alpha: 0.95,
      duration: 660,
      ease: 'Quad.easeIn',
      onComplete: () => core.destroy(),
    });

    // Boss swells & shivers violently before bursting
    this.tweens.add({
      targets: this.enemySprite,
      scaleX: baseScale * 1.16,
      scaleY: baseScale * 1.16,
      duration: 640,
      ease: 'Quad.easeIn',
    });

    this.tweens.add({
      targets: this.enemySprite,
      x: cx + 16,
      duration: 42,
      yoyo: true,
      repeat: 13,
      ease: 'Sine.easeInOut',
    });

    // --- Stage 1: Staggered chain mini-detonations ---
    const miniOffsets = [
      { delay: 170, dx: -52, dy: -36, color: 0xf59e0b, tint: 0xf43f5e },
      { delay: 300, dx: 56, dy: -22, color: 0xf43f5e, tint: 0xfde047 },
      { delay: 430, dx: -30, dy: 34, color: 0x38bdf8, tint: 0xffffff },
      { delay: 550, dx: 38, dy: -54, color: 0xe879f9, tint: 0xf43f5e },
    ];

    for (const m of miniOffsets) {
      this.scheduleDefeat(m.delay, () => {
        if (!this.enemySprite?.active) return;
        this.enemySprite.setTint(m.tint).setTintMode(Phaser.TintModes.FILL);
        this.cameras.main.shake(130, 0.015);

        const mx = cx + m.dx * baseScale * 1.6;
        const my = cy + m.dy * baseScale * 1.6;

        const orb = this.trackDefeatObj(this.add.circle(mx, my, 24, m.color, 0.88).setDepth(18));
        this.tweens.add({
          targets: orb,
          scale: 2.5,
          alpha: 0,
          duration: 280,
          ease: 'Cubic.easeOut',
          onComplete: () => orb.destroy(),
        });

        const miniRing = this.trackDefeatObj(
          this.add.circle(mx, my, 18, m.color, 0.16).setStrokeStyle(4, 0xffffff, 0.9).setDepth(18),
        );
        this.tweens.add({
          targets: miniRing,
          scale: 3.1,
          alpha: 0,
          duration: 340,
          ease: 'Cubic.easeOut',
          onComplete: () => miniRing.destroy(),
        });

        // Mini spark spray
        for (let s = 0; s < 8; s++) {
          const ang = (Math.PI * 2 * s) / 8 + Phaser.Math.FloatBetween(-0.2, 0.2);
          const dist = Phaser.Math.FloatBetween(45, 95);
          const sp = this.trackDefeatObj(
            this.add.circle(mx, my, Phaser.Math.FloatBetween(2.5, 4.5), 0xfef08a, 0.95).setDepth(19),
          );
          this.tweens.add({
            targets: sp,
            x: mx + Math.cos(ang) * dist,
            y: my + Math.sin(ang) * dist,
            scale: 0.15,
            alpha: 0,
            duration: Phaser.Math.Between(240, 380),
            ease: 'Cubic.easeOut',
            onComplete: () => sp.destroy(),
          });
        }
      });
    }

    // --- Stage 2: Cataclysmic final detonation & shatter (680ms) ---
    this.scheduleDefeat(680, () => {
      // Heavy camera shake & warm radiant flash
      this.cameras.main.shake(680, 0.028);
      this.cameras.main.flash(520, 255, 236, 185);

      // Boss sprite bursts outward and vanishes
      if (this.enemySprite?.active) {
        this.enemySprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.tweens.add({
          targets: this.enemySprite,
          scaleX: baseScale * 1.55,
          scaleY: baseScale * 1.55,
          alpha: 0,
          rotation: 0.22,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            if (this.enemySprite?.active) {
              this.enemySprite.setVisible(false).setAlpha(1).setRotation(0);
            }
          },
        });
      }
      this.enemyShadow?.setVisible(false);
      this.enemyAura?.setVisible(false);
      this.enemyAuraInner?.setVisible(false);

      // Hero triumphant hop & golden glow
      if (this.heroSprite?.active) {
        this.tweens.add({
          targets: this.heroSprite,
          y: this.heroBaseY - 26,
          duration: 180,
          ease: 'Quad.easeOut',
          yoyo: true,
        });
      }

      // Blazing core flash sphere
      const blastCore = this.trackDefeatObj(this.add.circle(cx, cy, 62, 0xffffff, 0.95).setDepth(19));
      this.tweens.add({
        targets: blastCore,
        scale: 3.4,
        alpha: 0,
        duration: 480,
        ease: 'Cubic.easeOut',
        onComplete: () => blastCore.destroy(),
      });

      // Sunburst radial light beams (10 rotating rays)
      const rayColors = [0xfef08a, 0xfbbf24, 0xf43f5e, 0x38bdf8, 0xe879f9];
      for (let r = 0; r < 10; r++) {
        const angle = (Math.PI * 2 * r) / 10;
        const ray = this.trackDefeatObj(
          this.add
            .rectangle(cx, cy, 420, Phaser.Math.Between(8, 18), rayColors[r % rayColors.length], 0.72)
            .setRotation(angle)
            .setScale(0.15, 1)
            .setDepth(16),
        );
        this.tweens.add({
          targets: ray,
          scaleX: 1.55,
          scaleY: 0.08,
          rotation: angle + 0.28,
          alpha: 0,
          duration: Phaser.Math.Between(560, 820),
          ease: 'Cubic.easeOut',
          onComplete: () => ray.destroy(),
        });
      }

      // Triple expanding shockwave rings (gold, crimson, starlight cyan)
      const rings = [
        { delay: 0, fill: 0xfbbf24, stroke: 0xfef08a, targetScale: 5.4, dur: 640 },
        { delay: 90, fill: 0xf43f5e, stroke: 0xfda4af, targetScale: 6.2, dur: 740 },
        { delay: 180, fill: 0x38bdf8, stroke: 0xbae6fd, targetScale: 7.0, dur: 820 },
      ];
      for (const cfg of rings) {
        this.scheduleDefeat(cfg.delay, () => {
          const ring = this.trackDefeatObj(
            this.add.circle(cx, cy, 42, cfg.fill, 0.24).setStrokeStyle(6, cfg.stroke, 0.96).setDepth(17),
          );
          this.tweens.add({
            targets: ring,
            scale: cfg.targetScale,
            alpha: 0,
            duration: cfg.dur,
            ease: 'Cubic.easeOut',
            onComplete: () => ring.destroy(),
          });
        });
      }

      // Shattering aura crystal fragments (18 spinning diamond shards with gravity arc)
      const shardColors = [0xfbbf24, 0xf43f5e, 0xd946ef, 0x38bdf8, 0xfef08a];
      for (let i = 0; i < 18; i++) {
        const ang = (Math.PI * 2 * i) / 18 + Phaser.Math.FloatBetween(-0.18, 0.18);
        const dist = Phaser.Math.FloatBetween(120, 290);
        const sz = Phaser.Math.FloatBetween(8, 16);
        const shard = this.trackDefeatObj(
          this.add
            .rectangle(cx, cy, sz, sz * 1.45, shardColors[i % shardColors.length], 0.96)
            .setStrokeStyle(2, 0xffffff, 0.85)
            .setRotation(Phaser.Math.FloatBetween(0, Math.PI))
            .setDepth(20),
        );
        const endX = cx + Math.cos(ang) * dist;
        const endY = cy + Math.sin(ang) * dist + Phaser.Math.FloatBetween(45, 110);
        this.tweens.add({
          targets: shard,
          x: endX,
          y: endY,
          rotation: shard.rotation + Phaser.Math.FloatBetween(-6, 6),
          scale: 0.12,
          alpha: 0,
          duration: Phaser.Math.Between(680, 1080),
          ease: 'Cubic.easeOut',
          onComplete: () => shard.destroy(),
        });
      }

      // Multi-layered celebratory particle bursts (42 golden / crimson / starlight sparks)
      const sparkPalette = [0xfef08a, 0xfbbf24, 0xf43f5e, 0x7dd3fc, 0xe879f9, 0xffffff];
      for (let i = 0; i < 42; i++) {
        const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const isFastWave = i < 24;
        const dist = isFastWave
          ? Phaser.Math.FloatBetween(150, 340)
          : Phaser.Math.FloatBetween(70, 200);
        const radius = isFastWave ? Phaser.Math.FloatBetween(3.5, 7.0) : Phaser.Math.FloatBetween(2.5, 5.2);
        const spark = this.trackDefeatObj(
          this.add
            .circle(cx, cy, radius, sparkPalette[i % sparkPalette.length], 0.98)
            .setDepth(21),
        );
        this.tweens.add({
          targets: spark,
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist + (isFastWave ? 24 : -35),
          scale: 0.1,
          alpha: 0,
          duration: isFastWave ? Phaser.Math.Between(560, 880) : Phaser.Math.Between(820, 1220),
          ease: 'Cubic.easeOut',
          onComplete: () => spark.destroy(),
        });
      }

      // Shift ambient cave dust to radiant gold/starlight
      for (let i = 0; i < this.dustParticles.length; i++) {
        const p = this.dustParticles[i];
        p.gfx.setFillStyle(i % 2 === 0 ? 0xfbbf24 : 0x7dd3fc, Math.min(0.95, p.baseAlpha + 0.2));
      }

      // Bold punchy canvas callout
      const callout = this.trackDefeatObj(
        this.add
          .text(cx, cy - 34, '💥 BOSS撃破！ 💥', {
            fontFamily: "'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', sans-serif",
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#1e1002',
            strokeThickness: 8,
          })
          .setOrigin(0.5, 0.5)
          .setScale(0.35)
          .setDepth(24),
      );
      this.tweens.add({
        targets: callout,
        scale: 1.12,
        y: cy - 82,
        duration: 340,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!callout.active) return;
          this.tweens.add({
            targets: callout,
            y: cy - 118,
            alpha: 0,
            duration: 650,
            delay: 260,
            ease: 'Cubic.easeIn',
            onComplete: () => callout.destroy(),
          });
        },
      });
    });
  }

  /** Gentle celebratory golden & starlight confetti burst when the boss reward modal opens. */
  public playVictoryCelebrationBurst(): void {
    if (!this.scene.isActive()) return;
    const w = this.scale.width;
    const h = this.scale.height;
    const colors = [0xfef08a, 0xfbbf24, 0x38bdf8, 0xc084fc, 0xfda4af];

    for (let i = 0; i < 28; i++) {
      const startX = Phaser.Math.FloatBetween(w * 0.12, w * 0.88);
      const startY = Phaser.Math.FloatBetween(h * 0.1, h * 0.55);
      const isDiamond = i % 3 === 0;
      const obj = isDiamond
        ? this.add.rectangle(startX, startY, 9, 9, colors[i % colors.length], 0.92).setRotation(0.78).setDepth(22)
        : this.add.circle(startX, startY, Phaser.Math.FloatBetween(3, 5.5), colors[i % colors.length], 0.9).setDepth(22);

      this.tweens.add({
        targets: obj,
        x: startX + Phaser.Math.FloatBetween(-90, 90),
        y: startY + Phaser.Math.FloatBetween(90, 210),
        rotation: isDiamond ? 5.2 : 0,
        alpha: 0,
        scale: 0.25,
        duration: Phaser.Math.Between(900, 1550),
        delay: Phaser.Math.Between(0, 320),
        ease: 'Cubic.easeOut',
        onComplete: () => obj.destroy(),
      });
    }
  }

  public playHeroAttack(damageText: string, opts?: { isPhantom?: boolean; comboCount?: number }): void {
    if (!this.heroSprite || !this.enemySprite) return;
    const isPhantom = Boolean(opts?.isPhantom);
    const comboCount = opts?.comboCount ?? 0;
    const lungeX = this.heroBaseX + Math.min(120, this.scale.width * 0.14);

    if (isPhantom) {
      // Quick afterimage ghost behind hero
      const ghost = this.add
        .image(this.heroSprite.x, this.heroSprite.y, 'cat_hero')
        .setOrigin(0.5, 0.92)
        .setScale(this.heroBaseScale)
        .setTint(0x22d3ee)
        .setAlpha(0.55)
        .setDepth(5);
      this.tweens.add({
        targets: ghost,
        x: lungeX + 26,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.easeOut',
        onComplete: () => ghost.destroy(),
      });
    }

    this.tweens.add({
      targets: this.heroSprite,
      x: lungeX,
      duration: isPhantom ? 85 : 110,
      ease: 'Cubic.easeOut',
      yoyo: true,
    });

    // Slash arc effect on enemy (cyan/indigo shimmer for phantom or high combo)
    const slashColor = isPhantom ? 0x22d3ee : comboCount >= 3 ? 0x818cf8 : 0x38bdf8;
    this.spawnSlashEffect(this.enemyBaseX, this.enemyBaseY - 150 * this.enemyBaseScale, slashColor);
    if (isPhantom || comboCount >= 4) {
      this.spawnSlashEffect(
        this.enemyBaseX + Phaser.Math.Between(-18, 18),
        this.enemyBaseY - 135 * this.enemyBaseScale,
        0xe879f9,
      );
    }

    // Enemy hit flash (Phaser 4 safe TintModes.FILL)
    this.enemySprite.setTint(isPhantom ? 0xa5f3fc : 0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(120, () => {
      if (!this.bossDefeatAnimating) {
        this.applyEnemyIdleTint();
      }
    });

    this.tweens.add({
      targets: this.enemySprite,
      x: this.enemyBaseX + 18,
      duration: 60,
      yoyo: true,
      repeat: 1,
    });

    this.cameras.main.shake(isPhantom ? 90 : 120, isPhantom ? 0.004 : 0.005);
    this.spawnFloatingText(
      this.enemyBaseX,
      this.enemyBaseY - 220 * this.enemyBaseScale,
      damageText,
      isPhantom ? '#67e8f9' : comboCount >= 3 ? '#fde047' : '#fca5a5',
    );
  }

  public playPhantomSpawnEffect(label: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const ring = this.add
      .circle(this.heroBaseX, this.heroBaseY - 140 * this.heroBaseScale, 30, 0x22d3ee, 0.22)
      .setStrokeStyle(3, 0x67e8f9, 0.95)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: 2.3,
      alpha: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.spawnFloatingText(this.heroBaseX, this.heroBaseY - 245 * this.heroBaseScale, label, '#67e8f9');
  }

  public playHeroBlock(blockText: string): void {
    if (!this.heroSprite) return;
    const ring = this.add
      .circle(this.heroBaseX, this.heroBaseY - 140 * this.heroBaseScale, 36, 0x3b82f6, 0.25)
      .setStrokeStyle(4, 0x93c5fd, 0.95)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: 2.2,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.spawnFloatingText(this.heroBaseX, this.heroBaseY - 220 * this.heroBaseScale, blockText, '#93c5fd');
  }

  public playStarlightGain(label: string, amount = 1): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const cx = this.heroBaseX;
    const cy = this.heroBaseY - 140 * this.heroBaseScale;

    const ring = this.add
      .circle(cx, cy, 32, 0x818cf8, 0.24)
      .setStrokeStyle(3.5, 0xfde047, 0.95)
      .setDepth(13);
    this.tweens.add({
      targets: ring,
      scale: 2.35 + Math.min(amount, 4) * 0.16,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    const starCount = Math.min(18, 6 + amount * 3);
    const palette = [0xfef08a, 0xfde047, 0x818cf8, 0x38bdf8];
    for (let i = 0; i < starCount; i++) {
      const ang = (Math.PI * 2 * i) / starCount + Phaser.Math.FloatBetween(-0.2, 0.2);
      const startR = Phaser.Math.FloatBetween(18, 52);
      const sx = cx + Math.cos(ang) * startR;
      const sy = cy + Math.sin(ang) * startR * 0.65;
      const mote = this.add
        .rectangle(sx, sy, 6, 6, palette[i % palette.length], 0.95)
        .setRotation(Math.PI / 4)
        .setDepth(14);
      this.tweens.add({
        targets: mote,
        x: sx + Math.cos(ang) * 26,
        y: sy - Phaser.Math.FloatBetween(36, 86),
        rotation: mote.rotation + 3.2,
        scale: 0.15,
        alpha: 0,
        duration: Phaser.Math.Between(360, 620),
        ease: 'Cubic.easeOut',
        onComplete: () => mote.destroy(),
      });
    }

    this.spawnFloatingText(cx, this.heroBaseY - 245 * this.heroBaseScale, label, '#fde047');
  }

  public playStarlightBurst(label: string, consumed = 1): void {
    if (!this.heroSprite || !this.enemySprite || !this.scene.isActive()) return;
    const safeConsumed = Math.max(1, Math.floor(consumed));
    const intensity = Math.max(0, Math.min(1, (safeConsumed - 1) / 6));
    const w = this.scale.width;
    const h = this.scale.height;
    const sx = this.heroBaseX + 36 * this.heroBaseScale;
    const sy = this.heroBaseY - 145 * this.heroBaseScale;
    const ex = this.enemyBaseX;
    const ey = this.enemyBaseY - 150 * this.enemyBaseScale;
    const dx = ex - sx;
    const dy = ey - sy;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    // 0) Full-screen luminous starlight flash overlay scaling with consumed Starlight
    const flashColor = safeConsumed >= 6 ? 0xfffbeb : safeConsumed >= 3 ? 0xfef08a : 0xe0f2fe;
    const flashAlpha = Math.min(0.86, 0.32 + intensity * 0.54);
    const flashOverlay = this.add
      .rectangle(w * 0.5, h * 0.5, w * 1.2, h * 1.2, flashColor, flashAlpha)
      .setDepth(21);
    this.tweens.add({
      targets: flashOverlay,
      alpha: 0,
      duration: 360 + intensity * 280,
      ease: 'Cubic.easeOut',
      onComplete: () => flashOverlay.destroy(),
    });

    // 1) Radiant cosmic cannon beam from hero to enemy
    const beamOuter = this.add
      .rectangle(sx + dx * 0.5, sy + dy * 0.5, dist, 28 + intensity * 36, 0x818cf8, 0.72)
      .setRotation(angle)
      .setDepth(15);
    const beamCore = this.add
      .rectangle(sx + dx * 0.5, sy + dy * 0.5, dist, 11 + intensity * 16, 0xfef08a, 0.98)
      .setRotation(angle)
      .setDepth(16);
    this.tweens.add({
      targets: [beamOuter, beamCore],
      scaleY: 0.08,
      alpha: 0,
      duration: 380 + intensity * 180,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        beamOuter.destroy();
        beamCore.destroy();
      },
    });

    // 2) Starburst shockwave rings + dramatic cross-flare on enemy
    const ringSpecs = [
      { color: 0xfde047, stroke: 0xffffff, scale: 3.4 + intensity * 1.8, dur: 440 },
      { color: 0x818cf8, stroke: 0xfef08a, scale: 4.3 + intensity * 2.2, dur: 560 },
      ...(safeConsumed >= 5
        ? [{ color: 0x38bdf8, stroke: 0xffffff, scale: 5.4 + intensity * 2.2, dur: 660 }]
        : []),
    ];
    for (const rs of ringSpecs) {
      const ring = this.add
        .circle(ex, ey, 38, rs.color, 0.3)
        .setStrokeStyle(5 + intensity * 2, rs.stroke, 0.96)
        .setDepth(16);
      this.tweens.add({
        targets: ring,
        scale: rs.scale,
        alpha: 0,
        duration: rs.dur,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }

    if (safeConsumed >= 3) {
      const flareLen = 220 + intensity * 240;
      const flareAngles = safeConsumed >= 6 ? [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4] : [0, Math.PI / 2];
      for (const fa of flareAngles) {
        const ray = this.add
          .rectangle(ex, ey, flareLen, 10 + intensity * 10, 0xfffbeb, 0.9)
          .setRotation(fa)
          .setDepth(17);
        this.tweens.add({
          targets: ray,
          scaleX: 1.55,
          scaleY: 0.05,
          alpha: 0,
          duration: 420 + intensity * 180,
          ease: 'Cubic.easeOut',
          onComplete: () => ray.destroy(),
        });
      }
    }

    // 3) Radial starlight shards (16 -> 44 scaled by consumed Starlight)
    const shardCount = Math.min(44, 16 + safeConsumed * 4);
    const colors = [0xfffbeb, 0xfef08a, 0xfde047, 0x818cf8, 0xc084fc, 0x38bdf8];
    for (let i = 0; i < shardCount; i++) {
      const ang = (Math.PI * 2 * i) / shardCount + Phaser.Math.FloatBetween(-0.14, 0.14);
      const rDist = Phaser.Math.FloatBetween(90, 210 + intensity * 140);
      const shard = this.add
        .rectangle(ex, ey, 7 + intensity * 3, 14 + intensity * 6, colors[i % colors.length], 0.96)
        .setRotation(ang)
        .setDepth(18);
      this.tweens.add({
        targets: shard,
        x: ex + Math.cos(ang) * rDist,
        y: ey + Math.sin(ang) * rDist,
        rotation: ang + 2.8,
        scale: 0.12,
        alpha: 0,
        duration: Phaser.Math.Between(400, Math.round(680 + intensity * 180)),
        ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy(),
      });
    }

    // 4) Enemy hit flash + camera shake + camera light flash
    this.enemySprite.setTint(0xfef08a).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(160 + Math.round(intensity * 60), () => {
      if (!this.bossDefeatAnimating) {
        this.applyEnemyIdleTint();
      }
    });
    this.tweens.add({
      targets: this.enemySprite,
      x: this.enemyBaseX + 22 + intensity * 10,
      duration: 65,
      yoyo: true,
      repeat: 1,
    });
    this.cameras.main.shake(190 + intensity * 200, 0.008 + intensity * 0.013);
    const camFlashR = safeConsumed >= 6 ? 255 : 254;
    const camFlashG = safeConsumed >= 6 ? 251 : 240;
    const camFlashB = safeConsumed >= 6 ? 220 : 158;
    this.cameras.main.flash(180 + Math.round(intensity * 180), camFlashR, camFlashG, camFlashB, false);

    this.spawnFloatingText(ex, this.enemyBaseY - 230 * this.enemyBaseScale, label, '#fef08a');
  }

  public playAbyssBlessingEffect(label: string, accentHex = '#c084fc'): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const cx = this.heroBaseX;
    const cy = this.heroBaseY - 135 * this.heroBaseScale;
    const parsedColor = Number.parseInt(accentHex.replace('#', ''), 16);
    const colorInt = Number.isFinite(parsedColor) ? parsedColor : 0xc084fc;

    // Expanding luminous blessing aura rings
    for (let i = 0; i < 2; i++) {
      const ring = this.add
        .circle(cx, cy, 34 + i * 14, colorInt, i === 0 ? 0.24 : 0.12)
        .setStrokeStyle(i === 0 ? 4 : 3, i === 0 ? 0xfef08a : colorInt, 0.95)
        .setDepth(16);
      this.tweens.add({
        targets: ring,
        scale: 2.8 + i * 0.65,
        alpha: 0,
        duration: 560 + i * 160,
        delay: i * 90,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }

    // Rising mystical starlight particles around the hero
    const palette = [colorInt, 0xfef08a, 0x7dd3fc, 0xffffff];
    for (let i = 0; i < 20; i++) {
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const radius = Phaser.Math.FloatBetween(18, 66);
      const sx = cx + Math.cos(ang) * radius;
      const sy = cy + Math.sin(ang) * radius * 0.7;
      const spark = this.add
        .circle(sx, sy, Phaser.Math.FloatBetween(3, 5.5), palette[i % palette.length], 0.95)
        .setDepth(17);
      this.tweens.add({
        targets: spark,
        x: sx + Phaser.Math.FloatBetween(-36, 36),
        y: sy - Phaser.Math.FloatBetween(75, 165),
        scale: 0.15,
        alpha: 0,
        duration: Phaser.Math.Between(620, 980),
        delay: Phaser.Math.Between(0, 140),
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    this.spawnFloatingText(cx, this.heroBaseY - 250 * this.heroBaseScale, label, accentHex);
  }

  public playIndomitableReviveEffect(label: string): void {
    this.playAbyssBlessingEffect(label, '#fb7185');
    if (this.scene.isActive()) {
      this.cameras.main.shake(150, 0.005);
    }
  }

  public playHeroFortify(label: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const cx = this.heroBaseX;
    const cy = this.heroBaseY - 140 * this.heroBaseScale;

    // Heavy steel-gold double shockwave ring
    const outerRing = this.add
      .circle(cx, cy, 44, 0xf59e0b, 0.24)
      .setStrokeStyle(5, 0xfde68a, 0.96)
      .setDepth(13);
    this.tweens.add({
      targets: outerRing,
      scale: 2.55,
      alpha: 0,
      duration: 440,
      ease: 'Cubic.easeOut',
      onComplete: () => outerRing.destroy(),
    });

    const lockFrame = this.add
      .rectangle(cx, cy, 62, 62, 0xfbbf24, 0.16)
      .setStrokeStyle(4, 0xfef08a, 0.92)
      .setRotation(Math.PI / 4)
      .setScale(1.35)
      .setDepth(14);
    this.tweens.add({
      targets: lockFrame,
      scale: 0.92,
      alpha: 0,
      duration: 360,
      ease: 'Back.easeOut',
      onComplete: () => lockFrame.destroy(),
    });

    this.cameras.main.shake(95, 0.0035);
    this.spawnFloatingText(cx, this.heroBaseY - 250 * this.heroBaseScale, label, '#fde047');
  }

  public playHeroReflectActivate(label: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const cx = this.heroBaseX;
    const cy = this.heroBaseY - 140 * this.heroBaseScale;

    // Crystalline cyan-gold barrier ring
    const cyanRing = this.add
      .circle(cx, cy, 38, 0x38bdf8, 0.22)
      .setStrokeStyle(4, 0xe0f2fe, 0.96)
      .setDepth(13);
    this.tweens.add({
      targets: cyanRing,
      scale: 2.35,
      alpha: 0,
      duration: 390,
      ease: 'Cubic.easeOut',
      onComplete: () => cyanRing.destroy(),
    });

    // Rotating crystalline diamond ward around hero
    const crystal = this.add
      .rectangle(cx, cy, 56, 56, 0x67e8f9, 0.16)
      .setStrokeStyle(3, 0xfef08a, 0.95)
      .setRotation(Math.PI / 4)
      .setScale(0.6)
      .setDepth(14);
    this.tweens.add({
      targets: crystal,
      scale: 1.85,
      rotation: Math.PI / 4 + 0.55,
      alpha: 0,
      duration: 400,
      ease: 'Cubic.easeOut',
      onComplete: () => crystal.destroy(),
    });

    // Crisp metallic-crystal sparkles orbiting out
    const colors = [0x67e8f9, 0xfef08a, 0xffffff, 0x38bdf8];
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      const dist = Phaser.Math.FloatBetween(54, 92);
      const sp = this.add
        .rectangle(cx, cy, 7, 7, colors[i % colors.length], 0.95)
        .setRotation(Math.PI / 4)
        .setDepth(15);
      this.tweens.add({
        targets: sp,
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        scale: 0.15,
        alpha: 0,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }

    this.spawnFloatingText(cx, this.heroBaseY - 275 * this.heroBaseScale, label, '#67e8f9');
  }

  public playReflectCounter(damageText: string, hits = 1): void {
    if (!this.enemySprite || !this.heroSprite || !this.scene.isActive()) return;
    const heroCx = this.heroBaseX;
    const heroCy = this.heroBaseY - 135 * this.heroBaseScale;
    const parryX = heroCx + 38 * this.heroBaseScale;
    const parryY = heroCy;
    const enemyCx = this.enemyBaseX;
    const enemyCy = this.enemyBaseY - 150 * this.enemyBaseScale;
    const boltCount = Math.min(Math.max(1, hits), 3);

    // 1) Bright metallic cyan-gold shield flash & dual shockwave rings around player
    const shieldCore = this.add
      .circle(parryX, parryY, 28, 0xffffff, 0.85)
      .setStrokeStyle(5, 0x67e8f9, 1)
      .setDepth(15);
    this.tweens.add({
      targets: shieldCore,
      scale: 2.1,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => shieldCore.destroy(),
    });

    const cyanShock = this.add
      .circle(heroCx, heroCy, 36, 0x38bdf8, 0.22)
      .setStrokeStyle(4, 0xe0f2fe, 0.98)
      .setDepth(13);
    this.tweens.add({
      targets: cyanShock,
      scale: 2.45,
      alpha: 0,
      duration: 330,
      ease: 'Cubic.easeOut',
      onComplete: () => cyanShock.destroy(),
    });

    const goldShock = this.add
      .circle(heroCx, heroCy, 44, 0xf59e0b, 0.18)
      .setStrokeStyle(5, 0xfef08a, 0.96)
      .setDepth(13);
    this.tweens.add({
      targets: goldShock,
      scale: 2.8,
      alpha: 0,
      duration: 390,
      ease: 'Cubic.easeOut',
      onComplete: () => goldShock.destroy(),
    });

    // Metallic parry shield diamond emblem flashing in front of hero
    const parryShield = this.add
      .rectangle(parryX, parryY, 34, 52, 0x67e8f9, 0.68)
      .setStrokeStyle(4, 0xfef08a, 1)
      .setRotation(0.22)
      .setDepth(16);
    this.tweens.add({
      targets: parryShield,
      scaleX: 1.55,
      scaleY: 1.4,
      alpha: 0,
      duration: 270,
      ease: 'Cubic.easeOut',
      onComplete: () => parryShield.destroy(),
    });

    // Parry deflection sparks spraying off the hero's shield
    const parryColors = [0xffffff, 0x67e8f9, 0xfef08a, 0xfbbf24];
    for (let s = 0; s < 8; s++) {
      const ang = Phaser.Math.FloatBetween(-1.2, 1.2);
      const dist = Phaser.Math.FloatBetween(48, 105);
      const sp = this.add
        .rectangle(parryX, parryY, 14, 4, parryColors[s % parryColors.length], 0.98)
        .setRotation(ang)
        .setDepth(16);
      this.tweens.add({
        targets: sp,
        x: parryX + Math.cos(ang) * dist,
        y: parryY + Math.sin(ang) * dist,
        scaleX: 0.2,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.easeOut',
        onComplete: () => sp.destroy(),
      });
    }

    // 2) Ricochet counter projectile(s) flying from hero back to enemy
    const dx = enemyCx - parryX;
    const dy = enemyCy - parryY;
    const travelAngle = Math.atan2(dy, dx);

    for (let bIdx = 0; bIdx < boltCount; bIdx++) {
      const launchDelay = bIdx * 90;
      const yOffset = (bIdx - (boltCount - 1) * 0.5) * 24;

      this.time.delayedCall(launchDelay, () => {
        if (!this.scene.isActive() || !this.enemySprite) return;

        // Blazing ricochet spear/bolt (gold outer + bright cyan-white core)
        const boltGlow = this.add
          .rectangle(parryX, parryY + yOffset, 48, 14, 0xfbbf24, 0.85)
          .setStrokeStyle(2, 0xfef08a, 0.95)
          .setRotation(travelAngle)
          .setDepth(17);
        const boltCore = this.add
          .rectangle(parryX, parryY + yOffset, 38, 6, 0xe0f2fe, 1)
          .setRotation(travelAngle)
          .setDepth(18);

        // Luminous trailing streak line along the ricochet path
        const trail = this.add
          .rectangle(
            (parryX + enemyCx) * 0.5,
            (parryY + enemyCy) * 0.5 + yOffset * 0.5,
            Math.hypot(dx, dy),
            6,
            0x67e8f9,
            0.78,
          )
          .setRotation(travelAngle)
          .setScale(0.05, 1)
          .setDepth(15);
        this.tweens.add({
          targets: trail,
          scaleX: 1.0,
          scaleY: 0.15,
          alpha: 0,
          duration: 240,
          ease: 'Cubic.easeOut',
          onComplete: () => trail.destroy(),
        });

        // Fly bolt to enemy over 115ms, then trigger counter impact!
        this.tweens.add({
          targets: [boltGlow, boltCore],
          x: enemyCx,
          y: enemyCy + yOffset * 0.4,
          duration: 115,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            boltGlow.destroy();
            boltCore.destroy();
            if (!this.scene.isActive() || !this.enemySprite) return;

            // 3) Counter impact slash, shockwave, sparkle burst, hit flash & shake
            const hitY = enemyCy + yOffset * 0.35;
            const slash1 = this.add
              .rectangle(enemyCx, hitY, 150, 11, 0xfef08a, 0.96)
              .setRotation(-0.62)
              .setDepth(18);
            const slash2 = this.add
              .rectangle(enemyCx, hitY, 130, 8, 0x67e8f9, 0.95)
              .setRotation(0.62)
              .setDepth(18);
            this.tweens.add({
              targets: [slash1, slash2],
              scaleX: 1.55,
              scaleY: 0.12,
              alpha: 0,
              duration: 230,
              ease: 'Cubic.easeOut',
              onComplete: () => {
                slash1.destroy();
                slash2.destroy();
              },
            });

            const hitRing = this.add
              .circle(enemyCx, hitY, 26, 0xfbbf24, 0.24)
              .setStrokeStyle(4, 0x67e8f9, 0.96)
              .setDepth(17);
            this.tweens.add({
              targets: hitRing,
              scale: 2.5,
              alpha: 0,
              duration: 280,
              ease: 'Cubic.easeOut',
              onComplete: () => hitRing.destroy(),
            });

            // Metallic gold/cyan sparkle burst around the enemy
            const burstColors = [0xfef08a, 0x67e8f9, 0xfbbf24, 0xffffff];
            for (let k = 0; k < 10; k++) {
              const ang = (Math.PI * 2 * k) / 10 + Phaser.Math.FloatBetween(-0.18, 0.18);
              const dist = Phaser.Math.FloatBetween(52, 118);
              const spark = this.add
                .rectangle(enemyCx, hitY, 18, 5, burstColors[k % burstColors.length], 0.96)
                .setRotation(ang)
                .setDepth(18);
              this.tweens.add({
                targets: spark,
                x: enemyCx + Math.cos(ang) * dist,
                y: hitY + Math.sin(ang) * dist,
                scaleX: 0.2,
                alpha: 0,
                duration: 290,
                ease: 'Cubic.easeOut',
                onComplete: () => spark.destroy(),
              });
            }

            // Enemy hit flash & sharp recoil punch
            this.enemySprite.setTint(0xfef08a).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(125, () => {
              if (!this.bossDefeatAnimating) {
                this.applyEnemyIdleTint();
              }
            });
            this.tweens.add({
              targets: this.enemySprite,
              x: this.enemyBaseX + 20,
              duration: 55,
              yoyo: true,
              repeat: 1,
            });
            this.cameras.main.shake(145, 0.0075);

            // Floating counter damage feedback on the first landing bolt
            if (bIdx === 0) {
              this.spawnFloatingText(enemyCx, this.enemyBaseY - 235 * this.enemyBaseScale, damageText, '#fde047');
            }
          },
        });
      });
    }
  }

  public playHeroHeal(healText: string): void {
    if (!this.heroSprite) return;
    this.spawnFloatingText(this.heroBaseX, this.heroBaseY - 240 * this.heroBaseScale, healText, '#86efac');
  }

  public playHeroSelfDamage(costText: string): void {
    if (!this.heroSprite) return;
    const ring = this.add
      .circle(this.heroBaseX, this.heroBaseY - 140 * this.heroBaseScale, 32, 0xe11d48, 0.28)
      .setStrokeStyle(4, 0xfda4af, 0.95)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: 2.0,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    this.heroSprite.setTint(0xf43f5e).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(110, () => {
      if (this.heroSprite && this.heroSprite.active) {
        this.heroSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.spawnFloatingText(this.heroBaseX, this.heroBaseY - 210 * this.heroBaseScale, costText, '#fda4af');
  }

  public playEnemyAttack(damageText: string): void {
    if (!this.enemySprite || !this.heroSprite) return;
    const lungeX = this.enemyBaseX - Math.min(120, this.scale.width * 0.14);

    this.tweens.add({
      targets: this.enemySprite,
      x: lungeX,
      duration: 130,
      ease: 'Cubic.easeOut',
      yoyo: true,
    });

    this.spawnSlashEffect(this.heroBaseX, this.heroBaseY - 130 * this.heroBaseScale, 0xf87171);

    this.heroSprite.setTint(0xff6b6b).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(140, () => {
      if (this.heroSprite && this.heroSprite.active) {
        this.heroSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.cameras.main.shake(150, 0.007);
    this.spawnFloatingText(this.heroBaseX, this.heroBaseY - 210 * this.heroBaseScale, damageText, '#fecaca');
  }

  public playEnemyBuff(label: string): void {
    if (!this.enemySprite) return;
    const ring = this.add
      .circle(this.enemyBaseX, this.enemyBaseY - 150 * this.enemyBaseScale, 42, 0xa855f7, 0.25)
      .setStrokeStyle(4, 0xd8b4fe, 0.95)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: 2.3,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 230 * this.enemyBaseScale, label, '#e9d5ff');
  }

  public playEnemyHeavyAttack(damageText: string): void {
    if (!this.enemySprite || !this.heroSprite) return;
    const lungeX = this.enemyBaseX - Math.min(165, this.scale.width * 0.2);

    this.tweens.add({
      targets: this.enemySprite,
      x: lungeX,
      scaleX: this.enemyBaseScale * 1.12,
      scaleY: this.enemyBaseScale * 1.12,
      duration: 150,
      ease: 'Cubic.easeOut',
      yoyo: true,
      onComplete: () => {
        if (this.enemySprite?.active) {
          this.enemySprite.setScale(this.enemyBaseScale);
        }
      },
    });

    const hx = this.heroBaseX;
    const hy = this.heroBaseY - 130 * this.heroBaseScale;
    this.spawnSlashEffect(hx, hy, 0xfef08a);
    this.spawnSlashEffect(hx, hy - 14, 0xf43f5e);

    const blast = this.add
      .circle(hx, hy, 34, 0xf43f5e, 0.35)
      .setStrokeStyle(5, 0xfef08a, 0.95)
      .setDepth(15);
    this.tweens.add({
      targets: blast,
      scale: 2.8,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => blast.destroy(),
    });

    this.heroSprite.setTint(0xff4d6d).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(180, () => {
      if (this.heroSprite && this.heroSprite.active) {
        this.heroSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.cameras.main.shake(280, 0.014);
    this.cameras.main.flash(180, 244, 63, 94);
    this.spawnFloatingText(hx, this.heroBaseY - 220 * this.heroBaseScale, damageText, '#fef08a');
  }

  public playEnemyCharge(label: string): void {
    if (!this.enemySprite || !this.scene.isActive()) return;
    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 150 * this.enemyBaseScale;

    // Converging red-gold warning ring
    const ring = this.add
      .circle(cx, cy, 95, 0xef4444, 0.14)
      .setStrokeStyle(5, 0xfef08a, 0.95)
      .setDepth(14);
    this.tweens.add({
      targets: ring,
      scale: 0.32,
      alpha: 0.9,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => ring.destroy(),
    });

    this.cameras.main.shake(180, 0.006);
    this.spawnFloatingText(cx, this.enemyBaseY - 240 * this.enemyBaseScale, label, '#fde047');
  }

  public playEnemyThorns(label: string): void {
    if (!this.enemySprite || !this.scene.isActive()) return;
    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 150 * this.enemyBaseScale;

    const ring = this.add
      .circle(cx, cy, 40, 0x10b981, 0.22)
      .setStrokeStyle(4, 0x6ee7b7, 0.95)
      .setDepth(13);
    this.tweens.add({
      targets: ring,
      scale: 2.35,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    this.spawnFloatingText(cx, this.enemyBaseY - 235 * this.enemyBaseScale, label, '#6ee7b7');
  }

  public playEnemyThornsRetaliate(damageText: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const hx = this.heroBaseX;
    const hy = this.heroBaseY - 135 * this.heroBaseScale;
    const spike = this.add
      .rectangle(hx, hy, 90, 8, 0x34d399, 0.95)
      .setRotation(0.7)
      .setDepth(15);
    this.tweens.add({
      targets: spike,
      scaleX: 1.4,
      alpha: 0,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => spike.destroy(),
    });
    this.spawnFloatingText(hx, this.heroBaseY - 245 * this.heroBaseScale, damageText, '#6ee7b7');
  }

  public playHeroDebuff(label: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const hx = this.heroBaseX;
    const hy = this.heroBaseY - 140 * this.heroBaseScale;
    const ring = this.add
      .circle(hx, hy, 56, 0x7c3aed, 0.24)
      .setStrokeStyle(4, 0xc4b5fd, 0.92)
      .setDepth(13);
    this.tweens.add({
      targets: ring,
      scale: 0.55,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.spawnFloatingText(hx, this.heroBaseY - 235 * this.heroBaseScale, label, '#d8b4fe');
  }

  public playEnemyCurse(label: string): void {
    if (!this.heroSprite || !this.scene.isActive()) return;
    const hx = this.heroBaseX;
    const hy = this.heroBaseY - 145 * this.heroBaseScale;
    const swirl = this.add
      .circle(hx, hy, 46, 0x9d174d, 0.28)
      .setStrokeStyle(4, 0xf472b6, 0.95)
      .setDepth(14);
    this.tweens.add({
      targets: swirl,
      scale: 2.1,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => swirl.destroy(),
    });
    this.spawnFloatingText(hx, this.heroBaseY - 255 * this.heroBaseScale, label, '#f9a8d4');
  }

  private spawnSlashEffect(x: number, y: number, color: number): void {
    const slash = this.add.rectangle(x, y, 120, 10, color, 0.92).setRotation(-0.65).setDepth(14);
    this.tweens.add({
      targets: slash,
      scaleX: 1.5,
      scaleY: 0.15,
      alpha: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => slash.destroy(),
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: "'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', sans-serif",
        fontSize: '26px',
        fontStyle: 'bold',
        color,
        stroke: '#080d18',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 56,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    const w = this.scale.width;
    const h = this.scale.height;
    const isEnraged = this.currentState.mode === 'battle' && this.currentState.enemyEnraged;
    const isAbyss = this.currentState.mode === 'battle' && Boolean(this.currentState.isEndless);
    const theme = isAbyss ? this.activeEndlessTheme : null;
    const abyssSpeedMult = theme ? theme.particleSpeedMult : 1.0;
    const dustSpeedMult = (isEnraged ? 2.4 : 1.0) * abyssSpeedMult;

    // Animate Infinite Abyss ambient atmosphere (mist, chasm pulse, ancient rune sigil, rift & shimmer)
    if (isAbyss && theme) {
      const chasmY = h * (h > w ? 0.36 : 0.4);
      if (this.abyssCoreGlow?.visible) {
        const pulse = 0.78 + 0.22 * Math.sin(this.elapsed * (1.35 + theme.depthLevel * 0.35));
        this.abyssCoreGlow.alpha = theme.glowAlpha * pulse;
      }
      if (this.abyssCoreGlowInner?.visible) {
        const innerPulse = 0.7 + 0.3 * Math.cos(this.elapsed * (1.9 + theme.depthLevel * 0.4) + 0.6);
        this.abyssCoreGlowInner.alpha = theme.glowAlpha * 0.85 * innerPulse;
      }
      if (this.abyssRuneOuter?.visible) {
        this.abyssRuneOuter.rotation += dt * (0.08 + theme.depthLevel * 0.045);
      }
      if (this.abyssRuneInner?.visible) {
        this.abyssRuneInner.rotation -= dt * (0.12 + theme.depthLevel * 0.06);
      }
      if (this.abyssRiftRing?.visible) {
        const minDim = Math.min(w, h);
        const baseScale = Phaser.Math.Clamp(minDim / 560, 0.65, 1.55) * 1.05;
        const warpX = 1 + Math.sin(this.elapsed * (1.6 + theme.depthLevel * 0.35)) * 0.07 * theme.distortionIntensity;
        const warpY = 1 + Math.cos(this.elapsed * (1.3 + theme.depthLevel * 0.3)) * 0.07 * theme.distortionIntensity;
        this.abyssRiftRing.setScale(baseScale * warpX, baseScale * warpY);
        this.abyssRiftRing.alpha = theme.runeAlpha * (0.75 + 0.35 * Math.sin(this.elapsed * 2.2));
      }
      for (let i = 0; i < this.abyssShimmerBands.length; i++) {
        const band = this.abyssShimmerBands[i];
        if (!band.visible) continue;
        const speed = (i === 0 ? 18 : -14) * (0.6 + theme.distortionIntensity * 0.7);
        band.y += speed * dt;
        if (band.y > h * 0.78) band.y = h * 0.14;
        if (band.y < h * 0.14) band.y = h * 0.78;
        band.alpha = (0.025 + theme.distortionIntensity * 0.04) * (0.55 + 0.45 * Math.sin(this.elapsed * 2.8 + i * 2.1));
      }
      for (const m of this.abyssMistRibbons) {
        if (!m.gfx.visible) continue;
        m.gfx.x += m.speedX * dt * abyssSpeedMult;
        m.gfx.y = h * m.baseYRatio + Math.sin(this.elapsed * 0.65 + m.phase) * 10;
        const halfW = (w * m.widthRatio) * 0.5;
        if (m.speedX > 0 && m.gfx.x - halfW > w) {
          m.gfx.x = -halfW;
        } else if (m.speedX < 0 && m.gfx.x + halfW < 0) {
          m.gfx.x = w + halfW;
        }
      }

      // Animate theme-specific deep-floor particles (Floor 5+)
      const mode = theme.specialParticleMode;
      if (mode !== 'none') {
        for (const sp of this.specialAbyssParticles) {
          if (!sp.gfx.visible) continue;
          if (mode === 'crystal_motes') {
            sp.gfx.x += (sp.vx * 0.45 + Math.sin(this.elapsed * 1.3 + sp.phase) * 9) * dt;
            sp.gfx.y += sp.vy * 0.55 * dt;
            sp.gfx.rotation += sp.rotSpeed * 0.65 * dt;
            sp.gfx.alpha = sp.baseAlpha * (0.45 + 0.55 * Math.sin(this.elapsed * 2.6 + sp.phase));
            if (sp.gfx.y < -16) {
              sp.gfx.y = h + 16;
              sp.gfx.x = Phaser.Math.FloatBetween(0, w);
            }
          } else if (mode === 'embers') {
            const sway = Math.sin(this.elapsed * 3.4 + sp.phase) * 26;
            sp.gfx.x += (sp.vx * 0.6 + sway) * dt;
            sp.gfx.y += sp.vy * 1.45 * dt;
            sp.gfx.rotation = Math.sin(this.elapsed * 3.4 + sp.phase) * 0.25;
            sp.gfx.alpha = sp.baseAlpha * (0.5 + 0.5 * Math.sin(this.elapsed * 7.5 + sp.phase));
            if (sp.gfx.y < -20) {
              sp.gfx.y = h + Phaser.Math.FloatBetween(8, 36);
              sp.gfx.x = Phaser.Math.FloatBetween(0, w);
            }
          } else if (mode === 'void_shards') {
            sp.gfx.x += (sp.vx * 0.9 + Math.cos(this.elapsed * 1.8 + sp.phase) * 18) * dt;
            sp.gfx.y += sp.vy * 0.85 * dt;
            sp.gfx.rotation += sp.rotSpeed * 1.35 * dt;
            const pulse = 0.78 + 0.28 * Math.sin(this.elapsed * 3.2 + sp.phase);
            sp.gfx.setScale(pulse, 1);
            sp.gfx.alpha = sp.baseAlpha * (0.4 + 0.6 * Math.abs(Math.sin(this.elapsed * 2.4 + sp.phase)));
            if (sp.gfx.y < -22) {
              sp.gfx.y = h + 22;
              sp.gfx.x = Phaser.Math.FloatBetween(0, w);
            }
          } else if (mode === 'warping_stardust') {
            sp.orbitAngle += sp.orbitSpeed * dt * 1.15;
            const rx = Math.min(w * 0.46, sp.orbitRadius * (w / 760 + 0.55));
            const ry = Math.min(h * 0.36, sp.orbitRadius * 0.52);
            const warp = 1 + 0.14 * Math.sin(this.elapsed * 2.6 + sp.phase);
            sp.gfx.x = w * 0.5 + Math.cos(sp.orbitAngle) * rx * warp;
            sp.gfx.y = chasmY + Math.sin(sp.orbitAngle) * ry * warp;
            sp.gfx.rotation = sp.orbitAngle + Math.PI * 0.5;
            sp.gfx.setScale(1, 0.75 + 0.55 * Math.abs(Math.sin(this.elapsed * 4.0 + sp.phase)));
            sp.gfx.alpha = sp.baseAlpha * (0.42 + 0.58 * Math.sin(this.elapsed * 4.8 + sp.phase));
          }
          if (mode !== 'warping_stardust') {
            if (sp.gfx.x < -20) sp.gfx.x = w + 20;
            if (sp.gfx.x > w + 20) sp.gfx.x = -20;
          }
        }
      }

      // Periodic subtle distant abyssal lightning in the deep background chasm (Floor 15+)
      if (theme.depthLevel >= 3) {
        this.abyssLightningCooldown -= dt;
        if (this.abyssLightningCooldown <= 0) {
          this.abyssLightningCooldown = Phaser.Math.FloatBetween(
            theme.depthLevel >= 4 ? 3.2 : 4.8,
            theme.depthLevel >= 4 ? 5.6 : 7.4,
          );
          const lx = Phaser.Math.FloatBetween(w * 0.15, w * 0.85);
          this.spawnLightningBolt(
            lx,
            0,
            lx + Phaser.Math.FloatBetween(-60, 60),
            h * 0.58,
            theme.glowInnerColor,
            1.95,
            0.34,
            false,
          );
        }
      }
    }

    for (const p of this.dustParticles) {
      if (!p.gfx.visible) continue;
      const swayX = isAbyss ? Math.sin(this.elapsed * 1.4 + p.phase) * 6 : 0;
      p.gfx.x += (p.vx + swayX) * dt * dustSpeedMult;
      p.gfx.y += p.vy * dt * dustSpeedMult;
      p.gfx.alpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * (isEnraged ? 5.2 : 2.4) + p.phase));
      if (p.gfx.y < -10) {
        p.gfx.y = h + 10;
        p.gfx.x = Phaser.Math.FloatBetween(0, w);
      }
      if (p.gfx.x < -10) p.gfx.x = w + 10;
      if (p.gfx.x > w + 10) p.gfx.x = -10;
    }

    // Gentle idle breathing motion
    if (this.heroSprite?.visible && !this.bossDefeatAnimating) {
      const bob = Math.sin(this.elapsed * 2.8) * 3.5;
      this.heroSprite.y = this.heroBaseY + bob;
      if (this.heroAura) {
        this.heroAura.alpha = 0.11 + 0.05 * Math.sin(this.elapsed * 3.2);
      }
    }

    if (this.enemySprite?.visible && !this.bossDefeatAnimating) {
      const speed = isEnraged ? 6.4 : 2.6;
      const isFloatingEnemy =
        this.currentState.enemySpriteKey === 'enemy_bat' ||
        this.currentState.enemySpriteKey === 'enemy_dragon' ||
        this.currentState.enemySpriteKey === 'enemy_wraith' ||
        this.currentState.enemySpriteKey === 'enemy_reaper' ||
        this.currentState.enemySpriteKey === 'enemy_mirror_angel' ||
        this.currentState.enemySpriteKey === 'enemy_ash_moth' ||
        this.currentState.enemySpriteKey === 'enemy_void_owl' ||
        this.currentState.enemySpriteKey === 'enemy_aegis_sentinel';
      const amp = isFloatingEnemy ? (isEnraged ? 12 : 9) : isEnraged ? 7 : 4;
      this.enemySprite.y = this.enemyBaseY + Math.sin(this.elapsed * speed + 1.2) * amp;
      if (this.enemyAura?.visible) {
        const auraSpeed = isEnraged ? 8.5 : 3.2;
        this.enemyAura.alpha = isEnraged
          ? 0.22 + 0.14 * Math.sin(this.elapsed * auraSpeed)
          : 0.11 + 0.05 * Math.sin(this.elapsed * auraSpeed);
        this.enemyAura.setScale(1 + (isEnraged ? 0.13 : 0.05) * Math.sin(this.elapsed * auraSpeed * 0.8));
      }
      if (this.enemyAuraInner?.visible) {
        this.enemyAuraInner.alpha = 0.22 + 0.16 * Math.cos(this.elapsed * 9.5);
        this.enemyAuraInner.setScale(1 + 0.16 * Math.sin(this.elapsed * 7.8 + 0.8));
      }
    }
  }
}
