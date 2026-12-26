import type { CardAffix, CardInstance, CardRarity, CardTemplate, CardTheme } from '../types';

export const CARD_TEMPLATES: Record<string, CardTemplate> = {
  strike: {
    templateId: 'strike',
    name: 'ストライク',
    type: 'attack',
    baseCost: 1,
    baseDamage: 9,
    damagePerLevel: 4,
  },
  defend: {
    templateId: 'defend',
    name: '防御',
    type: 'skill',
    baseCost: 1,
    baseBlock: 8,
    blockPerLevel: 3,
  },
  heavy_strike: {
    templateId: 'heavy_strike',
    name: '強撃',
    type: 'attack',
    baseCost: 2,
    baseDamage: 21,
    damagePerLevel: 6,
  },
  shield_bash: {
    templateId: 'shield_bash',
    name: '盾撃',
    type: 'attack',
    baseCost: 1,
    baseDamage: 8,
    baseBlock: 8,
    damagePerLevel: 3,
    blockPerLevel: 3,
  },
  twin_slash: {
    templateId: 'twin_slash',
    name: '連斬',
    type: 'attack',
    baseCost: 1,
    baseDamage: 6,
    hits: 2,
    damagePerLevel: 2,
  },
  meditate: {
    templateId: 'meditate',
    name: '瞑想',
    type: 'skill',
    baseCost: 1,
    baseBlock: 8,
    baseDraw: 1,
    blockPerLevel: 3,
  },
  iron_wall: {
    templateId: 'iron_wall',
    name: '鉄壁',
    type: 'skill',
    baseCost: 2,
    baseBlock: 20,
    blockPerLevel: 6,
  },
  cat_claw_rush: {
    templateId: 'cat_claw_rush',
    name: '猫爪ラッシュ',
    type: 'attack',
    baseCost: 1,
    baseDamage: 5,
    hits: 3,
    damagePerLevel: 2,
    minRarity: 'rare',
  },
  stardust_guard: {
    templateId: 'stardust_guard',
    name: '星屑の守り',
    type: 'skill',
    baseCost: 1,
    baseBlock: 12,
    baseHeal: 5,
    blockPerLevel: 4,
    healPerLevel: 2,
    minRarity: 'rare',
  },
  crystal_cleave: {
    templateId: 'crystal_cleave',
    name: '結晶斬り',
    type: 'attack',
    baseCost: 2,
    baseDamage: 24,
    baseDraw: 2,
    damagePerLevel: 7,
    minRarity: 'rare',
  },
  abyss_wave: {
    templateId: 'abyss_wave',
    name: '深淵の波動',
    type: 'attack',
    baseCost: 2,
    baseDamage: 28,
    baseBlock: 12,
    damagePerLevel: 7,
    blockPerLevel: 4,
    minRarity: 'epic',
  },
  mana_charge: {
    templateId: 'mana_charge',
    name: '魔力充填',
    type: 'skill',
    baseCost: 1,
    baseEnergyGain: 1,
    baseBlock: 11,
    blockPerLevel: 3,
    minRarity: 'rare',
  },
  shadow_step: {
    templateId: 'shadow_step',
    name: '影歩み',
    type: 'skill',
    baseCost: 1,
    baseBlock: 11,
    baseStrength: 3,
    blockPerLevel: 4,
    minRarity: 'rare',
  },
  cursed_blade: {
    templateId: 'cursed_blade',
    name: '呪いの宝剣',
    type: 'curse',
    baseCost: 1,
    baseDamage: 28,
    selfDamage: 3,
    damagePerLevel: 7,
    minRarity: 'epic',
  },
  // === 手札破棄テーマ（ステージ6〜10ドロップ） ===
  discard_slash: {
    templateId: 'discard_slash',
    name: '捨札斬り',
    type: 'attack',
    theme: 'discard',
    baseCost: 1,
    discardCount: 1,
    baseDamage: 21,
    damagePerLevel: 5,
  },
  desperate_shield: {
    templateId: 'desperate_shield',
    name: '決死の盾',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    discardCount: 1,
    baseBlock: 21,
    blockPerLevel: 5,
  },
  shadow_blade: {
    templateId: 'shadow_blade',
    name: '影の刃',
    type: 'attack',
    theme: 'discard',
    baseCost: 1,
    baseDamage: 10,
    damagePerLevel: 3,
    onDiscardDamage: 16,
    onDiscardStrength: 1,
    onDiscardPerLevel: 4,
  },
  scrap_barrier: {
    templateId: 'scrap_barrier',
    name: '残滓の障壁',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    baseBlock: 10,
    blockPerLevel: 3,
    onDiscardBlock: 18,
    onDiscardPerLevel: 5,
  },
  oblivion_insight: {
    templateId: 'oblivion_insight',
    name: '忘却の知恵',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    baseBlock: 8,
    blockPerLevel: 3,
    onDiscardBlock: 10,
    onDiscardDraw: 1,
    onDiscardPerLevel: 3,
  },
  phantom_draw: {
    templateId: 'phantom_draw',
    name: '幻影の入替',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    discardCount: 1,
    baseDraw: 1,
    baseBlock: 17,
    blockPerLevel: 5,
    minRarity: 'rare',
  },
  mana_conversion: {
    templateId: 'mana_conversion',
    name: '魔力変換',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    discardCount: 2,
    baseBlock: 18,
    blockPerLevel: 5,
    baseEnergyGain: 1,
    baseStrength: 2,
    minRarity: 'rare',
  },
  all_out_throw: {
    templateId: 'all_out_throw',
    name: '全力投擲',
    type: 'attack',
    theme: 'discard',
    baseCost: 2,
    discardAll: true,
    damagePerDiscard: 16,
    damagePerDiscardPerLevel: 4,
    minRarity: 'rare',
  },
  ember_soul: {
    templateId: 'ember_soul',
    name: '熾火の魂',
    type: 'skill',
    theme: 'discard',
    baseCost: 1,
    baseStrength: 2,
    baseBlock: 11,
    blockPerLevel: 3,
    onDiscardBlock: 12,
    onDiscardEnergy: 1,
    onDiscardStrength: 1,
    onDiscardPerLevel: 3,
    minRarity: 'rare',
  },
  abyss_torrent: {
    templateId: 'abyss_torrent',
    name: '深淵の奔流',
    type: 'attack',
    theme: 'discard',
    baseCost: 2,
    discardAll: true,
    damagePerDiscard: 18,
    damagePerDiscardPerLevel: 5,
    blockPerDiscard: 9,
    blockPerDiscardPerLevel: 3,
    minRarity: 'epic',
  },
  void_reaper: {
    templateId: 'void_reaper',
    name: '虚無の刈り手',
    type: 'attack',
    theme: 'discard',
    baseCost: 1,
    discardCount: 2,
    baseDamage: 20,
    damagePerLevel: 5,
    baseStrength: 2,
    damagePerTotalDiscarded: 4,
    damagePerTotalDiscardedPerLevel: 1,
    minRarity: 'epic',
  },
  ash_requiem: {
    templateId: 'ash_requiem',
    name: '灰燼のレクイエム',
    type: 'attack',
    theme: 'discard',
    baseCost: 2,
    baseDamage: 12,
    hits: 2,
    damagePerLevel: 3,
    damagePerTotalDiscarded: 2,
    damagePerTotalDiscardedPerLevel: 1,
    baseBlock: 12,
    blockPerLevel: 3,
    blockPerTotalDiscarded: 2,
    blockPerTotalDiscardedPerLevel: 1,
    minRarity: 'epic',
  },
  // === HP消費テーマ（ステージ11〜15ドロップ） ===
  blood_slash: {
    templateId: 'blood_slash',
    name: '血の斬撃',
    type: 'attack',
    theme: 'blood',
    baseCost: 1,
    selfDamage: 3,
    baseDamage: 20,
    damagePerLevel: 5,
  },
  flesh_shield: {
    templateId: 'flesh_shield',
    name: '肉体の盾',
    type: 'skill',
    theme: 'blood',
    baseCost: 1,
    selfDamage: 4,
    baseBlock: 21,
    blockPerLevel: 5,
  },
  berserker_flurry: {
    templateId: 'berserker_flurry',
    name: '狂戦士の連撃',
    type: 'attack',
    theme: 'blood',
    baseCost: 1,
    selfDamage: 4,
    baseDamage: 11,
    hits: 2,
    damagePerLevel: 4,
  },
  life_drain: {
    templateId: 'life_drain',
    name: '生命吸収',
    type: 'attack',
    theme: 'blood',
    baseCost: 1,
    baseDamage: 12,
    damagePerLevel: 4,
    baseHeal: 7,
    healPerLevel: 2,
  },
  blood_pact: {
    templateId: 'blood_pact',
    name: '血の契約',
    type: 'skill',
    theme: 'blood',
    baseCost: 1,
    selfDamage: 3,
    baseEnergyGain: 1,
    baseBlock: 12,
    blockPerLevel: 4,
    baseDraw: 1,
    minRarity: 'rare',
  },
  last_stand: {
    templateId: 'last_stand',
    name: '背水の陣',
    type: 'skill',
    theme: 'blood',
    baseCost: 1,
    selfDamage: 5,
    baseBlock: 18,
    blockPerLevel: 5,
    baseStrength: 4,
    minRarity: 'rare',
  },
  desperation_blade: {
    templateId: 'desperation_blade',
    name: '窮地の刃',
    type: 'attack',
    theme: 'blood',
    baseCost: 1,
    baseDamage: 17,
    damagePerLevel: 5,
    lowHpDoubleDamage: true,
    minRarity: 'rare',
  },
  blood_renewal: {
    templateId: 'blood_renewal',
    name: '鮮血の再生',
    type: 'skill',
    theme: 'blood',
    baseCost: 1,
    baseBlock: 13,
    blockPerLevel: 4,
    baseHeal: 8,
    healPerLevel: 3,
    minRarity: 'rare',
  },
  do_or_die_strike: {
    templateId: 'do_or_die_strike',
    name: '命懸けの一撃',
    type: 'attack',
    theme: 'blood',
    baseCost: 2,
    selfDamage: 5,
    baseDamage: 44,
    damagePerLevel: 11,
    minRarity: 'epic',
  },
  blood_thirst: {
    templateId: 'blood_thirst',
    name: '血の渇望',
    type: 'attack',
    theme: 'blood',
    baseCost: 1,
    baseDamage: 15,
    damagePerLevel: 4,
    damagePerHpSpentCount: 9,
    damagePerHpSpentCountPerLevel: 3,
    minRarity: 'epic',
  },
  crimson_reckoning: {
    templateId: 'crimson_reckoning',
    name: '鮮血の報い',
    type: 'attack',
    theme: 'blood',
    baseCost: 2,
    baseDamage: 20,
    damagePerLevel: 5,
    damagePerHpSpentCount: 8,
    damagePerHpSpentCountPerLevel: 2,
    baseBlock: 14,
    blockPerLevel: 4,
    blockPerHpSpentCount: 5,
    blockPerHpSpentCountPerLevel: 2,
    minRarity: 'rare',
  },
  // === 連撃・幻影トークン（戦闘中生成カード・消滅） ===
  phantom_slash: {
    templateId: 'phantom_slash',
    name: '幻影斬り',
    type: 'attack',
    theme: 'combo',
    isToken: true,
    ethereal: true,
    baseCost: 0,
    baseDamage: 5,
    damagePerLevel: 2,
  },
  // === 連撃・幻影テーマ（ステージ16〜20ドロップ） ===
  shadow_clone: {
    templateId: 'shadow_clone',
    name: '影分身',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 7,
    blockPerLevel: 3,
    generatePhantomCount: 2,
  },
  afterimage_step: {
    templateId: 'afterimage_step',
    name: '残像ステップ',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 11,
    blockPerLevel: 4,
    generatePhantomCount: 1,
  },
  phantom_feint: {
    templateId: 'phantom_feint',
    name: '幻影突き',
    type: 'attack',
    theme: 'combo',
    baseCost: 1,
    baseDamage: 11,
    damagePerLevel: 4,
    generatePhantomCount: 1,
  },
  combo_finisher: {
    templateId: 'combo_finisher',
    name: '連撃の極み',
    type: 'attack',
    theme: 'combo',
    baseCost: 1,
    baseDamage: 8,
    damagePerLevel: 3,
    damagePerCardPlayed: 5,
    damagePerCardPlayedPerLevel: 2,
  },
  gale_flash: {
    templateId: 'gale_flash',
    name: '疾風迅雷',
    type: 'attack',
    theme: 'combo',
    baseCost: 1,
    baseDamage: 12,
    damagePerLevel: 4,
    comboThreshold: 3,
    comboBonusDamage: 12,
    comboBonusDamagePerLevel: 4,
    comboBonusDraw: 1,
    minRarity: 'rare',
  },
  zanshin_bulwark: {
    templateId: 'zanshin_bulwark',
    name: '残心・鉄壁',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 9,
    blockPerLevel: 3,
    blockPerCardPlayed: 5,
    blockPerCardPlayedPerLevel: 2,
    minRarity: 'rare',
  },
  mirage_accelerate: {
    templateId: 'mirage_accelerate',
    name: '残響加速',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 11,
    blockPerLevel: 3,
    generatePhantomCount: 1,
    comboThreshold: 3,
    comboBonusEnergy: 1,
    minRarity: 'rare',
  },
  infinite_mirror: {
    templateId: 'infinite_mirror',
    name: '無限の鏡',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 9,
    blockPerLevel: 3,
    baseDraw: 1,
    grantPhantomOnPlayBuff: 1,
    minRarity: 'rare',
  },
  starlight_barrage: {
    templateId: 'starlight_barrage',
    name: '星の連舞',
    type: 'attack',
    theme: 'combo',
    baseCost: 2,
    baseDamage: 9,
    damagePerLevel: 3,
    hits: 1,
    hitsPerCardPlayed: true,
    minRarity: 'epic',
  },
  phantom_overdrive: {
    templateId: 'phantom_overdrive',
    name: '幻影連鎖・極',
    type: 'skill',
    theme: 'combo',
    baseCost: 1,
    baseBlock: 10,
    blockPerLevel: 3,
    baseStrength: 2,
    generatePhantomCount: 2,
    comboThreshold: 4,
    comboBonusEnergy: 1,
    minRarity: 'epic',
  },
  // === 鉄壁・反射テーマ（ステージ21〜25ドロップ） ===
  fortress_shield_bash: {
    templateId: 'fortress_shield_bash',
    name: 'シールドバッシュ',
    type: 'attack',
    theme: 'fortress',
    baseCost: 1,
    baseBlock: 12,
    blockPerLevel: 4,
    damageEqualsBlock: true,
    blockDamageMultiplier: 1.25,
    damagePerLevel: 6,
  },
  thorn_armor: {
    templateId: 'thorn_armor',
    name: '棘の鎧',
    type: 'skill',
    theme: 'fortress',
    baseCost: 1,
    baseBlock: 18,
    blockPerLevel: 5,
    baseReflect: 14,
    reflectPerLevel: 5,
  },
  heavy_charge: {
    templateId: 'heavy_charge',
    name: '重装突撃',
    type: 'attack',
    theme: 'fortress',
    baseCost: 1,
    baseBlock: 16,
    blockPerLevel: 5,
    baseDamage: 14,
    damagePerLevel: 5,
    reflectDamageMultiplier: 1.5,
  },
  iron_stance: {
    templateId: 'iron_stance',
    name: '鉄壁の構え',
    type: 'skill',
    theme: 'fortress',
    baseCost: 1,
    baseBlock: 24,
    blockPerLevel: 6,
    baseReflect: 10,
    reflectPerLevel: 3,
    retainBlockTurns: 1,
  },
  counter_stance: {
    templateId: 'counter_stance',
    name: 'カウンター構え',
    type: 'skill',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 38,
    blockPerLevel: 9,
    baseReflect: 26,
    reflectPerLevel: 7,
    retainBlockTurns: 1,
    minRarity: 'rare',
  },
  fortify: {
    templateId: 'fortify',
    name: '要塞化',
    type: 'skill',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 24,
    blockPerLevel: 6,
    doubleBlock: true,
    retainBlockTurns: 2,
    minRarity: 'rare',
  },
  thorn_wall: {
    templateId: 'thorn_wall',
    name: '茨の城壁',
    type: 'skill',
    theme: 'fortress',
    baseCost: 1,
    baseBlock: 22,
    blockPerLevel: 6,
    baseReflect: 20,
    reflectPerLevel: 6,
    minRarity: 'rare',
  },
  fortress_crush: {
    templateId: 'fortress_crush',
    name: '重装粉砕',
    type: 'attack',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 24,
    blockPerLevel: 7,
    damageEqualsBlock: true,
    blockDamageMultiplier: 1.5,
    reflectDamageMultiplier: 1.5,
    baseDamage: 14,
    damagePerLevel: 6,
    minRarity: 'rare',
  },
  impregnable_citadel: {
    templateId: 'impregnable_citadel',
    name: '不落の要塞',
    type: 'skill',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 46,
    blockPerLevel: 10,
    baseReflect: 26,
    reflectPerLevel: 7,
    retainBlockPermanent: true,
    minRarity: 'epic',
  },
  aegis_judgment: {
    templateId: 'aegis_judgment',
    name: '鉄壁の裁き',
    type: 'attack',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 26,
    blockPerLevel: 7,
    damageEqualsBlock: true,
    blockDamageMultiplier: 1.25,
    reflectDamageMultiplier: 1,
    hits: 2,
    damagePerLevel: 6,
    minRarity: 'epic',
  },
  // =========================================================================
  // 高コストカード群（各テーマ：コスト2×3枚 / コスト3×2枚 / コストX×1枚）
  // =========================================================================
  // --- 第1章：基本テーマ（basic） ---
  starlight_slash: {
    templateId: 'starlight_slash',
    name: '星光の重斬',
    type: 'attack',
    theme: 'basic',
    baseCost: 2,
    baseDamage: 22,
    damagePerLevel: 6,
    baseBlock: 10,
    blockPerLevel: 3,
  },
  war_cry_stance: {
    templateId: 'war_cry_stance',
    name: '戦意高揚',
    type: 'skill',
    theme: 'basic',
    baseCost: 2,
    baseBlock: 16,
    blockPerLevel: 5,
    baseStrength: 4,
    baseDraw: 2,
    minRarity: 'rare',
  },
  meteor_claw: {
    templateId: 'meteor_claw',
    name: '流星連爪',
    type: 'attack',
    theme: 'basic',
    baseCost: 2,
    baseDamage: 9,
    hits: 3,
    damagePerLevel: 3,
    minRarity: 'rare',
  },
  abyssal_cataclysm: {
    templateId: 'abyssal_cataclysm',
    name: '深淵の断罪',
    type: 'attack',
    theme: 'basic',
    baseCost: 3,
    baseDamage: 40,
    damagePerLevel: 10,
    baseBlock: 16,
    blockPerLevel: 5,
    minRarity: 'rare',
  },
  starfall_blessing: {
    templateId: 'starfall_blessing',
    name: '星降る大加護',
    type: 'skill',
    theme: 'basic',
    baseCost: 3,
    baseBlock: 32,
    blockPerLevel: 8,
    baseStrength: 4,
    baseHeal: 10,
    healPerLevel: 3,
    baseDraw: 2,
    minRarity: 'epic',
  },
  starburst_rush: {
    templateId: 'starburst_rush',
    name: '星屑バースト',
    type: 'attack',
    theme: 'basic',
    baseCost: 0,
    isXCost: true,
    xDamage: 16,
    xDamagePerLevel: 5,
    xBlock: 10,
    xBlockPerLevel: 4,
    xBonusThreshold: 2,
    xBonusHits: 1,
    xBonusStrength: 3,
    minRarity: 'rare',
  },
  // --- 第2章：手札破棄テーマ（discard） ---
  ash_cyclone: {
    templateId: 'ash_cyclone',
    name: '灰塵の旋風',
    type: 'attack',
    theme: 'discard',
    baseCost: 2,
    discardCount: 2,
    baseDamage: 32,
    damagePerLevel: 8,
    baseBlock: 10,
    blockPerLevel: 3,
  },
  void_aegis: {
    templateId: 'void_aegis',
    name: '虚無の結界',
    type: 'skill',
    theme: 'discard',
    baseCost: 2,
    discardCount: 2,
    baseBlock: 34,
    blockPerLevel: 8,
    baseStrength: 3,
    minRarity: 'rare',
  },
  oblivion_resonance: {
    templateId: 'oblivion_resonance',
    name: '忘却の共鳴',
    type: 'skill',
    theme: 'discard',
    baseCost: 2,
    baseBlock: 22,
    blockPerLevel: 5,
    baseStrength: 3,
    onDiscardDamage: 24,
    onDiscardBlock: 18,
    onDiscardPerLevel: 6,
    minRarity: 'rare',
  },
  ash_cataclysm: {
    templateId: 'ash_cataclysm',
    name: '灰燼の大嵐',
    type: 'attack',
    theme: 'discard',
    baseCost: 3,
    discardAll: true,
    damagePerDiscard: 22,
    damagePerDiscardPerLevel: 6,
    blockPerDiscard: 10,
    blockPerDiscardPerLevel: 3,
    minRarity: 'rare',
  },
  oblivion_reign: {
    templateId: 'oblivion_reign',
    name: '忘却王の裁定',
    type: 'attack',
    theme: 'discard',
    baseCost: 3,
    discardCount: 3,
    baseDamage: 42,
    damagePerLevel: 10,
    baseBlock: 24,
    blockPerLevel: 6,
    baseStrength: 4,
    damagePerTotalDiscarded: 4,
    damagePerTotalDiscardedPerLevel: 1,
    minRarity: 'epic',
  },
  void_maelstrom: {
    templateId: 'void_maelstrom',
    name: '虚無の大渦',
    type: 'attack',
    theme: 'discard',
    baseCost: 0,
    isXCost: true,
    xDamage: 19,
    xDamagePerLevel: 5,
    xBlock: 10,
    xBlockPerLevel: 3,
    xBonusThreshold: 2,
    xBonusHits: 1,
    xBonusStrength: 3,
    onDiscardDamage: 22,
    onDiscardBlock: 10,
    onDiscardEnergy: 1,
    onDiscardPerLevel: 6,
    minRarity: 'rare',
  },
  // --- 第3章：HP消費テーマ（blood） ---
  crimson_cleaver: {
    templateId: 'crimson_cleaver',
    name: '紅蓮の大断ち',
    type: 'attack',
    theme: 'blood',
    baseCost: 2,
    selfDamage: 4,
    baseDamage: 34,
    damagePerLevel: 8,
  },
  sanguine_feast: {
    templateId: 'sanguine_feast',
    name: '鮮血の饗宴',
    type: 'attack',
    theme: 'blood',
    baseCost: 2,
    baseDamage: 22,
    damagePerLevel: 6,
    baseHeal: 14,
    healPerLevel: 4,
    minRarity: 'rare',
  },
  crimson_fortress: {
    templateId: 'crimson_fortress',
    name: '血染めの防壁',
    type: 'skill',
    theme: 'blood',
    baseCost: 2,
    selfDamage: 4,
    baseBlock: 34,
    blockPerLevel: 8,
    baseStrength: 3,
    minRarity: 'rare',
  },
  blood_apocalypse: {
    templateId: 'blood_apocalypse',
    name: '血の終焉',
    type: 'attack',
    theme: 'blood',
    baseCost: 3,
    selfDamage: 6,
    baseDamage: 50,
    damagePerLevel: 12,
    lowHpDoubleDamage: true,
    minRarity: 'rare',
  },
  immortal_covenant: {
    templateId: 'immortal_covenant',
    name: '不滅の血契',
    type: 'skill',
    theme: 'blood',
    baseCost: 3,
    selfDamage: 5,
    baseBlock: 36,
    blockPerLevel: 9,
    baseStrength: 6,
    baseHeal: 14,
    healPerLevel: 4,
    minRarity: 'epic',
  },
  crimson_cataclysm: {
    templateId: 'crimson_cataclysm',
    name: '鮮血の代償・極',
    type: 'attack',
    theme: 'blood',
    baseCost: 0,
    isXCost: true,
    xSelfDamage: 2,
    xDamage: 24,
    xDamagePerLevel: 7,
    xHeal: 6,
    xHealPerLevel: 2,
    xBonusThreshold: 2,
    xBonusHits: 1,
    xBonusStrength: 3,
    minRarity: 'rare',
  },
  // --- 第4章：連撃・幻影テーマ（combo） ---
  mirage_assault: {
    templateId: 'mirage_assault',
    name: '幻影強襲',
    type: 'attack',
    theme: 'combo',
    baseCost: 2,
    baseDamage: 18,
    damagePerLevel: 5,
    generatePhantomCount: 2,
    comboThreshold: 3,
    comboBonusDamage: 14,
    comboBonusDamagePerLevel: 4,
  },
  twin_mirror_dance: {
    templateId: 'twin_mirror_dance',
    name: '双鏡の舞',
    type: 'skill',
    theme: 'combo',
    baseCost: 2,
    baseBlock: 20,
    blockPerLevel: 6,
    generatePhantomCount: 3,
    baseDraw: 1,
    minRarity: 'rare',
  },
  tempest_chain: {
    templateId: 'tempest_chain',
    name: '疾風連環',
    type: 'attack',
    theme: 'combo',
    baseCost: 2,
    baseDamage: 12,
    damagePerLevel: 4,
    hits: 2,
    damagePerCardPlayed: 5,
    damagePerCardPlayedPerLevel: 2,
    minRarity: 'rare',
  },
  thousand_phantoms: {
    templateId: 'thousand_phantoms',
    name: '千影乱舞',
    type: 'attack',
    theme: 'combo',
    baseCost: 3,
    baseDamage: 10,
    damagePerLevel: 3,
    hits: 4,
    generatePhantomCount: 2,
    comboThreshold: 3,
    comboBonusEnergy: 1,
    minRarity: 'rare',
  },
  eternal_mirage: {
    templateId: 'eternal_mirage',
    name: '永劫の万華鏡',
    type: 'skill',
    theme: 'combo',
    baseCost: 3,
    baseBlock: 26,
    blockPerLevel: 7,
    baseDraw: 2,
    generatePhantomCount: 2,
    grantPhantomOnPlayBuff: 2,
    minRarity: 'epic',
  },
  phantom_tempest: {
    templateId: 'phantom_tempest',
    name: '幻影嵐',
    type: 'attack',
    theme: 'combo',
    baseCost: 0,
    isXCost: true,
    xDamage: 14,
    xDamagePerLevel: 4,
    xBlock: 9,
    xBlockPerLevel: 3,
    xPhantomCount: 2,
    xBonusThreshold: 2,
    xBonusHits: 1,
    xBonusStrength: 2,
    minRarity: 'rare',
  },
  // --- 第5章：鉄壁・反射テーマ（fortress） ---
  bastion_wall: {
    templateId: 'bastion_wall',
    name: '鋼鉄の城壁',
    type: 'skill',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 42,
    blockPerLevel: 9,
    baseReflect: 16,
    reflectPerLevel: 5,
    retainBlockTurns: 2,
  },
  spike_ram: {
    templateId: 'spike_ram',
    name: '棘鉄の破城槌',
    type: 'attack',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 24,
    blockPerLevel: 6,
    baseReflect: 18,
    reflectPerLevel: 6,
    baseDamage: 24,
    damagePerLevel: 7,
    reflectDamageMultiplier: 2,
    minRarity: 'rare',
  },
  iron_retribution: {
    templateId: 'iron_retribution',
    name: '鉄壁の報復',
    type: 'skill',
    theme: 'fortress',
    baseCost: 2,
    baseBlock: 32,
    blockPerLevel: 8,
    baseReflect: 22,
    reflectPerLevel: 7,
    reflectDamageMultiplier: 2,
    minRarity: 'rare',
  },
  titan_bastion: {
    templateId: 'titan_bastion',
    name: '巨神の要塞',
    type: 'skill',
    theme: 'fortress',
    baseCost: 3,
    baseBlock: 68,
    blockPerLevel: 14,
    baseReflect: 30,
    reflectPerLevel: 8,
    doubleReflect: true,
    retainBlockTurns: 3,
    minRarity: 'rare',
  },
  aegis_cataclysm: {
    templateId: 'aegis_cataclysm',
    name: '絶対防御・終焉撃',
    type: 'attack',
    theme: 'fortress',
    baseCost: 3,
    baseBlock: 36,
    blockPerLevel: 10,
    doubleBlock: true,
    retainBlockTurns: 1,
    damageEqualsBlock: true,
    blockDamageMultiplier: 1.5,
    reflectDamageMultiplier: 2,
    damagePerLevel: 9,
    minRarity: 'epic',
  },
  fortress_overload: {
    templateId: 'fortress_overload',
    name: '要塞解放・極',
    type: 'skill',
    theme: 'fortress',
    baseCost: 0,
    isXCost: true,
    xBlock: 26,
    xBlockPerLevel: 8,
    xReflect: 16,
    xReflectPerLevel: 6,
    xRetainBlock: true,
    xBonusThreshold: 2,
    xBonusBlock: 24,
    xBonusBlockPerLevel: 6,
    xBonusReflect: 16,
    xBonusReflectPerLevel: 5,
    xBonusReflectDamageMultiplier: 2,
    xBonusRetainTurns: 1,
    minRarity: 'rare',
  },
  // =========================================================================
  // 第6章：星力チャージテーマ（ステージ26〜30ドロップ）
  // =========================================================================
  star_gather: {
    templateId: 'star_gather',
    name: '星力収束',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    baseBlock: 14,
    blockPerLevel: 4,
    starlightGain: 3,
  },
  starlight_spark: {
    templateId: 'starlight_spark',
    name: '星光の矢',
    type: 'attack',
    theme: 'starlight',
    baseCost: 1,
    baseDamage: 16,
    damagePerLevel: 5,
    starlightGain: 3,
  },
  astral_bolt: {
    templateId: 'astral_bolt',
    name: '星力弾',
    type: 'attack',
    theme: 'starlight',
    baseCost: 1,
    starlightCost: 2,
    baseDamage: 52,
    damagePerLevel: 14,
  },
  star_barrier: {
    templateId: 'star_barrier',
    name: '星盾の構え',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    baseBlock: 20,
    blockPerLevel: 5,
    starlightGain: 2,
  },
  astral_focus: {
    templateId: 'astral_focus',
    name: '星界瞑想',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    baseBlock: 18,
    blockPerLevel: 5,
    starlightGain: 4,
    minRarity: 'rare',
  },
  comet_lance: {
    templateId: 'comet_lance',
    name: '彗星貫通槍',
    type: 'attack',
    theme: 'starlight',
    baseCost: 1,
    starlightCost: 3,
    baseDamage: 76,
    damagePerLevel: 18,
    baseBlock: 24,
    blockPerLevel: 7,
    minRarity: 'rare',
  },
  starlight_discharge: {
    templateId: 'starlight_discharge',
    name: '星力解放',
    type: 'attack',
    theme: 'starlight',
    baseCost: 1,
    consumeAllStarlight: true,
    baseDamage: 20,
    damagePerLevel: 6,
    damagePerStarlight: 24,
    damagePerStarlightPerLevel: 7,
    minRarity: 'rare',
  },
  nebula_aegis: {
    templateId: 'nebula_aegis',
    name: '星雲の大障壁',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    consumeAllStarlight: true,
    baseBlock: 24,
    blockPerLevel: 6,
    blockPerStarlight: 22,
    blockPerStarlightPerLevel: 7,
    retainBlockTurns: 1,
    starlightBonusThreshold: 3,
    starlightBonusStrength: 6,
    starlightBonusHeal: 12,
    minRarity: 'rare',
  },
  astral_conduit: {
    templateId: 'astral_conduit',
    name: '星辰の導管',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    baseEnergyGain: 1,
    starlightGain: 3,
    baseBlock: 13,
    blockPerLevel: 4,
    minRarity: 'rare',
  },
  star_resonance: {
    templateId: 'star_resonance',
    name: '星界共鳴',
    type: 'skill',
    theme: 'starlight',
    baseCost: 1,
    starlightGain: 3,
    doubleStarlight: true,
    baseBlock: 22,
    blockPerLevel: 6,
    minRarity: 'epic',
  },
  supernova_cannon: {
    templateId: 'supernova_cannon',
    name: '超新星ロマン砲',
    type: 'attack',
    theme: 'starlight',
    baseCost: 2,
    consumeAllStarlight: true,
    baseDamage: 46,
    damagePerLevel: 12,
    damagePerStarlight: 36,
    damagePerStarlightPerLevel: 10,
    starlightBonusThreshold: 5,
    starlightBonusStrength: 8,
    starlightBonusHeal: 22,
    minRarity: 'epic',
  },
  // --- 第6章：高コストカード群 ---
  stellar_charge: {
    templateId: 'stellar_charge',
    name: '星辰の大充填',
    type: 'skill',
    theme: 'starlight',
    baseCost: 2,
    baseBlock: 36,
    blockPerLevel: 9,
    starlightGain: 6,
  },
  meteor_shower_star: {
    templateId: 'meteor_shower_star',
    name: '星雨の連撃',
    type: 'attack',
    theme: 'starlight',
    baseCost: 2,
    starlightCost: 2,
    baseDamage: 28,
    hits: 4,
    damagePerLevel: 8,
    baseStrength: 5,
    minRarity: 'rare',
  },
  celestial_sanctuary: {
    templateId: 'celestial_sanctuary',
    name: '星界の聖域',
    type: 'skill',
    theme: 'starlight',
    baseCost: 2,
    baseBlock: 38,
    blockPerLevel: 9,
    starlightGain: 4,
    baseHeal: 12,
    healPerLevel: 4,
    retainBlockTurns: 1,
    minRarity: 'rare',
  },
  galaxy_obliteration: {
    templateId: 'galaxy_obliteration',
    name: '銀河崩壊砲',
    type: 'attack',
    theme: 'starlight',
    baseCost: 3,
    starlightCost: 3,
    baseDamage: 165,
    damagePerLevel: 38,
    baseBlock: 52,
    blockPerLevel: 12,
    baseStrength: 5,
    minRarity: 'rare',
  },
  astral_apotheosis: {
    templateId: 'astral_apotheosis',
    name: '星神降臨',
    type: 'skill',
    theme: 'starlight',
    baseCost: 2,
    starlightGain: 4,
    doubleStarlight: true,
    baseBlock: 42,
    blockPerLevel: 10,
    retainBlockTurns: 1,
    baseStrength: 6,
    minRarity: 'epic',
  },
  infinite_starburst: {
    templateId: 'infinite_starburst',
    name: '無限星力バースト',
    type: 'attack',
    theme: 'starlight',
    baseCost: 0,
    isXCost: true,
    xStarlightGain: 3,
    consumeAllStarlight: true,
    damagePerStarlight: 28,
    damagePerStarlightPerLevel: 8,
    xBonusThreshold: 2,
    xBonusBlock: 46,
    xBonusBlockPerLevel: 11,
    xBonusStrength: 5,
    minRarity: 'rare',
  },
  // === 敵が付与する妨害・状態異常カード（戦闘中のみ・ドロップ対象外） ===
  status_daze: {
    templateId: 'status_daze',
    name: 'めまい',
    type: 'curse',
    isToken: true,
    isStatusCard: true,
    unplayable: true,
    ethereal: true,
    baseCost: 0,
  },
  status_burden: {
    templateId: 'status_burden',
    name: '重荷',
    type: 'curse',
    isToken: true,
    isStatusCard: true,
    exhaustOnPlay: true,
    baseCost: 1,
  },
  status_ash_curse: {
    templateId: 'status_ash_curse',
    name: '灰の呪縛',
    type: 'curse',
    isToken: true,
    isStatusCard: true,
    exhaustOnPlay: true,
    exhaustOnDiscard: true,
    baseCost: 1,
  },
};

