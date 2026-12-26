export type CardRarity = 'common' | 'rare' | 'epic';
export type CardType = 'attack' | 'skill' | 'curse';
export type CardTheme = 'basic' | 'discard' | 'blood' | 'combo' | 'fortress' | 'starlight';

export interface CardAffix {
  id: string;
  label: string;
  bonusDamage?: number;
  bonusBlock?: number;
  bonusDraw?: number;
  bonusHeal?: number;
  bonusEnergy?: number;
  forceZeroCost?: boolean;
}

export interface CardTemplate {
  templateId: string;
  name: string;
  type: CardType;
  theme?: CardTheme;
  baseCost: number;
  baseDamage?: number;
  hits?: number;
  baseBlock?: number;
  baseDraw?: number;
  baseEnergyGain?: number;
  baseStrength?: number;
  baseHeal?: number;
  healPerLevel?: number;
  selfDamage?: number;
  lowHpDoubleDamage?: boolean;
  damagePerHpSpentCount?: number;
  damagePerHpSpentCountPerLevel?: number;
  blockPerHpSpentCount?: number;
  blockPerHpSpentCountPerLevel?: number;
  damagePerLevel?: number;
  blockPerLevel?: number;
  drawPerLevel?: number;
  minRarity?: CardRarity;
  // Discard mechanic fields
  discardCount?: number;
  discardAll?: boolean;
  damagePerDiscard?: number;
  blockPerDiscard?: number;
  damagePerDiscardPerLevel?: number;
  blockPerDiscardPerLevel?: number;
  damagePerTotalDiscarded?: number;
  damagePerTotalDiscardedPerLevel?: number;
  blockPerTotalDiscarded?: number;
  blockPerTotalDiscardedPerLevel?: number;
  onDiscardDamage?: number;
  onDiscardBlock?: number;
  onDiscardEnergy?: number;
  onDiscardDraw?: number;
  onDiscardStrength?: number;
  onDiscardPerLevel?: number;
  // Combo & Phantom mechanic fields
  isToken?: boolean;
  ethereal?: boolean;
  generatePhantomCount?: number;
  damagePerCardPlayed?: number;
  damagePerCardPlayedPerLevel?: number;
  blockPerCardPlayed?: number;
  blockPerCardPlayedPerLevel?: number;
  comboThreshold?: number;
  comboBonusDamage?: number;
  comboBonusDamagePerLevel?: number;
  comboBonusDraw?: number;
  comboBonusEnergy?: number;
  hitsPerCardPlayed?: boolean;
  grantPhantomOnPlayBuff?: number;
  // Fortress & Reflect mechanic fields
  baseReflect?: number;
  reflectPerLevel?: number;
  damageEqualsBlock?: boolean;
  blockDamageMultiplier?: number;
  reflectDamageMultiplier?: number;
  doubleBlock?: boolean;
  doubleReflect?: boolean;
  retainBlockTurns?: number;
  retainBlockPermanent?: boolean;
  // Starlight Charge (星力チャージ) mechanic fields
  starlightGain?: number;
  doubleStarlight?: boolean;
  starlightCost?: number;
  consumeAllStarlight?: boolean;
  damagePerStarlight?: number;
  damagePerStarlightPerLevel?: number;
  blockPerStarlight?: number;
  blockPerStarlightPerLevel?: number;
  xStarlightGain?: number;
  starlightBonusThreshold?: number;
  starlightBonusStrength?: number;
  starlightBonusDraw?: number;
  starlightBonusHeal?: number;
  // Cost X mechanic fields
  isXCost?: boolean;
  xDamage?: number;
  xDamagePerLevel?: number;
  xBlock?: number;
  xBlockPerLevel?: number;
  xReflect?: number;
  xReflectPerLevel?: number;
  xHeal?: number;
  xHealPerLevel?: number;
  xDraw?: number;
  xPhantomCount?: number;
  xSelfDamage?: number;
  xRetainBlock?: boolean;
  xBonusThreshold?: number;
  xBonusHits?: number;
  xBonusBlock?: number;
  xBonusBlockPerLevel?: number;
  xBonusReflect?: number;
  xBonusReflectPerLevel?: number;
  xBonusReflectDamageMultiplier?: number;
  xBonusStrength?: number;
  xBonusDraw?: number;
  xBonusRetainTurns?: number;
  // Status / Curse hindrance fields
  isStatusCard?: boolean;
  unplayable?: boolean;
  exhaustOnPlay?: boolean;
  exhaustOnDiscard?: boolean;
}

