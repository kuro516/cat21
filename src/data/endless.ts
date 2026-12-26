import { STAGES } from './stages';
import type { CardTheme, EnemyIntent, EnemyTemplate } from '../types';

export type EndlessSpecialParticleMode =
  | 'none'
  | 'crystal_motes'
  | 'embers'
  | 'void_shards'
  | 'warping_stardust';

export interface EndlessDepthTheme {
  id: 'shallow' | 'mid' | 'deep' | 'abyssal' | 'void';
  depthLevel: number;
  zoneName: string;
  subtitle: string;
  icon: string;
  accentHex: string;
  bgTint: number;
  washColor: number;
  washAlpha: number;
  glowColor: number;
  glowInnerColor: number;
  glowAlpha: number;
  mistColor: number;
  mistAlpha: number;
  runeColor: number;
  runeAlpha: number;
  particleColors: number[];
  particleCount: number;
  particleSpeedMult: number;
  specialParticleMode: EndlessSpecialParticleMode;
  vignetteAlpha: number;
  vignettePulseSpeed: number;
  distortionIntensity: number;
  bossTitlePrefix: string;
  majorBossTitlePrefix: string;
  fadeRgb: [number, number, number];
}

interface EndlessDepthTierBase {
  id: EndlessDepthTheme['id'];
  depthLevel: number;
  minFloor: number;
  zoneName: string;
  subtitle: string;
  icon: string;
  accentHex: string;
  bgTint: number;
  washColor: number;
  baseWashAlpha: number;
  glowColor: number;
  glowInnerColor: number;
  baseGlowAlpha: number;
  mistColor: number;
  baseMistAlpha: number;
  runeColor: number;
  baseRuneAlpha: number;
  particleColors: number[];
  baseParticleCount: number;
  baseSpeedMult: number;
  specialParticleMode: EndlessSpecialParticleMode;
  baseVignetteAlpha: number;
  vignettePulseSpeed: number;
  distortionIntensity: number;
  bossTitlePrefix: string;
  majorBossTitlePrefix: string;
  fadeRgb: [number, number, number];
}