export const AFFIX_POOL_COMMON: CardAffix[] = [
  { id: 'dmg_3', label: '+3 ダメージ', bonusDamage: 3 },
  { id: 'blk_4', label: '+4 ブロック', bonusBlock: 4 },
  { id: 'heal_3', label: 'HP 3回復', bonusHeal: 3 },
];

export const AFFIX_POOL_RARE: CardAffix[] = [
  { id: 'dmg_6', label: '+6 ダメージ', bonusDamage: 6 },
  { id: 'blk_7', label: '+7 ブロック', bonusBlock: 7 },
  { id: 'draw_1', label: '1枚ドロー', bonusDraw: 1 },
  { id: 'heal_6', label: 'HP 6回復', bonusHeal: 6 },
];

export const AFFIX_POOL_EPIC: CardAffix[] = [
  { id: 'cost_0', label: 'コスト0', forceZeroCost: true },
  { id: 'energy_1', label: 'エナジー+1', bonusEnergy: 1 },
  { id: 'dmg_9', label: '+9 ダメージ', bonusDamage: 9 },
  { id: 'draw_1_blk', label: '1枚ドロー / +5 ブロック', bonusDraw: 1, bonusBlock: 5 },
];

let uidCounter = 1;
export function makeCardUid(): string {
  uidCounter += 1;
  return `card_${Date.now().toString(36)}_${uidCounter}_${Math.floor(Math.random() * 9999)}`;
}

