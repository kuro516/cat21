import type { CardTheme, TreasureCategory, TreasureRarity, TreasureRecord, TreasureTemplate } from '../types';

export const BASE_MAX_STARLIGHT = 10;

export const TREASURE_LIST: TreasureTemplate[] = [
  // === 深淵限定レリック（無限の深淵モード専用・強力な永続パッシブ効果） ===
  {
    id: 'abyss_star_crown',
    name: '深淵の星冠',
    category: 'relic',
    rarity: 'epic',
    abyssExclusive: true,
    icon: '👑',
    accentColor: '#f59e0b',
    shortEffect: '毎ターン最初にカードを使用した時、エナジー +1（1個で上限）',
    lore: '無限の深淵を統べた古の星王が戴いたとされる冠。毎ターンの初手に濃密な星力が流れ込み、手数を大きく広げる。',
    sourceHint: '無限の深淵限定：ボス撃破・エリート撃破・行商人',
    maxPassiveStacks: 1,
  },
  {
    id: 'void_astrolabe',
    name: '虚空の懐中星盤',
    category: 'relic',
    rarity: 'epic',
    abyssExclusive: true,
    icon: '🧭',
    accentColor: '#38bdf8',
    shortEffect: '戦闘開始時に手札を +2枚ドロー ＆ ブロック +8（1個で上限）',
    lore: '深淵の星図を刻んだ古代の天球儀。戦闘の幕開けに未来の展開を先読みし、潤沢な手札と堅固な障壁をもたらす。',
    sourceHint: '無限の深淵限定：ボス撃破・祝福の泉・気まぐれ採掘',
    maxPassiveStacks: 1,
  },
  {
    id: 'abyss_slayer_claw',
    name: '深淵殺しの魔爪',
    category: 'relic',
    rarity: 'epic',
    abyssExclusive: true,
    icon: '🗡️',
    accentColor: '#f43f5e',
    shortEffect: 'ボス・エリートへの与ダメージ +15%（最大2個で +30%）',
    lore: '深淵の主の鱗すら切り裂く漆黒の魔爪。強大な存在と対峙するほど、黒猫の放つ一撃が鋭利に研ぎ澄まされる。',
    sourceHint: '無限の深淵限定：ボス撃破・エリート撃破・行商人',
    maxPassiveStacks: 2,
  },
  {
    id: 'stardust_chain_ring',
    name: '星屑の連環指輪',
    category: 'relic',
    rarity: 'epic',
    abyssExclusive: true,
    icon: '💍',
    accentColor: '#c084fc',
    shortEffect: '1ターンに3枚使うたび攻撃力 +1 ＆ 手札破棄1枚ごとにブロック +3（1個で上限）',
    lore: '星の軌道を象った双環の魔導指輪。連撃のリズムと捨札の魔力を共鳴させ、攻防一体の奔流を生み出す。',
    sourceHint: '無限の深淵限定：エリート撃破・気まぐれ採掘・行商人',
    maxPassiveStacks: 1,
  },
  {
    id: 'crimson_mirror_chalice',
    name: '深紅の反射聖杯',
    category: 'relic',
    rarity: 'epic',
    abyssExclusive: true,
    icon: '🏆',
    accentColor: '#fb7185',
    shortEffect: 'HP消費時にブロック +5・攻撃力 +1 ＆ 戦闘開始時の反射 +6（1個で上限）',
    lore: '深淵の紅蓮を湛えた聖杯。自らの血を代償に振るう力を堅牢な護りと闘志へ転じ、敵の攻撃すら鏡のように跳ね返す。',
    sourceHint: '無限の深淵限定：ボス撃破・祝福の泉・気まぐれ採掘',
    maxPassiveStacks: 1,
  },

  // === 星力レリック（第6章：星力チャージ編＆無限の深淵・星力特化パッシブ） ===
  {
    id: 'celestial_star_vessel',
    name: '星穹の貯星器',
    category: 'gem',
    rarity: 'rare',
    starlightRelic: true,
    icon: '🪐',
    accentColor: '#818cf8',
    shortEffect: '1個につき星力チャージ最大値 +5 ＆ 戦闘開始時の星力 +2（最大2個で上限+10・初期星力+4）',
    lore: '幾千の星光を封じ込める古代天球の器。黒猫が蓄えられる星力の限界を大きく押し広げ、開幕から星光を宿す。',
    sourceHint: '第6章（星力チャージ編）・無限の深淵：気まぐれ採掘・祝福の泉・行商人・強敵撃破',
    maxPassiveStacks: 2,
  },
  {
    id: 'lunar_starlight_core',
    name: '月光の星力炉',
    category: 'gem',
    rarity: 'rare',
    starlightRelic: true,
    icon: '🌙',
    accentColor: '#6366f1',
    shortEffect: '1個につき毎ターン開始時に星力 +1 ＆ カード・余りエナジーによる星力獲得量 +1（最大2個で各+2）',
    lore: '月光を絶えず星力へ変換し続ける蒼銀の魔導炉。毎ターンの供給と獲得量の底上げで、星力の奔流を絶やさない。',
    sourceHint: '第6章（星力チャージ編）・無限の深淵：祝福の泉・気まぐれ採掘・エリート撃破・行商人',
    maxPassiveStacks: 2,
  },
  {
    id: 'astral_resonator_prism',
    name: '星辰共鳴の増幅鏡',
    category: 'gem',
    rarity: 'epic',
    starlightRelic: true,
    icon: '💫',
    accentColor: '#facc15',
    shortEffect: 'ターン開始時、所持中の星力を1.5倍に増幅（切上げ・上限まで）＆ 星力5以上で毎ターン攻撃力 +1（1個で上限）',
    lore: '星々の波動を幾重にも反射・増幅させる黄金の共鳴鏡。蓄えた星力がターンを跨ぐたびに膨れ上がり、闘志まで研ぎ澄ます。',
    sourceHint: '第6章（星力チャージ編）・無限の深淵：ボス撃破・エリート撃破・行商人・祝福の泉',
    maxPassiveStacks: 1,
  },
  {
    id: 'comet_discharge_charm',
    name: '流星解放の護符',
    category: 'gem',
    rarity: 'epic',
    starlightRelic: true,
    icon: '☄️',
    accentColor: '#38bdf8',
    shortEffect: '星力を消費するたび、消費星力1につきブロック +3 ＆ 敵に 4 追加ダメージ（最大2個で盾+6・追撃8）',
    lore: '流星の軌跡を刻み込んだ蒼金の護符。星力を解き放つ瞬間に星屑の障壁と追撃の流星群を同時に呼び起こす。',
    sourceHint: '第6章（星力チャージ編）・無限の深淵：ボス撃破・エリート撃破・気まぐれ採掘・行商人',
    maxPassiveStacks: 2,
  },

  // === 宝石・遺物（永続パッシブ効果） ===
  {
    id: 'stardust_gem',
    name: '星屑の宝石',
    category: 'gem',
    rarity: 'rare',
    icon: '💎',
    accentColor: '#38bdf8',
    shortEffect: '1個につき永久に最大HP +5',
    lore: '星降る洞窟の奥底で結晶化した蒼い宝石。持つ者の生命力を静かに底上げする。',
    sourceHint: '気まぐれ採掘・ボス撃破・祝福の泉',
  },
  {
    id: 'crimson_star_gem',
    name: '紅蓮の星玉',
    category: 'gem',
    rarity: 'epic',
    icon: '♦️',
    accentColor: '#f43f5e',
    shortEffect: '1個につき戦闘開始時の攻撃力 +1（最大+5）',
    lore: '深層のマグマと星光が交わる場所で生まれる真紅の宝玉。内に秘めた闘志が爪を鋭くする。',
    sourceHint: 'エリート撃破・ボス撃破・気まぐれ採掘',
    maxPassiveStacks: 5,
  },
  {
    id: 'azure_aegis_gem',
    name: '蒼穹の護石',
    category: 'gem',
    rarity: 'rare',
    icon: '🛡️',
    accentColor: '#60a5fa',
    shortEffect: '1個につき戦闘開始時のブロック +2（最大+10）',
    lore: '澄んだ蒼光を放つ守護の鉱石。戦闘の初めに柔らかな障壁で黒猫を包み込む。',
    sourceHint: '気まぐれ採掘・祝福の泉・エリート撃破',
    maxPassiveStacks: 5,
  },
  {
    id: 'golden_fortune_gem',
    name: '黄金鉱の星石',
    category: 'gem',
    rarity: 'rare',
    icon: '🌟',
    accentColor: '#f59e0b',
    shortEffect: '1個につき獲得ゴールド +10%（最大+50%）',
    lore: '黄金脈の核に宿るまばゆい星石。財宝の匂いを引き寄せ、実りを豊かにする。',
    sourceHint: '気まぐれ採掘・ボス撃破・行商人',
    maxPassiveStacks: 5,
  },
  {
    id: 'smith_old_hammer',
    name: '鍛冶師の古槌',
    category: 'gem',
    rarity: 'epic',
    icon: '🔨',
    accentColor: '#fb923c',
    shortEffect: '1個につきカード強化費用 -5%（最大-25%）',
    lore: 'いにしえのカード鍛冶師が愛用した刻印入りの小槌。鍛冶場の火を効率よく操れるようになる。',
    sourceHint: 'エリート撃破・ボス撃破・行商人',
    maxPassiveStacks: 5,
  },
  {
    id: 'moonshadow_pocket_watch',
    name: '月影の懐中時計',
    category: 'gem',
    rarity: 'rare',
    icon: '⏱️',
    accentColor: '#818cf8',
    shortEffect: '1個につき1ターン目のドロー枚数 +1（最大+3）',
    lore: '月の満ち欠けを静かに刻む銀の懐中時計。戦闘の幕開けに時の流れを緩め、初動の手札を整えてくれる。',
    sourceHint: '気まぐれ採掘・祝福の泉・行商人',
    maxPassiveStacks: 3,
  },
  {
    id: 'starcat_bell',
    name: '星猫の鈴',
    category: 'gem',
    rarity: 'rare',
    icon: '🔔',
    accentColor: '#34d399',
    shortEffect: '1個につき戦闘勝利時にHP +4 回復（最大+20）',
    lore: '澄んだ星音を響かせる小さな鈴。強敵を退けたあと、黒猫の疲れをやさしく癒やしてくれる。',
    sourceHint: '祝福の泉・気まぐれ採掘・ボス撃破',
    maxPassiveStacks: 5,
  },
  {
    id: 'arcane_prism',
    name: '魔導のプリズム',
    category: 'gem',
    rarity: 'epic',
    icon: '💠',
    accentColor: '#e879f9',
    shortEffect: '1個につきレア・エピックカードのドロップ率 +4%（最大+20%）',
    lore: '七色の魔力を屈折させる結晶プリズム。戦利品に宿る希少な魔力を引き寄せ、高品質なカードに出会いやすくする。',
    sourceHint: 'エリート撃破・ボス撃破・行商人',
    maxPassiveStacks: 5,
  },
  {
    id: 'resonant_star_crystal',
    name: '共鳴の星晶',
    category: 'gem',
    rarity: 'epic',
    icon: '✴️',
    accentColor: '#fb7185',
    shortEffect: '1個につき毎ターン最初のアタックダメージ +2（最大+10）',
    lore: '魔力の波動に共鳴して脈打つ紅水晶。毎ターン最初に放つ攻撃に星光の刃を乗せる。',
    sourceHint: 'エリート撃破・ボス撃破・気まぐれ採掘',
    maxPassiveStacks: 5,
  },
  {
    id: 'thorn_meteor_shard',
    name: '棘星の欠片',
    category: 'gem',
    rarity: 'rare',
    icon: '🌵',
    accentColor: '#a3e635',
    shortEffect: '1個につき戦闘開始時の反射 +2（最大+10）',
    lore: '鋭い結晶の棘を宿した流星の欠片。戦闘開始時から反撃のオーラを纏い、攻撃してきた敵を傷つける。',
    sourceHint: '気まぐれ採掘・エリート撃破・行商人',
    maxPassiveStacks: 5,
  },

  // === めずらしい収集品（鑑賞・拠点で売却可能） ===
  {
    id: 'ancient_cat_crest',
    name: '古代黒猫の紋章',
    category: 'curio',
    rarity: 'epic',
    icon: '🐾',
    accentColor: '#c084fc',
    shortEffect: '希少な収集品（拠点で 140G で売却可能）',
    lore: 'かつて星降る洞窟を拓いた伝説の黒猫冒険家が遺した銀の紋章。気高い輝きを放つ。',
    sourceHint: 'エリート撃破・ボス撃破・気まぐれ採掘',
    sellPrice: 140,
  },
  {
    id: 'abyss_crystal_shard',
    name: '深淵の結晶片',
    category: 'curio',
    rarity: 'rare',
    icon: '🔮',
    accentColor: '#a855f7',
    shortEffect: '希少な収集品（拠点で 80G で売却可能）',
    lore: '深淵の鉱脈から削り出された紫水晶の欠片。光を当てると星雲のような模様が浮かぶ。',
    sourceHint: '気まぐれ採掘・エリート撃破',
    sellPrice: 80,
  },
  {
    id: 'starfall_amber',
    name: '星降りの琥珀',
    category: 'curio',
    rarity: 'rare',
    icon: '✨',
    accentColor: '#fbbf24',
    shortEffect: '希少な収集品（拠点で 65G で売却可能）',
    lore: '幾千年もの歳月を経て星の光ごと閉じ込められた黄金色の琥珀。収集家に人気が高い。',
    sourceHint: '気まぐれ採掘・祝福の泉・行商人',
    sellPrice: 65,
  },
];