export interface CardInstance {
  uid: string;
  templateId: string;
  rarity: CardRarity;
  level: number; // 0 = base, 1 = +1, 2 = +2, ...
  affix?: CardAffix;
  isTemporary?: boolean;
  favorite?: boolean;
}

export type EnemyIntentType =
  | 'attack'
  | 'multi_attack'
  | 'defend'
  | 'buff'
  | 'attack_defend'
  | 'debuff'
  | 'attack_debuff'
  | 'curse'
  | 'thorns'
  | 'charge';

export type StatusCardTemplateId = 'status_daze' | 'status_burden' | 'status_ash_curse';

export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  hits?: number;
  blockValue?: number;
  strengthValue?: number;
  thornsValue?: number;
  thornsTurns?: number;
  debuffWeak?: number;
  debuffVulnerable?: number;
  enemySelfDamage?: number;
  healValue?: number;
  statusCardId?: StatusCardTemplateId;
  statusCardCount?: number;
  statusCardDest?: 'draw' | 'discard';
  isChargedAttack?: boolean;
  label: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  spriteKey: string;
  maxHp: number;
  isBoss?: boolean;
  isElite?: boolean;
  intents: EnemyIntent[];
  phase2Intents?: EnemyIntent[];
}

export interface StageConfig {
  id: number;
  theme: CardTheme;
  chapterTitle: string;
  name: string;
  subtitle: string;
  recommendedDeckLevel: string;
  goldRewardMin: number;
  goldRewardMax: number;
  epicChance: number;
  rareChance: number;
  waves: EnemyTemplate[];
  wavePools?: EnemyTemplate[][];
}

export type TreasureCategory = 'gem' | 'curio' | 'relic';
export type TreasureRarity = 'rare' | 'epic';

export interface TreasureTemplate {
  id: string;
  name: string;
  category: TreasureCategory;
  rarity: TreasureRarity;
  abyssExclusive?: boolean;
  starlightRelic?: boolean;
  icon: string;
  accentColor: string;
  shortEffect: string;
  lore: string;
  sourceHint: string;
  maxPassiveStacks?: number;
  sellPrice?: number;
}

export interface TreasureRecord {
  owned: number;
  discovered: number;
}

export interface FoundTreasureInfo {
  treasureId: string;
  isFirstDiscovery: boolean;
}

export interface DeckSlot {
  id: string;
  name: string;
  cardUids: string[];
}

export interface PlayerProgress {
  schemaVersion: number;
  gold: number;
  starlitGems: number; // Each permanently adds +5 Max HP (synced with treasures.stardust_gem)
  baseMaxHp: number;
  unlockedStage: number;
  clearedStages: number[];
  inventory: CardInstance[];
  deckUids: string[]; // Synced with decks[activeDeckIndex].cardUids for backward compatibility
  decks: DeckSlot[];
  activeDeckIndex: number;
  totalVictories: number;
  endlessBestFloor: number;
  treasures: Record<string, TreasureRecord>;
}

export interface BattleEnemyState {
  template: EnemyTemplate;
  hp: number;
  maxHp: number;
  block: number;
  strength: number;
  thorns: number;
  thornsTurns: number;
  isCharged: boolean;
  phase2Triggered: boolean;
  intentIndex: number;
  currentIntent: EnemyIntent;
}