export function getRarityLabel(rarity: CardRarity): string {
  switch (rarity) {
    case 'common':
      return 'コモン';
    case 'rare':
      return 'レア';
    case 'epic':
      return 'エピック';
  }
}

export function getCardTypeLabel(type: CardTemplate['type']): string {
  switch (type) {
    case 'attack':
      return 'アタック';
    case 'skill':
      return 'スキル';
    case 'curse':
      return '呪い';
  }
}

export const CARD_THEME_ORDER: readonly CardTheme[] = [
  'basic',
  'discard',
  'blood',
  'combo',
  'fortress',
  'starlight',
];

export function getCardTheme(templateOrId: string | CardTemplate | undefined): CardTheme {
  if (!templateOrId) return 'basic';
  const tpl = typeof templateOrId === 'string' ? CARD_TEMPLATES[templateOrId] : templateOrId;
  return tpl?.theme ?? 'basic';
}

export function getCardThemeRank(theme: CardTheme): number {
  const idx = CARD_THEME_ORDER.indexOf(theme);
  return idx >= 0 ? idx : CARD_THEME_ORDER.length;
}

export function getCardThemeLabel(theme: CardTheme): string {
  switch (theme) {
    case 'basic':
      return '基本';
    case 'discard':
      return '手札破棄';
    case 'blood':
      return '血の代償';
    case 'combo':
      return '連撃・幻影';
    case 'fortress':
      return '鉄壁・反射';
    case 'starlight':
      return '星力チャージ';
  }
}