export const ABYSS_RELIC_LIST: TreasureTemplate[] = TREASURE_LIST.filter((t) =>
  Boolean(t.abyssExclusive),
);

export const STARLIGHT_RELIC_LIST: TreasureTemplate[] = TREASURE_LIST.filter((t) =>
  Boolean(t.starlightRelic),
);

export const TREASURE_TEMPLATES: Record<string, TreasureTemplate> = Object.fromEntries(
  TREASURE_LIST.map((t) => [t.id, t]),
);

export interface PassiveTreasureBonuses {
  bonusMaxHp: number;
  bonusStartStrength: number;
  bonusStartBlock: number;
  goldBonusPercent: number;
  upgradeDiscountPercent: number;
  bonusFirstTurnDraw: number;
  postBattleHeal: number;
  lootRarityBonusPercent: number;
  firstAttackBonusDamage: number;
  bonusStartReflect: number;
  // Endless-exclusive Abyss Relic passives
  firstCardEnergyGain: number;
  abyssStartDraw: number;
  abyssStartBlock: number;
  bossEliteDamageBonusPercent: number;
  combo3StrengthGain: number;
  discardBlockGain: number;
  bloodCostBlockGain: number;
  bloodCostStrengthGain: number;
  abyssStartReflect: number;
  // Chapter 6 Starlight Charge Relic passives
  bonusMaxStarlight: number;
  bonusStartStarlight: number;
  bonusTurnStartStarlight: number;
  bonusStarlightGainAmp: number;
  starlightTurnStartAmplify: number;
  starlightTurnStartStrength: number;
  starlightSpendBlockPerPoint: number;
  starlightSpendDamagePerPoint: number;
}