export interface PendingDiscardState {
  sourceHandIndex: number;
  sourceCardUid: string;
  requiredCount: number;
  selectedIndices: number[];
  cost: number;
}

export interface BossBannerState {
  kind: 'intro' | 'phase2';
  title: string;
  subtitle: string;
}

export interface BossPhase2CutinState {
  bossName: string;
  spriteKey: string;
  chapterLabel: string;
  kicker: string;
  headline: string;
  quote: string;
  accentTheme: CardTheme;
  closing?: boolean;
}

export interface StarlightBurstCutinState {
  cardName: string;
  consumedStarlight: number;
  maxStarlight: number;
  totalDamage: number;
  totalHits: number;
  tier: 'normal' | 'high' | 'supernova';
  kicker: string;
  headline: string;
  quote: string;
  closing?: boolean;
}

export interface BossIntroCutinState {
  floor: number;
  bossName: string;
  bossTitle: string;
  spriteKey: string;
  zoneName: string;
  zoneIcon: string;
  kicker: string;
  subtitle: string;
  accentColor: string;
  isMajorBoss: boolean;
  depthId: 'shallow' | 'mid' | 'deep' | 'abyssal' | 'void';
  closing?: boolean;
}

export interface EndlessFloorTransitionState {
  floor: number;
  zoneName: string;
  zoneSubtitle: string;
  zoneIcon: string;
  accentColor: string;
  isZoneShift: boolean;
  isEntering: boolean;
  closing?: boolean;
}

export interface BattleState {
  stageId: number;
  isEndless: boolean;
  endlessFloor: number;
  endlessTheme: CardTheme;
  endlessNewRecord: boolean;
  endlessRunGold: number;
  endlessRunDefeated: number;
  waveIndex: number;
  totalWaves: number;
  turn: number;
  playerHp: number;
  playerMaxHp: number;
  playerBlock: number;
  playerStrength: number;
  playerReflect: number;
  playerWeakTurns: number;
  playerVulnerableTurns: number;
  retainBlockTurns: number;
  retainBlockPermanent: boolean;
  energy: number;
  maxEnergy: number;
  starlight: number;
  maxStarlight: number;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  freeCostCardUid: string | null; // From Blessing Fountain
  pendingDiscard: PendingDiscardState | null;
  hpSpentCount: number;
  discardedCountThisBattle: number;
  cardsPlayedThisTurn: number;
  firstAttackUsedThisTurn: boolean;
  abyssCrownUsedThisTurn: boolean;
  phantomMirrorStacks: number;
  phantomMirrorLevel: number;
  enemy: BattleEnemyState;
  phase: 'player_turn' | 'enemy_turn' | 'boss_defeat' | 'victory' | 'defeat' | 'event' | 'blessing';
  busy: boolean;
  bossBanner: BossBannerState | null;
  bossIntroCutin: BossIntroCutinState | null;
  bossPhase2Cutin: BossPhase2CutinState | null;
  starlightBurstCutin: StarlightBurstCutinState | null;
  endlessTransition: EndlessFloorTransitionState | null;
  endlessBlessings: Record<string, number>;
  endlessBlessingChoices: string[];
  endlessBlessingSelectedId: string | null;
  endlessRevivesRemaining: number;
  isBossVictory: boolean;
  stageJustUnlocked: boolean;
  lastVictoryGold: number;
  lastVictoryHeal: number;
  lastVictoryBlessingHeal: number;
  lastVictoryGem: boolean;
  lastVictoryTreasure: FoundTreasureInfo | null;
  lastLootCards: CardInstance[];
  merchantOffer: { card: CardInstance; price: number; bought: boolean } | null;
  merchantTreasureOffer: { treasureId: string; price: number; bought: boolean } | null;
  eventResolvedText: string | null;
  eventFoundTreasure: FoundTreasureInfo | null;
}

export interface SuspendedRunSave {
  schemaVersion: number;
  savedAt: number;
  battle: BattleState;
  activeStageWaves: EnemyTemplate[];
  activeEndlessEncounter: {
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
  } | null;
  lastEndlessSpriteKey: string | null;
}