export function getCardThemeChapterMeta(theme: CardTheme): {
  chapter: string;
  label: string;
  range: string;
} {
  switch (theme) {
    case 'basic':
      return { chapter: '第1章', label: '基本', range: 'ステージ1〜5' };
    case 'discard':
      return { chapter: '第2章', label: '手札破棄', range: 'ステージ6〜10' };
    case 'blood':
      return { chapter: '第3章', label: '血の代償', range: 'ステージ11〜15' };
    case 'combo':
      return { chapter: '第4章', label: '連撃・幻影', range: 'ステージ16〜20' };
    case 'fortress':
      return { chapter: '第5章', label: '鉄壁・反射', range: 'ステージ21〜25' };
    case 'starlight':
      return { chapter: '第6章', label: '星力チャージ', range: 'ステージ26〜30' };
  }
}

export function getEffectiveCardStats(
  card: CardInstance,
  freeCostUid?: string | null,
  forceFirstCardFree = false,
) {
  const tpl = CARD_TEMPLATES[card.templateId] ?? CARD_TEMPLATES.strike;
  const rarityMult = card.rarity === 'epic' ? 1.3 : card.rarity === 'rare' ? 1.15 : 1.0;

  const isXCost = Boolean(tpl.isXCost);
  let cost = isXCost ? 0 : tpl.baseCost;
  if (
    !isXCost &&
    (card.affix?.forceZeroCost ||
      (freeCostUid && freeCostUid === card.uid) ||
      (forceFirstCardFree && !tpl.unplayable && !tpl.isStatusCard))
  ) {
    cost = 0;
  }

  const hits = tpl.hits ?? 1;
  const rarityBlockDmgBonus =
    tpl.damageEqualsBlock && !tpl.baseDamage
      ? card.rarity === 'epic'
        ? 6
        : card.rarity === 'rare'
          ? 3
          : 0
      : 0;
  const baseDmg = tpl.baseDamage
    ? Math.round(tpl.baseDamage * rarityMult) + card.level * (tpl.damagePerLevel ?? 2)
    : tpl.damageEqualsBlock
      ? rarityBlockDmgBonus + card.level * (tpl.damagePerLevel ?? 3)
      : 0;
  const damage = baseDmg > 0 || card.affix?.bonusDamage ? baseDmg + (card.affix?.bonusDamage ?? 0) : 0;

  const baseBlk = tpl.baseBlock
    ? Math.round(tpl.baseBlock * rarityMult) + card.level * (tpl.blockPerLevel ?? 2)
    : 0;
  const block = baseBlk > 0 || card.affix?.bonusBlock ? baseBlk + (card.affix?.bonusBlock ?? 0) : 0;

  const draw = (tpl.baseDraw ?? 0) + (card.affix?.bonusDraw ?? 0);
  const baseHeal = tpl.baseHeal
    ? Math.round(tpl.baseHeal * rarityMult) + card.level * (tpl.healPerLevel ?? 0)
    : 0;
  const heal = baseHeal + (card.affix?.bonusHeal ?? 0);
  const energyGain = Math.min(1, (tpl.baseEnergyGain ?? 0) + (card.affix?.bonusEnergy ?? 0));
  const strength = (tpl.baseStrength ?? 0) + (tpl.baseStrength ? Math.floor(card.level / 2) : 0);
  const selfDamage = tpl.selfDamage ?? 0;
  const lowHpDoubleDamage = Boolean(tpl.lowHpDoubleDamage);
  const damagePerHpSpentCount = tpl.damagePerHpSpentCount
    ? Math.round(tpl.damagePerHpSpentCount * rarityMult) +
      card.level * (tpl.damagePerHpSpentCountPerLevel ?? 2)
    : 0;
  const blockPerHpSpentCount = tpl.blockPerHpSpentCount
    ? Math.round(tpl.blockPerHpSpentCount * rarityMult) +
      card.level * (tpl.blockPerHpSpentCountPerLevel ?? 1)
    : 0;

  const discardCount = tpl.discardCount ?? 0;
  const discardAll = Boolean(tpl.discardAll);
  const damagePerDiscard = tpl.damagePerDiscard
    ? Math.round(tpl.damagePerDiscard * rarityMult) + card.level * (tpl.damagePerDiscardPerLevel ?? 2)
    : 0;
  const blockPerDiscard = tpl.blockPerDiscard
    ? Math.round(tpl.blockPerDiscard * rarityMult) + card.level * (tpl.blockPerDiscardPerLevel ?? 1)
    : 0;
  const damagePerTotalDiscarded = tpl.damagePerTotalDiscarded
    ? Math.round(tpl.damagePerTotalDiscarded * rarityMult) +
      card.level * (tpl.damagePerTotalDiscardedPerLevel ?? 2)
    : 0;
  const blockPerTotalDiscarded = tpl.blockPerTotalDiscarded
    ? Math.round(tpl.blockPerTotalDiscarded * rarityMult) +
      card.level * (tpl.blockPerTotalDiscardedPerLevel ?? 1)
    : 0;

  const onDiscardDamage = tpl.onDiscardDamage
    ? Math.round(tpl.onDiscardDamage * rarityMult) + card.level * (tpl.onDiscardPerLevel ?? 2)
    : 0;
  const onDiscardBlock = tpl.onDiscardBlock
    ? Math.round(tpl.onDiscardBlock * rarityMult) + card.level * (tpl.onDiscardPerLevel ?? 2)
    : 0;
  const onDiscardEnergy = Math.min(1, tpl.onDiscardEnergy ?? 0);
  const onDiscardDraw = tpl.onDiscardDraw ?? 0;
  const onDiscardStrength = tpl.onDiscardStrength ?? 0;

  // Combo & Phantom stats
  const isToken = Boolean(tpl.isToken);
  const ethereal = Boolean(tpl.ethereal || card.isTemporary);
  const generatePhantomCount = tpl.generatePhantomCount ?? 0;
  const damagePerCardPlayed = tpl.damagePerCardPlayed
    ? Math.round(tpl.damagePerCardPlayed * rarityMult) +
      card.level * (tpl.damagePerCardPlayedPerLevel ?? 1)
    : 0;
  const blockPerCardPlayed = tpl.blockPerCardPlayed
    ? Math.round(tpl.blockPerCardPlayed * rarityMult) +
      card.level * (tpl.blockPerCardPlayedPerLevel ?? 1)
    : 0;
  const comboThreshold = tpl.comboThreshold ?? 0;
  const comboBonusDamage = tpl.comboBonusDamage
    ? Math.round(tpl.comboBonusDamage * rarityMult) +
      card.level * (tpl.comboBonusDamagePerLevel ?? 2)
    : 0;
  const comboBonusDraw = tpl.comboBonusDraw ?? 0;
  const comboBonusEnergy = energyGain > 0 ? 0 : Math.min(1, tpl.comboBonusEnergy ?? 0);
  const hitsPerCardPlayed = Boolean(tpl.hitsPerCardPlayed);
  const grantPhantomOnPlayBuff = tpl.grantPhantomOnPlayBuff ?? 0;

  // Fortress & Reflect stats
  const reflect = tpl.baseReflect
    ? Math.round(tpl.baseReflect * rarityMult) + card.level * (tpl.reflectPerLevel ?? 2)
    : 0;
  const damageEqualsBlock = Boolean(tpl.damageEqualsBlock);
  const blockDamageMultiplier = damageEqualsBlock ? (tpl.blockDamageMultiplier ?? 1) : 0;
  const reflectDamageMultiplier = tpl.reflectDamageMultiplier ?? 0;
  const doubleBlock = Boolean(tpl.doubleBlock);
  const doubleReflect = Boolean(tpl.doubleReflect);
  const retainBlockTurns = tpl.retainBlockTurns ?? 0;
  const retainBlockPermanent = Boolean(tpl.retainBlockPermanent);

  // Starlight Charge (星力チャージ) stats
  const starlightGain = tpl.starlightGain ?? 0;
  const doubleStarlight = Boolean(tpl.doubleStarlight);
  const starlightCost = tpl.starlightCost ?? 0;
  const consumeAllStarlight = Boolean(tpl.consumeAllStarlight);
  const damagePerStarlight = tpl.damagePerStarlight
    ? Math.round(tpl.damagePerStarlight * rarityMult) +
      card.level * (tpl.damagePerStarlightPerLevel ?? 3)
    : 0;
  const blockPerStarlight = tpl.blockPerStarlight
    ? Math.round(tpl.blockPerStarlight * rarityMult) +
      card.level * (tpl.blockPerStarlightPerLevel ?? 3)
    : 0;
  const xStarlightGain = tpl.xStarlightGain ?? 0;
  const starlightBonusThreshold = tpl.starlightBonusThreshold ?? 0;
  const starlightBonusStrength = tpl.starlightBonusStrength
    ? tpl.starlightBonusStrength + Math.floor(card.level / 2)
    : 0;
  const starlightBonusDraw = tpl.starlightBonusDraw ?? 0;
  const starlightBonusHeal = tpl.starlightBonusHeal
    ? Math.round(tpl.starlightBonusHeal * rarityMult) + card.level * 2
    : 0;

  // Cost X scaling stats
  const xDamage = tpl.xDamage
    ? Math.round(tpl.xDamage * rarityMult) + card.level * (tpl.xDamagePerLevel ?? 2)
    : 0;
  const xBlock = tpl.xBlock
    ? Math.round(tpl.xBlock * rarityMult) + card.level * (tpl.xBlockPerLevel ?? 2)
    : 0;
  const xReflect = tpl.xReflect
    ? Math.round(tpl.xReflect * rarityMult) + card.level * (tpl.xReflectPerLevel ?? 1)
    : 0;
  const xHeal = tpl.xHeal
    ? Math.round(tpl.xHeal * rarityMult) + card.level * (tpl.xHealPerLevel ?? 1)
    : 0;
  const xDraw = tpl.xDraw ?? 0;
  const xPhantomCount = tpl.xPhantomCount ?? 0;
  const xSelfDamage = tpl.xSelfDamage ?? 0;
  const xRetainBlock = Boolean(tpl.xRetainBlock);
  const xBonusThreshold = tpl.xBonusThreshold ?? 0;
  const xBonusHits = tpl.xBonusHits ?? 0;
  const xBonusBlock = tpl.xBonusBlock
    ? Math.round(tpl.xBonusBlock * rarityMult) + card.level * (tpl.xBonusBlockPerLevel ?? 3)
    : 0;
  const xBonusReflect = tpl.xBonusReflect
    ? Math.round(tpl.xBonusReflect * rarityMult) + card.level * (tpl.xBonusReflectPerLevel ?? 2)
    : 0;
  const xBonusReflectDamageMultiplier = tpl.xBonusReflectDamageMultiplier ?? 0;
  const xBonusStrength = tpl.xBonusStrength
    ? tpl.xBonusStrength + Math.floor(card.level / 2)
    : 0;
  const xBonusDraw = tpl.xBonusDraw ?? 0;
  const xBonusRetainTurns = tpl.xBonusRetainTurns ?? 0;

  // Status / Curse hindrance stats
  const isStatusCard = Boolean(tpl.isStatusCard);
  const unplayable = Boolean(tpl.unplayable);
  const exhaustOnPlay = Boolean(tpl.exhaustOnPlay);
  const exhaustOnDiscard = Boolean(tpl.exhaustOnDiscard);

  return {
    tpl,
    isXCost,
    cost,
    damage,
    hits,
    block,
    draw,
    heal,
    energyGain,
    strength,
    selfDamage,
    lowHpDoubleDamage,
    damagePerHpSpentCount,
    blockPerHpSpentCount,
    discardCount,
    discardAll,
    damagePerDiscard,
    blockPerDiscard,
    damagePerTotalDiscarded,
    blockPerTotalDiscarded,
    onDiscardDamage,
    onDiscardBlock,
    onDiscardEnergy,
    onDiscardDraw,
    onDiscardStrength,
    isToken,
    ethereal,
    generatePhantomCount,
    damagePerCardPlayed,
    blockPerCardPlayed,
    comboThreshold,
    comboBonusDamage,
    comboBonusDraw,
    comboBonusEnergy,
    hitsPerCardPlayed,
    grantPhantomOnPlayBuff,
    reflect,
    damageEqualsBlock,
    blockDamageMultiplier,
    reflectDamageMultiplier,
    doubleBlock,
    doubleReflect,
    retainBlockTurns,
    retainBlockPermanent,
    starlightGain,
    doubleStarlight,
    starlightCost,
    consumeAllStarlight,
    damagePerStarlight,
    blockPerStarlight,
    xStarlightGain,
    starlightBonusThreshold,
    starlightBonusStrength,
    starlightBonusDraw,
    starlightBonusHeal,
    xDamage,
    xBlock,
    xReflect,
    xHeal,
    xDraw,
    xPhantomCount,
    xSelfDamage,
    xRetainBlock,
    xBonusThreshold,
    xBonusHits,
    xBonusBlock,
    xBonusReflect,
    xBonusReflectDamageMultiplier,
    xBonusStrength,
    xBonusDraw,
    xBonusRetainTurns,
    isStatusCard,
    unplayable,
    exhaustOnPlay,
    exhaustOnDiscard,
  };
}