export function getTreasureOwnedCount(
  treasures: Record<string, TreasureRecord> | undefined,
  id: string,
): number {
  const rec = treasures?.[id];
  if (!rec || !Number.isFinite(rec.owned) || rec.owned <= 0) return 0;
  return Math.floor(rec.owned);
}

export function getTreasureDiscoveredCount(
  treasures: Record<string, TreasureRecord> | undefined,
  id: string,
): number {
  const rec = treasures?.[id];
  if (!rec || !Number.isFinite(rec.discovered) || rec.discovered <= 0) return 0;
  return Math.floor(rec.discovered);
}

export function getPassiveTreasureBonuses(
  treasures: Record<string, TreasureRecord> | undefined,
  starlitGemsFallback = 0,
): PassiveTreasureBonuses {
  const stardustCount = Math.max(
    getTreasureOwnedCount(treasures, 'stardust_gem'),
    Math.max(0, Math.floor(starlitGemsFallback)),
  );
  const crimsonCount = Math.min(5, getTreasureOwnedCount(treasures, 'crimson_star_gem'));
  const azureCount = Math.min(5, getTreasureOwnedCount(treasures, 'azure_aegis_gem'));
  const goldenCount = Math.min(5, getTreasureOwnedCount(treasures, 'golden_fortune_gem'));
  const hammerCount = Math.min(5, getTreasureOwnedCount(treasures, 'smith_old_hammer'));
  const watchCount = Math.min(3, getTreasureOwnedCount(treasures, 'moonshadow_pocket_watch'));
  const bellCount = Math.min(5, getTreasureOwnedCount(treasures, 'starcat_bell'));
  const prismCount = Math.min(5, getTreasureOwnedCount(treasures, 'arcane_prism'));
  const resonantCount = Math.min(5, getTreasureOwnedCount(treasures, 'resonant_star_crystal'));
  const thornCount = Math.min(5, getTreasureOwnedCount(treasures, 'thorn_meteor_shard'));

  // Endless-exclusive Abyss Relics
  const crownCount = Math.min(1, getTreasureOwnedCount(treasures, 'abyss_star_crown'));
  const astrolabeCount = Math.min(1, getTreasureOwnedCount(treasures, 'void_astrolabe'));
  const slayerClawCount = Math.min(2, getTreasureOwnedCount(treasures, 'abyss_slayer_claw'));
  const chainRingCount = Math.min(1, getTreasureOwnedCount(treasures, 'stardust_chain_ring'));
  const chaliceCount = Math.min(1, getTreasureOwnedCount(treasures, 'crimson_mirror_chalice'));

  // Chapter 6 Starlight Charge Relics
  const vesselCount = Math.min(2, getTreasureOwnedCount(treasures, 'celestial_star_vessel'));
  const lunarCoreCount = Math.min(2, getTreasureOwnedCount(treasures, 'lunar_starlight_core'));
  const resonatorCount = Math.min(1, getTreasureOwnedCount(treasures, 'astral_resonator_prism'));
  const cometCharmCount = Math.min(2, getTreasureOwnedCount(treasures, 'comet_discharge_charm'));

  return {
    bonusMaxHp: stardustCount * 5,
    bonusStartStrength: crimsonCount * 1,
    bonusStartBlock: azureCount * 2,
    goldBonusPercent: goldenCount * 10,
    upgradeDiscountPercent: hammerCount * 5,
    bonusFirstTurnDraw: watchCount * 1,
    postBattleHeal: bellCount * 4,
    lootRarityBonusPercent: prismCount * 4,
    firstAttackBonusDamage: resonantCount * 2,
    bonusStartReflect: thornCount * 2,
    firstCardEnergyGain: crownCount * 1,
    abyssStartDraw: astrolabeCount * 2,
    abyssStartBlock: astrolabeCount * 8,
    bossEliteDamageBonusPercent: slayerClawCount * 15,
    combo3StrengthGain: chainRingCount * 1,
    discardBlockGain: chainRingCount * 3,
    bloodCostBlockGain: chaliceCount * 5,
    bloodCostStrengthGain: chaliceCount * 1,
    abyssStartReflect: chaliceCount * 6,
    bonusMaxStarlight: vesselCount * 5,
    bonusStartStarlight: vesselCount * 2,
    bonusTurnStartStarlight: lunarCoreCount * 1,
    bonusStarlightGainAmp: lunarCoreCount * 1,
    starlightTurnStartAmplify: resonatorCount * 1,
    starlightTurnStartStrength: resonatorCount * 1,
    starlightSpendBlockPerPoint: cometCharmCount * 3,
    starlightSpendDamagePerPoint: cometCharmCount * 4,
  };
}