export type HubTab = 'deck' | 'forge' | 'treasure' | 'stage';
export type SortMode = 'rarity' | 'name' | 'cost' | 'type' | 'level';
export type FilterMode = 'all' | 'attack' | 'skill' | 'deck' | 'favorite';
export type ForgeFilterMode = 'all' | 'attack' | 'skill' | 'favorite';
export type ThemeFilterMode = 'all' | CardTheme;
export type TreasureFilterMode = 'all' | 'starlight' | 'relic' | 'gem' | 'curio';
export type GameScreen = 'title' | 'hub' | 'battle';

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    internalScreen: GameScreen;
    hubTab: HubTab;
    sortMode: SortMode;
    themeFilter: ThemeFilterMode;
    deckVisibleCount: number;
    forgeDeckOnly: boolean;
    forgeFilterMode: ForgeFilterMode;
    forgeThemeFilter: ThemeFilterMode;
    forgeVisibleCount: number;
    score: number;
    lives: number;
    gold: number;
    deckCount: number;
    activeDeckIndex: number;
    activeDeckName: string;
    savedDeckCount: number;
    inventoryCount: number;
    favoriteCount: number;
    sellMode: boolean;
    selectedSellCount: number;
    discoveredTreasureTypes: number;
    totalTreasureTypes: number;
    discoveredAbyssRelics: number;
    totalAbyssRelics: number;
    discoveredStarlightRelics: number;
    totalStarlightRelics: number;
    hasSuspendedRun: boolean;
    suspendedRunSummary: string | null;
    isEndless: boolean;
    endlessFloor: number;
    endlessBestFloor: number;
    endlessDepthZone: string | null;
    endlessDepthLevel: number;
    endlessTransitionActive: boolean;
    endlessBlessings: Record<string, number>;
    endlessBlessingCount: number;
    endlessBlessingChoicesCount: number;
    player: {
      hp: number;
      maxHp: number;
      energy: number;
      maxEnergy: number;
      starlight: number;
      maxStarlight: number;
      block: number;
      strength: number;
      reflect: number;
      weakTurns: number;
      vulnerableTurns: number;
      retainBlockTurns: number;
      retainBlockPermanent: boolean;
    };
    battlePhase: string | null;
    turn: number;
    enemyHp: number;
    enemyIsBoss: boolean;
    enemyIsElite: boolean;
    enemyIntentType: EnemyIntentType | null;
    enemyIntentLabel: string | null;
    enemyThorns: number;
    enemyIsCharged: boolean;
    bossPhase2: boolean;
    bossIntroCutinActive: boolean;
    bossPhase2CutinActive: boolean;
    starlightBurstCutinActive: boolean;
    isBossVictory: boolean;
    bgmMode: 'cave' | 'boss' | 'climax';
    bossPlaybackRate: number;
    pendingDiscardRequired: number;
    pendingDiscardSelected: number;
    hpSpentCount: number;
    discardedCountThisBattle: number;
    cardsPlayedThisTurn: number;
    phantomMirrorStacks: number;
    handCount: number;
    maxHandSize: number;
    drawPileCount: number;
    discardPileCount: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startHub(): void;
  selectDeck(index: number): void;
  startStage(stageId: number, waveIndex?: number): void;
  startEndless(startFloor?: number): void;
  suspendToHub?(): void;
  resumeSuspendedRun?(): void;
  discardSuspendedRun?(): void;
  playCardByIndex(index: number): void;
  endTurn(): void;
  chooseEndlessBlessing(index: number): void;
  openEndlessBlessingTest?(): void;
  grantTreasureForTest?(treasureId: string): void;
  skipBossDefeat(): void;
  dismissBossIntroCutin(): void;
  dismissPhase2Cutin(): void;
  dismissStarlightBurstCutin(): void;
  triggerStarlightBurstTest?(consumed?: number, cardName?: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