const ENDLESS_DEPTH_TIERS: EndlessDepthTierBase[] = [
  {
    id: 'shallow',
    depthLevel: 0,
    minFloor: 1,
    zoneName: '浅層・蒼闇の入口',
    subtitle: '深い藍の霧と微かな鉱石光が漂う地下回廊',
    icon: '🌊',
    accentHex: '#60a5fa',
    bgTint: 0xc2d8ff,
    washColor: 0x0b1a3d,
    baseWashAlpha: 0.16,
    glowColor: 0x3b82f6,
    glowInnerColor: 0x38bdf8,
    baseGlowAlpha: 0.14,
    mistColor: 0x1e3a8a,
    baseMistAlpha: 0.18,
    runeColor: 0x60a5fa,
    baseRuneAlpha: 0.08,
    particleColors: [0x7dd3fc, 0x60a5fa, 0x818cf8, 0xc7d2fe],
    baseParticleCount: 30,
    baseSpeedMult: 0.9,
    specialParticleMode: 'none',
    baseVignetteAlpha: 0.14,
    vignettePulseSpeed: 1.2,
    distortionIntensity: 0,
    bossTitlePrefix: '蒼闇の番人',
    majorBossTitlePrefix: '蒼闇の大主',
    fadeRgb: [6, 12, 32],
  },
  {
    id: 'mid',
    depthLevel: 1,
    minFloor: 5,
    zoneName: '中層・紫晶の回廊',
    subtitle: '神秘的な紫蒼の結晶と古代紋様が脈打つ遺跡',
    icon: '🔮',
    accentHex: '#c084fc',
    bgTint: 0xcbb8ff,
    washColor: 0x241046,
    baseWashAlpha: 0.2,
    glowColor: 0x9333ea,
    glowInnerColor: 0x818cf8,
    baseGlowAlpha: 0.17,
    mistColor: 0x4c1d95,
    baseMistAlpha: 0.21,
    runeColor: 0xc084fc,
    baseRuneAlpha: 0.12,
    particleColors: [0xc084fc, 0xa855f7, 0x67e8f9, 0xe9d5ff],
    baseParticleCount: 38,
    baseSpeedMult: 1.08,
    specialParticleMode: 'crystal_motes',
    baseVignetteAlpha: 0.22,
    vignettePulseSpeed: 1.8,
    distortionIntensity: 0.28,
    bossTitlePrefix: '紫晶の守護者',
    majorBossTitlePrefix: '紫晶の大帝',
    fadeRgb: [18, 8, 38],
  },
  {
    id: 'deep',
    depthLevel: 2,
    minFloor: 10,
    zoneName: '深層・紅蓮の深淵',
    subtitle: '深紅の残光と濃密な魔力が渦巻く禁域',
    icon: '🩸',
    accentHex: '#fb7185',
    bgTint: 0xdea6bd,
    washColor: 0x3a0b24,
    baseWashAlpha: 0.22,
    glowColor: 0xe11d48,
    glowInnerColor: 0xf97316,
    baseGlowAlpha: 0.2,
    mistColor: 0x6b1030,
    baseMistAlpha: 0.22,
    runeColor: 0xfb7185,
    baseRuneAlpha: 0.15,
    particleColors: [0xfb7185, 0xf97316, 0xfbbf24, 0xfda4af],
    baseParticleCount: 46,
    baseSpeedMult: 1.26,
    specialParticleMode: 'embers',
    baseVignetteAlpha: 0.28,
    vignettePulseSpeed: 2.5,
    distortionIntensity: 0.55,
    bossTitlePrefix: '紅蓮の覇王',
    majorBossTitlePrefix: '紅蓮の大魔王',
    fadeRgb: [30, 6, 18],
  },
  {
    id: 'abyssal',
    depthLevel: 3,
    minFloor: 15,
    zoneName: '最深層・虚無の聖域',
    subtitle: '光すら呑み込む虚無のオーラが満ちる境界',
    icon: '🌌',
    accentHex: '#e879f9',
    bgTint: 0xb29fd1,
    washColor: 0x16072b,
    baseWashAlpha: 0.26,
    glowColor: 0xd946ef,
    glowInnerColor: 0x2dd4bf,
    baseGlowAlpha: 0.22,
    mistColor: 0x3b0764,
    baseMistAlpha: 0.24,
    runeColor: 0xe879f9,
    baseRuneAlpha: 0.17,
    particleColors: [0xe879f9, 0x2dd4bf, 0xa855f7, 0xf5d0fe],
    baseParticleCount: 52,
    baseSpeedMult: 1.42,
    specialParticleMode: 'void_shards',
    baseVignetteAlpha: 0.34,
    vignettePulseSpeed: 3.1,
    distortionIntensity: 0.8,
    bossTitlePrefix: '虚無の君主',
    majorBossTitlePrefix: '虚無の絶対者',
    fadeRgb: [12, 4, 24],
  },
  {
    id: 'void',
    depthLevel: 4,
    minFloor: 20,
    zoneName: '無窮の彼方・終焉の虚空',
    subtitle: '星屑と深淵が溶け合う果てなき最奥',
    icon: '✦',
    accentHex: '#f43f5e',
    bgTint: 0xc299b0,
    washColor: 0x1f0518,
    baseWashAlpha: 0.28,
    glowColor: 0xf43f5e,
    glowInnerColor: 0xfbbf24,
    baseGlowAlpha: 0.24,
    mistColor: 0x4a044e,
    baseMistAlpha: 0.25,
    runeColor: 0xfbbf24,
    baseRuneAlpha: 0.19,
    particleColors: [0xf43f5e, 0xc084fc, 0xfbbf24, 0x67e8f9],
    baseParticleCount: 58,
    baseSpeedMult: 1.58,
    specialParticleMode: 'warping_stardust',
    baseVignetteAlpha: 0.38,
    vignettePulseSpeed: 3.8,
    distortionIntensity: 1.0,
    bossTitlePrefix: '終焉の支配者',
    majorBossTitlePrefix: '終焉の深淵神',
    fadeRgb: [16, 4, 14],
  },
];

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpHexColor(c1: number, c2: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const r = lerpChannel((c1 >> 16) & 0xff, (c2 >> 16) & 0xff, clamped);
  const g = lerpChannel((c1 >> 8) & 0xff, (c2 >> 8) & 0xff, clamped);
  const b = lerpChannel(c1 & 0xff, c2 & 0xff, clamped);
  return (r << 16) | (g << 8) | b;
}