export function getDiscoveredTreasureTypeCount(
  treasures: Record<string, TreasureRecord> | undefined,
  starlitGemsFallback = 0,
): number {
  let count = 0;
  for (const t of TREASURE_LIST) {
    const disc = getTreasureDiscoveredCount(treasures, t.id);
    if (disc > 0 || (t.id === 'stardust_gem' && starlitGemsFallback > 0)) {
      count += 1;
    }
  }
  return count;
}

export function getDiscoveredAbyssRelicCount(
  treasures: Record<string, TreasureRecord> | undefined,
): number {
  let count = 0;
  for (const t of ABYSS_RELIC_LIST) {
    if (getTreasureDiscoveredCount(treasures, t.id) > 0) {
      count += 1;
    }
  }
  return count;
}

export function getDiscoveredStarlightRelicCount(
  treasures: Record<string, TreasureRecord> | undefined,
): number {
  let count = 0;
  for (const t of STARLIGHT_RELIC_LIST) {
    if (getTreasureDiscoveredCount(treasures, t.id) > 0) {
      count += 1;
    }
  }
  return count;
}

export function getTreasureRarityLabel(rarity: TreasureRarity): string {
  return rarity === 'epic' ? 'エピック' : 'レア';
}

export function getTreasureCategoryLabel(category: TreasureCategory): string {
  if (category === 'relic') return '深淵レリック';
  return category === 'gem' ? '宝石・遺物' : '収集品';
}

