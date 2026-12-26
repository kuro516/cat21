export type AbyssBlessingId =
  | 'abyss_mana'
  | 'starshadow_draw'
  | 'blood_star_pact'
  | 'void_barrier'
  | 'abyss_regeneration'
  | 'phantom_echo'
  | 'thorn_ward'
  | 'golden_abyss'
  | 'indomitable_soul'
  | 'starlit_vitality';

export type AbyssBlessingRarity = 'rare' | 'epic';

export interface AbyssBlessingTemplate {
  id: AbyssBlessingId;
  name: string;
  rarity: AbyssBlessingRarity;
  icon: string;
  accentColor: string;
  shortDesc: string;
  stackDesc: string;
  flavor: string;
}

export interface AbyssBlessingBonuses {
  bonusMaxEnergy: number;
  bonusDrawPerTurn: number;
  bonusAttackDamage: number;
  bonusTurnStartBlock: number;
  postBattleHeal: number;
  firstCardFreePerTurn: boolean;
  phantomEchoExtraSlashes: number;
  bonusStartReflect: number;
  goldBonusPercent: number;
  lootRarityBonusPercent: number;
  bonusMaxHp: number;
  reviveChargesGranted: number;
}

export const ABYSS_BLESSING_LIST: AbyssBlessingTemplate[] = [
  {
    id: 'abyss_mana',
    name: '深淵の魔力',
    rarity: 'epic',
    icon: '⚡',
    accentColor: '#a855f7',
    shortDesc: '毎ターンの最大エナジー +1',
    stackDesc: '重複取得で最大エナジーがさらに +1',
    flavor: '深淵の底から湧き上がる濃密な魔力が、黒猫の肉体を満たす。',
  },
  {
    id: 'starshadow_draw',
    name: '星影のドロー',
    rarity: 'epic',
    icon: '🃏',
    accentColor: '#38bdf8',
    shortDesc: '毎ターンの手札ドロー枚数 +1',
    stackDesc: '重複取得で毎ターンのドローがさらに +1',
    flavor: '星屑の残像が次なる一手を導き、運命の巡りを加速させる。',
  },
  {
    id: 'blood_star_pact',
    name: '血と星辰の契約',
    rarity: 'rare',
    icon: '⚔️',
    accentColor: '#f43f5e',
    shortDesc: 'アタックカードのダメージ +3',
    stackDesc: '重複取得でダメージがさらに +3',
    flavor: '深淵の星辰に誓いし刃は、あらゆる装甲を容易く貫く。',
  },
  {
    id: 'void_barrier',
    name: '虚無の障壁',
    rarity: 'rare',
    icon: '🛡️',
    accentColor: '#60a5fa',
    shortDesc: '毎ターン開始時にブロック +6 を得る',
    stackDesc: '重複取得で毎ターンの初期ブロックがさらに +6',
    flavor: '虚無の霧が静かに纏わりつき、迫る攻撃を自動で受け流す。',
  },
  {
    id: 'abyss_regeneration',
    name: '深淵の再生',
    rarity: 'rare',
    icon: '💚',
    accentColor: '#34d399',
    shortDesc: '戦闘勝利時にHPを 10 回復する',
    stackDesc: '重複取得で勝利時の回復量がさらに +10',
    flavor: '深淵に漂う星露が傷を癒やし、果てなき連戦を支える。',
  },
  {
    id: 'phantom_echo',
    name: '幻影の残響',
    rarity: 'epic',
    icon: '🪞',
    accentColor: '#22d3ee',
    shortDesc: '毎ターン最初に使うカードのコストが0になる',
    stackDesc: '2個目以降は毎ターン開始時に「幻影斬り」+1枚を手札に生成',
    flavor: '虚空に響く残響が魔力消費を肩代わりし、幻影の刃を生み出す。',
  },
  {
    id: 'thorn_ward',
    name: '棘の加護',
    rarity: 'rare',
    icon: '🌵',
    accentColor: '#f59e0b',
    shortDesc: '戦闘開始時に反射 +5 を得る',
    stackDesc: '重複取得で戦闘開始時の反射がさらに +5',
    flavor: '星晶の鋭い棘が身を護り、触れし敵へ痛烈な反撃を返す。',
  },
  {
    id: 'golden_abyss',
    name: '黄金の深淵',
    rarity: 'rare',
    icon: '💰',
    accentColor: '#fbbf24',
    shortDesc: '獲得ゴールド +30% ＆ ドロップカードのレア率UP',
    stackDesc: '重複取得でゴールド +30% ＆ レア率さらにUP',
    flavor: '深層に眠る黄金脈が共鳴し、より豊かな戦利品を引き寄せる。',
  },
  {
    id: 'indomitable_soul',
    name: '不屈の魂',
    rarity: 'epic',
    icon: '🔥',
    accentColor: '#fb7185',
    shortDesc: '1度だけ致命ダメージを受けてもHP1で耐え、ブロック+15を得る',
    stackDesc: '重複取得で発動回数 +1（即座にチャージ）',
    flavor: 'どれほど深い闇に呑まれようとも、冒険家の灯火は決して消えない。',
  },
  {
    id: 'starlit_vitality',
    name: '星屑の生命力',
    rarity: 'rare',
    icon: '💎',
    accentColor: '#c084fc',
    shortDesc: 'この挑戦中、最大HP +18 ＆ 即座にHPを 18 回復',
    stackDesc: '重複取得でさらに最大HP +18 ＆ HP 18 回復',
    flavor: '星降る洞窟の生命結晶が鼓動と共鳴し、強靭な活力を授ける。',
  },
];