export function createPhantomSlashCard(level = 0): CardInstance {
  return {
    uid: makeCardUid(),
    templateId: 'phantom_slash',
    rarity: 'common',
    level,
    isTemporary: true,
  };
}

export function createStatusCard(
  templateId: 'status_daze' | 'status_burden' | 'status_ash_curse',
): CardInstance {
  const tpl = CARD_TEMPLATES[templateId];
  return {
    uid: makeCardUid(),
    templateId,
    rarity: 'common',
    level: 0,
    isTemporary: Boolean(tpl?.ethereal),
  };
}

function formatScaleExpr(label: string, mult: number): string {
  return mult === 1 ? label : `${label}の${mult}倍`;
}

export function formatCardDescription(
  card: CardInstance,
  extraStrength = 0,
  battleCtx?: {
    hpSpentCount?: number;
    discardedCountThisBattle?: number;
    isLowHp?: boolean;
    cardsPlayedThisTurn?: number;
    playerBlock?: number;
    playerReflect?: number;
    playerStarlight?: number;
    playerMaxStarlight?: number;
    starlightGainAmp?: number;
    firstAttackBonus?: number;
    blessingAttackBonus?: number;
    bossEliteDamageBonusPercent?: number;
    playerWeak?: boolean;
    currentEnergy?: number;
  },
): string {
  const s = getEffectiveCardStats(card);
  if (s.isStatusCard) {
    if (s.unplayable && s.ethereal) {
      return 'プレイ不可 / ターン終了時に消滅（手札を圧迫）';
    }
    if (s.exhaustOnDiscard && s.exhaustOnPlay) {
      return '使うか手札破棄で消滅（手札を圧迫）';
    }
    if (s.exhaustOnPlay) {
      return '使うと消滅（放置すると山札に残り続ける）';
    }
  }

  const parts: string[] = [];
  const comboCount = battleCtx?.cardsPlayedThisTurn ?? 0;
  const comboActive = s.comboThreshold > 0 && comboCount >= s.comboThreshold;
  const inBattle = battleCtx?.playerBlock !== undefined;
  const inBattleX = battleCtx?.currentEnergy !== undefined;
  const curX = battleCtx?.currentEnergy ?? 0;
  const currentBlock = battleCtx?.playerBlock ?? 0;
  const currentReflect = battleCtx?.playerReflect ?? 0;
  const currentStarlight = battleCtx?.playerStarlight ?? 0;
  const maxStarlight = battleCtx?.playerMaxStarlight;
  const starlightGainAmp = battleCtx?.starlightGainAmp ?? 0;
  const rawXStarGain =
    s.isXCost && s.xStarlightGain > 0 && curX > 0 ? s.xStarlightGain * curX + starlightGainAmp : 0;
  const uncappedEffectiveStarlight = s.consumeAllStarlight
    ? currentStarlight + rawXStarGain
    : currentStarlight;
  const effectiveStarlightForConsume =
    maxStarlight !== undefined
      ? Math.min(maxStarlight, uncappedEffectiveStarlight)
      : uncappedEffectiveStarlight;
  const starlightBonusActive =
    inBattle &&
    s.starlightBonusThreshold > 0 &&
    effectiveStarlightForConsume >= s.starlightBonusThreshold;
  const firstAtkBonus =
    s.tpl.type === 'attack'
      ? (battleCtx?.firstAttackBonus ?? 0) + (battleCtx?.blessingAttackBonus ?? 0)
      : 0;
  const isWeak = Boolean(battleCtx?.playerWeak);
  const bossEliteBonusPct = battleCtx?.bossEliteDamageBonusPercent ?? 0;
  const applyWeak = (val: number) => {
    if (val <= 0) return val;
    let out = isWeak ? Math.max(1, Math.floor(val * 0.75)) : val;
    if (bossEliteBonusPct > 0) {
      out = Math.max(1, Math.round(out * (1 + bossEliteBonusPct / 100)));
    }
    return out;
  };

  if (s.isXCost) {
    const xBonusActive = inBattleX && s.xBonusThreshold > 0 && curX >= s.xBonusThreshold;
    parts.push(inBattleX ? `全エナジー消費(現在X=${curX})` : '全エナジー(X)消費');
    if (s.xStarlightGain > 0) {
      parts.push(
        inBattleX
          ? `星力+${s.xStarlightGain}×X獲得(現在+${rawXStarGain})`
          : `星力+${s.xStarlightGain}×X獲得`,
      );
    }
    if (s.xSelfDamage > 0) {
      parts.push(
        inBattleX
          ? `HP${s.xSelfDamage}×X消費(現在-${s.xSelfDamage * curX})`
          : `HP${s.xSelfDamage}×X消費`,
      );
    }
    if (s.xDamage > 0) {
      const perHit = applyWeak(s.xDamage + extraStrength + firstAtkBonus);
      const liveHits = curX > 0 ? curX + (xBonusActive ? s.xBonusHits : 0) : 0;
      parts.push(
        inBattleX ? `${perHit}ダメージ×X回(現在${perHit}×${liveHits})` : `${perHit}ダメージ×X回`,
      );
    }
    if (s.xBlock > 0) {
      const liveBlock = s.xBlock * curX + (xBonusActive ? s.xBonusBlock : 0);
      parts.push(
        inBattleX ? `ブロック+${s.xBlock}×X(現在+${liveBlock})` : `ブロック+${s.xBlock}×X`,
      );
    }
    if (s.xReflect > 0) {
      const liveReflect = s.xReflect * curX + (xBonusActive ? s.xBonusReflect : 0);
      parts.push(
        inBattleX ? `反射+${s.xReflect}×X(現在+${liveReflect})` : `反射+${s.xReflect}×X`,
      );
    }
    if (s.xHeal > 0) {
      parts.push(
        inBattleX ? `HP+${s.xHeal}×X回復(現在+${s.xHeal * curX})` : `HP+${s.xHeal}×X回復`,
      );
    }
    if (s.xDraw > 0) {
      const liveDraw = s.xDraw * curX + (xBonusActive ? s.xBonusDraw : 0);
      parts.push(
        inBattleX
          ? `${s.xDraw === 1 ? 'X' : `${s.xDraw}×X`}枚ドロー(現在${liveDraw}枚)`
          : `${s.xDraw === 1 ? 'X' : `${s.xDraw}×X`}枚ドロー`,
      );
    }
    if (s.xPhantomCount > 0) {
      const phLabel = card.level > 0 ? `幻影斬り+${card.level}` : '幻影斬り';
      const phCountExpr = s.xPhantomCount === 1 ? 'X' : `${s.xPhantomCount}×X`;
      parts.push(
        inBattleX
          ? `「${phLabel}」を${phCountExpr}枚生成(現在${s.xPhantomCount * curX}枚)`
          : `「${phLabel}」を${phCountExpr}枚生成`,
      );
    }
    if (s.xRetainBlock) {
      parts.push('X≥1で次ターン開始時にブロック維持');
    }
    if (s.xBonusThreshold > 0) {
      const xBonusParts: string[] = [];
      if (s.xBonusHits > 0) xBonusParts.push(`攻撃回数+${s.xBonusHits}`);
      if (s.xBonusBlock > 0) xBonusParts.push(`ブロック+${s.xBonusBlock}`);
      if (s.xBonusReflect > 0) xBonusParts.push(`反射+${s.xBonusReflect}`);
      if (s.xBonusStrength > 0) xBonusParts.push(`攻撃力+${s.xBonusStrength}`);
      if (s.xBonusDraw > 0) xBonusParts.push(`${s.xBonusDraw}枚ドロー`);
      if (s.xBonusRetainTurns > 0) xBonusParts.push(`ブロック維持+${s.xBonusRetainTurns}ターン`);
      if (s.xBonusReflectDamageMultiplier > 0) {
        const afterXReflect =
          currentReflect + s.reflect + s.xReflect * curX + (xBonusActive ? s.xBonusReflect : 0);
        const liveBlast = Math.round(afterXReflect * s.xBonusReflectDamageMultiplier);
        const blastExpr = formatScaleExpr('反射値', s.xBonusReflectDamageMultiplier);
        xBonusParts.push(
          inBattleX && xBonusActive
            ? `${blastExpr}ダメージ(現在${liveBlast})`
            : `${blastExpr}ダメージ`,
        );
      }
      if (xBonusParts.length > 0) {
        parts.push(
          `X≥${s.xBonusThreshold}${xBonusActive ? '【発動中】' : ''}: ${xBonusParts.join('・')}`,
        );
      }
    }
  }

  if (s.selfDamage > 0) {
    parts.push(`HP${s.selfDamage}消費`);
  }

  if (s.starlightCost > 0) {
    parts.push(`星力${s.starlightCost}消費`);
  } else if (s.consumeAllStarlight) {
    parts.push(
      inBattle
        ? `全星力消費(現在✨${effectiveStarlightForConsume})`
        : '全星力消費',
    );
  }

  if (s.damagePerStarlight > 0 && s.damage === 0) {
    const liveStarDmg = applyWeak(
      s.damagePerStarlight * effectiveStarlightForConsume + extraStrength + firstAtkBonus,
    );
    parts.push(
      inBattle
        ? `消費星力×${s.damagePerStarlight}ダメージ(現在${effectiveStarlightForConsume > 0 ? liveStarDmg : 0})`
        : `消費星力×${s.damagePerStarlight}ダメージ`,
    );
  }

  if (s.discardAll) {
    parts.push('手札を全破棄');
  } else if (s.discardCount > 0) {
    parts.push(`手札を${s.discardCount}枚破棄`);
  }

  if (s.damagePerDiscard > 0) {
    parts.push(`破棄×${applyWeak(s.damagePerDiscard + extraStrength + firstAtkBonus)}ダメージ`);
  }
  if (s.blockPerDiscard > 0) {
    parts.push(`破棄×${s.blockPerDiscard}ブロック`);
  }

  const totalBlock =
    s.block +
    (s.blockPerCardPlayed > 0 && comboCount > 0 ? s.blockPerCardPlayed * comboCount : 0) +
    (s.blockPerTotalDiscarded > 0 && battleCtx?.discardedCountThisBattle
      ? s.blockPerTotalDiscarded * battleCtx.discardedCountThisBattle
      : 0) +
    (s.blockPerHpSpentCount > 0 && battleCtx?.hpSpentCount
      ? s.blockPerHpSpentCount * battleCtx.hpSpentCount
      : 0) +
    (s.blockPerStarlight > 0 && inBattle ? s.blockPerStarlight * effectiveStarlightForConsume : 0);
  const showBlockEarly = s.damageEqualsBlock || s.doubleBlock;
  const showReflectEarly = s.reflectDamageMultiplier > 0 || s.doubleReflect;

  // Show Block gain / doubling before Block-scaling attacks so execution order is crystal clear
  if (showBlockEarly && totalBlock > 0) {
    parts.push(`ブロック+${totalBlock}`);
  }

  if (s.doubleBlock) {
    const afterGain = currentBlock + totalBlock;
    parts.push(
      inBattle && afterGain > 0
        ? `現在のブロックを2倍(→${afterGain * 2})`
        : '現在のブロックを2倍',
    );
  }

  // Show Reflect gain / doubling before Reflect-scaling damage so execution order is crystal clear
  if (showReflectEarly && s.reflect > 0) {
    parts.push(`反射+${s.reflect}`);
  }

  if (s.doubleReflect) {
    const afterReflectGain = currentReflect + s.reflect;
    parts.push(
      inBattle && afterReflectGain > 0
        ? `現在の反射を2倍(→${afterReflectGain * 2})`
        : '現在の反射を2倍',
    );
  }

  const effectiveReflect = s.doubleReflect
    ? (currentReflect + s.reflect) * 2
    : currentReflect + s.reflect;

  if (s.damageEqualsBlock) {
    const effectiveBlock = s.doubleBlock
      ? (currentBlock + totalBlock) * 2
      : currentBlock + totalBlock;
    const blockPart = Math.round(effectiveBlock * s.blockDamageMultiplier);
    const reflectPart =
      s.reflectDamageMultiplier > 0 ? Math.round(effectiveReflect * s.reflectDamageMultiplier) : 0;
    const flatBonus = s.damage + extraStrength + firstAtkBonus;
    const liveDmg = applyWeak(blockPart + reflectPart + flatBonus);
    const hitSuffix = s.hits > 1 ? `×${s.hits}回` : '';
    const liveSuffix = inBattle
      ? s.hits > 1
        ? `(現在${liveDmg}×${s.hits})`
        : `(現在${liveDmg})`
      : '';
    const terms: string[] = [formatScaleExpr('現在のブロック値', s.blockDamageMultiplier)];
    if (s.reflectDamageMultiplier > 0) {
      terms.push(formatScaleExpr('反射値', s.reflectDamageMultiplier));
    }
    if (flatBonus > 0) {
      terms.push(`${flatBonus}`);
    }
    if (terms.length === 1 && s.blockDamageMultiplier === 1) {
      parts.push(`現在のブロック値と同じダメージ${hitSuffix}${liveSuffix}`);
    } else {
      parts.push(`${terms.join('+')}ダメージ${hitSuffix}${liveSuffix}`);
    }
  } else if (s.damage > 0) {
    const spentBonus =
      s.damagePerHpSpentCount > 0 && battleCtx?.hpSpentCount
        ? s.damagePerHpSpentCount * battleCtx.hpSpentCount
        : 0;
    const totalDiscardedBonus =
      s.damagePerTotalDiscarded > 0 && battleCtx?.discardedCountThisBattle
        ? s.damagePerTotalDiscarded * battleCtx.discardedCountThisBattle
        : 0;
    const comboDmgBonus =
      s.damagePerCardPlayed > 0 && battleCtx?.cardsPlayedThisTurn
        ? s.damagePerCardPlayed * battleCtx.cardsPlayedThisTurn
        : 0;
    const thresholdDmgBonus = comboActive && s.comboBonusDamage > 0 ? s.comboBonusDamage : 0;
    const reflectDmgBonus =
      s.tpl.type === 'attack' && s.reflectDamageMultiplier > 0
        ? Math.round(effectiveReflect * s.reflectDamageMultiplier)
        : 0;
    const starlightDmgBonus =
      s.damagePerStarlight > 0 && inBattle
        ? s.damagePerStarlight * effectiveStarlightForConsume
        : 0;
    const baseTotal =
      s.damage +
      extraStrength +
      firstAtkBonus +
      spentBonus +
      totalDiscardedBonus +
      comboDmgBonus +
      thresholdDmgBonus +
      reflectDmgBonus +
      starlightDmgBonus;
    const rawFinal = s.lowHpDoubleDamage && battleCtx?.isLowHp ? baseTotal * 2 : baseTotal;
    const finalDmg = applyWeak(rawFinal);
    const totalHits = s.hits + (s.hitsPerCardPlayed ? comboCount : 0);
    if (s.tpl.type === 'attack' && s.reflectDamageMultiplier > 0) {
      const baseOnly = applyWeak(s.damage + extraStrength + firstAtkBonus);
      const scaleExpr = formatScaleExpr('現在の反射値', s.reflectDamageMultiplier);
      const hitSuffix = totalHits > 1 ? `×${totalHits}回` : '';
      const liveSuffix = inBattle
        ? totalHits > 1
          ? `(現在${finalDmg}×${totalHits})`
          : `(現在${finalDmg})`
        : '';
      parts.push(`${baseOnly}+${scaleExpr}ダメージ${hitSuffix}${liveSuffix}`);
    } else if (s.damagePerStarlight > 0) {
      const baseOnly = applyWeak(s.damage + extraStrength + firstAtkBonus);
      parts.push(
        inBattle
          ? `${baseOnly}+消費星力×${s.damagePerStarlight}ダメージ(現在${finalDmg})`
          : `${baseOnly}+消費星力×${s.damagePerStarlight}ダメージ`,
      );
    } else if (totalHits > 1) {
      parts.push(`${finalDmg}ダメージ×${totalHits}回`);
    } else {
      parts.push(`${finalDmg}ダメージ`);
    }
  }

  // Active Reflect Shockwave on non-attack Skill cards (e.g. 鉄壁の報復)
  if (s.tpl.type !== 'attack' && !s.damageEqualsBlock && s.reflectDamageMultiplier > 0) {
    const liveBlast = Math.round(effectiveReflect * s.reflectDamageMultiplier);
    const scaleExpr = formatScaleExpr('現在の反射値', s.reflectDamageMultiplier);
    parts.push(
      inBattle ? `${scaleExpr}の反射ダメージ(現在${liveBlast})` : `${scaleExpr}の反射ダメージ`,
    );
  }
  if (s.hitsPerCardPlayed) {
    parts.push(
      comboCount > 0
        ? `コンボ数ぶん攻撃回数増加(現在${s.hits + comboCount}回)`
        : 'このターン使用1枚ごとに攻撃回数+1',
    );
  }
  if (s.lowHpDoubleDamage) {
    parts.push(battleCtx?.isLowHp ? 'HP50%以下で2倍【発動中】' : 'HP50%以下でダメージ2倍');
  }
  if (s.damagePerHpSpentCount > 0 || s.blockPerHpSpentCount > 0) {
    const count = battleCtx?.hpSpentCount ?? 0;
    if (s.damagePerHpSpentCount > 0 && s.blockPerHpSpentCount > 0) {
      parts.push(
        inBattle
          ? `代償1回ごとダメ+${s.damagePerHpSpentCount}・防御+${s.blockPerHpSpentCount}(現在${count}回: +${count * s.damagePerHpSpentCount}/+${count * s.blockPerHpSpentCount})`
          : `対戦中HP代償1回ごとにダメ+${s.damagePerHpSpentCount}・防御+${s.blockPerHpSpentCount}`,
      );
    } else if (s.damagePerHpSpentCount > 0) {
      parts.push(
        inBattle
          ? `HP代償回数×${s.damagePerHpSpentCount}追加(現在${count}回/+${count * s.damagePerHpSpentCount})`
          : `対戦中HP代償回数×${s.damagePerHpSpentCount}ダメージ追加`,
      );
    } else {
      parts.push(
        inBattle
          ? `HP代償回数×${s.blockPerHpSpentCount}防御追加(現在${count}回/+${count * s.blockPerHpSpentCount})`
          : `対戦中HP代償回数×${s.blockPerHpSpentCount}ブロック追加`,
      );
    }
  }
  if (s.damagePerTotalDiscarded > 0 || s.blockPerTotalDiscarded > 0) {
    const count = battleCtx?.discardedCountThisBattle ?? 0;
    if (s.damagePerTotalDiscarded > 0 && s.blockPerTotalDiscarded > 0) {
      parts.push(
        inBattle
          ? `累計破棄1枚ごとダメ+${s.damagePerTotalDiscarded}・防御+${s.blockPerTotalDiscarded}(現在${count}枚: +${count * s.damagePerTotalDiscarded}/+${count * s.blockPerTotalDiscarded})`
          : `対戦中累計破棄1枚ごとにダメ+${s.damagePerTotalDiscarded}・防御+${s.blockPerTotalDiscarded}`,
      );
    } else if (s.damagePerTotalDiscarded > 0) {
      parts.push(
        inBattle
          ? `累計破棄枚数×${s.damagePerTotalDiscarded}追加(現在${count}枚/+${count * s.damagePerTotalDiscarded})`
          : `対戦中累計破棄枚数×${s.damagePerTotalDiscarded}ダメージ追加`,
      );
    } else {
      parts.push(
        inBattle
          ? `累計破棄枚数×${s.blockPerTotalDiscarded}防御追加(現在${count}枚/+${count * s.blockPerTotalDiscarded})`
          : `対戦中累計破棄枚数×${s.blockPerTotalDiscarded}ブロック追加`,
      );
    }
  }
  if (s.damagePerCardPlayed > 0) {
    parts.push(
      comboCount > 0
        ? `このターン使用1枚につき+${s.damagePerCardPlayed}(現在+${comboCount * s.damagePerCardPlayed})`
        : `このターン使用1枚につきダメージ+${s.damagePerCardPlayed}`,
    );
  }

  if (!showBlockEarly && totalBlock > 0) {
    if (s.blockPerStarlight > 0) {
      parts.push(
        inBattle
          ? `ブロック+${s.block}+消費星力×${s.blockPerStarlight}(現在+${totalBlock})`
          : `ブロック+${s.block}+消費星力×${s.blockPerStarlight}`,
      );
    } else {
      parts.push(`ブロック+${totalBlock}`);
    }
  }
  if (s.blockPerCardPlayed > 0) {
    parts.push(
      comboCount > 0
        ? `このターン使用1枚につき+${s.blockPerCardPlayed}(現在+${comboCount * s.blockPerCardPlayed})`
        : `このターン使用1枚につきブロック+${s.blockPerCardPlayed}`,
    );
  }

  if (!showReflectEarly && s.reflect > 0) {
    parts.push(`反射+${s.reflect}`);
  }
  if (s.retainBlockPermanent) {
    parts.push('戦闘中ブロック維持');
  } else if (s.retainBlockTurns > 0) {
    parts.push(
      s.retainBlockTurns === 1
        ? '次のターン開始時にブロック維持'
        : `${s.retainBlockTurns}ターン間ブロック維持`,
    );
  }

  if (s.starlightGain > 0) {
    parts.push(`星力+${s.starlightGain}`);
  }
  if (s.doubleStarlight) {
    const gainedStar = s.starlightGain > 0 ? s.starlightGain + starlightGainAmp : 0;
    const afterGainRaw = currentStarlight + gainedStar;
    const afterGain = maxStarlight !== undefined ? Math.min(maxStarlight, afterGainRaw) : afterGainRaw;
    const doubled = maxStarlight !== undefined ? Math.min(maxStarlight, afterGain * 2) : afterGain * 2;
    parts.push(
      inBattle && afterGain > 0
        ? `現在の星力を2倍(→✨${doubled})`
        : '現在の星力を2倍',
    );
  }
  if (s.starlightBonusThreshold > 0) {
    const sbParts: string[] = [];
    if (s.starlightBonusStrength > 0) sbParts.push(`攻撃力+${s.starlightBonusStrength}`);
    if (s.starlightBonusDraw > 0) sbParts.push(`${s.starlightBonusDraw}枚ドロー`);
    if (s.starlightBonusHeal > 0) sbParts.push(`HP+${s.starlightBonusHeal}回復`);
    if (sbParts.length > 0) {
      parts.push(
        `星力${s.starlightBonusThreshold}以上消費${starlightBonusActive ? '【発動中】' : ''}: ${sbParts.join('・')}`,
      );
    }
  }

  if (s.strength > 0) {
    parts.push(`攻撃力+${s.strength}`);
  }
  if (s.draw > 0) {
    parts.push(`${s.draw}枚ドロー`);
  }
  if (s.energyGain > 0) {
    parts.push(`エナジー+${s.energyGain}`);
  }
  if (s.heal > 0) {
    parts.push(`HP+${s.heal}回復`);
  }

  if (s.generatePhantomCount > 0) {
    const phLabel = card.level > 0 ? `幻影斬り+${card.level}` : '幻影斬り';
    parts.push(`「${phLabel}」(コスト0)を${s.generatePhantomCount}枚生成`);
  }

  if (s.grantPhantomOnPlayBuff > 0) {
    const phLabel = card.level > 0 ? `幻影斬り+${card.level}` : '幻影斬り';
    parts.push(
      `このターン、幻影以外を使うたび「${phLabel}」を${s.grantPhantomOnPlayBuff}枚生成`,
    );
  }

  if (s.comboThreshold > 0) {
    const bonusParts: string[] = [];
    if (s.comboBonusDamage > 0) bonusParts.push(`ダメージ+${s.comboBonusDamage}`);
    if (s.comboBonusDraw > 0) bonusParts.push(`${s.comboBonusDraw}枚ドロー`);
    if (s.comboBonusEnergy > 0) bonusParts.push(`エナジー+${s.comboBonusEnergy}`);
    if (bonusParts.length > 0) {
      parts.push(
        `コンボ${s.comboThreshold}以上${comboActive ? '【発動中】' : ''}: ${bonusParts.join('・')}`,
      );
    }
  }

  if (s.ethereal) {
    parts.push('消滅(戦闘中のみ)');
  }

  const onDiscardParts: string[] = [];
  if (s.onDiscardDamage > 0) {
    onDiscardParts.push(`${s.onDiscardDamage + extraStrength}ダメージ`);
  }
  if (s.onDiscardBlock > 0) {
    onDiscardParts.push(`ブロック+${s.onDiscardBlock}`);
  }
  if (s.onDiscardEnergy > 0) {
    onDiscardParts.push(`エナジー+${s.onDiscardEnergy}`);
  }
  if (s.onDiscardDraw > 0) {
    onDiscardParts.push(`${s.onDiscardDraw}枚ドロー`);
  }
  if (s.onDiscardStrength > 0) {
    onDiscardParts.push(`攻撃力+${s.onDiscardStrength}`);
  }
  if (onDiscardParts.length > 0) {
    parts.push(`破棄時: ${onDiscardParts.join('・')}`);
  }

  return parts.join(' / ') || '効果なし';
}