export type TreasureDropSource = 'mining' | 'elite' | 'boss' | 'fountain' | 'merchant';

// Normal drop pools (Stages 1–25 + base pool for Chapter 6 & Endless). Never includes abyssExclusive relics.
const WEIGHTED_POOLS: Record<TreasureDropSource, Array<{ id: string; weight: number }>> = {
  mining: [
    { id: 'stardust_gem', weight: 20 },
    { id: 'azure_aegis_gem', weight: 13 },
    { id: 'golden_fortune_gem', weight: 12 },
    { id: 'moonshadow_pocket_watch', weight: 12 },
    { id: 'starcat_bell', weight: 11 },
    { id: 'thorn_meteor_shard', weight: 11 },
    { id: 'abyss_crystal_shard', weight: 14 },
    { id: 'starfall_amber', weight: 14 },
    { id: 'crimson_star_gem', weight: 7 },
    { id: 'resonant_star_crystal', weight: 7 },
    { id: 'smith_old_hammer', weight: 6 },
    { id: 'ancient_cat_crest', weight: 5 },
  ],
  elite: [
    { id: 'crimson_star_gem', weight: 15 },
    { id: 'smith_old_hammer', weight: 13 },
    { id: 'arcane_prism', weight: 14 },
    { id: 'resonant_star_crystal', weight: 14 },
    { id: 'thorn_meteor_shard', weight: 12 },
    { id: 'azure_aegis_gem', weight: 12 },
    { id: 'abyss_crystal_shard', weight: 14 },
    { id: 'ancient_cat_crest', weight: 12 },
    { id: 'stardust_gem', weight: 8 },
  ],
  boss: [
    { id: 'stardust_gem', weight: 20 },
    { id: 'crimson_star_gem', weight: 14 },
    { id: 'arcane_prism', weight: 14 },
    { id: 'resonant_star_crystal', weight: 14 },
    { id: 'golden_fortune_gem', weight: 12 },
    { id: 'smith_old_hammer', weight: 12 },
    { id: 'starcat_bell', weight: 11 },
    { id: 'ancient_cat_crest', weight: 11 },
    { id: 'azure_aegis_gem', weight: 8 },
  ],
  fountain: [
    { id: 'starcat_bell', weight: 24 },
    { id: 'moonshadow_pocket_watch', weight: 22 },
    { id: 'azure_aegis_gem', weight: 20 },
    { id: 'starfall_amber', weight: 18 },
    { id: 'stardust_gem', weight: 16 },
  ],
  merchant: [
    { id: 'golden_fortune_gem', weight: 16 },
    { id: 'smith_old_hammer', weight: 15 },
    { id: 'moonshadow_pocket_watch', weight: 15 },
    { id: 'arcane_prism', weight: 12 },
    { id: 'thorn_meteor_shard', weight: 13 },
    { id: 'azure_aegis_gem', weight: 13 },
    { id: 'starfall_amber', weight: 14 },
    { id: 'abyss_crystal_shard', weight: 10 },
    { id: 'ancient_cat_crest', weight: 7 },
  ],
};