export function getEndlessDepthTheme(rawFloor: number): EndlessDepthTheme {
  const floor = Math.max(1, Math.floor(rawFloor));
  let tierIdx = 0;
  for (let i = ENDLESS_DEPTH_TIERS.length - 1; i >= 0; i--) {
    if (floor >= ENDLESS_DEPTH_TIERS[i].minFloor) {
      tierIdx = i;
      break;
    }
  }

  const tier = ENDLESS_DEPTH_TIERS[tierIdx];
  const nextTier = ENDLESS_DEPTH_TIERS[Math.min(ENDLESS_DEPTH_TIERS.length - 1, tierIdx + 1)];
  const span = Math.max(1, (nextTier.minFloor - tier.minFloor) || 5);
  const intraProgress = Math.max(0, Math.min(1, (floor - tier.minFloor) / span));
  // Subtle blend toward next tier on deeper floors within the current zone
  const blend = tierIdx < ENDLESS_DEPTH_TIERS.length - 1 ? intraProgress * 0.45 : 0;

  return {
    id: tier.id,
    depthLevel: tier.depthLevel,
    zoneName: tier.zoneName,
    subtitle: tier.subtitle,
    icon: tier.icon,
    accentHex: tier.accentHex,
    bgTint: lerpHexColor(tier.bgTint, nextTier.bgTint, blend),
    washColor: lerpHexColor(tier.washColor, nextTier.washColor, blend),
    washAlpha: Math.min(0.32, tier.baseWashAlpha + intraProgress * 0.03),
    glowColor: lerpHexColor(tier.glowColor, nextTier.glowColor, blend),
    glowInnerColor: lerpHexColor(tier.glowInnerColor, nextTier.glowInnerColor, blend),
    glowAlpha: Math.min(0.26, tier.baseGlowAlpha + intraProgress * 0.025),
    mistColor: lerpHexColor(tier.mistColor, nextTier.mistColor, blend),
    mistAlpha: Math.min(0.28, tier.baseMistAlpha + intraProgress * 0.025),
    runeColor: lerpHexColor(tier.runeColor, nextTier.runeColor, blend),
    runeAlpha: Math.min(0.22, tier.baseRuneAlpha + intraProgress * 0.02),
    particleColors: tier.particleColors,
    particleCount: Math.min(60, Math.round(tier.baseParticleCount + intraProgress * 6)),
    particleSpeedMult: tier.baseSpeedMult + intraProgress * 0.12,
    specialParticleMode: tier.specialParticleMode,
    vignetteAlpha: Math.min(0.42, tier.baseVignetteAlpha + intraProgress * 0.03),
    vignettePulseSpeed: tier.vignettePulseSpeed,
    distortionIntensity: tier.distortionIntensity,
    bossTitlePrefix: tier.bossTitlePrefix,
    majorBossTitlePrefix: tier.majorBossTitlePrefix,
    fadeRgb: tier.fadeRgb,
  };
}

export interface EndlessEncounter {
  floor: number;
  enemy: EnemyTemplate;
  sourceTheme: CardTheme;
  isBoss: boolean;
  isMajorBoss: boolean;
  isElite: boolean;
  goldMin: number;
  goldMax: number;
  rareChance: number;
  epicChance: number;
  treasureChance: number;
}

interface PoolEntry {
  template: EnemyTemplate;
  stageId: number;
  theme: CardTheme;
}

let cachedPools: {
  regulars: PoolEntry[];
  elites: PoolEntry[];
  bosses: PoolEntry[];
} | null = null;