export const ABYSS_BLESSINGS: Record<AbyssBlessingId, AbyssBlessingTemplate> =
  Object.fromEntries(ABYSS_BLESSING_LIST.map((b) => [b.id, b])) as Record<
    AbyssBlessingId,
    AbyssBlessingTemplate
  >;

export function getBlessingRarityLabel(rarity: AbyssBlessingRarity): string {
  return rarity === 'epic' ? '特級祝福' : '深淵祝福';
}

/**
 * Triggers "深淵の祝福" after every 3rd floor (3, 6, 9, 12, 15...)
 * and after every Boss floor (5, 10, 15, 20...).
 */
export function shouldTriggerEndlessBlessing(clearedFloor: number): boolean {
  return clearedFloor > 0 && (clearedFloor % 3 === 0 || clearedFloor % 5 === 0);
}

/**
 * Picks `count` distinct random blessings for the player to choose from.
 */
export function rollAbyssBlessingChoices(count = 3): AbyssBlessingTemplate[] {
  const pool = [...ABYSS_BLESSING_LIST];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function computeAbyssBlessingBonuses(
  activeBlessings: Record<string, number> | undefined | null,
): AbyssBlessingBonuses {
  const map = activeBlessings ?? {};
  const count = (id: AbyssBlessingId): number => Math.max(0, Math.floor(map[id] ?? 0));

  const mana = count('abyss_mana');
  const draw = count('starshadow_draw');
  const atk = count('blood_star_pact');
  const barrier = count('void_barrier');
  const regen = count('abyss_regeneration');
  const echo = count('phantom_echo');
  const thorn = count('thorn_ward');
  const golden = count('golden_abyss');
  const soul = count('indomitable_soul');
  const vitality = count('starlit_vitality');

  return {
    bonusMaxEnergy: mana,
    bonusDrawPerTurn: draw,
    bonusAttackDamage: atk * 3,
    bonusTurnStartBlock: barrier * 6,
    postBattleHeal: regen * 10,
    firstCardFreePerTurn: echo > 0,
    phantomEchoExtraSlashes: Math.max(0, echo - 1),
    bonusStartReflect: thorn * 5,
    goldBonusPercent: golden * 30,
    lootRarityBonusPercent: golden * 16,
    bonusMaxHp: vitality * 18,
    reviveChargesGranted: soul,
  };
}

export function formatBlessingEffectAtStack(
  tpl: AbyssBlessingTemplate,
  stacks: number,
): string {
  const n = Math.max(1, stacks);
  switch (tpl.id) {
    case 'abyss_mana':
      return `毎ターンの最大エナジー +${n}`;
    case 'starshadow_draw':
      return `毎ターンの手札ドロー枚数 +${n}`;
    case 'blood_star_pact':
      return `アタックカードのダメージ +${n * 3}`;
    case 'void_barrier':
      return `毎ターン開始時にブロック +${n * 6}`;
    case 'abyss_regeneration':
      return `戦闘勝利時にHPを ${n * 10} 回復`;
    case 'phantom_echo':
      return n === 1
        ? '毎ターン最初のカード消費コスト 0'
        : `毎ターン最初のカードコスト 0 ＆ 開始時に「幻影斬り」×${n - 1}生成`;
    case 'thorn_ward':
      return `戦闘開始時に反射 +${n * 5}`;
    case 'golden_abyss':
      return `獲得ゴールド +${n * 30}% ＆ ドロップレア率 +${n * 16}%`;
    case 'indomitable_soul':
      return `致命ダメージをHP1で耐えブロック+15（累計付与 ${n}回）`;
    case 'starlit_vitality':
      return `挑戦中の最大HP +${n * 18}`;
  }
}

export function getTotalBlessingStacks(
  activeBlessings: Record<string, number> | undefined | null,
): number {
  if (!activeBlessings) return 0;
  let total = 0;
  for (const val of Object.values(activeBlessings)) {
    if (typeof val === 'number' && val > 0) total += val;
  }
  return total;
}