// Chapter 6 (Starlight Charge theme, stages 26–30) & Endless Abyss Starlight Relic drop pools
const STARLIGHT_RELIC_POOLS: Record<TreasureDropSource, Array<{ id: string; weight: number }>> = {
  boss: [
    { id: 'astral_resonator_prism', weight: 22 },
    { id: 'comet_discharge_charm', weight: 22 },
    { id: 'celestial_star_vessel', weight: 18 },
    { id: 'lunar_starlight_core', weight: 18 },
  ],
  elite: [
    { id: 'comet_discharge_charm', weight: 20 },
    { id: 'astral_resonator_prism', weight: 18 },
    { id: 'lunar_starlight_core', weight: 18 },
    { id: 'celestial_star_vessel', weight: 16 },
  ],
  mining: [
    { id: 'celestial_star_vessel', weight: 22 },
    { id: 'lunar_starlight_core', weight: 20 },
    { id: 'comet_discharge_charm', weight: 14 },
    { id: 'astral_resonator_prism', weight: 10 },
  ],
  fountain: [
    { id: 'lunar_starlight_core', weight: 24 },
    { id: 'celestial_star_vessel', weight: 22 },
    { id: 'astral_resonator_prism', weight: 16 },
  ],
  merchant: [
    { id: 'celestial_star_vessel', weight: 20 },
    { id: 'lunar_starlight_core', weight: 20 },
    { id: 'comet_discharge_charm', weight: 18 },
    { id: 'astral_resonator_prism', weight: 16 },
  ],
};