function getEndlessEnemyPools(): {
  regulars: PoolEntry[];
  elites: PoolEntry[];
  bosses: PoolEntry[];
} {
  if (cachedPools) return cachedPools;

  const regulars: PoolEntry[] = [];
  const elites: PoolEntry[] = [];
  const bosses: PoolEntry[] = [];
  const seenIds = new Set<string>();

  for (const stage of STAGES) {
    const allWavePools = stage.wavePools ?? stage.waves.map((w) => [w]);
    for (const pool of allWavePools) {
      for (const tpl of pool) {
        if (seenIds.has(tpl.id)) continue;
        seenIds.add(tpl.id);
        const entry: PoolEntry = { template: tpl, stageId: stage.id, theme: stage.theme };
        if (tpl.isBoss) {
          bosses.push(entry);
        } else if (tpl.isElite) {
          elites.push(entry);
        } else {
          regulars.push(entry);
        }
      }
    }
  }

  cachedPools = { regulars, elites, bosses };
  return cachedPools;
}

function getAverageAttackPower(intents: EnemyIntent[]): number {
  let sum = 0;
  let count = 0;
  for (const intent of intents) {
    if (
      intent.type === 'attack' ||
      intent.type === 'multi_attack' ||
      intent.type === 'attack_defend' ||
      intent.type === 'attack_debuff'
    ) {
      const hits = intent.hits ?? 1;
      const weight = intent.isChargedAttack ? 0.65 : 1;
      sum += intent.value * hits * weight;
      count += 1;
    }
  }
  return count > 0 ? sum / count : 8;
}

function getAverageBlockPower(intents: EnemyIntent[], fallbackMaxHp: number): number {
  let sum = 0;
  let count = 0;
  for (const intent of intents) {
    if (intent.type === 'defend' && intent.value > 0) {
      sum += intent.value;
      count += 1;
    }
    if (typeof intent.blockValue === 'number' && intent.blockValue > 0) {
      sum += intent.blockValue;
      count += 1;
    }
  }
  return count > 0 ? sum / count : Math.max(6, Math.round(fallbackMaxHp * 0.1));
}

function scaleIntent(
  intent: EnemyIntent,
  atkRatio: number,
  blkRatio: number,
  floor: number,
  isBoss: boolean,
  isElite: boolean,
): EnemyIntent {
  const next: EnemyIntent = { ...intent };
  const roleBuffMult = isBoss ? 1.15 : isElite ? 1.08 : 1.0;

  if (
    intent.type === 'attack' ||
    intent.type === 'multi_attack' ||
    intent.type === 'attack_defend' ||
    intent.type === 'attack_debuff'
  ) {
    next.value = Math.max(1, Math.round(intent.value * atkRatio));
  } else if (intent.type === 'defend') {
    next.value = Math.max(20, Math.round(intent.value * blkRatio));
  } else if (intent.type === 'buff') {
    next.value = Math.max(10, Math.round((12 + (floor - 1) * 0.9) * roleBuffMult));
  } else if (intent.type === 'thorns') {
    next.value = Math.min(20, Math.max(8, Math.round(8 + (floor - 1) * 0.4)));
  }

  if (typeof intent.blockValue === 'number' && intent.blockValue > 0) {
    next.blockValue = Math.max(18, Math.round(intent.blockValue * blkRatio));
  }
  if (typeof intent.strengthValue === 'number' && intent.strengthValue > 0) {
    next.strengthValue = Math.max(6, Math.round((8 + (floor - 1) * 0.55) * roleBuffMult));
  }
  if (typeof intent.thornsValue === 'number' && intent.thornsValue > 0) {
    next.thornsValue = Math.min(18, Math.max(7, Math.round(8 + (floor - 1) * 0.35)));
  }
  if (typeof intent.enemySelfDamage === 'number' && intent.enemySelfDamage > 0) {
    next.enemySelfDamage = Math.max(24, Math.round(intent.enemySelfDamage * blkRatio));
  }
  if (typeof intent.healValue === 'number' && intent.healValue > 0) {
    next.healValue = Math.max(30, Math.round(intent.healValue * blkRatio));
  }

  return next;
}

export function isEndlessBossFloor(floor: number): boolean {
  return floor > 0 && floor % 5 === 0;
}

export function isEndlessEliteFloor(floor: number): boolean {
  return floor > 0 && floor % 5 === 3;
}

export function shouldTriggerEndlessEvent(clearedFloor: number): boolean {
  // Trigger dungeon events after every 2nd floor and after every Boss floor
  return clearedFloor > 0 && (clearedFloor % 2 === 0 || clearedFloor % 5 === 0);
}