export function getUpgradeCost(card: CardInstance): number {
  const rarityBase = card.rarity === 'epic' ? 45 : card.rarity === 'rare' ? 30 : 20;
  return rarityBase + card.level * 22;
}

export function getSalvageValue(card: CardInstance): number {
  const base = card.rarity === 'epic' ? 35 : card.rarity === 'rare' ? 18 : 10;
  return base + card.level * 8 + (card.affix ? 5 : 0);
}

export function createStarterInventory(): { inventory: CardInstance[]; deckUids: string[] } {
  const starterSpecs: Array<{ templateId: string; rarity: CardRarity; affix?: CardAffix }> = [
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'strike', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'defend', rarity: 'common' },
    { templateId: 'heavy_strike', rarity: 'common' },
    { templateId: 'heavy_strike', rarity: 'common' },
    { templateId: 'shield_bash', rarity: 'rare', affix: { id: 'blk_4', label: '+4 ブロック', bonusBlock: 4 } },
    { templateId: 'shield_bash', rarity: 'common' },
    { templateId: 'shield_bash', rarity: 'common' },
    { templateId: 'twin_slash', rarity: 'common' },
    { templateId: 'twin_slash', rarity: 'common' },
    { templateId: 'twin_slash', rarity: 'common' },
    { templateId: 'meditate', rarity: 'common' },
    { templateId: 'meditate', rarity: 'common' },
    { templateId: 'meditate', rarity: 'common' },
    { templateId: 'iron_wall', rarity: 'common' },
    { templateId: 'mana_charge', rarity: 'rare' },
  ];

  const inventory: CardInstance[] = starterSpecs.map((spec) => ({
    uid: makeCardUid(),
    templateId: spec.templateId,
    rarity: spec.rarity,
    level: 0,
    affix: spec.affix ? { ...spec.affix } : undefined,
  }));

  return {
    inventory,
    deckUids: inventory.map((c) => c.uid),
  };
}