// Endless-only bonus relic entries merged ONLY when isEndless === true
const ENDLESS_RELIC_POOLS: Record<TreasureDropSource, Array<{ id: string; weight: number }>> = {
  boss: [
    { id: 'abyss_star_crown', weight: 22 },
    { id: 'void_astrolabe', weight: 20 },
    { id: 'abyss_slayer_claw', weight: 22 },
    { id: 'crimson_mirror_chalice', weight: 18 },
    { id: 'stardust_chain_ring', weight: 14 },
  ],
  elite: [
    { id: 'abyss_slayer_claw', weight: 20 },
    { id: 'stardust_chain_ring', weight: 20 },
    { id: 'abyss_star_crown', weight: 16 },
    { id: 'crimson_mirror_chalice', weight: 14 },
    { id: 'void_astrolabe', weight: 12 },
  ],
  mining: [
    { id: 'void_astrolabe', weight: 15 },
    { id: 'stardust_chain_ring', weight: 15 },
    { id: 'crimson_mirror_chalice', weight: 14 },
    { id: 'abyss_slayer_claw', weight: 10 },
    { id: 'abyss_star_crown', weight: 10 },
  ],
  fountain: [
    { id: 'void_astrolabe', weight: 24 },
    { id: 'crimson_mirror_chalice', weight: 22 },
    { id: 'abyss_star_crown', weight: 14 },
  ],
  merchant: [
    { id: 'abyss_star_crown', weight: 18 },
    { id: 'abyss_slayer_claw', weight: 18 },
    { id: 'stardust_chain_ring', weight: 18 },
    { id: 'void_astrolabe', weight: 15 },
    { id: 'crimson_mirror_chalice', weight: 15 },
  ],
};