export function buildEndlessEncounter(
  rawFloor: number,
  lastSpriteKey?: string | null,
): EndlessEncounter {
  const floor = Math.max(1, Math.floor(rawFloor));
  const pools = getEndlessEnemyPools();
  const isBoss = isEndlessBossFloor(floor);
  const isMajorBoss = floor % 10 === 0;
  const isElite = !isBoss && isEndlessEliteFloor(floor);

  const sourcePool = isBoss ? pools.bosses : isElite ? pools.elites : pools.regulars;

  // True endgame mode: mix enemies and bosses from all 6 chapters right from Floor 1
  let candidates = sourcePool;

  // Avoid repeating the exact same sprite back-to-back
  if (lastSpriteKey) {
    const varied = candidates.filter((entry) => entry.template.spriteKey !== lastSpriteKey);
    if (varied.length > 0) {
      candidates = varied;
    }
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? sourcePool[0];
  const baseTpl = chosen.template;

  // Endgame HP scaling: Floor 1 starts above Stage 30 (~985-1040 elites, 1760 boss) and scales infinitely
  const baseRegularHp = 1050 + (floor - 1) * 110 + Math.pow(floor - 1, 1.48) * 18;
  const roleHpMult = isBoss ? (isMajorBoss ? 2.08 : 1.85) : isElite ? 1.32 : 1.0;
  const targetMaxHp = Math.max(1050, Math.round(baseRegularHp * roleHpMult));

  // Endgame attack & block scaling normalized against each template's baseline (Stage 30 avg atk ~98-105, blk ~96-108)
  const baseTargetAtk = 100 + (floor - 1) * 8.5 + Math.pow(floor - 1, 1.25) * 1.6;
  const roleAtkMult = isBoss ? (isMajorBoss ? 1.25 : 1.18) : isElite ? 1.1 : 1.0;
  const templateAvgAtk = getAverageAttackPower(baseTpl.intents);
  const atkRatio = (baseTargetAtk * roleAtkMult) / Math.max(4, templateAvgAtk);

  const baseTargetBlk = 98 + (floor - 1) * 9.5 + Math.pow(floor - 1, 1.22) * 1.8;
  const roleBlkMult = isBoss ? 1.22 : isElite ? 1.12 : 1.0;
  const templateRefBlk = getAverageBlockPower(baseTpl.intents, baseTpl.maxHp);
  const blkRatio = (baseTargetBlk * roleBlkMult) / Math.max(4, templateRefBlk);

  const scaledIntents = baseTpl.intents.map((intent) =>
    scaleIntent(intent, atkRatio, blkRatio, floor, isBoss, isElite),
  );
  const scaledPhase2Intents = baseTpl.phase2Intents
    ? baseTpl.phase2Intents.map((intent) =>
        scaleIntent(intent, atkRatio * 1.08, blkRatio * 1.08, floor, isBoss, isElite),
      )
    : undefined;

  const scaledEnemy: EnemyTemplate = {
    ...baseTpl,
    id: `endless_f${floor}_${baseTpl.id}`,
    maxHp: targetMaxHp,
    isBoss,
    isElite,
    intents: scaledIntents,
    phase2Intents: scaledPhase2Intents,
  };

  // Endgame rewards exceeding Stage 30 (1720-2200G, 75% epic) and scaling with floor depth
  const goldMin = Math.round(1850 + (floor - 1) * 160 + Math.pow(floor - 1, 1.2) * 30);
  const goldMax = Math.round(2350 + (floor - 1) * 210 + Math.pow(floor - 1, 1.22) * 40);
  const epicChance = Math.min(0.92, 0.76 + (floor - 1) * 0.015);
  const rareChance = Math.max(0.08, 1.0 - epicChance);
  const treasureChance = isBoss
    ? Math.min(0.96, 0.82 + floor * 0.01)
    : isElite
      ? Math.min(0.85, 0.52 + floor * 0.015)
      : Math.min(0.32, 0.14 + floor * 0.008);

  return {
    floor,
    enemy: scaledEnemy,
    sourceTheme: chosen.theme,
    isBoss,
    isMajorBoss,
    isElite,
    goldMin,
    goldMax,
    rareChance,
    epicChance,
    treasureChance,
  };
}