export function rollLootCard(
  rareChance: number,
  epicChance: number,
  guaranteedRarity?: CardRarity,
  guaranteeAffix = false,
  theme: CardTheme | 'all' = 'basic',
): CardInstance {
  let rarity: CardRarity = guaranteedRarity ?? 'common';
  if (!guaranteedRarity) {
    const roll = Math.random();
    if (roll < epicChance) {
      rarity = 'epic';
    } else if (roll < epicChance + rareChance) {
      rarity = 'rare';
    } else {
      rarity = 'common';
    }
  }

  const themedTemplates = Object.values(CARD_TEMPLATES).filter((tpl) => {
    if (tpl.isToken) return false;
    if (theme !== 'all' && (tpl.theme ?? 'basic') !== theme) return false;
    if (rarity === 'common') return !tpl.minRarity;
    if (rarity === 'rare') return tpl.minRarity !== 'epic';
    return true;
  });

  const fallbackTemplates = Object.values(CARD_TEMPLATES).filter((tpl) => {
    if (tpl.isToken) return false;
    if (rarity === 'common') return !tpl.minRarity;
    if (rarity === 'rare') return tpl.minRarity !== 'epic';
    return true;
  });

  const poolTemplates = themedTemplates.length > 0 ? themedTemplates : fallbackTemplates;
  const chosen = poolTemplates[Math.floor(Math.random() * poolTemplates.length)] ?? CARD_TEMPLATES.strike;

  let affix: CardAffix | undefined;
  const affixRoll = Math.random();
  if (rarity === 'epic' && (guaranteeAffix || affixRoll < 0.85)) {
    const rawPool = [...AFFIX_POOL_EPIC, ...AFFIX_POOL_RARE];
    const hasCardEnergyGain = (chosen.baseEnergyGain ?? 0) > 0 || (chosen.comboBonusEnergy ?? 0) > 0;
    const pool = rawPool.filter((a) => {
      if ((chosen.isXCost || chosen.baseCost === 0) && a.forceZeroCost) return false;
      if (hasCardEnergyGain && (a.bonusEnergy ?? 0) > 0) return false;
      return true;
    });
    affix = { ...pool[Math.floor(Math.random() * pool.length)] };
  } else if (rarity === 'rare' && (guaranteeAffix || affixRoll < 0.65)) {
    const pool = [...AFFIX_POOL_RARE, ...AFFIX_POOL_COMMON];
    affix = { ...pool[Math.floor(Math.random() * pool.length)] };
  } else if (rarity === 'common' && (guaranteeAffix || affixRoll < 0.35)) {
    affix = { ...AFFIX_POOL_COMMON[Math.floor(Math.random() * AFFIX_POOL_COMMON.length)] };
  }

  return {
    uid: makeCardUid(),
    templateId: chosen.templateId,
    rarity,
    level: 0,
    affix,
  };
}