export function isTreasureAtMaxStacks(
  tpl: TreasureTemplate | undefined,
  treasures: Record<string, TreasureRecord> | undefined,
  starlitGemsFallback = 0,
): boolean {
  if (!tpl || !tpl.maxPassiveStacks || tpl.maxPassiveStacks <= 0) return false;
  const owned =
    tpl.id === 'stardust_gem'
      ? Math.max(
          getTreasureOwnedCount(treasures, tpl.id),
          Math.max(0, Math.floor(starlitGemsFallback)),
        )
      : getTreasureOwnedCount(treasures, tpl.id);
  return owned >= tpl.maxPassiveStacks;
}

export function rollTreasureDrop(
  source: TreasureDropSource,
  treasures?: Record<string, TreasureRecord>,
  isEndless = false,
  stageTheme?: CardTheme,
): TreasureTemplate | null {
  const basePool = WEIGHTED_POOLS[source] ?? WEIGHTED_POOLS.mining;
  const includeStarlightPool = stageTheme === 'starlight' || isEndless;
  const starlightPool = includeStarlightPool
    ? (STARLIGHT_RELIC_POOLS[source] ?? []).map((entry) => ({
        id: entry.id,
        // Slightly higher focus in Chapter 6 itself, balanced alongside Abyss Relics in Endless
        weight: stageTheme === 'starlight' && !isEndless ? entry.weight * 1.25 : entry.weight * 0.85,
      }))
    : [];
  const endlessPool = isEndless ? (ENDLESS_RELIC_POOLS[source] ?? []) : [];
  let eligiblePool = [...basePool, ...starlightPool, ...endlessPool].filter((entry) => {
    const tpl = TREASURE_TEMPLATES[entry.id];
    if (!tpl) return false;
    // Guarantee abyss-exclusive relics never drop outside Endless mode
    if (tpl.abyssExclusive && !isEndless) return false;
    // Exclude any relic/treasure that has already reached its effect stack cap
    if (isTreasureAtMaxStacks(tpl, treasures)) return false;
    return true;
  });

  // Safe fallback if every candidate in the pool has reached its cap:
  // pick from sellable curios first, then any remaining uncapped treasure
  if (eligiblePool.length === 0) {
    const curioFallbacks = TREASURE_LIST.filter(
      (t) => t.category === 'curio' && !isTreasureAtMaxStacks(t, treasures),
    );
    if (curioFallbacks.length > 0) {
      eligiblePool = curioFallbacks.map((t) => ({
        id: t.id,
        weight: t.rarity === 'epic' ? 25 : 40,
      }));
    } else {
      const uncappedFallbacks = TREASURE_LIST.filter(
        (t) => (!t.abyssExclusive || isEndless) && !isTreasureAtMaxStacks(t, treasures),
      );
      eligiblePool = uncappedFallbacks.map((t) => ({
        id: t.id,
        weight: 10,
      }));
    }
  }

  if (eligiblePool.length === 0) {
    return null;
  }

  // Boost undiscovered treasures (especially Abyss & Starlight Relics)
  const adjusted = eligiblePool.map((entry) => {
    const tpl = TREASURE_TEMPLATES[entry.id];
    const isUndiscovered = getTreasureDiscoveredCount(treasures, entry.id) === 0;
    const mult = isUndiscovered
      ? tpl?.abyssExclusive
        ? 1.85
        : tpl?.starlightRelic
          ? 1.75
          : 1.45
      : 1;
    return {
      id: entry.id,
      weight: entry.weight * mult,
    };
  });

  const totalWeight = adjusted.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0) {
    return TREASURE_TEMPLATES[adjusted[0].id] ?? null;
  }
  let roll = Math.random() * totalWeight;
  for (const entry of adjusted) {
    roll -= entry.weight;
    if (roll <= 0) {
      return TREASURE_TEMPLATES[entry.id] ?? null;
    }
  }
  return TREASURE_TEMPLATES[adjusted[0].id] ?? null;
}