export function buildCardListText(): string {
  const allTemplates = Object.values(CARD_TEMPLATES);
  const lines: string[] = [];

  const formatEntry = (tpl: CardTemplate, tag?: string): string[] => {
    const baseRarity: CardRarity = tpl.minRarity ?? 'common';
    const previewCard: CardInstance = {
      uid: `export_${tpl.templateId}`,
      templateId: tpl.templateId,
      rarity: baseRarity,
      level: 0,
    };
    const typeLabel = getCardTypeLabel(tpl.type);
    const costLabel = tpl.isXCost
      ? 'X'
      : tpl.unplayable
        ? `${tpl.baseCost}（プレイ不可）`
        : String(tpl.baseCost);
    const rarityLabel = tpl.isStatusCard
      ? '敵付与（妨害）'
      : tpl.isToken
        ? '生成専用'
        : getRarityLabel(baseRarity);
    const nameLabel = tag ? `${tpl.name}（${tag}）` : tpl.name;
    const desc = formatCardDescription(previewCard);
    return [
      `・${nameLabel} | ${typeLabel} | コスト: ${costLabel} | 初期レアリティ: ${rarityLabel}`,
      `  効果: ${desc}`,
    ];
  };

  lines.push('============================================================');
  lines.push(`深淵のカード鍛冶師 - 全カード一覧（全${allTemplates.length}種）`);
  lines.push('※効果数値は初期レアリティ・強化+0（アフィックスなし）時の基本値です。');
  lines.push('============================================================');

  for (const theme of CARD_THEME_ORDER) {
    const meta = getCardThemeChapterMeta(theme);
    const group = allTemplates.filter(
      (tpl) =>
        !tpl.isToken &&
        !tpl.isStatusCard &&
        tpl.type !== 'curse' &&
        getCardTheme(tpl) === theme,
    );
    if (group.length === 0) continue;

    lines.push('');
    lines.push(`■ ${meta.chapter}：${meta.label}（${meta.range}） [${group.length}種]`);
    lines.push('------------------------------------------------------------');
    for (const tpl of group) {
      lines.push(...formatEntry(tpl));
    }
  }

  const specialGroup = allTemplates.filter(
    (tpl) => tpl.type === 'curse' || tpl.isToken || tpl.isStatusCard,
  );
  if (specialGroup.length > 0) {
    lines.push('');
    lines.push(`■ 特殊・生成・呪い・妨害カード [${specialGroup.length}種]`);
    lines.push('------------------------------------------------------------');
    for (const tpl of specialGroup) {
      const tag = tpl.isStatusCard
        ? '敵の妨害'
        : tpl.isToken
          ? '生成トークン'
          : tpl.type === 'curse'
            ? '呪いカード'
            : undefined;
      lines.push(...formatEntry(tpl, tag));
    }
  }

  lines.push('');
  return lines.join('\r\n');
}

