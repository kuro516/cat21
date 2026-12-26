import { gameAudio } from '../audio';
import {
  CARD_TEMPLATES,
  createPhantomSlashCard,
  createStatusCard,
  getCardTheme,
  getEffectiveCardStats,
  getSalvageValue,
  getUpgradeCost,
  rollLootCard,
} from '../data/cards';
import {
  ABYSS_BLESSINGS,
  computeAbyssBlessingBonuses,
  getTotalBlessingStacks,
  rollAbyssBlessingChoices,
  shouldTriggerEndlessBlessing,
  type AbyssBlessingBonuses,
  type AbyssBlessingId,
} from '../data/blessings';
import {
  buildEndlessEncounter,
  getEndlessDepthTheme,
  shouldTriggerEndlessEvent,
  type EndlessDepthTheme,
  type EndlessEncounter,
} from '../data/endless';
import { isChapterBossStage, STAGES } from '../data/stages';
import {
  ABYSS_RELIC_LIST,
  BASE_MAX_STARLIGHT,
  getDiscoveredAbyssRelicCount,
  getDiscoveredStarlightRelicCount,
  getDiscoveredTreasureTypeCount,
  getPassiveTreasureBonuses,
  rollTreasureDrop,
  STARLIGHT_RELIC_LIST,
  TREASURE_LIST,
  TREASURE_TEMPLATES,
  type PassiveTreasureBonuses,
} from '../data/treasures';
import {
  clearSuspendedRun,
  createDefaultProgress,
  DECK_SLOT_COUNT,
  loadPlayerProgress,
  loadSuspendedRun,
  sanitizeBattleForSuspend,
  sanitizeDeckName,
  savePlayerProgress,
  saveSuspendedRun,
  setupAutoSave,
} from '../storage';
import type {
  BattleState,
  BossIntroCutinState,
  BossPhase2CutinState,
  CardInstance,
  CardTheme,
  DeckSlot,
  EnemyTemplate,
  FilterMode,
  ForgeFilterMode,
  FoundTreasureInfo,
  GameScreen,
  HubTab,
  PlayerProgress,
  SortMode,
  StageConfig,
  StarlightBurstCutinState,
  SuspendedRunSave,
  ThemeFilterMode,
  TreasureFilterMode,
  TreasureTemplate,
} from '../types';
import type { BattleCanvasScene } from './BattleCanvasScene';

export const DECK_SIZE = 25;
export const MAX_HAND_SIZE = 10;
export const BASE_TURN1_DRAW = 5;
export const BASE_TURN_DRAW = 5;
export const BASE_MAX_ENERGY = 3;
export const TURN1_BONUS_ENERGY = 0;

export class GameController {
  public screen: GameScreen = 'title';
  public hubTab: HubTab = 'deck';
  public sortMode: SortMode = 'rarity';
  public filterMode: FilterMode = 'all';
  public themeFilter: ThemeFilterMode = 'all';
  public forgeDeckOnly = false;
  public forgeFilterMode: ForgeFilterMode = 'all';
  public forgeThemeFilter: ThemeFilterMode = 'all';
  public treasureFilter: TreasureFilterMode = 'all';
  public selectedForgeUid: string | null = null;
  public sellMode = false;
  public selectedSellUids = new Set<string>();
  public progress: PlayerProgress = createDefaultProgress();
  public battle: BattleState | null = null;
  public suspendedRun: SuspendedRunSave | null = null;
  public toastMessage: string | null = null;

  private toastTimer: number | null = null;
  private bossBannerTimer: number | null = null;
  private bossIntroCutinTimer: number | null = null;
  private bossIntroCutinFadeTimer: number | null = null;
  private bossPhase2CutinTimer: number | null = null;
  private bossPhase2CutinFadeTimer: number | null = null;
  private starlightBurstCutinTimer: number | null = null;
  private starlightBurstCutinFadeTimer: number | null = null;
  private endlessTransitionTimer: number | null = null;
  private endlessTransitionFadeTimer: number | null = null;
  private delayedBossBannerTimer: number | null = null;
  private bossDefeatTimer: number | null = null;
  private blessingAdvanceTimer: number | null = null;
  private rewardRevealTimers: number[] = [];
  private listeners = new Set<() => void>();
  private scene?: BattleCanvasScene;
  private paused = false;
  private activeStageWaves: EnemyTemplate[] = [];
  private activeEndlessEncounter: EndlessEncounter | null = null;
  private lastEndlessSpriteKey: string | null = null;

  public async init(): Promise<void> {
    const [progress, suspended] = await Promise.all([
      loadPlayerProgress(),
      loadSuspendedRun(),
    ]);
    this.progress = progress;
    this.suspendedRun = suspended;
    if (!this.selectedForgeUid && this.progress.inventory.length > 0) {
      this.selectedForgeUid = this.progress.inventory[0].uid;
    }
    setupAutoSave(
      () => this.progress,
      () => this.buildCurrentSuspendedRunSnapshot(),
    );
    this.syncWindowHandle();
    this.notify();
  }

  public attachScene(scene: BattleCanvasScene): void {
    this.scene = scene;
    this.syncSceneVisuals();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.syncSceneVisuals();
    this.syncWindowHandle();
    for (const fn of this.listeners) {
      fn();
    }
  }

  private syncSceneVisuals(): void {
    if (!this.scene) return;
    if (this.screen === 'battle' && this.battle) {
      this.scene.setVisualState({
        mode: 'battle',
        isEndless: this.battle.isEndless,
        endlessFloor: this.battle.endlessFloor,
        enemySpriteKey: this.battle.enemy.template.spriteKey,
        enemyIsBoss: Boolean(this.battle.enemy.template.isBoss),
        enemyEnraged: this.battle.enemy.phase2Triggered,
        enemyCharging:
          this.battle.enemy.isCharged || this.battle.enemy.currentIntent.type === 'charge',
        enemyThorns: this.battle.enemy.thorns,
        bossDefeating: this.battle.phase === 'boss_defeat',
        enemyDefeated:
          this.battle.phase === 'victory' ||
          this.battle.phase === 'event' ||
          this.battle.phase === 'blessing',
        playerReflect: this.battle.playerReflect,
        playerFortified: this.battle.retainBlockPermanent || this.battle.retainBlockTurns > 0,
        playerStarlight: this.battle.starlight,
      });
    } else if (this.screen === 'hub') {
      this.scene.setVisualState({
        mode: 'hub',
        isEndless: false,
        endlessFloor: 0,
        enemySpriteKey: null,
        enemyIsBoss: false,
        enemyEnraged: false,
        enemyCharging: false,
        enemyThorns: 0,
        bossDefeating: false,
        enemyDefeated: false,
        playerReflect: 0,
        playerFortified: false,
        playerStarlight: 0,
      });
    } else {
      this.scene.setVisualState({
        mode: 'title',
        isEndless: false,
        endlessFloor: 0,
        enemySpriteKey: null,
        enemyIsBoss: false,
        enemyEnraged: false,
        enemyCharging: false,
        enemyThorns: 0,
        bossDefeating: false,
        enemyDefeated: false,
        playerReflect: 0,
        playerFortified: false,
        playerStarlight: 0,
      });
    }
  }

  private clearBossDefeatTimers(): void {
    if (this.bossDefeatTimer !== null) {
      window.clearTimeout(this.bossDefeatTimer);
      this.bossDefeatTimer = null;
    }
    for (const id of this.rewardRevealTimers) {
      window.clearTimeout(id);
    }
    this.rewardRevealTimers = [];
  }

  private clearBlessingAdvanceTimer(): void {
    if (this.blessingAdvanceTimer !== null) {
      window.clearTimeout(this.blessingAdvanceTimer);
      this.blessingAdvanceTimer = null;
    }
  }

  private clearEndlessTransition(): void {
    if (this.endlessTransitionTimer !== null) {
      window.clearTimeout(this.endlessTransitionTimer);
      this.endlessTransitionTimer = null;
    }
    if (this.endlessTransitionFadeTimer !== null) {
      window.clearTimeout(this.endlessTransitionFadeTimer);
      this.endlessTransitionFadeTimer = null;
    }
    if (this.delayedBossBannerTimer !== null) {
      window.clearTimeout(this.delayedBossBannerTimer);
      this.delayedBossBannerTimer = null;
    }
    if (this.battle) {
      this.battle.endlessTransition = null;
    }
  }

  private showEndlessFloorTransition(
    floor: number,
    theme: EndlessDepthTheme,
    isZoneShift: boolean,
    isEntering: boolean,
  ): void {
    if (!this.battle) return;
    this.clearEndlessTransition();

    this.battle.endlessTransition = {
      floor,
      zoneName: theme.zoneName,
      zoneSubtitle: theme.subtitle,
      zoneIcon: theme.icon,
      accentColor: theme.accentHex,
      isZoneShift,
      isEntering,
      closing: false,
    };

    const holdMs = isZoneShift ? 1150 : 880;
    const fadeMs = 340;
    this.endlessTransitionFadeTimer = window.setTimeout(() => {
      this.endlessTransitionFadeTimer = null;
      if (this.battle?.endlessTransition && this.battle.endlessTransition.floor === floor) {
        this.battle.endlessTransition = { ...this.battle.endlessTransition, closing: true };
        this.notify();
      }
    }, holdMs);

    this.endlessTransitionTimer = window.setTimeout(() => {
      this.endlessTransitionTimer = null;
      if (this.battle?.endlessTransition && this.battle.endlessTransition.floor === floor) {
        this.battle.endlessTransition = null;
        this.notify();
      }
    }, holdMs + fadeMs);
  }

  private showBossBanner(kind: 'intro' | 'phase2', title: string, subtitle: string, durationMs: number): void {
    if (!this.battle) return;
    if (this.bossBannerTimer !== null) {
      window.clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = null;
    }
    this.battle.bossBanner = { kind, title, subtitle };
    this.bossBannerTimer = window.setTimeout(() => {
      this.bossBannerTimer = null;
      if (this.battle && this.battle.bossBanner?.kind === kind) {
        this.battle.bossBanner = null;
        this.notify();
      }
    }, durationMs);
  }

  private clearBossBanner(): void {
    if (this.bossBannerTimer !== null) {
      window.clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = null;
    }
    if (this.delayedBossBannerTimer !== null) {
      window.clearTimeout(this.delayedBossBannerTimer);
      this.delayedBossBannerTimer = null;
    }
    if (this.battle) {
      this.battle.bossBanner = null;
    }
    this.clearBossIntroCutin();
    this.clearBossPhase2Cutin();
    this.clearStarlightBurstCutin();
  }

  private clearBossIntroCutin(): void {
    if (this.bossIntroCutinTimer !== null) {
      window.clearTimeout(this.bossIntroCutinTimer);
      this.bossIntroCutinTimer = null;
    }
    if (this.bossIntroCutinFadeTimer !== null) {
      window.clearTimeout(this.bossIntroCutinFadeTimer);
      this.bossIntroCutinFadeTimer = null;
    }
    if (this.battle) {
      this.battle.bossIntroCutin = null;
    }
  }

  public dismissBossIntroCutin(): void {
    if (!this.battle || !this.battle.bossIntroCutin) return;
    this.clearBossIntroCutin();
    this.scene?.clearBossIntroVfx();
    gameAudio.playSfx('click', 1.12, 0.5);
    this.notify();
  }

  private buildEndlessBossIntroCutin(
    floor: number,
    enemyTpl: EnemyTemplate,
    theme: EndlessDepthTheme,
    isMajorBoss: boolean,
  ): BossIntroCutinState {
    const cleanName = enemyTpl.name.replace(/（ボス）$/u, '').trim() || enemyTpl.name;
    const bossTitle = isMajorBoss ? theme.majorBossTitlePrefix : theme.bossTitlePrefix;
    const kicker = isMajorBoss
      ? `🔥 無限の深淵・第${floor}階層 大ボス降臨 🔥`
      : `⚡ 無限の深淵・第${floor}階層 深淵ボス降臨 ⚡`;
    const subtitle = isMajorBoss
      ? '深淵の理を統べる強敵が覚醒する（HP50%以下で形態変化・BGM加速）'
      : '深層の番人が立ちはだかる（HP50%以下で形態変化・BGM加速）';

    return {
      floor,
      bossName: cleanName,
      bossTitle,
      spriteKey: enemyTpl.spriteKey,
      zoneName: theme.zoneName,
      zoneIcon: theme.icon,
      kicker,
      subtitle,
      accentColor: theme.accentHex,
      isMajorBoss,
      depthId: theme.id,
      closing: false,
    };
  }

  private showBossIntroCutin(cutin: BossIntroCutinState, durationMs = 1550): void {
    if (!this.battle) return;
    this.clearBossIntroCutin();
    this.battle.bossIntroCutin = { ...cutin, closing: false };

    const fadeLeadMs = 230;
    const fadeStartMs = Math.max(200, durationMs - fadeLeadMs);
    this.bossIntroCutinFadeTimer = window.setTimeout(() => {
      this.bossIntroCutinFadeTimer = null;
      if (this.battle?.bossIntroCutin) {
        this.battle.bossIntroCutin = { ...this.battle.bossIntroCutin, closing: true };
        this.notify();
      }
    }, fadeStartMs);

    this.bossIntroCutinTimer = window.setTimeout(() => {
      this.bossIntroCutinTimer = null;
      if (this.battle && this.battle.bossIntroCutin) {
        this.battle.bossIntroCutin = null;
        this.notify();
      }
    }, durationMs);
  }

  private clearBossPhase2Cutin(): void {
    if (this.bossPhase2CutinTimer !== null) {
      window.clearTimeout(this.bossPhase2CutinTimer);
      this.bossPhase2CutinTimer = null;
    }
    if (this.bossPhase2CutinFadeTimer !== null) {
      window.clearTimeout(this.bossPhase2CutinFadeTimer);
      this.bossPhase2CutinFadeTimer = null;
    }
    if (this.battle) {
      this.battle.bossPhase2Cutin = null;
    }
  }

  public dismissBossPhase2Cutin(): void {
    if (!this.battle || !this.battle.bossPhase2Cutin) return;
    this.clearBossPhase2Cutin();
    gameAudio.playSfx('click', 1.15, 0.5);
    this.notify();
  }

  private buildBossPhase2Cutin(
    stage: StageConfig | null,
    enemyTpl: EnemyTemplate,
    endlessCtx?: { floor: number; theme: CardTheme },
  ): BossPhase2CutinState {
    const cleanName = enemyTpl.name.replace(/（ボス）$/u, '').trim() || enemyTpl.name;
    const isEndless = Boolean(endlessCtx);
    const theme: CardTheme = endlessCtx?.theme ?? stage?.theme ?? 'basic';
    const isChapterBoss = isEndless
      ? (endlessCtx!.floor % 10 === 0)
      : Boolean(stage && isChapterBossStage(stage.id));
    const isFinalBoss = !isEndless && Boolean(stage && stage.id === STAGES.length);

    const kicker = isEndless
      ? isChapterBoss
        ? `⚠️ 深淵の大ボス覚醒（第${endlessCtx!.floor}階層） ／ BGM加速 ⚠️`
        : `⚠️ 深淵ボス覚醒・第二形態（第${endlessCtx!.floor}階層） ／ BGM加速 ⚠️`
      : isFinalBoss
        ? '⚠️ 最終決戦・真形態覚醒 ／ BGM加速 ⚠️'
        : isChapterBoss
          ? '⚠️ 章ボス覚醒・第二形態 ／ BGM加速 ⚠️'
          : '⚠️ 第二形態覚醒・BGM加速 ⚠️';

    let headline = '形態変化！';
    let quote = '真の力を解放した！攻撃パターンが激化する！';

    if (isFinalBoss) {
      headline = '真・形態変化！';
      quote = '星界の無限核が臨界を突破し、銀河を焼き尽くす真の星力を解放した！';
    } else if (theme === 'starlight') {
      headline = '星力臨界！';
      quote = '蓄積された星辰の光が爆発し、圧倒的な星力の奔流が溢れ出した！';
    } else if (theme === 'discard') {
      headline = '形態変化！';
      quote = '忘却の灰が紅く渦巻き、禁忌の力を解き放った！';
    } else if (theme === 'blood') {
      headline = '狂乱覚醒！';
      quote = '紅蓮の闘気が燃え上がり、血塗られた本性を現した！';
    } else if (theme === 'combo') {
      headline = '形態変化！';
      quote = '幻影の枷が砕け散り、神速の領域へと覚醒した！';
    } else if (theme === 'fortress') {
      headline = '形態変化！';
      quote = '不落の装甲が赤熱し、決戦の真価を解放した！';
    } else if (enemyTpl.spriteKey === 'enemy_dragon') {
      headline = '形態変化！';
      quote = '深淵の星晶が紅く共鳴し、古龍の真の力を解放した！';
    } else {
      headline = '形態変化！';
      quote = '古代の核が赤く脈打ち、真の力を解放した！';
    }

    return {
      bossName: cleanName,
      spriteKey: enemyTpl.spriteKey,
      chapterLabel: isEndless ? `無限の深淵 第${endlessCtx!.floor}階層` : (stage?.chapterTitle ?? ''),
      kicker,
      headline,
      quote,
      accentTheme: theme,
      closing: false,
    };
  }

  private showBossPhase2Cutin(cutin: BossPhase2CutinState, durationMs = 1450): void {
    if (!this.battle) return;
    // Clear any lingering intro banner so it never overlaps the cut-in
    if (this.bossBannerTimer !== null) {
      window.clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = null;
    }
    this.battle.bossBanner = null;

    this.clearBossPhase2Cutin();
    this.clearStarlightBurstCutin();
    this.battle.bossPhase2Cutin = { ...cutin, closing: false };

    const fadeLeadMs = 220;
    const fadeStartMs = Math.max(200, durationMs - fadeLeadMs);
    this.bossPhase2CutinFadeTimer = window.setTimeout(() => {
      this.bossPhase2CutinFadeTimer = null;
      if (this.battle?.bossPhase2Cutin) {
        this.battle.bossPhase2Cutin = { ...this.battle.bossPhase2Cutin, closing: true };
        this.notify();
      }
    }, fadeStartMs);

    this.bossPhase2CutinTimer = window.setTimeout(() => {
      this.bossPhase2CutinTimer = null;
      if (this.battle && this.battle.bossPhase2Cutin) {
        this.battle.bossPhase2Cutin = null;
        this.notify();
      }
    }, durationMs);
  }

  private clearStarlightBurstCutin(): void {
    if (this.starlightBurstCutinTimer !== null) {
      window.clearTimeout(this.starlightBurstCutinTimer);
      this.starlightBurstCutinTimer = null;
    }
    if (this.starlightBurstCutinFadeTimer !== null) {
      window.clearTimeout(this.starlightBurstCutinFadeTimer);
      this.starlightBurstCutinFadeTimer = null;
    }
    if (this.battle) {
      this.battle.starlightBurstCutin = null;
    }
  }

  public dismissStarlightBurstCutin(): void {
    if (!this.battle || !this.battle.starlightBurstCutin) return;
    this.clearStarlightBurstCutin();
    gameAudio.playSfx('click', 1.18, 0.45);
    this.notify();
  }

  private buildStarlightBurstCutin(
    cardName: string,
    templateId: string,
    consumedStarlight: number,
    maxStarlight: number,
    totalDamage: number,
    totalHits: number,
  ): StarlightBurstCutinState {
    const tier: StarlightBurstCutinState['tier'] =
      consumedStarlight >= 6
        ? 'supernova'
        : consumedStarlight >= 3
          ? 'high'
          : 'normal';

    const kicker =
      tier === 'supernova'
        ? `☄️ 超新星臨界・星力全解放（✨${consumedStarlight}消費） ☄️`
        : tier === 'high'
          ? `✦ 星辰解放・極（✨${consumedStarlight}消費） ✦`
          : `✨ 星力チャージ解放（✨${consumedStarlight}消費） ✨`;

    let headline =
      tier === 'supernova'
        ? '超新星臨界！'
        : tier === 'high'
          ? '星辰解放・極！'
          : '星力解放！';

    let quote =
      tier === 'supernova'
        ? '溜め込んだ星々の輝きが一気に臨界を突破し、まばゆい星光が戦場を飲み込む！'
        : tier === 'high'
          ? '凝縮した星力が極限まで高まり、眩い閃光となって敵を撃ち抜く！'
          : '蓄えた星力を解き放ち、澄んだ星光の一撃を放つ！';

    if (templateId === 'supernova_cannon') {
      headline = tier === 'supernova' ? '超新星ロマン砲・極！' : '超新星解放！';
      quote = 'すべての星力を砲身へ収束――銀河を焦がす究極の一撃を叩き込む！';
    } else if (templateId === 'galaxy_obliteration') {
      headline = '銀河崩壊砲！';
      quote = '星海を揺るがす蒼金の奔流が、立ち塞がる全てを貫き砕く！';
    } else if (templateId === 'meteor_shower_star') {
      headline = '星雨の連撃！';
      quote = '降り注ぐ無数の流星群が、瞬く間に敵へ襲いかかる！';
    } else if (templateId === 'infinite_starburst') {
      headline = '無限星力バースト！';
      quote = 'エナジーと星力が共鳴し、果てしない星光の奔流が解き放たれる！';
    } else if (templateId === 'comet_lance') {
      headline = '彗星貫通槍！';
      quote = '尾を引く星光の一閃が、敵の守りを貫き通す！';
    }

    return {
      cardName,
      consumedStarlight,
      maxStarlight,
      totalDamage,
      totalHits,
      tier,
      kicker,
      headline,
      quote,
      closing: false,
    };
  }

  private showStarlightBurstCutin(cutin: StarlightBurstCutinState): void {
    if (!this.battle) return;
    // Do not overlap Boss Phase 2 or Boss Intro cut-ins
    if (this.battle.bossPhase2Cutin || this.battle.bossIntroCutin) return;

    this.clearStarlightBurstCutin();
    this.battle.starlightBurstCutin = { ...cutin, closing: false };

    const durationMs =
      cutin.tier === 'supernova' ? 1320 : cutin.tier === 'high' ? 1160 : 1020;
    const fadeLeadMs = 220;
    const fadeStartMs = Math.max(200, durationMs - fadeLeadMs);

    this.starlightBurstCutinFadeTimer = window.setTimeout(() => {
      this.starlightBurstCutinFadeTimer = null;
      if (this.battle?.starlightBurstCutin) {
        this.battle.starlightBurstCutin = { ...this.battle.starlightBurstCutin, closing: true };
        this.notify();
      }
    }, fadeStartMs);

    this.starlightBurstCutinTimer = window.setTimeout(() => {
      this.starlightBurstCutinTimer = null;
      if (this.battle && this.battle.starlightBurstCutin) {
        this.battle.starlightBurstCutin = null;
        this.notify();
      }
    }, durationMs);
  }

  public getPassiveBonuses(): PassiveTreasureBonuses {
    return getPassiveTreasureBonuses(this.progress.treasures, this.progress.starlitGems);
  }

  public getEndlessBlessingBonuses(): AbyssBlessingBonuses {
    return computeAbyssBlessingBonuses(
      this.battle?.isEndless ? this.battle.endlessBlessings : null,
    );
  }

  public isFirstCardFreeActive(): boolean {
    const b = this.battle;
    if (!b || !b.isEndless) return false;
    return b.cardsPlayedThisTurn === 0 && this.getEndlessBlessingBonuses().firstCardFreePerTurn;
  }

  public getMaxHp(): number {
    return this.progress.baseMaxHp + this.getPassiveBonuses().bonusMaxHp;
  }

  public getEffectiveUpgradeCost(card: CardInstance): number {
    const baseCost = getUpgradeCost(card);
    const discount = this.getPassiveBonuses().upgradeDiscountPercent;
    if (discount <= 0) return baseCost;
    return Math.max(10, Math.round(baseCost * (1 - discount / 100)));
  }

  public grantTreasure(treasureId: string): FoundTreasureInfo {
    const existing = this.progress.treasures[treasureId];
    const isFirstDiscovery = !existing || existing.discovered <= 0;
    const nextOwned = (existing?.owned ?? 0) + 1;
    const nextDiscovered = (existing?.discovered ?? 0) + 1;
    this.progress.treasures[treasureId] = {
      owned: nextOwned,
      discovered: nextDiscovered,
    };
    if (treasureId === 'stardust_gem') {
      this.progress.starlitGems = nextOwned;
    }
    return { treasureId, isFirstDiscovery };
  }

  public sellCurio(treasureId: string): void {
    const tpl = TREASURE_TEMPLATES[treasureId];
    if (!tpl || tpl.category !== 'curio' || !tpl.sellPrice) return;
    const rec = this.progress.treasures[treasureId];
    if (!rec || rec.owned <= 0) {
      this.showToast('売却できる収集品を所持していません');
      return;
    }
    rec.owned -= 1;
    this.progress.gold += tpl.sellPrice;
    gameAudio.playSfx('coin');
    this.showToast(`「${tpl.name}」を ${tpl.sellPrice}G で売却しました！（図鑑の記録は残ります）`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public showToast(msg: string): void {
    this.toastMessage = msg;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = null;
      this.notify();
    }, 2600);
    this.notify();
  }

  public enterHubFromTitle(): void {
    this.screen = 'hub';
    this.hubTab = 'deck';
    this.sellMode = false;
    this.selectedSellUids.clear();
    this.notify();
    void gameAudio.initAndUnlock().then(() => {
      gameAudio.playSfx('click');
    });
  }

  public setHubTab(tab: HubTab): void {
    gameAudio.playSfx('click');
    this.hubTab = tab;
    if (tab !== 'deck') {
      this.sellMode = false;
      this.selectedSellUids.clear();
    }
    if (tab === 'forge') {
      this.syncSelectedForgeCard();
    }
    this.notify();
  }

  public setTreasureFilter(mode: TreasureFilterMode): void {
    gameAudio.playSfx('click');
    this.treasureFilter = mode;
    this.notify();
  }

  public cycleSortMode(): void {
    gameAudio.playSfx('click');
    const order: SortMode[] = ['rarity', 'name', 'cost', 'type', 'level'];
    const idx = order.indexOf(this.sortMode);
    this.sortMode = order[(idx + 1) % order.length];
    this.notify();
  }

  public setFilterMode(mode: FilterMode): void {
    gameAudio.playSfx('click');
    this.filterMode = mode;
    this.notify();
  }

  public setThemeFilter(mode: ThemeFilterMode): void {
    gameAudio.playSfx('click');
    this.themeFilter = mode;
    this.notify();
  }

  public toggleForgeDeckOnly(): void {
    gameAudio.playSfx('click');
    this.forgeDeckOnly = !this.forgeDeckOnly;
    this.syncSelectedForgeCard();
    this.notify();
  }

  public setForgeFilterMode(mode: ForgeFilterMode): void {
    gameAudio.playSfx('click');
    this.forgeFilterMode = mode;
    this.syncSelectedForgeCard();
    this.notify();
  }

  public setForgeThemeFilter(mode: ThemeFilterMode): void {
    gameAudio.playSfx('click');
    this.forgeThemeFilter = mode;
    this.syncSelectedForgeCard();
    this.notify();
  }

  private syncSelectedForgeCard(): void {
    const visible = this.getSortedFilteredForgeInventory();
    if (!visible.some((c) => c.uid === this.selectedForgeUid)) {
      this.selectedForgeUid = visible[0]?.uid ?? null;
    }
  }

  public getActiveDeck(): DeckSlot {
    const idx = Math.max(0, Math.min(this.progress.decks.length - 1, this.progress.activeDeckIndex));
    return this.progress.decks[idx];
  }

  private syncActiveDeckUids(): void {
    const active = this.getActiveDeck();
    this.progress.deckUids = [...active.cardUids];
  }

  public getOtherSavedDeckUidSet(): Set<string> {
    const set = new Set<string>();
    for (let i = 0; i < this.progress.decks.length; i++) {
      if (i === this.progress.activeDeckIndex) continue;
      for (const uid of this.progress.decks[i].cardUids) {
        set.add(uid);
      }
    }
    return set;
  }

  public getAllSavedDeckUidSet(): Set<string> {
    const set = new Set<string>();
    for (const deck of this.progress.decks) {
      for (const uid of deck.cardUids) {
        set.add(uid);
      }
    }
    return set;
  }

  private pruneMissingCardsFromAllDecks(): void {
    const invSet = new Set(this.progress.inventory.map((c) => c.uid));
    for (const deck of this.progress.decks) {
      deck.cardUids = deck.cardUids.filter((uid) => invSet.has(uid));
    }
    this.syncActiveDeckUids();
  }

  public selectDeck(index: number): void {
    if (!Number.isFinite(index)) return;
    const clamped = Math.floor(index);
    if (clamped < 0 || clamped >= DECK_SLOT_COUNT || clamped >= this.progress.decks.length) return;
    if (clamped === this.progress.activeDeckIndex) return;

    this.progress.activeDeckIndex = clamped;
    this.syncActiveDeckUids();
    this.syncSelectedForgeCard();
    gameAudio.playSfx('click');
    const active = this.getActiveDeck();
    this.showToast(`「${active.name}」（${active.cardUids.length}/${DECK_SIZE}枚）に切り替えました`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public renameActiveDeck(rawName: string): void {
    const idx = this.progress.activeDeckIndex;
    const active = this.getActiveDeck();
    const nextName = sanitizeDeckName(rawName, idx);
    active.name = nextName;
    gameAudio.playSfx('click');
    this.showToast(`デッキ名を「${nextName}」に変更しました`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public copyActiveDeckTo(targetIndex: number): void {
    if (targetIndex < 0 || targetIndex >= this.progress.decks.length) return;
    if (targetIndex === this.progress.activeDeckIndex) return;
    const src = this.getActiveDeck();
    const dst = this.progress.decks[targetIndex];
    dst.cardUids = [...src.cardUids];
    gameAudio.playSfx('card', 1.08);
    this.showToast(`「${src.name}」の内容を「${dst.name}」に複製しました`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public clearActiveDeck(): void {
    const active = this.getActiveDeck();
    if (active.cardUids.length === 0) return;
    active.cardUids = [];
    this.syncActiveDeckUids();
    this.syncSelectedForgeCard();
    gameAudio.playSfx('card', 0.88);
    this.showToast(`「${active.name}」のカードをすべて解除しました`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public toggleCardInDeck(uid: string): void {
    const active = this.getActiveDeck();
    const idx = active.cardUids.indexOf(uid);
    if (idx >= 0) {
      active.cardUids.splice(idx, 1);
      gameAudio.playSfx('card', 0.9);
    } else {
      active.cardUids.push(uid);
      this.selectedSellUids.delete(uid);
      gameAudio.playSfx('card', 1.1);
    }
    this.syncActiveDeckUids();
    this.syncSelectedForgeCard();
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public selectForgeCard(uid: string): void {
    gameAudio.playSfx('click');
    this.selectedForgeUid = uid;
    this.notify();
  }

  public upgradeSelectedCard(): void {
    const visible = this.getSortedFilteredForgeInventory();
    const card = visible.find((c) => c.uid === this.selectedForgeUid) ?? visible[0];
    if (!card) return;
    this.selectedForgeUid = card.uid;
    const cost = this.getEffectiveUpgradeCost(card);
    if (this.progress.gold < cost) {
      this.showToast(`ゴールドが不足しています（必要: ${cost}G）`);
      return;
    }
    this.progress.gold -= cost;
    card.level += 1;
    gameAudio.playSfx('upgrade');
    const tpl = CARD_TEMPLATES[card.templateId];
    this.showToast(`${tpl?.name ?? 'カード'} を +${card.level} に強化しました！`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public toggleCardFavorite(uid: string): void {
    const card = this.progress.inventory.find((c) => c.uid === uid);
    if (!card) return;
    const nextFav = !card.favorite;
    card.favorite = nextFav ? true : undefined;
    if (nextFav) {
      this.selectedSellUids.delete(uid);
    }
    this.syncSelectedForgeCard();
    gameAudio.playSfx('click', nextFav ? 1.18 : 0.92);
    const tpl = CARD_TEMPLATES[card.templateId];
    const cardName = tpl?.name ?? 'カード';
    this.showToast(
      nextFav
        ? `★「${cardName}」をお気に入り登録しました（売却保護）`
        : `「${cardName}」のお気に入りを解除しました`,
    );
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public toggleSellMode(): void {
    this.sellMode = !this.sellMode;
    this.selectedSellUids.clear();
    gameAudio.playSfx('click');
    this.notify();
  }

  public exitSellMode(): void {
    if (!this.sellMode && this.selectedSellUids.size === 0) return;
    this.sellMode = false;
    this.selectedSellUids.clear();
    gameAudio.playSfx('click');
    this.notify();
  }

  public toggleCardSellSelection(uid: string): void {
    if (!this.sellMode) return;
    const card = this.progress.inventory.find((c) => c.uid === uid);
    if (!card) return;

    if (this.selectedSellUids.has(uid)) {
      this.selectedSellUids.delete(uid);
      gameAudio.playSfx('card', 0.9);
      this.notify();
      return;
    }

    if (card.favorite) {
      gameAudio.playSfx('click', 0.8);
      this.showToast('お気に入り登録中のカードは売却できません');
      return;
    }

    const allDeckUids = this.getAllSavedDeckUidSet();
    if (allDeckUids.has(uid)) {
      gameAudio.playSfx('click', 0.8);
      this.showToast('デッキに編成中のカードは売却できません');
      return;
    }

    const maxSelectable = Math.max(0, this.progress.inventory.length - DECK_SIZE);
    if (this.selectedSellUids.size >= maxSelectable) {
      gameAudio.playSfx('click', 0.8);
      this.showToast(`所持カードは最低${DECK_SIZE}枚必要なため、これ以上選択できません`);
      return;
    }

    this.selectedSellUids.add(uid);
    gameAudio.playSfx('card', 1.1);
    this.notify();
  }

  public getSelectedSellSummary(): { count: number; totalGold: number } {
    const allDeckUids = this.getAllSavedDeckUidSet();
    let count = 0;
    let totalGold = 0;
    for (const card of this.progress.inventory) {
      if (!this.selectedSellUids.has(card.uid)) continue;
      if (card.favorite || allDeckUids.has(card.uid)) continue;
      count += 1;
      totalGold += getSalvageValue(card);
    }
    return { count, totalGold };
  }

  public confirmSelectiveSell(): void {
    if (!this.sellMode) return;
    const allDeckUids = this.getAllSavedDeckUidSet();
    const eligible = this.progress.inventory.filter(
      (c) => this.selectedSellUids.has(c.uid) && !c.favorite && !allDeckUids.has(c.uid),
    );
    if (eligible.length === 0) {
      this.showToast('売却するカードを選択してください');
      return;
    }

    const maxSellable = Math.max(0, this.progress.inventory.length - DECK_SIZE);
    if (maxSellable === 0) {
      this.showToast(`所持カードが${DECK_SIZE}枚以下のため売却できません`);
      return;
    }
    const toSell = eligible.slice(0, maxSellable);

    let gainedGold = 0;
    const sellIds = new Set<string>();
    for (const c of toSell) {
      gainedGold += getSalvageValue(c);
      sellIds.add(c.uid);
    }

    this.progress.inventory = this.progress.inventory.filter((c) => !sellIds.has(c.uid));
    this.pruneMissingCardsFromAllDecks();
    this.progress.gold += gainedGold;
    if (this.selectedForgeUid && sellIds.has(this.selectedForgeUid)) {
      this.selectedForgeUid = this.progress.inventory[0]?.uid ?? null;
    }
    this.selectedSellUids.clear();
    this.sellMode = false;
    gameAudio.playSfx('coin');
    this.showToast(`選択したカード ${toSell.length}枚 を売却し、+${gainedGold}G 獲得しました！`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  public autoSalvageWeakCards(): void {
    const protectedUids = this.getAllSavedDeckUidSet();
    const candidates = this.progress.inventory.filter(
      (c) => !c.favorite && !protectedUids.has(c.uid) && c.rarity === 'common' && c.level === 0,
    );

    if (candidates.length === 0) {
      this.showToast('売却対象の不要コモンカード（全デッキ未編成・未強化・お気に入り外）がありません');
      return;
    }

    const maxSalvageable = Math.max(0, this.progress.inventory.length - DECK_SIZE);
    if (maxSalvageable === 0) {
      this.showToast(`所持カードが${DECK_SIZE}枚以下のため売却できません`);
      return;
    }
    const toSalvage = candidates.slice(0, maxSalvageable);

    let gainedGold = 0;
    const salvageIds = new Set<string>();
    for (const c of toSalvage) {
      gainedGold += getSalvageValue(c);
      salvageIds.add(c.uid);
      this.selectedSellUids.delete(c.uid);
    }

    this.progress.inventory = this.progress.inventory.filter((c) => !salvageIds.has(c.uid));
    this.pruneMissingCardsFromAllDecks();
    this.progress.gold += gainedGold;
    if (this.selectedForgeUid && salvageIds.has(this.selectedForgeUid)) {
      this.selectedForgeUid = this.progress.inventory[0]?.uid ?? null;
    }
    gameAudio.playSfx('coin');
    this.showToast(`不要カード ${toSalvage.length}枚 を売却し、${gainedGold}G 獲得しました！`);
    void savePlayerProgress(this.progress);
    this.notify();
  }

  private sortInventoryList(list: CardInstance[]): CardInstance[] {
    const rarityRank = { epic: 3, rare: 2, common: 1 };
    list.sort((a, b) => {
      if (this.sortMode === 'rarity') {
        const diff = rarityRank[b.rarity] - rarityRank[a.rarity];
        if (diff !== 0) return diff;
        return b.level - a.level;
      }
      if (this.sortMode === 'name') {
        const nameA = CARD_TEMPLATES[a.templateId]?.name ?? a.templateId;
        const nameB = CARD_TEMPLATES[b.templateId]?.name ?? b.templateId;
        const nameDiff = nameA.localeCompare(nameB, 'ja');
        if (nameDiff !== 0) return nameDiff;
        const tplDiff = a.templateId.localeCompare(b.templateId);
        if (tplDiff !== 0) return tplDiff;
        const rarityDiff = rarityRank[b.rarity] - rarityRank[a.rarity];
        if (rarityDiff !== 0) return rarityDiff;
        const levelDiff = b.level - a.level;
        if (levelDiff !== 0) return levelDiff;
        const hasAffixDiff = (b.affix ? 1 : 0) - (a.affix ? 1 : 0);
        if (hasAffixDiff !== 0) return hasAffixDiff;
        const affixDiff = (a.affix?.label ?? '').localeCompare(b.affix?.label ?? '', 'ja');
        if (affixDiff !== 0) return affixDiff;
        return a.uid.localeCompare(b.uid);
      }
      if (this.sortMode === 'cost') {
        const sa = getEffectiveCardStats(a);
        const sb = getEffectiveCardStats(b);
        const ca = sa.isXCost ? 99 : sa.cost;
        const cb = sb.isXCost ? 99 : sb.cost;
        return ca - cb;
      }
      if (this.sortMode === 'type') {
        const ta = CARD_TEMPLATES[a.templateId]?.type ?? '';
        const tb = CARD_TEMPLATES[b.templateId]?.type ?? '';
        return ta.localeCompare(tb);
      }
      return b.level - a.level;
    });

    return list;
  }

  public getSortedFilteredInventory(): CardInstance[] {
    const deckSet = new Set(this.getActiveDeck().cardUids);
    let list = [...this.progress.inventory];

    if (this.filterMode === 'attack') {
      list = list.filter((c) => (CARD_TEMPLATES[c.templateId]?.type ?? 'attack') === 'attack');
    } else if (this.filterMode === 'skill') {
      list = list.filter((c) => (CARD_TEMPLATES[c.templateId]?.type ?? 'attack') === 'skill');
    } else if (this.filterMode === 'deck') {
      list = list.filter((c) => deckSet.has(c.uid));
    } else if (this.filterMode === 'favorite') {
      list = list.filter((c) => Boolean(c.favorite));
    }

    if (this.themeFilter !== 'all') {
      list = list.filter((c) => getCardTheme(c.templateId) === this.themeFilter);
    }

    return this.sortInventoryList(list);
  }

  public getSortedFilteredForgeInventory(): CardInstance[] {
    const deckSet = new Set(this.getActiveDeck().cardUids);
    let list = [...this.progress.inventory];

    if (this.forgeDeckOnly) {
      list = list.filter((c) => deckSet.has(c.uid));
    }

    if (this.forgeFilterMode === 'attack') {
      list = list.filter((c) => (CARD_TEMPLATES[c.templateId]?.type ?? 'attack') === 'attack');
    } else if (this.forgeFilterMode === 'skill') {
      list = list.filter((c) => (CARD_TEMPLATES[c.templateId]?.type ?? 'attack') === 'skill');
    } else if (this.forgeFilterMode === 'favorite') {
      list = list.filter((c) => Boolean(c.favorite));
    }

    if (this.forgeThemeFilter !== 'all') {
      list = list.filter((c) => getCardTheme(c.templateId) === this.forgeThemeFilter);
    }

    return this.sortInventoryList(list);
  }

  public isDeckValid(): boolean {
    return this.getActiveDeck().cardUids.length === DECK_SIZE;
  }

  private getDeckInvalidMessage(deck: DeckSlot): string {
    const count = deck.cardUids.length;
    if (count > DECK_SIZE) {
      return `「${deck.name}」を${DECK_SIZE}枚ちょうどに調整してください（現在 ${count}/${DECK_SIZE}枚・あと${count - DECK_SIZE}枚外してください）`;
    }
    return `「${deck.name}」を${DECK_SIZE}枚ちょうどに調整してください（現在 ${count}/${DECK_SIZE}枚・あと${DECK_SIZE - count}枚追加してください）`;
  }

  private rollStageWaves(stage: StageConfig): EnemyTemplate[] {
    const usedIds = new Set<string>();
    const usedSprites = new Set<string>();
    const bossSprite = stage.waves[stage.waves.length - 1]?.spriteKey;
    const rolled: EnemyTemplate[] = [];

    for (let i = 0; i < stage.waves.length; i++) {
      const isLastWave = i === stage.waves.length - 1;
      const pool = stage.wavePools?.[i];
      if (!pool || pool.length === 0) {
        const fallback = stage.waves[i];
        rolled.push(fallback);
        usedIds.add(fallback.id);
        usedSprites.add(fallback.spriteKey);
        continue;
      }

      // Prefer enemies whose spriteKey hasn't appeared yet (and doesn't duplicate the stage boss on earlier waves)
      let candidates = pool.filter(
        (e) => !usedIds.has(e.id) && !usedSprites.has(e.spriteKey) && (isLastWave || e.spriteKey !== bossSprite),
      );
      if (candidates.length === 0) {
        candidates = pool.filter((e) => !usedIds.has(e.id) && !usedSprites.has(e.spriteKey));
      }
      if (candidates.length === 0) {
        candidates = pool.filter((e) => !usedIds.has(e.id));
      }
      if (candidates.length === 0) {
        candidates = pool;
      }

      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      rolled.push(chosen);
      usedIds.add(chosen.id);
      usedSprites.add(chosen.spriteKey);
    }

    return rolled;
  }

  public startStage(stageId: number, startWaveIndex = 0): void {
    const stage = STAGES.find((s) => s.id === stageId);
    if (!stage) return;
    if (stageId > this.progress.unlockedStage) {
      this.showToast('前のステージをクリアすると解放されます');
      return;
    }
    const activeDeck = this.getActiveDeck();
    if (!this.isDeckValid()) {
      gameAudio.playSfx('click', 0.8);
      this.showToast(this.getDeckInvalidMessage(activeDeck));
      return;
    }

    this.clearActiveSuspendedRun();
    this.activeEndlessEncounter = null;
    this.activeStageWaves = this.rollStageWaves(stage);
    const clampedWave = Math.max(0, Math.min(this.activeStageWaves.length - 1, Math.floor(startWaveIndex)));
    gameAudio.playSfx('click');
    gameAudio.stopBossBgm(true);
    this.clearBossBanner();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.screen = 'battle';
    this.startWave(stageId, clampedWave, this.getMaxHp(), null);
  }

  public startEndless(startFloor = 1): void {
    const activeDeck = this.getActiveDeck();
    if (!this.isDeckValid()) {
      gameAudio.playSfx('click', 0.8);
      this.showToast(this.getDeckInvalidMessage(activeDeck));
      return;
    }

    const clampedFloor = Math.max(1, Number.isFinite(startFloor) ? Math.floor(startFloor) : 1);
    this.clearActiveSuspendedRun();
    this.activeStageWaves = [];
    this.lastEndlessSpriteKey = null;
    gameAudio.playSfx('click');
    gameAudio.stopBossBgm(true);
    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.screen = 'battle';
    this.startEndlessFloor(clampedFloor, this.getMaxHp(), null, false, 0, 0, true, {}, 0);
  }

  private startEndlessFloor(
    floor: number,
    playerHp: number,
    freeCostCardUid: string | null,
    runNewRecord: boolean,
    runGold: number,
    runDefeated: number,
    isInitialEntry = false,
    endlessBlessings: Record<string, number> = {},
    endlessRevivesRemaining = 0,
  ): void {
    const encounter = buildEndlessEncounter(floor, this.lastEndlessSpriteKey);
    this.activeEndlessEncounter = encounter;
    this.lastEndlessSpriteKey = encounter.enemy.spriteKey;

    const enemyTpl = encounter.enemy;
    const bonuses = this.getPassiveBonuses();
    const blessingBonuses = computeAbyssBlessingBonuses(endlessBlessings);
    const maxHp = this.getMaxHp() + blessingBonuses.bonusMaxHp;
    const maxEnergy = BASE_MAX_ENERGY + blessingBonuses.bonusMaxEnergy;
    const depthTheme = getEndlessDepthTheme(floor);
    const isZoneShift = !isInitialEntry && floor > 1 && getEndlessDepthTheme(floor - 1).id !== depthTheme.id;

    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();

    const maxStarlight = BASE_MAX_STARLIGHT + bonuses.bonusMaxStarlight;
    const initialStarlight = Math.min(
      maxStarlight,
      bonuses.bonusStartStarlight + bonuses.bonusTurnStartStarlight,
    );
    const turn1StarlightStrength =
      bonuses.starlightTurnStartStrength > 0 && initialStarlight >= 5
        ? bonuses.starlightTurnStartStrength
        : 0;

    this.battle = {
      stageId: 0,
      isEndless: true,
      endlessFloor: floor,
      endlessTheme: encounter.sourceTheme,
      endlessNewRecord: runNewRecord,
      endlessRunGold: runGold,
      endlessRunDefeated: runDefeated,
      waveIndex: floor - 1,
      totalWaves: 0,
      turn: 1,
      playerHp: Math.min(maxHp, Math.max(1, playerHp)),
      playerMaxHp: maxHp,
      playerBlock: bonuses.bonusStartBlock + bonuses.abyssStartBlock + blessingBonuses.bonusTurnStartBlock,
      playerStrength: bonuses.bonusStartStrength + turn1StarlightStrength,
      playerReflect: bonuses.bonusStartReflect + bonuses.abyssStartReflect + blessingBonuses.bonusStartReflect,
      playerWeakTurns: 0,
      playerVulnerableTurns: 0,
      retainBlockTurns: 0,
      retainBlockPermanent: false,
      energy: maxEnergy + TURN1_BONUS_ENERGY,
      maxEnergy,
      starlight: initialStarlight,
      maxStarlight,
      drawPile: this.buildShuffledDeck(),
      hand: [],
      discardPile: [],
      freeCostCardUid,
      pendingDiscard: null,
      hpSpentCount: 0,
      discardedCountThisBattle: 0,
      cardsPlayedThisTurn: 0,
      firstAttackUsedThisTurn: false,
      abyssCrownUsedThisTurn: false,
      phantomMirrorStacks: 0,
      phantomMirrorLevel: 0,
      enemy: {
        template: enemyTpl,
        hp: enemyTpl.maxHp,
        maxHp: enemyTpl.maxHp,
        block: 0,
        strength: 0,
        thorns: 0,
        thornsTurns: 0,
        isCharged: false,
        phase2Triggered: false,
        intentIndex: 0,
        currentIntent: enemyTpl.intents[0],
      },
      phase: 'player_turn',
      busy: false,
      bossBanner: null,
      bossIntroCutin: null,
      bossPhase2Cutin: null,
      starlightBurstCutin: null,
      endlessTransition: null,
      endlessBlessings: { ...endlessBlessings },
      endlessBlessingChoices: [],
      endlessBlessingSelectedId: null,
      endlessRevivesRemaining,
      isBossVictory: false,
      stageJustUnlocked: false,
      lastVictoryGold: 0,
      lastVictoryHeal: 0,
      lastVictoryBlessingHeal: 0,
      lastVictoryGem: false,
      lastVictoryTreasure: null,
      lastLootCards: [],
      merchantOffer: null,
      merchantTreasureOffer: null,
      eventResolvedText: null,
      eventFoundTreasure: null,
    };

    const bannerDelayMs = isZoneShift ? 1120 : 860;
    const scheduleBanner = (title: string, subtitle: string, durationMs: number) => {
      this.delayedBossBannerTimer = window.setTimeout(() => {
        this.delayedBossBannerTimer = null;
        if (!this.battle || !this.battle.isEndless || this.battle.endlessFloor !== floor) return;
        this.showBossBanner('intro', title, subtitle, durationMs);
        this.notify();
      }, bannerDelayMs);
    };

    if (encounter.isBoss) {
      // Dedicated dramatic Boss Entrance Cut-in replaces the generic descent card for maximum impact
      if (encounter.isMajorBoss) {
        gameAudio.startClimaxBgm('chapter_boss');
      } else {
        gameAudio.startBossBgm();
      }
      gameAudio.playEndlessBossEntranceSfx(floor, encounter.isMajorBoss);
      const introCutin = this.buildEndlessBossIntroCutin(
        floor,
        enemyTpl,
        depthTheme,
        encounter.isMajorBoss,
      );
      this.showBossIntroCutin(introCutin, encounter.isMajorBoss ? 1600 : 1480);
    } else {
      // Show brief descent transition overlay for non-boss floors
      this.showEndlessFloorTransition(floor, depthTheme, isZoneShift, isInitialEntry);
      if (isZoneShift && depthTheme.depthLevel >= 1) {
        gameAudio.playAbyssDepthPulseSfx(depthTheme.depthLevel, true);
      }

      if (encounter.isElite) {
        gameAudio.startClimaxBgm('elite');
        scheduleBanner(
          `第${floor}階層 強敵遭遇！`,
          `${enemyTpl.name} が現れた！高レア報酬のチャンス！`,
          2000,
        );
      } else {
        gameAudio.stopBossBgm(true);
      }
    }

    this.drawCards(
      BASE_TURN1_DRAW +
        bonuses.bonusFirstTurnDraw +
        bonuses.abyssStartDraw +
        blessingBonuses.bonusDrawPerTurn,
    );
    if (blessingBonuses.phantomEchoExtraSlashes > 0) {
      this.addPhantomCardsToHand(blessingBonuses.phantomEchoExtraSlashes, 0);
    }
    if (initialStarlight > 0 && !encounter.isBoss) {
      gameAudio.playStarlightGain(initialStarlight, initialStarlight, maxStarlight);
    }
    this.persistActiveRunCheckpoint();
    this.notify();

    if (encounter.isBoss) {
      this.scene?.playEndlessBossIntroEffect(floor, encounter.isMajorBoss);
    } else {
      this.scene?.playEndlessFloorTransition(floor, isZoneShift);
      if (encounter.isElite) {
        this.scene?.playEndlessEliteIntroEffect(floor);
      }
    }
  }

  private buildShuffledDeck(): CardInstance[] {
    const map = new Map(this.progress.inventory.map((c) => [c.uid, c]));
    const deck: CardInstance[] = [];
    for (const uid of this.progress.deckUids) {
      const card = map.get(uid);
      if (card) deck.push(card);
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  private startWave(
    stageId: number,
    waveIndex: number,
    playerHp: number,
    freeCostCardUid: string | null,
  ): void {
    const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
    const waveList =
      this.activeStageWaves.length === stage.waves.length ? this.activeStageWaves : stage.waves;
    const enemyTpl = waveList[waveIndex] ?? stage.waves[0];
    const bonuses = this.getPassiveBonuses();
    const maxHp = this.getMaxHp();
    const maxStarlight = BASE_MAX_STARLIGHT + bonuses.bonusMaxStarlight;
    const initialStarlight = Math.min(
      maxStarlight,
      bonuses.bonusStartStarlight + bonuses.bonusTurnStartStarlight,
    );
    const turn1StarlightStrength =
      bonuses.starlightTurnStartStrength > 0 && initialStarlight >= 5
        ? bonuses.starlightTurnStartStrength
        : 0;

    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.scene?.clearBossIntroVfx();

    this.battle = {
      stageId,
      isEndless: false,
      endlessFloor: 0,
      endlessTheme: stage.theme,
      endlessNewRecord: false,
      endlessRunGold: 0,
      endlessRunDefeated: 0,
      waveIndex,
      totalWaves: stage.waves.length,
      turn: 1,
      playerHp: Math.min(maxHp, Math.max(1, playerHp)),
      playerMaxHp: maxHp,
      playerBlock: bonuses.bonusStartBlock + bonuses.abyssStartBlock,
      playerStrength: bonuses.bonusStartStrength + turn1StarlightStrength,
      playerReflect: bonuses.bonusStartReflect + bonuses.abyssStartReflect,
      playerWeakTurns: 0,
      playerVulnerableTurns: 0,
      retainBlockTurns: 0,
      retainBlockPermanent: false,
      energy: BASE_MAX_ENERGY + TURN1_BONUS_ENERGY,
      maxEnergy: BASE_MAX_ENERGY,
      starlight: initialStarlight,
      maxStarlight,
      drawPile: this.buildShuffledDeck(),
      hand: [],
      discardPile: [],
      freeCostCardUid,
      pendingDiscard: null,
      hpSpentCount: 0,
      discardedCountThisBattle: 0,
      cardsPlayedThisTurn: 0,
      firstAttackUsedThisTurn: false,
      abyssCrownUsedThisTurn: false,
      phantomMirrorStacks: 0,
      phantomMirrorLevel: 0,
      enemy: {
        template: enemyTpl,
        hp: enemyTpl.maxHp,
        maxHp: enemyTpl.maxHp,
        block: 0,
        strength: 0,
        thorns: 0,
        thornsTurns: 0,
        isCharged: false,
        phase2Triggered: false,
        intentIndex: 0,
        currentIntent: enemyTpl.intents[0],
      },
      phase: 'player_turn',
      busy: false,
      bossBanner: null,
      bossIntroCutin: null,
      bossPhase2Cutin: null,
      starlightBurstCutin: null,
      endlessTransition: null,
      endlessBlessings: {},
      endlessBlessingChoices: [],
      endlessBlessingSelectedId: null,
      endlessRevivesRemaining: 0,
      isBossVictory: false,
      stageJustUnlocked: false,
      lastVictoryGold: 0,
      lastVictoryHeal: 0,
      lastVictoryBlessingHeal: 0,
      lastVictoryGem: false,
      lastVictoryTreasure: null,
      lastLootCards: [],
      merchantOffer: null,
      merchantTreasureOffer: null,
      eventResolvedText: null,
      eventFoundTreasure: null,
    };

    const isBoss = Boolean(enemyTpl.isBoss);
    const isElite = Boolean(enemyTpl.isElite);
    const isChapterBoss = isBoss && isChapterBossStage(stageId);

    if (isChapterBoss) {
      gameAudio.startClimaxBgm('chapter_boss');
      this.showBossBanner(
        'intro',
        stageId === STAGES.length ? '最終決戦突入！' : '章ボス決戦突入！',
        `${enemyTpl.name} が立ちはだかる！（HP50%以下で形態変化）`,
        2400,
      );
    } else if (isBoss) {
      gameAudio.startBossBgm();
      this.showBossBanner(
        'intro',
        'ボス戦突入！',
        `${enemyTpl.name} が立ちはだかる！（HP50%以下で形態変化）`,
        2200,
      );
    } else if (isElite) {
      gameAudio.startClimaxBgm('elite');
      this.showBossBanner(
        'intro',
        '強敵遭遇！',
        `${enemyTpl.name} が現れた！高レア報酬のチャンス！`,
        2000,
      );
    } else {
      gameAudio.stopBossBgm(true);
    }

    this.drawCards(BASE_TURN1_DRAW + bonuses.bonusFirstTurnDraw + bonuses.abyssStartDraw);
    if (initialStarlight > 0 && !isBoss) {
      gameAudio.playStarlightGain(initialStarlight, initialStarlight, maxStarlight);
    }
    this.persistActiveRunCheckpoint();
    this.notify();

    if (isBoss) {
      this.scene?.playBossIntroEffect();
    }
  }

  private isEtherealCard(card: CardInstance): boolean {
    if (card.isTemporary) return true;
    const tpl = CARD_TEMPLATES[card.templateId];
    return Boolean(tpl?.ethereal || (tpl?.isToken && !tpl?.isStatusCard));
  }

  private shouldExhaustOnPlay(card: CardInstance): boolean {
    const tpl = CARD_TEMPLATES[card.templateId];
    return this.isEtherealCard(card) || Boolean(tpl?.exhaustOnPlay);
  }

  private shouldExhaustOnDiscard(card: CardInstance): boolean {
    const tpl = CARD_TEMPLATES[card.templateId];
    return this.isEtherealCard(card) || Boolean(tpl?.exhaustOnDiscard);
  }

  private applyPlayerWeak(rawDamage: number): number {
    const b = this.battle;
    if (!b || rawDamage <= 0) return rawDamage;
    let dmg = b.playerWeakTurns > 0 ? Math.max(1, Math.floor(rawDamage * 0.75)) : rawDamage;
    if (b.enemy.template.isBoss || b.enemy.template.isElite) {
      const bonusPct = this.getPassiveBonuses().bossEliteDamageBonusPercent;
      if (bonusPct > 0) {
        dmg = Math.max(1, Math.round(dmg * (1 + bonusPct / 100)));
      }
    }
    return dmg;
  }

  private addPhantomCardsToHand(count: number, level = 0): number {
    const b = this.battle;
    if (!b || count <= 0) return 0;
    let added = 0;
    for (let i = 0; i < count; i++) {
      if (b.hand.length >= MAX_HAND_SIZE) break;
      b.hand.push(createPhantomSlashCard(level));
      added += 1;
    }
    if (added > 0) {
      gameAudio.playPhantomSpawn(added);
      this.scene?.playPhantomSpawnEffect(`幻影斬り +${added}`);
    }
    return added;
  }

  private drawCards(count: number): number {
    const b = this.battle;
    if (!b || count <= 0) return 0;
    let drawn = 0;
    let reshuffled = false;
    let hitHandCap = false;
    for (let i = 0; i < count; i++) {
      if (b.hand.length >= MAX_HAND_SIZE) {
        hitHandCap = true;
        break;
      }
      if (b.drawPile.length === 0) {
        if (b.discardPile.length === 0) break;
        b.drawPile = [...b.discardPile];
        b.discardPile = [];
        for (let k = b.drawPile.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [b.drawPile[k], b.drawPile[j]] = [b.drawPile[j], b.drawPile[k]];
        }
        reshuffled = true;
      }
      const next = b.drawPile.pop();
      if (next) {
        b.hand.push(next);
        drawn += 1;
      }
    }
    if (reshuffled) {
      gameAudio.playSfx('card', 0.94, 0.55);
      this.scene?.playHeroBlock('🔄 山札リシャッフル');
    }
    if (hitHandCap && drawn < count) {
      this.showToast(`手札上限（${MAX_HAND_SIZE}枚）のため、残りのカードは山札に残りました`);
    }
    return drawn;
  }

  public playCard(handIndex: number): void {
    const b = this.battle;
    if (!b || b.phase !== 'player_turn' || b.busy) return;

    if (b.pendingDiscard) {
      if (handIndex === b.pendingDiscard.sourceHandIndex) {
        this.cancelDiscardSelection();
      } else {
        this.toggleDiscardSelection(handIndex);
      }
      return;
    }

    const card = b.hand[handIndex];
    if (!card) return;

    const firstCardFree = this.isFirstCardFreeActive();
    const stats = getEffectiveCardStats(card, b.freeCostCardUid, firstCardFree);
    if (stats.unplayable) {
      this.showToast(`「${stats.tpl.name}」はプレイできません（ターン終了時に消滅）`);
      return;
    }
    if (!stats.isXCost && stats.cost > b.energy) {
      this.showToast('エナジーが足りません');
      return;
    }

    if (stats.selfDamage > 0 && b.playerHp <= stats.selfDamage) {
      this.showToast(`HPが足りません（HP${stats.selfDamage + 1}以上必要）`);
      return;
    }

    if (stats.starlightCost > 0 && b.starlight < stats.starlightCost) {
      this.showToast(`星力が足りません（星力${stats.starlightCost}必要）`);
      return;
    }

    const xValue = stats.isXCost ? Math.max(0, b.energy) : 0;

    // Discard-all cards require at least 1 other card in hand
    if (stats.discardAll) {
      if (b.hand.length <= 1) {
        this.showToast('捨てる手札がありません');
        return;
      }
      b.energy = stats.isXCost ? 0 : b.energy - stats.cost;
      b.hand.splice(handIndex, 1);
      const discardedCards = [...b.hand];
      b.hand = [];
      if (!this.shouldExhaustOnPlay(card)) {
        b.discardPile.push(card);
      }
      for (const dc of discardedCards) {
        if (!this.shouldExhaustOnDiscard(dc)) {
          b.discardPile.push(dc);
        }
      }
      if (!firstCardFree && b.freeCostCardUid === card.uid) {
        b.freeCostCardUid = null;
      }
      this.resolvePlayedCard(card, stats, discardedCards, xValue);
      return;
    }

    // Targeted discard cards enter interactive selection mode
    if (stats.discardCount > 0) {
      const otherCount = b.hand.length - 1;
      if (otherCount <= 0) {
        this.showToast('捨てる手札がありません（他に1枚以上の手札が必要）');
        return;
      }
      b.pendingDiscard = {
        sourceHandIndex: handIndex,
        sourceCardUid: card.uid,
        requiredCount: Math.min(stats.discardCount, otherCount),
        selectedIndices: [],
        cost: stats.isXCost ? xValue : stats.cost,
      };
      gameAudio.playSfx('click');
      this.notify();
      return;
    }

    b.energy = stats.isXCost ? 0 : b.energy - stats.cost;
    b.hand.splice(handIndex, 1);
    if (!this.shouldExhaustOnPlay(card)) {
      b.discardPile.push(card);
    }
    if (!firstCardFree && b.freeCostCardUid === card.uid) {
      b.freeCostCardUid = null;
    }

    if (stats.isStatusCard && stats.exhaustOnPlay) {
      gameAudio.playSfx('card', 0.82);
      this.scene?.playHeroBlock(`${stats.tpl.name} 消滅!`);
      this.showToast(`「${stats.tpl.name}」を消費して消滅させた！`);
      this.notify();
      return;
    }

    this.resolvePlayedCard(card, stats, [], xValue);
  }

  public toggleDiscardSelection(handIndex: number): void {
    const b = this.battle;
    if (!b || !b.pendingDiscard) return;
    const pd = b.pendingDiscard;
    if (handIndex === pd.sourceHandIndex || handIndex < 0 || handIndex >= b.hand.length) return;

    const existing = pd.selectedIndices.indexOf(handIndex);
    if (existing >= 0) {
      pd.selectedIndices.splice(existing, 1);
      gameAudio.playSfx('card', 0.9);
    } else if (pd.requiredCount === 1) {
      pd.selectedIndices = [handIndex];
      gameAudio.playSfx('card', 1.08);
    } else if (pd.selectedIndices.length < pd.requiredCount) {
      pd.selectedIndices.push(handIndex);
      gameAudio.playSfx('card', 1.08);
    } else {
      this.showToast(`選択できるのは${pd.requiredCount}枚までです`);
      return;
    }
    this.notify();
  }

  public cancelDiscardSelection(): void {
    const b = this.battle;
    if (!b || !b.pendingDiscard) return;
    b.pendingDiscard = null;
    gameAudio.playSfx('click');
    this.notify();
  }

  public confirmDiscardSelection(): void {
    const b = this.battle;
    if (!b || !b.pendingDiscard) return;
    const pd = b.pendingDiscard;
    if (pd.selectedIndices.length !== pd.requiredCount) {
      this.showToast(`捨てるカードを${pd.requiredCount}枚選択してください`);
      return;
    }

    const sourceCard = b.hand[pd.sourceHandIndex];
    if (!sourceCard) {
      b.pendingDiscard = null;
      this.notify();
      return;
    }

    const firstCardFree = this.isFirstCardFreeActive();
    const stats = getEffectiveCardStats(sourceCard, b.freeCostCardUid, firstCardFree);
    const discardedCards: CardInstance[] = pd.selectedIndices
      .map((idx) => b.hand[idx])
      .filter((c): c is CardInstance => Boolean(c));

    // Remove source & selected cards from hand in descending index order
    const removeIndices = Array.from(new Set([pd.sourceHandIndex, ...pd.selectedIndices])).sort((a, c) => c - a);
    for (const idx of removeIndices) {
      b.hand.splice(idx, 1);
    }

    const xValue = stats.isXCost ? Math.max(0, b.energy) : 0;
    b.energy = stats.isXCost ? 0 : b.energy - pd.cost;
    b.pendingDiscard = null;
    if (!this.shouldExhaustOnPlay(sourceCard)) {
      b.discardPile.push(sourceCard);
    }
    for (const dc of discardedCards) {
      if (!this.shouldExhaustOnDiscard(dc)) {
        b.discardPile.push(dc);
      }
    }
    if (!firstCardFree && b.freeCostCardUid === sourceCard.uid) {
      b.freeCostCardUid = null;
    }

    this.resolvePlayedCard(sourceCard, stats, discardedCards, xValue);
  }

  private dealDamageToEnemy(rawPerHit: number, hits: number, isPlayerAttack = true): number {
    const b = this.battle;
    if (!b) return 0;
    let totalDealt = 0;
    let totalThornsHpLost = 0;
    let thornsTriggers = 0;

    for (let h = 0; h < hits; h++) {
      if (b.enemy.hp <= 0) break;
      const blocked = Math.min(b.enemy.block, rawPerHit);
      b.enemy.block -= blocked;
      const hpDmg = Math.max(0, rawPerHit - blocked);
      b.enemy.hp = Math.max(0, b.enemy.hp - hpDmg);
      totalDealt += hpDmg;

      // Enemy Thorns retaliation on direct player attacks
      if (isPlayerAttack && b.enemy.thorns > 0 && b.playerHp > 0) {
        const thornsDmg = b.enemy.thorns;
        const absorbed = Math.min(b.playerBlock, thornsDmg);
        b.playerBlock -= absorbed;
        const hpLost = Math.max(0, thornsDmg - absorbed);
        b.playerHp = Math.max(0, b.playerHp - hpLost);
        totalThornsHpLost += hpLost;
        thornsTriggers += 1;
      }
    }

    if (thornsTriggers > 0) {
      gameAudio.playSfx('hurt', 1.15, 0.72);
      const label =
        totalThornsHpLost > 0
          ? thornsTriggers > 1
            ? `棘反撃 -${totalThornsHpLost}`
            : `棘 -${totalThornsHpLost}`
          : '棘 ブロック!';
      this.scene?.playEnemyThornsRetaliate(label);
    }

    return totalDealt;
  }

  private resolvePlayedCard(
    card: CardInstance,
    stats: ReturnType<typeof getEffectiveCardStats>,
    discardedCards: CardInstance[],
    xValue = 0,
  ): void {
    const b = this.battle;
    if (!b) return;

    const comboBefore = b.cardsPlayedThisTurn;
    const comboAfter = comboBefore + 1;
    const isPhantomCard = Boolean(card.isTemporary || stats.isToken);
    const comboThresholdMet = stats.comboThreshold > 0 && comboBefore >= stats.comboThreshold;
    // Defensive guard: never treat the played card itself as an effect-discarded card
    const effectDiscardedCards = discardedCards.filter((dc) => dc.uid !== card.uid);
    const discardedCount = effectDiscardedCards.length;

    if (discardedCount > 0) {
      b.discardedCountThisBattle += discardedCount;
      gameAudio.playDiscardBurst(discardedCount);
    } else {
      gameAudio.playComboCardPlay(comboBefore, isPhantomCard);
    }

    const bonuses = this.getPassiveBonuses();
    const blessingBonuses = this.getEndlessBlessingBonuses();

    const totalSelfDamage =
      stats.selfDamage +
      (stats.isXCost && stats.xSelfDamage > 0 && xValue > 0
        ? Math.min(stats.xSelfDamage * xValue, Math.max(0, b.playerHp - 1))
        : 0);
    if (totalSelfDamage > 0) {
      b.playerHp = Math.max(1, b.playerHp - totalSelfDamage);
      b.hpSpentCount += stats.isXCost && stats.xSelfDamage > 0 ? Math.max(1, xValue) : 1;
      gameAudio.playBloodCost(totalSelfDamage);
      this.scene?.playHeroSelfDamage(`HP-${totalSelfDamage}`);

      // Abyss Relic: Crimson Mirror Chalice (HP cost synergy)
      if (bonuses.bloodCostBlockGain > 0 || bonuses.bloodCostStrengthGain > 0) {
        if (bonuses.bloodCostBlockGain > 0) {
          b.playerBlock += bonuses.bloodCostBlockGain;
        }
        if (bonuses.bloodCostStrengthGain > 0) {
          b.playerStrength += bonuses.bloodCostStrengthGain;
        }
        this.scene?.playHeroFortify(
          `🏆 聖杯 防+${bonuses.bloodCostBlockGain}/攻+${bonuses.bloodCostStrengthGain}`,
        );
      }
    }

    // Abyss Relic: Stardust Chain Ring (discard -> Block synergy)
    if (discardedCount > 0 && bonuses.discardBlockGain > 0) {
      const ringDiscardBlock = discardedCount * bonuses.discardBlockGain;
      b.playerBlock += ringDiscardBlock;
      this.scene?.playHeroBlock(`💍 連環 +${ringDiscardBlock}防御`);
    }

    const xBonusMet =
      stats.isXCost && stats.xBonusThreshold > 0 && xValue >= stats.xBonusThreshold;

    // X-cost Starlight generation happens before consumeAllStarlight (e.g. 無限星力バースト)
    if (stats.isXCost && stats.xStarlightGain > 0 && xValue > 0) {
      const rawXStarGain = stats.xStarlightGain * xValue + bonuses.bonusStarlightGainAmp;
      const prevStar = b.starlight;
      b.starlight = Math.min(b.maxStarlight, b.starlight + rawXStarGain);
      const actualXGain = b.starlight - prevStar;
      gameAudio.playStarlightGain(Math.max(1, actualXGain), b.starlight, b.maxStarlight);
      this.scene?.playStarlightGain(
        actualXGain > 0 ? `✨ 星力 +${actualXGain}` : `✨ 星力MAX (${b.starlight}/${b.maxStarlight})`,
        Math.max(1, actualXGain),
      );
    }

    // Consume Starlight (fixed cost or all accumulated)
    let consumedStarlight = 0;
    if (stats.starlightCost > 0) {
      consumedStarlight = Math.min(b.starlight, stats.starlightCost);
      b.starlight -= consumedStarlight;
    } else if (stats.consumeAllStarlight) {
      consumedStarlight = b.starlight;
      b.starlight = 0;
    }
    const starlightBonusMet =
      stats.starlightBonusThreshold > 0 && consumedStarlight >= stats.starlightBonusThreshold;
    let starlightBurstPlayed = false;

    // Starlight Relic: Comet Discharge Charm — gain Block when spending Starlight
    if (consumedStarlight > 0 && bonuses.starlightSpendBlockPerPoint > 0) {
      const charmBlock = consumedStarlight * bonuses.starlightSpendBlockPerPoint;
      b.playerBlock += charmBlock;
      this.scene?.playHeroBlock(`☄️ 流星護符 +${charmBlock}防御`);
    }

    // Apply Block gain and Block doubling BEFORE damageEqualsBlock so Shield Slam cards scale with newly gained block
    const totalBlockGain =
      stats.block +
      stats.blockPerDiscard * discardedCount +
      stats.blockPerTotalDiscarded * b.discardedCountThisBattle +
      stats.blockPerHpSpentCount * b.hpSpentCount +
      stats.blockPerCardPlayed * comboBefore +
      stats.blockPerStarlight * consumedStarlight +
      (stats.isXCost && stats.xBlock > 0 ? stats.xBlock * xValue : 0) +
      (xBonusMet ? stats.xBonusBlock : 0);
    if (totalBlockGain > 0) {
      b.playerBlock += totalBlockGain;
      gameAudio.playBlockRaise(totalBlockGain, comboBefore);
      this.scene?.playHeroBlock(`+${totalBlockGain} 防御`);
    }

    let fortifySfxPlayed = false;
    if (stats.doubleBlock && b.playerBlock > 0) {
      b.playerBlock *= 2;
      gameAudio.playFortifyBoost();
      fortifySfxPlayed = true;
      this.scene?.playHeroFortify(`要塞化! 防御 ${b.playerBlock}`);
    }

    if (stats.retainBlockPermanent) {
      b.retainBlockPermanent = true;
      gameAudio.playFortifyBoost({ permanent: true });
      fortifySfxPlayed = true;
      this.scene?.playHeroFortify('🏰 ブロック永続維持！');
    } else if (
      stats.retainBlockTurns > 0 ||
      (stats.isXCost && stats.xRetainBlock && xValue > 0) ||
      (xBonusMet && stats.xBonusRetainTurns > 0)
    ) {
      const turnsToAdd =
        stats.retainBlockTurns +
        (stats.isXCost && stats.xRetainBlock && xValue > 0 ? 1 : 0) +
        (xBonusMet ? stats.xBonusRetainTurns : 0);
      b.retainBlockTurns += turnsToAdd;
      if (!stats.doubleBlock) {
        gameAudio.playFortifyBoost();
        fortifySfxPlayed = true;
        this.scene?.playHeroFortify(
          turnsToAdd >= 2 ? `🏰 ブロック${turnsToAdd}T維持！` : '🏰 ブロック維持！',
        );
      }
    }

    const totalReflectGain =
      stats.reflect +
      (stats.isXCost && stats.xReflect > 0 ? stats.xReflect * xValue : 0) +
      (xBonusMet ? stats.xBonusReflect : 0);
    if (totalReflectGain > 0) {
      b.playerReflect += totalReflectGain;
      const reflectDelayMs = fortifySfxPlayed ? 110 : totalBlockGain > 0 ? 55 : 0;
      gameAudio.playReflectShield(reflectDelayMs);
      this.scene?.playHeroReflectActivate(`反射 +${totalReflectGain}`);
    }

    if (stats.doubleReflect && b.playerReflect > 0) {
      b.playerReflect *= 2;
      const doubleReflectDelayMs = totalReflectGain > 0 ? 120 : fortifySfxPlayed ? 110 : 0;
      gameAudio.playReflectShield(doubleReflectDelayMs);
      this.scene?.playHeroReflectActivate(`反射2倍! (${b.playerReflect})`);
    }

    const isAttackDamagePlay =
      stats.tpl.type === 'attack' &&
      (stats.damageEqualsBlock ||
        stats.damage > 0 ||
        (stats.damagePerStarlight > 0 && consumedStarlight > 0) ||
        stats.reflectDamageMultiplier > 0 ||
        (stats.damagePerDiscard > 0 && discardedCount > 0) ||
        (stats.isXCost && stats.xDamage > 0 && xValue > 0));
    const applyFirstAttackBonus =
      !b.firstAttackUsedThisTurn && bonuses.firstAttackBonusDamage > 0 && isAttackDamagePlay;
    const firstAtkBonus =
      (applyFirstAttackBonus ? bonuses.firstAttackBonusDamage : 0) +
      (isAttackDamagePlay ? blessingBonuses.bonusAttackDamage : 0);
    if (isAttackDamagePlay) {
      b.firstAttackUsedThisTurn = true;
    }

    if (stats.isXCost && stats.xDamage > 0 && xValue > 0) {
      const rawPerHit = this.applyPlayerWeak(stats.xDamage + b.playerStrength + firstAtkBonus);
      const xHits = xValue + (xBonusMet ? stats.xBonusHits : 0);
      const totalDealt = this.dealDamageToEnemy(rawPerHit, xHits);
      gameAudio.playComboHit(comboAfter, false, xHits);
      const hitLabel =
        totalDealt > 0
          ? xHits > 1
            ? `-${totalDealt} (X=${xValue}・${xHits}連撃!)`
            : `-${totalDealt}`
          : 'ブロック!';
      this.scene?.playHeroAttack(hitLabel, { comboCount: comboAfter });
    }

    if (stats.damageEqualsBlock) {
      const blockScaled = Math.round(b.playerBlock * stats.blockDamageMultiplier);
      const reflectScaled =
        stats.reflectDamageMultiplier > 0
          ? Math.round(b.playerReflect * stats.reflectDamageMultiplier)
          : 0;
      const rawPerHit = this.applyPlayerWeak(
        blockScaled + reflectScaled + stats.damage + b.playerStrength + firstAtkBonus,
      );
      const totalHits = stats.hits;
      const totalDealt = rawPerHit > 0 ? this.dealDamageToEnemy(rawPerHit, totalHits) : 0;
      gameAudio.playComboHit(comboAfter, false, totalHits);
      const hitLabel =
        totalDealt > 0
          ? totalHits > 1
            ? `盾撃 -${totalDealt} (${totalHits}連撃!)`
            : `盾撃 -${totalDealt}`
          : rawPerHit === 0
            ? 'ブロック0!'
            : 'ブロック!';
      this.scene?.playHeroAttack(hitLabel, { comboCount: comboAfter });
    } else if (stats.damage > 0 || (stats.damagePerStarlight > 0 && consumedStarlight > 0)) {
      let rawPerHit = stats.damage + b.playerStrength + firstAtkBonus;
      if (stats.damagePerHpSpentCount > 0 && b.hpSpentCount > 0) {
        rawPerHit += stats.damagePerHpSpentCount * b.hpSpentCount;
      }
      if (stats.damagePerTotalDiscarded > 0 && b.discardedCountThisBattle > 0) {
        rawPerHit += stats.damagePerTotalDiscarded * b.discardedCountThisBattle;
      }
      if (stats.damagePerCardPlayed > 0 && comboBefore > 0) {
        rawPerHit += stats.damagePerCardPlayed * comboBefore;
      }
      if (stats.damagePerStarlight > 0 && consumedStarlight > 0) {
        rawPerHit += stats.damagePerStarlight * consumedStarlight;
      }
      if (comboThresholdMet && stats.comboBonusDamage > 0) {
        rawPerHit += stats.comboBonusDamage;
      }
      if (stats.tpl.type === 'attack' && stats.reflectDamageMultiplier > 0 && b.playerReflect > 0) {
        rawPerHit += Math.round(b.playerReflect * stats.reflectDamageMultiplier);
      }
      if (stats.lowHpDoubleDamage && b.playerHp <= b.playerMaxHp * 0.5) {
        rawPerHit *= 2;
      }
      rawPerHit = this.applyPlayerWeak(rawPerHit);
      const totalHits = stats.hits + (stats.hitsPerCardPlayed ? comboBefore : 0);
      const totalDealt = this.dealDamageToEnemy(rawPerHit, totalHits);
      if (consumedStarlight > 0) {
        starlightBurstPlayed = true;
        const isSignatureBurst =
          stats.tpl.templateId === 'supernova_cannon' ||
          stats.tpl.templateId === 'galaxy_obliteration' ||
          stats.tpl.templateId === 'meteor_shower_star' ||
          stats.tpl.templateId === 'infinite_starburst' ||
          stats.tpl.templateId === 'starlight_discharge' ||
          stats.tpl.templateId === 'comet_lance';
        gameAudio.playStarlightBurst(consumedStarlight, {
          isHeavy: isSignatureBurst || consumedStarlight >= 4,
          hits: totalHits,
          maxStarlight: b.maxStarlight,
        });
        const burstLabel =
          totalDealt > 0
            ? totalHits > 1
              ? `✨ 星力解放 -${totalDealt} (${totalHits}連撃!)`
              : `✨ 星力砲 -${totalDealt}!`
            : 'ブロック!';
        this.scene?.playStarlightBurst(burstLabel, consumedStarlight);
        if (consumedStarlight >= 2 || isSignatureBurst) {
          this.showStarlightBurstCutin(
            this.buildStarlightBurstCutin(
              stats.tpl.name,
              stats.tpl.templateId,
              consumedStarlight,
              b.maxStarlight,
              totalDealt,
              totalHits,
            ),
          );
        }
      } else {
        gameAudio.playComboHit(comboAfter, isPhantomCard, totalHits);
        const hitLabel =
          totalDealt > 0
            ? totalHits > 1
              ? `-${totalDealt} (${totalHits}連撃!)`
              : isPhantomCard
                ? `幻影 -${totalDealt}`
                : `-${totalDealt}`
            : 'ブロック!';
        this.scene?.playHeroAttack(hitLabel, { isPhantom: isPhantomCard, comboCount: comboAfter });
      }
    }

    // Active Reflect Shockwave on Skill cards (e.g. 鉄壁の報復) or Cost-X bonus (e.g. 要塞解放・極)
    const activeReflectBlastMult =
      (stats.tpl.type !== 'attack' && !stats.damageEqualsBlock ? stats.reflectDamageMultiplier : 0) +
      (xBonusMet ? stats.xBonusReflectDamageMultiplier : 0);
    if (activeReflectBlastMult > 0 && b.playerReflect > 0 && b.enemy.hp > 0) {
      const blastDmg = Math.round(b.playerReflect * activeReflectBlastMult);
      if (blastDmg > 0) {
        const dealt = this.dealDamageToEnemy(blastDmg, 1, false);
        gameAudio.playReflectCounter(2);
        this.scene?.playReflectCounter(dealt > 0 ? `反射撃 -${dealt}` : '反射 ブロック!', 2);
      }
    }

    if (stats.damagePerDiscard > 0 && discardedCount > 0) {
      const totalDealt = this.dealDamageToEnemy(
        this.applyPlayerWeak(stats.damagePerDiscard + b.playerStrength + firstAtkBonus),
        discardedCount,
      );
      gameAudio.playComboHit(comboAfter, false, discardedCount);
      this.scene?.playHeroAttack(totalDealt > 0 ? `-${totalDealt}` : 'ブロック!', {
        comboCount: comboAfter,
      });
    }

    // Starlight release SFX for non-attack Starlight consumer skills (e.g. 星雲の大障壁)
    if (consumedStarlight > 0 && !starlightBurstPlayed) {
      starlightBurstPlayed = true;
      gameAudio.playStarlightBurst(consumedStarlight, {
        isHeavy: consumedStarlight >= 4,
        maxStarlight: b.maxStarlight,
      });
    }

    // Starlight Relic: Comet Discharge Charm — bonus damage on Starlight consumption
    if (consumedStarlight > 0 && bonuses.starlightSpendDamagePerPoint > 0 && b.enemy.hp > 0) {
      const charmDmg = consumedStarlight * bonuses.starlightSpendDamagePerPoint;
      const dealt = this.dealDamageToEnemy(charmDmg, 1, false);
      gameAudio.playStarlightBurst(consumedStarlight, {
        isFollowup: starlightBurstPlayed,
        maxStarlight: b.maxStarlight,
      });
      this.scene?.playStarlightBurst(
        dealt > 0 ? `☄️ 流星追撃 -${dealt}!` : '☄️ 流星 ブロック!',
        consumedStarlight,
      );
    }

    // Starlight generation & doubling (after any consumption on the same card)
    if (stats.starlightGain > 0 || stats.doubleStarlight) {
      const prevStar = b.starlight;
      if (stats.starlightGain > 0) {
        const totalStarGain = stats.starlightGain + bonuses.bonusStarlightGainAmp;
        b.starlight = Math.min(b.maxStarlight, b.starlight + totalStarGain);
      }
      if (stats.doubleStarlight && b.starlight > 0) {
        b.starlight = Math.min(b.maxStarlight, b.starlight * 2);
      }
      const actualGain = b.starlight - prevStar;
      const gainAmt = Math.max(1, actualGain);
      gameAudio.playStarlightGain(gainAmt, b.starlight, b.maxStarlight);
      this.scene?.playStarlightGain(
        actualGain <= 0
          ? `✨ 星力MAX (${b.starlight}/${b.maxStarlight})`
          : stats.doubleStarlight
            ? `✨ 星力2倍! (✨${b.starlight}/${b.maxStarlight})`
            : `✨ 星力 +${actualGain}`,
        gainAmt,
      );
    }

    const totalStrengthGain =
      stats.strength +
      (xBonusMet ? stats.xBonusStrength : 0) +
      (starlightBonusMet ? stats.starlightBonusStrength : 0);
    if (totalStrengthGain > 0) {
      b.playerStrength += totalStrengthGain;
      this.scene?.playHeroBlock(`攻撃+${totalStrengthGain}`);
    }

    const totalHeal =
      stats.heal +
      (stats.isXCost && stats.xHeal > 0 ? stats.xHeal * xValue : 0) +
      (starlightBonusMet ? stats.starlightBonusHeal : 0);
    if (totalHeal > 0) {
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + totalHeal);
      this.scene?.playHeroHeal(`+${totalHeal} HP`);
    }

    const totalEnergyGain = Math.min(
      1,
      stats.energyGain + (comboThresholdMet ? stats.comboBonusEnergy : 0),
    );
    if (totalEnergyGain > 0) {
      b.energy += totalEnergyGain;
    }

    const totalDraw =
      stats.draw +
      (comboThresholdMet ? stats.comboBonusDraw : 0) +
      (stats.isXCost && stats.xDraw > 0 ? stats.xDraw * xValue : 0) +
      (xBonusMet ? stats.xBonusDraw : 0) +
      (starlightBonusMet ? stats.starlightBonusDraw : 0);
    if (totalDraw > 0) {
      this.drawCards(totalDraw);
    }

    // Generate temporary 0-cost phantom cards into hand
    const totalPhantomCount =
      stats.generatePhantomCount +
      (stats.isXCost && stats.xPhantomCount > 0 ? stats.xPhantomCount * xValue : 0);
    if (totalPhantomCount > 0) {
      this.addPhantomCardsToHand(totalPhantomCount, card.level);
    }

    if (stats.isXCost && xValue === 0 && stats.damage === 0 && stats.block === 0 && stats.heal === 0 && stats.draw === 0 && stats.energyGain === 0) {
      this.scene?.playHeroBlock('X=0');
    }

    // Trigger existing "無限の鏡" buff on non-phantom cards
    if (b.phantomMirrorStacks > 0 && !isPhantomCard) {
      this.addPhantomCardsToHand(b.phantomMirrorStacks, b.phantomMirrorLevel);
    }

    // Apply "無限の鏡" buff for subsequent non-phantom cards played this turn
    if (stats.grantPhantomOnPlayBuff > 0) {
      b.phantomMirrorStacks += stats.grantPhantomOnPlayBuff;
      b.phantomMirrorLevel = Math.max(b.phantomMirrorLevel, card.level);
      gameAudio.playPhantomSpawn(2);
      this.scene?.playPhantomSpawnEffect('無限の鏡 展開！');
    }

    // Increment turn combo counter
    b.cardsPlayedThisTurn = comboAfter;

    // Abyss Relic: Abyss Star Crown (first card each turn grants +1 Energy)
    if (!b.abyssCrownUsedThisTurn && bonuses.firstCardEnergyGain > 0) {
      b.abyssCrownUsedThisTurn = true;
      b.energy += bonuses.firstCardEnergyGain;
      this.scene?.playHeroFortify(`👑 星冠 エナジー+${bonuses.firstCardEnergyGain}`);
    }

    // Abyss Relic: Stardust Chain Ring (every 3rd card played in a turn grants +1 Strength)
    if (bonuses.combo3StrengthGain > 0 && comboAfter % 3 === 0) {
      b.playerStrength += bonuses.combo3StrengthGain;
      this.scene?.playHeroFortify(`💍 連環 攻撃+${bonuses.combo3StrengthGain}`);
    }

    // Trigger "破棄時" (on-discard) synergy effects ONLY on cards discarded from hand by card effects
    if (effectDiscardedCards.length > 0) {
      const triggeredNames: string[] = [];
      for (const dCard of effectDiscardedCards) {
        const dStats = getEffectiveCardStats(dCard);
        let triggered = false;
        if (dStats.onDiscardStrength > 0) {
          b.playerStrength += dStats.onDiscardStrength;
          this.scene?.playHeroBlock(`破棄時 攻撃+${dStats.onDiscardStrength}`);
          triggered = true;
        }
        if (dStats.onDiscardDamage > 0 && b.enemy.hp > 0) {
          const dealt = this.dealDamageToEnemy(
            this.applyPlayerWeak(dStats.onDiscardDamage + b.playerStrength),
            1,
          );
          gameAudio.playSfx('hit', 1.12);
          this.scene?.playHeroAttack(dealt > 0 ? `破棄時 -${dealt}` : 'ブロック!');
          triggered = true;
        }
        if (dStats.onDiscardBlock > 0) {
          b.playerBlock += dStats.onDiscardBlock;
          gameAudio.playBlockRaise(dStats.onDiscardBlock, comboAfter);
          this.scene?.playHeroBlock(`破棄時 +${dStats.onDiscardBlock}防御`);
          triggered = true;
        }
        if (dStats.onDiscardEnergy > 0) {
          b.energy += dStats.onDiscardEnergy;
          this.scene?.playHeroFortify(`破棄時 エナジー+${dStats.onDiscardEnergy}`);
          triggered = true;
        }
        if (dStats.onDiscardDraw > 0) {
          this.drawCards(dStats.onDiscardDraw);
          this.scene?.playHeroFortify(`破棄時 ${dStats.onDiscardDraw}枚ドロー`);
          triggered = true;
        }
        if (triggered) {
          triggeredNames.push(dStats.tpl.name);
        }
      }
      if (triggeredNames.length > 0) {
        gameAudio.playDiscardCombo(triggeredNames.length, 110, 1.12);
        this.showToast(`破棄時効果発動：${triggeredNames.join('・')}！`);
      }
    }

    // Check if enemy thorns defeated the player
    if (b.playerHp <= 0 && !this.tryTriggerIndomitableSoul()) {
      b.phase = 'defeat';
      b.busy = false;
      this.clearBossBanner();
      this.clearActiveSuspendedRun();
      gameAudio.stopBossBgm(true);
      this.notify();
      return;
    }

    // Check Boss Phase 2 transition (HP <= 50%)
    this.checkBossPhase2Transition();

    // Check Enemy Defeat
    if (b.enemy.hp <= 0) {
      this.handleWaveVictory();
      return;
    }

    this.persistActiveRunCheckpoint();
    this.notify();
  }

  private tryTriggerIndomitableSoul(): boolean {
    const b = this.battle;
    if (!b || !b.isEndless || b.endlessRevivesRemaining <= 0) return false;
    b.endlessRevivesRemaining -= 1;
    b.playerHp = 1;
    b.playerBlock += 15;
    gameAudio.playIndomitableRevive();
    this.scene?.playIndomitableReviveEffect('🔥 不屈の魂 発動！');
    this.showToast(
      `🔥 不屈の魂が発動！HP1で踏みとどまり、ブロック+15を得た！（残り${b.endlessRevivesRemaining}回）`,
    );
    return true;
  }

  private checkBossPhase2Transition(): void {
    const b = this.battle;
    if (!b) return;
    if (
      b.enemy.hp > 0 &&
      b.enemy.template.isBoss &&
      b.enemy.template.phase2Intents &&
      !b.enemy.phase2Triggered &&
      b.enemy.hp <= b.enemy.maxHp * 0.5
    ) {
      b.enemy.phase2Triggered = true;
      b.enemy.isCharged = false;
      b.enemy.intentIndex = 0;
      b.enemy.currentIntent = b.enemy.template.phase2Intents[0];
      gameAudio.setBossPhase2(true);
      const cutin = b.isEndless
        ? this.buildBossPhase2Cutin(null, b.enemy.template, {
            floor: b.endlessFloor,
            theme: b.endlessTheme,
          })
        : this.buildBossPhase2Cutin(
            STAGES.find((s) => s.id === b.stageId) ?? STAGES[0],
            b.enemy.template,
          );
      this.showBossPhase2Cutin(cutin, 1450);
      this.scene?.playBossPhase2Transition();
      this.showToast(`${b.enemy.template.name} が形態変化！BGMが加速し攻撃パターンが変化した！`);
    }
  }

  public endTurn(): void {
    const b = this.battle;
    if (!b || b.phase !== 'player_turn' || b.busy) return;

    gameAudio.playSfx('click');
    b.pendingDiscard = null;
    b.phase = 'enemy_turn';
    b.busy = true;

    // Convert any remaining unspent Energy into 星力 (Starlight)
    if (b.energy > 0) {
      const bonuses = this.getPassiveBonuses();
      const rawBanked = b.energy + bonuses.bonusStarlightGainAmp;
      const prevStar = b.starlight;
      b.starlight = Math.min(b.maxStarlight, b.starlight + rawBanked);
      const actualBanked = b.starlight - prevStar;
      b.energy = 0;
      gameAudio.playStarlightGain(Math.max(1, actualBanked), b.starlight, b.maxStarlight);
      this.scene?.playStarlightGain(
        actualBanked > 0
          ? `✨ 星力 +${actualBanked}`
          : `✨ 星力MAX (${b.starlight}/${b.maxStarlight})`,
        Math.max(1, actualBanked),
      );
    }

    // Tick down player Weak at the end of player's turn
    if (b.playerWeakTurns > 0) {
      b.playerWeakTurns -= 1;
    }

    // Discard remaining hand (ethereal/temporary phantom cards & daze vanish instead of entering discard pile)
    const discardedAtEnd = b.hand.length;
    while (b.hand.length > 0) {
      const c = b.hand.pop();
      if (c && !this.isEtherealCard(c)) {
        b.discardPile.push(c);
      }
    }
    if (discardedAtEnd > 0) {
      gameAudio.playDiscardBurst(discardedAtEnd, { soft: true });
    }
    this.notify();

    window.setTimeout(() => {
      this.resolveEnemyTurn();
    }, 360);
  }

  private resolveEnemyTurn(): void {
    const b = this.battle;
    if (!b || this.screen !== 'battle') return;

    b.enemy.block = 0;
    if (b.enemy.thornsTurns > 0) {
      b.enemy.thornsTurns -= 1;
      if (b.enemy.thornsTurns <= 0) {
        b.enemy.thorns = 0;
      }
    }

    const intent = b.enemy.currentIntent;
    const hadVulnerableBeforeTurn = b.playerVulnerableTurns > 0;
    let appliedVulnerableThisTurn = false;

    const hasAttack =
      intent.type === 'attack' ||
      intent.type === 'multi_attack' ||
      intent.type === 'attack_defend' ||
      intent.type === 'attack_debuff';

    if (hasAttack) {
      const hits = intent.hits ?? 1;
      let totalHpLost = 0;
      let totalReflectDealt = 0;
      let reflectTriggers = 0;
      const isVulnerable = b.playerVulnerableTurns > 0;

      for (let i = 0; i < hits; i++) {
        if (b.enemy.hp <= 0 || b.playerHp <= 0) break;
        const baseDmg = Math.max(0, intent.value + b.enemy.strength);
        const dmg = isVulnerable ? Math.floor(baseDmg * 1.5) : baseDmg;
        const absorbed = Math.min(b.playerBlock, dmg);
        b.playerBlock -= absorbed;
        const hpLost = Math.max(0, dmg - absorbed);
        b.playerHp = Math.max(0, b.playerHp - hpLost);
        totalHpLost += hpLost;

        // Player Reflect (Thorns) counter-damage on each incoming hit
        if (b.playerReflect > 0 && b.enemy.hp > 0) {
          const dealt = this.dealDamageToEnemy(b.playerReflect, 1, false);
          totalReflectDealt += dealt;
          reflectTriggers += 1;
        }
      }

      if (intent.isChargedAttack) {
        b.enemy.isCharged = false;
      }

      if (totalHpLost > 0) {
        gameAudio.playSfx('hurt', intent.isChargedAttack ? 0.82 : 1.0);
        if (intent.isChargedAttack) {
          this.scene?.playEnemyHeavyAttack(`💥 -${totalHpLost}`);
        } else {
          this.scene?.playEnemyAttack(hits > 1 ? `-${totalHpLost} (${hits}連撃)` : `-${totalHpLost}`);
        }
      } else {
        gameAudio.playBlockRaise(12, 0);
        this.scene?.playHeroBlock('完全防御!');
      }

      if (reflectTriggers > 0) {
        gameAudio.playReflectCounter(reflectTriggers);
        const reflectLabel =
          totalReflectDealt > 0
            ? reflectTriggers > 1
              ? `反射 -${totalReflectDealt} (${reflectTriggers}回)`
              : `反射 -${totalReflectDealt}`
            : '反射 ブロック!';
        this.scene?.playReflectCounter(reflectLabel, reflectTriggers);
      }
    }

    // Block component (defend, attack_defend, thorns+block, charge+block, buff+block)
    const blockGain = intent.type === 'defend' ? intent.value : (intent.blockValue ?? 0);
    if (blockGain > 0) {
      b.enemy.block += blockGain;
      gameAudio.playSfx('block', 0.85);
      this.scene?.playEnemyBuff(`防御 +${blockGain}`);
    }

    // Strength buff component
    const strGain = intent.type === 'buff' ? intent.value : (intent.strengthValue ?? 0);
    if (strGain > 0) {
      b.enemy.strength += strGain;
      gameAudio.playSfx('upgrade', 0.78);
      this.scene?.playEnemyBuff(`攻撃力 +${strGain}`);
    }

    // Enemy self-damage sacrifice component (e.g. Chapter 3 Blood Inquisitor Elite)
    if ((intent.enemySelfDamage ?? 0) > 0 && b.enemy.hp > 1) {
      const lost = Math.min(intent.enemySelfDamage!, b.enemy.hp - 1);
      if (lost > 0) {
        b.enemy.hp -= lost;
        gameAudio.playBloodCost(Math.min(6, Math.max(3, Math.round(lost / 5))));
        this.scene?.playEnemyBuff(`🩸 血の代償 -${lost}`);
      }
    }

    // Enemy heal / lifesteal component (e.g. Chapter 3 Blood Inquisitor Elite)
    if ((intent.healValue ?? 0) > 0 && b.enemy.hp > 0 && b.enemy.hp < b.enemy.maxHp) {
      const prevHp = b.enemy.hp;
      b.enemy.hp = Math.min(b.enemy.maxHp, b.enemy.hp + intent.healValue!);
      const healed = b.enemy.hp - prevHp;
      if (healed > 0) {
        this.scene?.playEnemyBuff(`🩸 吸収 +${healed}HP`);
      }
    }

    // Thorns stance component
    const thornsGain = intent.type === 'thorns' ? intent.value : (intent.thornsValue ?? 0);
    if (thornsGain > 0) {
      b.enemy.thorns += thornsGain;
      b.enemy.thornsTurns = Math.max(b.enemy.thornsTurns, intent.thornsTurns ?? 2);
      gameAudio.playSfx('block', 1.15);
      this.scene?.playEnemyThorns(`🌵 棘 +${thornsGain}`);
    }

    // Charge telegraph component
    if (intent.type === 'charge') {
      b.enemy.isCharged = true;
      gameAudio.playSfx('upgrade', 0.65);
      this.scene?.playEnemyCharge('⚠️ 大技チャージ！');
      this.showToast(`⚠️ ${b.enemy.template.name}が大技を構えた！次のターンの強攻撃に備えよ！`);
    }

    // Debuffs on player
    if (b.playerHp > 0 && ((intent.debuffWeak ?? 0) > 0 || (intent.debuffVulnerable ?? 0) > 0)) {
      const debuffLabels: string[] = [];
      if ((intent.debuffWeak ?? 0) > 0) {
        b.playerWeakTurns += intent.debuffWeak!;
        debuffLabels.push(`弱体 ${intent.debuffWeak}T`);
      }
      if ((intent.debuffVulnerable ?? 0) > 0) {
        b.playerVulnerableTurns += intent.debuffVulnerable!;
        appliedVulnerableThisTurn = true;
        debuffLabels.push(`脆弱 ${intent.debuffVulnerable}T`);
      }
      gameAudio.playSfx('discard', 0.75);
      this.scene?.playHeroDebuff(`💀 ${debuffLabels.join('・')}`);
    }

    // Shuffle temporary status/curse cards into player draw or discard pile
    if (b.playerHp > 0 && intent.statusCardId) {
      const count = intent.statusCardCount ?? 1;
      const dest = intent.statusCardDest ?? 'discard';
      const tplName = CARD_TEMPLATES[intent.statusCardId]?.name ?? '呪い';
      for (let i = 0; i < count; i++) {
        const statusCard = createStatusCard(intent.statusCardId);
        if (dest === 'draw') {
          const insertIdx = Math.floor(Math.random() * (b.drawPile.length + 1));
          b.drawPile.splice(insertIdx, 0, statusCard);
        } else {
          b.discardPile.push(statusCard);
        }
      }
      const destLabel = dest === 'draw' ? '山札' : '捨て札';
      gameAudio.playSfx('blood_cost', 0.85);
      this.scene?.playEnemyCurse(`🌀 ${tplName}×${count}`);
      this.showToast(`🌀 ${destLabel}に「${tplName}」が${count}枚混入した！`);
    }

    // Tick down player Vulnerable if it was already active before this enemy turn
    if (hadVulnerableBeforeTurn && !appliedVulnerableThisTurn && b.playerVulnerableTurns > 0) {
      b.playerVulnerableTurns -= 1;
    }

    if (b.playerHp <= 0 && !this.tryTriggerIndomitableSoul()) {
      b.phase = 'defeat';
      b.busy = false;
      this.clearBossBanner();
      this.clearActiveSuspendedRun();
      gameAudio.stopBossBgm(true);
      this.notify();
      return;
    }

    // Reflect counter may have triggered Boss Phase 2 or defeated the enemy!
    this.checkBossPhase2Transition();
    if (b.enemy.hp <= 0) {
      this.handleWaveVictory();
      return;
    }

    // Advance enemy intent
    const pool =
      b.enemy.phase2Triggered && b.enemy.template.phase2Intents
        ? b.enemy.template.phase2Intents
        : b.enemy.template.intents;
    b.enemy.intentIndex = (b.enemy.intentIndex + 1) % pool.length;
    b.enemy.currentIntent = pool[b.enemy.intentIndex];

    // Start next player turn (preserve Block if Fortress retention is active)
    b.turn += 1;
    if (b.retainBlockPermanent) {
      if (b.playerBlock > 0) {
        gameAudio.playFortifyBoost({ retainPulse: true });
        this.scene?.playHeroFortify(`🏰 ブロック維持 (${b.playerBlock})`);
      }
    } else if (b.retainBlockTurns > 0) {
      b.retainBlockTurns -= 1;
      if (b.playerBlock > 0) {
        gameAudio.playFortifyBoost({ retainPulse: true });
        this.scene?.playHeroFortify(`🏰 ブロック維持 (${b.playerBlock})`);
      }
    } else {
      b.playerBlock = 0;
    }

    const bonuses = this.getPassiveBonuses();
    const blessingBonuses = this.getEndlessBlessingBonuses();
    if (blessingBonuses.bonusTurnStartBlock > 0) {
      b.playerBlock += blessingBonuses.bonusTurnStartBlock;
      this.scene?.playHeroBlock(`障壁 +${blessingBonuses.bonusTurnStartBlock}`);
    }

    // Starlight Relic: Astral Resonator Prism — amplify current Starlight by 1.5x at turn start
    let turnStartStarlightGained = 0;
    if (bonuses.starlightTurnStartAmplify > 0 && b.starlight > 0) {
      const prevStar = b.starlight;
      const amplified = Math.min(b.maxStarlight, Math.ceil(b.starlight * 1.5));
      const ampGained = amplified - prevStar;
      b.starlight = amplified;
      if (ampGained > 0) {
        turnStartStarlightGained += ampGained;
        this.scene?.playStarlightGain(`💫 星力増幅 +${ampGained} (✨${b.starlight})`, ampGained);
      }
    }

    // Starlight Relic: Lunar Starlight Core — grant Starlight at the start of each turn
    if (bonuses.bonusTurnStartStarlight > 0) {
      const prevStar = b.starlight;
      b.starlight = Math.min(b.maxStarlight, b.starlight + bonuses.bonusTurnStartStarlight);
      const gained = b.starlight - prevStar;
      if (gained > 0) {
        turnStartStarlightGained += gained;
        this.scene?.playStarlightGain(`🌙 星力炉 +${gained}`, gained);
      }
    }

    if (turnStartStarlightGained > 0) {
      gameAudio.playStarlightGain(turnStartStarlightGained, b.starlight, b.maxStarlight);
    }

    // Starlight Relic: Astral Resonator Prism — grant +1 Strength at turn start when Starlight >= 5
    if (bonuses.starlightTurnStartStrength > 0 && b.starlight >= 5) {
      b.playerStrength += bonuses.starlightTurnStartStrength;
      this.scene?.playHeroFortify(`💫 星辰共鳴 攻撃+${bonuses.starlightTurnStartStrength}`);
    }

    b.energy = b.maxEnergy;
    b.cardsPlayedThisTurn = 0;
    b.firstAttackUsedThisTurn = false;
    b.abyssCrownUsedThisTurn = false;
    b.phantomMirrorStacks = 0;
    b.phantomMirrorLevel = 0;
    b.phase = 'player_turn';
    b.busy = false;
    this.drawCards(BASE_TURN_DRAW + blessingBonuses.bonusDrawPerTurn);
    if (blessingBonuses.phantomEchoExtraSlashes > 0) {
      this.addPhantomCardsToHand(blessingBonuses.phantomEchoExtraSlashes, 0);
    }
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  private handleWaveVictory(): void {
    const b = this.battle;
    if (!b) return;

    const isBoss = Boolean(b.enemy.template.isBoss);
    const isElite = Boolean(b.enemy.template.isElite);
    const bonuses = this.getPassiveBonuses();
    const blessingBonuses = this.getEndlessBlessingBonuses();
    const rarityBoost = (bonuses.lootRarityBonusPercent + blessingBonuses.lootRarityBonusPercent) / 100;

    let goldMin: number;
    let goldMax: number;
    let baseRareChance: number;
    let baseEpicChance: number;
    let lootTheme: CardTheme | 'all';
    let dropTheme: CardTheme;
    let bossTreasureChance = 0.75;
    let eliteTreasureChance = 0.45;
    let regularTreasureChance = 0;

    if (b.isEndless) {
      const enc = this.activeEndlessEncounter ?? buildEndlessEncounter(b.endlessFloor, this.lastEndlessSpriteKey);
      goldMin = Math.round(enc.goldMin * (isBoss ? 1.55 : isElite ? 1.25 : 0.85));
      goldMax = Math.round(enc.goldMax * (isBoss ? 1.65 : isElite ? 1.32 : 0.95));
      baseRareChance = enc.rareChance;
      baseEpicChance = enc.epicChance;
      lootTheme = 'all';
      dropTheme = b.endlessTheme;
      bossTreasureChance = enc.treasureChance;
      eliteTreasureChance = enc.treasureChance;
      regularTreasureChance = enc.treasureChance;
    } else {
      const stage = STAGES.find((s) => s.id === b.stageId) ?? STAGES[0];
      goldMin = Math.round(stage.goldRewardMin * (isBoss ? 1.5 : isElite ? 1.25 : 0.75));
      goldMax = Math.round(stage.goldRewardMax * (isBoss ? 1.6 : isElite ? 1.3 : 0.85));
      baseRareChance = stage.rareChance;
      baseEpicChance = stage.epicChance;
      lootTheme = stage.theme;
      dropTheme = stage.theme;
    }

    const baseGold = goldMin + Math.floor(Math.random() * Math.max(1, goldMax - goldMin + 1));
    let goldEarned = Math.round(
      baseGold * (1 + (bonuses.goldBonusPercent + blessingBonuses.goldBonusPercent) / 100),
    );

    const boostedEpicChance = Math.min(0.85, baseEpicChance + rarityBoost * 0.5);
    const boostedRareChance = Math.min(0.95 - boostedEpicChance, baseRareChance + rarityBoost * 0.5);

    const lootCount = isBoss ? 3 : isElite ? 2 : 1 + (Math.random() < 0.45 ? 1 : 0);
    const lootCards: CardInstance[] = [];
    for (let i = 0; i < lootCount; i++) {
      const guaranteedRarity =
        isBoss && i === 0
          ? Math.random() < Math.min(0.95, baseEpicChance + 0.25 + rarityBoost * 0.5)
            ? 'epic'
            : 'rare'
          : isElite && i === 0
            ? 'rare'
            : undefined;
      lootCards.push(
        rollLootCard(boostedRareChance, boostedEpicChance, guaranteedRarity, false, lootTheme),
      );
    }

    // Chance to find rare treasures / Stardust Gems (maxed-out relics are automatically excluded)
    let foundTreasure: FoundTreasureInfo | null = null;
    let rolledTreasureAttempt = false;
    let dropped: TreasureTemplate | null = null;
    if (isBoss && Math.random() < bossTreasureChance) {
      rolledTreasureAttempt = true;
      dropped = rollTreasureDrop('boss', this.progress.treasures, b.isEndless, dropTheme);
    } else if (isElite && Math.random() < eliteTreasureChance) {
      rolledTreasureAttempt = true;
      dropped = rollTreasureDrop('elite', this.progress.treasures, b.isEndless, dropTheme);
    } else if (b.isEndless && !isBoss && !isElite && Math.random() < regularTreasureChance) {
      rolledTreasureAttempt = true;
      dropped = rollTreasureDrop('mining', this.progress.treasures, false, dropTheme);
    }
    if (dropped) {
      foundTreasure = this.grantTreasure(dropped.id);
    } else if (rolledTreasureAttempt) {
      // Safe fallback if all eligible relics/treasures are capped: award extra gold
      goldEarned += isBoss ? 120 : 75;
    }

    const foundGem = foundTreasure?.treasureId === 'stardust_gem';
    if (foundGem) {
      b.playerMaxHp = this.getMaxHp() + blessingBonuses.bonusMaxHp;
    }
    if (foundTreasure?.treasureId === 'celestial_star_vessel') {
      b.maxStarlight = BASE_MAX_STARLIGHT + this.getPassiveBonuses().bonusMaxStarlight;
    }

    // Starcat Bell passive: post-battle HP recovery
    let victoryHealed = 0;
    if (bonuses.postBattleHeal > 0 && b.playerHp < b.playerMaxHp) {
      const prevHp = b.playerHp;
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + bonuses.postBattleHeal);
      victoryHealed = b.playerHp - prevHp;
    }

    // Abyssal Regeneration blessing: post-battle HP recovery
    let blessingHealed = 0;
    if (blessingBonuses.postBattleHeal > 0 && b.playerHp < b.playerMaxHp) {
      const prevHp = b.playerHp;
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + blessingBonuses.postBattleHeal);
      blessingHealed = b.playerHp - prevHp;
    }
    if (victoryHealed + blessingHealed > 0) {
      this.scene?.playHeroHeal(`+${victoryHealed + blessingHealed} HP`);
    }

    this.progress.gold += goldEarned;
    this.progress.inventory.push(...lootCards);
    this.progress.totalVictories += 1;

    let stageJustUnlocked = false;
    if (b.isEndless) {
      b.endlessRunGold += goldEarned;
      b.endlessRunDefeated += 1;
      if (b.endlessFloor > this.progress.endlessBestFloor) {
        this.progress.endlessBestFloor = b.endlessFloor;
        b.endlessNewRecord = true;
      }
    } else {
      const stage = STAGES.find((s) => s.id === b.stageId) ?? STAGES[0];
      if (b.waveIndex === b.totalWaves - 1) {
        if (!this.progress.clearedStages.includes(stage.id)) {
          this.progress.clearedStages.push(stage.id);
        }
        if (stage.id >= this.progress.unlockedStage && stage.id < STAGES.length) {
          this.progress.unlockedStage = stage.id + 1;
          stageJustUnlocked = true;
        }
      }
    }

    b.isBossVictory = isBoss;
    b.stageJustUnlocked = stageJustUnlocked;
    b.lastVictoryGold = goldEarned;
    b.lastVictoryHeal = victoryHealed;
    b.lastVictoryBlessingHeal = blessingHealed;
    b.lastVictoryGem = foundGem;
    b.lastVictoryTreasure = foundTreasure;
    b.lastLootCards = lootCards;
    this.clearBossBanner();
    void savePlayerProgress(this.progress);

    if (isBoss) {
      // Multi-stage dramatic boss defeat explosion before showing lavish rewards
      b.phase = 'boss_defeat';
      b.busy = true;
      if (!b.isEndless && b.waveIndex >= b.totalWaves - 1) {
        this.clearActiveSuspendedRun();
      } else {
        this.persistActiveRunCheckpoint();
      }
      gameAudio.stopBossBgm(false);
      gameAudio.playBossDefeatSequence();
      this.scene?.playBossDefeatExplosion();
      this.notify();

      this.clearBossDefeatTimers();
      this.bossDefeatTimer = window.setTimeout(() => {
        this.finishBossDefeatSequence();
      }, 1850);
      return;
    }

    b.phase = 'victory';
    b.busy = false;
    if (!b.isEndless && b.waveIndex >= b.totalWaves - 1) {
      this.clearActiveSuspendedRun();
    } else {
      this.persistActiveRunCheckpoint();
    }
    gameAudio.stopBossBgm(true);
    gameAudio.playSfx('victory');
    this.notify();
  }

  private finishBossDefeatSequence(): void {
    const b = this.battle;
    this.clearBossDefeatTimers();
    if (!b || b.phase !== 'boss_defeat') return;

    b.phase = 'victory';
    b.busy = false;
    gameAudio.resumeCaveBgmSoft();
    gameAudio.playSfx('victory', 1.0, 0.85);
    this.scene?.playVictoryCelebrationBurst();

    // Schedule staggered sparkle chimes synced with the rare/epic reward pop-ins
    if (b.lastVictoryTreasure) {
      const tId = window.setTimeout(() => {
        if (this.battle?.phase === 'victory') {
          gameAudio.playRewardRevealChime('treasure');
        }
      }, 200);
      this.rewardRevealTimers.push(tId);
    }

    b.lastLootCards.forEach((card, idx) => {
      if (card.rarity === 'rare' || card.rarity === 'epic') {
        const delayMs = 340 + idx * 180;
        const cId = window.setTimeout(() => {
          if (this.battle?.phase === 'victory') {
            gameAudio.playRewardRevealChime(card.rarity === 'epic' ? 'epic' : 'rare');
          }
        }, delayMs);
        this.rewardRevealTimers.push(cId);
      }
    });

    this.notify();
  }

  public skipBossDefeatSequence(): void {
    const b = this.battle;
    if (!b || b.phase !== 'boss_defeat') return;
    gameAudio.playSfx('click');
    this.scene?.clearBossDefeatVfx();
    this.finishBossDefeatSequence();
  }

  private openEndlessBlessingEvent(): void {
    const b = this.battle;
    if (!b || !b.isEndless) return;
    this.clearEndlessTransition();
    this.clearBlessingAdvanceTimer();
    const choices = rollAbyssBlessingChoices(3);
    b.endlessBlessingChoices = choices.map((c) => c.id);
    b.endlessBlessingSelectedId = null;
    b.phase = 'blessing';
    b.busy = false;
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  private openEndlessExplorationEvent(): void {
    const b = this.battle;
    if (!b || !b.isEndless) return;
    const epicOfferChance = Math.min(0.75, 0.35 + b.endlessFloor * 0.025);
    const merchantCard = rollLootCard(
      0.65,
      0.35,
      Math.random() < epicOfferChance ? 'epic' : 'rare',
      true,
      'all',
    );
    const price = merchantCard.rarity === 'epic' ? 58 : 36;
    b.merchantOffer = { card: merchantCard, price, bought: false };

    if (Math.random() < 0.78) {
      const offeredTreasure = rollTreasureDrop(
        'merchant',
        this.progress.treasures,
        true,
        b.endlessTheme,
      );
      if (offeredTreasure) {
        const treasurePrice = offeredTreasure.abyssExclusive
          ? 105
          : offeredTreasure.starlightRelic
            ? offeredTreasure.rarity === 'epic'
              ? 95
              : 65
            : offeredTreasure.category === 'curio'
              ? Math.max(45, (offeredTreasure.sellPrice ?? 65) - 10)
              : offeredTreasure.rarity === 'epic'
                ? 90
                : 60;
        b.merchantTreasureOffer = {
          treasureId: offeredTreasure.id,
          price: treasurePrice,
          bought: false,
        };
      } else {
        b.merchantTreasureOffer = null;
      }
    } else {
      b.merchantTreasureOffer = null;
    }

    b.eventResolvedText = null;
    b.eventFoundTreasure = null;
    b.phase = 'event';
    b.busy = false;
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  public chooseEndlessBlessing(choiceOrIndex: string | number): void {
    const b = this.battle;
    if (!b || !b.isEndless || b.phase !== 'blessing' || b.endlessBlessingSelectedId) return;

    const chosenId =
      typeof choiceOrIndex === 'number'
        ? b.endlessBlessingChoices[choiceOrIndex]
        : choiceOrIndex;
    if (!chosenId || !b.endlessBlessingChoices.includes(chosenId)) return;

    const tpl = ABYSS_BLESSINGS[chosenId as AbyssBlessingId];
    if (!tpl) return;

    const nextStacks = (b.endlessBlessings[tpl.id] ?? 0) + 1;
    b.endlessBlessings[tpl.id] = nextStacks;

    // Immediate run-wide effects on pickup
    if (tpl.id === 'starlit_vitality') {
      b.playerMaxHp += 18;
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 18);
    } else if (tpl.id === 'indomitable_soul') {
      b.endlessRevivesRemaining += 1;
    }

    b.endlessBlessingSelectedId = tpl.id;
    b.busy = true;
    gameAudio.playAbyssBlessingSelect();
    this.scene?.playAbyssBlessingEffect(`✦ ${tpl.name} ✦`, tpl.accentColor);
    this.showToast(
      `✨ 深淵の祝福「${tpl.name}」${nextStacks > 1 ? ` (Lv.${nextStacks})` : ''} を獲得しました！`,
    );
    this.notify();

    this.clearBlessingAdvanceTimer();
    this.blessingAdvanceTimer = window.setTimeout(() => {
      this.blessingAdvanceTimer = null;
      const cur = this.battle;
      if (!cur || !cur.isEndless || cur.phase !== 'blessing') return;
      cur.endlessBlessingChoices = [];
      cur.endlessBlessingSelectedId = null;
      cur.busy = false;

      if (shouldTriggerEndlessEvent(cur.endlessFloor)) {
        this.openEndlessExplorationEvent();
      } else {
        this.startEndlessFloor(
          cur.endlessFloor + 1,
          cur.playerHp,
          cur.freeCostCardUid,
          cur.endlessNewRecord,
          cur.endlessRunGold,
          cur.endlessRunDefeated,
          false,
          cur.endlessBlessings,
          cur.endlessRevivesRemaining,
        );
      }
    }, 620);
  }

  public proceedAfterVictory(): void {
    const b = this.battle;
    if (!b) return;
    this.clearBossDefeatTimers();
    gameAudio.playSfx('click');

    if (b.isEndless) {
      if (shouldTriggerEndlessBlessing(b.endlessFloor)) {
        this.openEndlessBlessingEvent();
      } else if (shouldTriggerEndlessEvent(b.endlessFloor)) {
        this.openEndlessExplorationEvent();
      } else {
        this.startEndlessFloor(
          b.endlessFloor + 1,
          b.playerHp,
          b.freeCostCardUid,
          b.endlessNewRecord,
          b.endlessRunGold,
          b.endlessRunDefeated,
          false,
          b.endlessBlessings,
          b.endlessRevivesRemaining,
        );
      }
      return;
    }

    if (b.waveIndex + 1 < b.totalWaves) {
      // Show between-wave Dungeon Event before the next wave!
      const stage = STAGES.find((s) => s.id === b.stageId) ?? STAGES[0];
      const merchantCard = rollLootCard(0.65, 0.35, Math.random() < 0.35 ? 'epic' : 'rare', true, stage.theme);
      const price = merchantCard.rarity === 'epic' ? 55 : 35;
      b.merchantOffer = { card: merchantCard, price, bought: false };

      if (Math.random() < 0.6) {
        const offeredTreasure = rollTreasureDrop(
          'merchant',
          this.progress.treasures,
          false,
          stage.theme,
        );
        if (offeredTreasure) {
          const treasurePrice = offeredTreasure.starlightRelic
            ? offeredTreasure.rarity === 'epic'
              ? 95
              : 65
            : offeredTreasure.category === 'curio'
              ? Math.max(45, (offeredTreasure.sellPrice ?? 65) - 10)
              : offeredTreasure.rarity === 'epic'
                ? 90
                : 60;
          b.merchantTreasureOffer = {
            treasureId: offeredTreasure.id,
            price: treasurePrice,
            bought: false,
          };
        } else {
          b.merchantTreasureOffer = null;
        }
      } else {
        b.merchantTreasureOffer = null;
      }

      b.eventResolvedText = null;
      b.eventFoundTreasure = null;
      b.phase = 'event';
      this.persistActiveRunCheckpoint();
      this.notify();
    } else {
      this.returnToHub();
    }
  }

  public chooseEventMining(): void {
    const b = this.battle;
    if (!b || b.phase !== 'event' || b.eventResolvedText) return;
    const bonuses = this.getPassiveBonuses();
    const blessingBonuses = this.getEndlessBlessingBonuses();
    const goldBonusPct = bonuses.goldBonusPercent + blessingBonuses.goldBonusPercent;
    const depthFactor = b.isEndless ? b.endlessFloor : b.stageId;
    const eventTheme: CardTheme = b.isEndless
      ? b.endlessTheme
      : (STAGES.find((s) => s.id === b.stageId)?.theme ?? 'basic');
    const foundSomethingRare = Math.random() < (b.isEndless ? 0.62 : 0.55);
    const tpl = foundSomethingRare
      ? rollTreasureDrop('mining', this.progress.treasures, b.isEndless, eventTheme)
      : null;
    if (tpl) {
      const found = this.grantTreasure(tpl.id);
      b.eventFoundTreasure = found;
      const bonusGold = Math.round((10 + depthFactor * 4) * (1 + goldBonusPct / 100));
      this.progress.gold += bonusGold;
      if (b.isEndless) {
        b.endlessRunGold += bonusGold;
      }
      if (tpl.id === 'stardust_gem') {
        b.playerMaxHp = this.getMaxHp() + blessingBonuses.bonusMaxHp;
        b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 5);
      }
      if (tpl.id === 'celestial_star_vessel') {
        b.maxStarlight = BASE_MAX_STARLIGHT + this.getPassiveBonuses().bonusMaxStarlight;
      }
      b.eventResolvedText = tpl.abyssExclusive
        ? `深淵の鉱脈を掘り起こし、深淵限定レリック「${tpl.name}」と ${bonusGold}G を発見した！`
        : tpl.starlightRelic
          ? `星力の鉱脈を掘り起こし、星力レリック「${tpl.name}」と ${bonusGold}G を発見した！`
          : `爪で鉱脈を掘り起こし「${tpl.name}」と ${bonusGold}G を発見した！`;
      gameAudio.playSfx('upgrade');
    } else {
      const baseGold = (foundSomethingRare ? 55 : 24) + depthFactor * 10;
      const gold = Math.round(baseGold * (1 + goldBonusPct / 100));
      this.progress.gold += gold;
      if (b.isEndless) {
        b.endlessRunGold += gold;
      }
      b.eventFoundTreasure = null;
      b.eventResolvedText = `輝く鉱石から ${gold}G を掘り出した！`;
      gameAudio.playSfx('coin');
    }
    void savePlayerProgress(this.progress);
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  public chooseEventFountain(): void {
    const b = this.battle;
    if (!b || b.phase !== 'event' || b.eventResolvedText) return;
    const blessingBonuses = this.getEndlessBlessingBonuses();
    const eventTheme: CardTheme = b.isEndless
      ? b.endlessTheme
      : (STAGES.find((s) => s.id === b.stageId)?.theme ?? 'basic');
    const healAmt = Math.max(12, Math.round(b.playerMaxHp * 0.3));
    b.playerHp = Math.min(b.playerMaxHp, b.playerHp + healAmt);
    const eligibleUids = this.progress.deckUids.filter((uid) => {
      const c = this.progress.inventory.find((item) => item.uid === uid);
      if (!c) return false;
      const tpl = CARD_TEMPLATES[c.templateId];
      return tpl && !tpl.isXCost && tpl.baseCost > 0;
    });
    const fallbackNonXUids = this.progress.deckUids.filter((uid) => {
      const c = this.progress.inventory.find((item) => item.uid === uid);
      if (!c) return false;
      const tpl = CARD_TEMPLATES[c.templateId];
      return tpl && !tpl.isXCost;
    });
    const fountainPool =
      eligibleUids.length > 0
        ? eligibleUids
        : fallbackNonXUids.length > 0
          ? fallbackNonXUids
          : this.progress.deckUids;
    const randomUid =
      fountainPool[Math.floor(Math.random() * fountainPool.length)] ?? null;
    b.freeCostCardUid = randomUid;
    const card = this.progress.inventory.find((c) => c.uid === randomUid);
    const cardName = card ? CARD_TEMPLATES[card.templateId]?.name ?? 'カード' : 'カード';

    const fountainTreasureChance = b.isEndless ? 0.38 : 0.28;
    const rolledFountain = Math.random() < fountainTreasureChance;
    const tpl = rolledFountain
      ? rollTreasureDrop('fountain', this.progress.treasures, b.isEndless, eventTheme)
      : null;
    if (tpl) {
      const found = this.grantTreasure(tpl.id);
      b.eventFoundTreasure = found;
      if (tpl.id === 'stardust_gem') {
        b.playerMaxHp = this.getMaxHp() + blessingBonuses.bonusMaxHp;
        b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 5);
      }
      if (tpl.id === 'celestial_star_vessel') {
        b.maxStarlight = BASE_MAX_STARLIGHT + this.getPassiveBonuses().bonusMaxStarlight;
      }
      b.eventResolvedText = tpl.abyssExclusive
        ? `祝福の泉でHPが ${healAmt} 回復＆「${cardName}」のコストが0に！さらに泉の奥底から深淵限定レリック「${tpl.name}」を発見した！`
        : tpl.starlightRelic
          ? `祝福の泉でHPが ${healAmt} 回復＆「${cardName}」のコストが0に！さらに泉の星光から星力レリック「${tpl.name}」を発見した！`
          : `祝福の泉でHPが ${healAmt} 回復＆「${cardName}」のコストが0に！さらに泉の底から「${tpl.name}」を見つけた！`;
      void savePlayerProgress(this.progress);
    } else if (rolledFountain) {
      const bonusGold = 65;
      this.progress.gold += bonusGold;
      if (b.isEndless) {
        b.endlessRunGold += bonusGold;
      }
      b.eventFoundTreasure = null;
      b.eventResolvedText = `祝福の泉でHPが ${healAmt} 回復＆「${cardName}」のコストが0に！さらに泉の底から ${bonusGold}G を見つけた！`;
      void savePlayerProgress(this.progress);
    } else {
      b.eventFoundTreasure = null;
      b.eventResolvedText = `祝福の泉でHPが ${healAmt} 回復！次の戦闘で「${cardName}」のコストが0になります。`;
    }
    gameAudio.playSfx('upgrade');
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  public chooseEventMerchantBuy(): void {
    const b = this.battle;
    if (!b || b.phase !== 'event' || !b.merchantOffer || b.merchantOffer.bought) return;
    if (this.progress.gold < b.merchantOffer.price) {
      this.showToast(`ゴールドが不足しています（必要: ${b.merchantOffer.price}G）`);
      return;
    }
    this.progress.gold -= b.merchantOffer.price;
    this.progress.inventory.push(b.merchantOffer.card);
    b.merchantOffer.bought = true;
    const name = CARD_TEMPLATES[b.merchantOffer.card.templateId]?.name ?? 'カード';
    b.eventResolvedText = `行商人から「${name}」を購入し、所持カードに追加しました！`;
    b.eventFoundTreasure = null;
    gameAudio.playSfx('coin');
    void savePlayerProgress(this.progress);
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  public chooseEventMerchantTreasureBuy(): void {
    const b = this.battle;
    if (!b || b.phase !== 'event' || !b.merchantTreasureOffer || b.merchantTreasureOffer.bought) return;
    const offer = b.merchantTreasureOffer;
    if (this.progress.gold < offer.price) {
      this.showToast(`ゴールドが不足しています（必要: ${offer.price}G）`);
      return;
    }
    const tpl = TREASURE_TEMPLATES[offer.treasureId];
    if (!tpl) return;
    const blessingBonuses = this.getEndlessBlessingBonuses();
    this.progress.gold -= offer.price;
    offer.bought = true;
    const found = this.grantTreasure(tpl.id);
    if (tpl.id === 'stardust_gem') {
      b.playerMaxHp = this.getMaxHp() + blessingBonuses.bonusMaxHp;
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 5);
    }
    if (tpl.id === 'celestial_star_vessel') {
      b.maxStarlight = BASE_MAX_STARLIGHT + this.getPassiveBonuses().bonusMaxStarlight;
    }
    b.eventFoundTreasure = found;
    b.eventResolvedText = tpl.abyssExclusive
      ? `行商人から深淵限定レリック「${tpl.name}」を手に入れた！`
      : tpl.starlightRelic
        ? `行商人から星力レリック「${tpl.name}」を手に入れた！`
        : `行商人の掘り出し物「${tpl.name}」を手に入れた！`;
    gameAudio.playSfx('upgrade');
    void savePlayerProgress(this.progress);
    this.persistActiveRunCheckpoint();
    this.notify();
  }

  public continueToNextWave(): void {
    const b = this.battle;
    if (!b) return;
    gameAudio.playSfx('click');
    if (b.isEndless) {
      this.startEndlessFloor(
        b.endlessFloor + 1,
        b.playerHp,
        b.freeCostCardUid,
        b.endlessNewRecord,
        b.endlessRunGold,
        b.endlessRunDefeated,
        false,
        b.endlessBlessings,
        b.endlessRevivesRemaining,
      );
      return;
    }
    this.startWave(b.stageId, b.waveIndex + 1, b.playerHp, b.freeCostCardUid);
  }

  private isBattleSuspendable(b: BattleState | null): b is BattleState {
    if (!b) return false;
    if (b.phase === 'defeat') return false;
    if (!b.isEndless && (b.phase === 'victory' || b.phase === 'boss_defeat') && b.waveIndex >= b.totalWaves - 1) {
      return false;
    }
    return true;
  }

  private buildCurrentSuspendedRunSnapshot(): SuspendedRunSave | null {
    if (this.screen === 'battle' && this.isBattleSuspendable(this.battle)) {
      return {
        schemaVersion: 1,
        savedAt: Date.now(),
        battle: sanitizeBattleForSuspend(this.battle),
        activeStageWaves: [...this.activeStageWaves],
        activeEndlessEncounter: this.activeEndlessEncounter
          ? { ...this.activeEndlessEncounter }
          : null,
        lastEndlessSpriteKey: this.lastEndlessSpriteKey,
      };
    }
    return this.suspendedRun;
  }

  private persistActiveRunCheckpoint(): void {
    if (this.screen !== 'battle' || !this.isBattleSuspendable(this.battle)) return;
    const snapshot = this.buildCurrentSuspendedRunSnapshot();
    if (!snapshot) return;
    this.suspendedRun = snapshot;
    void saveSuspendedRun(snapshot);
  }

  private clearActiveSuspendedRun(): void {
    if (this.suspendedRun) {
      this.suspendedRun = null;
    }
    void clearSuspendedRun();
  }

  public getSuspendedRunSummary(): string | null {
    const run = this.suspendedRun;
    if (!run) return null;
    const b = run.battle;
    const phaseLabel =
      b.phase === 'event'
        ? '探索イベント中'
        : b.phase === 'blessing'
          ? '深淵の祝福選択中'
          : b.phase === 'victory'
            ? '勝利報酬確認中'
            : `ターン${b.turn}・戦闘中`;
    if (b.isEndless) {
      return `無限の深淵 第${b.endlessFloor}階層（${phaseLabel} / HP ${b.playerHp}/${b.playerMaxHp}）`;
    }
    const stage = STAGES.find((s) => s.id === b.stageId);
    const stageLabel = stage ? `ステージ${stage.id}` : `ステージ${b.stageId}`;
    return `${stageLabel} 第${b.waveIndex + 1}/${b.totalWaves}戦（${phaseLabel} / HP ${b.playerHp}/${b.playerMaxHp}）`;
  }

  public suspendToHub(): void {
    const canSuspend = this.isBattleSuspendable(this.battle);
    if (canSuspend) {
      this.persistActiveRunCheckpoint();
    } else {
      this.clearActiveSuspendedRun();
    }
    gameAudio.playSfx('click');
    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.scene?.clearBossIntroVfx();
    gameAudio.stopBossBgm(true);
    this.activeEndlessEncounter = null;
    this.battle = null;
    this.screen = 'hub';
    if (canSuspend) {
      this.showToast('💾 探索を中断セーブしました！拠点からいつでも続きを再開できます。');
    } else {
      this.notify();
    }
  }

  public resumeSuspendedRun(): void {
    const run = this.suspendedRun;
    if (!run) {
      this.showToast('再開できる中断セーブデータがありません');
      return;
    }
    const restoredBattle = sanitizeBattleForSuspend(run.battle);
    void gameAudio.initAndUnlock();
    gameAudio.playSfx('click');
    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.scene?.clearBossIntroVfx();

    this.activeStageWaves = [...run.activeStageWaves];
    this.activeEndlessEncounter = run.activeEndlessEncounter
      ? { ...run.activeEndlessEncounter }
      : null;
    this.lastEndlessSpriteKey = run.lastEndlessSpriteKey;
    this.battle = restoredBattle;
    this.screen = 'battle';

    // Restore appropriate BGM for the resumed battle phase
    const isBoss = Boolean(restoredBattle.enemy.template.isBoss);
    const isElite = Boolean(restoredBattle.enemy.template.isElite);
    if (restoredBattle.phase === 'player_turn') {
      if (isBoss) {
        const isMajor = restoredBattle.isEndless
          ? restoredBattle.endlessFloor % 10 === 0
          : isChapterBossStage(restoredBattle.stageId);
        if (isMajor) {
          gameAudio.startClimaxBgm('chapter_boss');
        } else {
          gameAudio.startBossBgm();
        }
        if (restoredBattle.enemy.phase2Triggered) {
          gameAudio.setBossPhase2(true);
        }
      } else if (isElite) {
        gameAudio.startClimaxBgm('elite');
      } else {
        gameAudio.stopBossBgm(true);
      }
    } else {
      gameAudio.stopBossBgm(true);
    }

    this.showToast('▶ 中断していた探索を続きから再開しました！');
  }

  public discardSuspendedRun(): void {
    if (!this.suspendedRun) return;
    gameAudio.playSfx('click');
    this.clearActiveSuspendedRun();
    this.showToast('🗑 中断セーブデータを破棄しました');
  }

  public returnToHub(): void {
    const canSuspend = this.isBattleSuspendable(this.battle);
    if (canSuspend) {
      this.persistActiveRunCheckpoint();
    } else {
      this.clearActiveSuspendedRun();
    }
    gameAudio.playSfx('click');
    this.clearBossBanner();
    this.clearEndlessTransition();
    this.clearBossDefeatTimers();
    this.clearBlessingAdvanceTimer();
    this.scene?.clearBossDefeatVfx();
    this.scene?.clearBossIntroVfx();
    gameAudio.stopBossBgm(true);
    this.activeEndlessEncounter = null;
    this.battle = null;
    this.screen = 'hub';
    if (canSuspend) {
      this.showToast('💾 探索を中断セーブして拠点へ戻りました（いつでも再開できます）');
    } else {
      this.notify();
    }
  }

  public toggleMute(): void {
    gameAudio.toggleMute();
    this.notify();
  }

  private syncWindowHandle(): void {
    const mappedScreen: 'title' | 'playing' | 'gameover' =
      this.screen === 'title'
        ? 'title'
        : this.battle?.phase === 'defeat'
          ? 'gameover'
          : 'playing';

    const activeDeck = this.getActiveDeck();
    const savedDeckCount = this.progress.decks.filter((d) => d.cardUids.length === DECK_SIZE).length;
    const currentMaxStarlight =
      BASE_MAX_STARLIGHT + this.getPassiveBonuses().bonusMaxStarlight;

    window.game = {
      state: {
        screen: mappedScreen,
        internalScreen: this.screen,
        hubTab: this.hubTab,
        sortMode: this.sortMode,
        themeFilter: this.themeFilter,
        deckVisibleCount: this.getSortedFilteredInventory().length,
        forgeDeckOnly: this.forgeDeckOnly,
        forgeFilterMode: this.forgeFilterMode,
        forgeThemeFilter: this.forgeThemeFilter,
        forgeVisibleCount: this.getSortedFilteredForgeInventory().length,
        score: this.progress.totalVictories * 100 + this.progress.gold,
        lives: this.battle ? this.battle.playerHp : this.getMaxHp(),
        gold: this.progress.gold,
        deckCount: this.progress.deckUids.length,
        activeDeckIndex: this.progress.activeDeckIndex,
        activeDeckName: activeDeck.name,
        savedDeckCount,
        inventoryCount: this.progress.inventory.length,
        favoriteCount: this.progress.inventory.filter((c) => Boolean(c.favorite)).length,
        sellMode: this.sellMode,
        selectedSellCount: this.selectedSellUids.size,
        discoveredTreasureTypes: getDiscoveredTreasureTypeCount(
          this.progress.treasures,
          this.progress.starlitGems,
        ),
        totalTreasureTypes: TREASURE_LIST.length,
        discoveredAbyssRelics: getDiscoveredAbyssRelicCount(this.progress.treasures),
        totalAbyssRelics: ABYSS_RELIC_LIST.length,
        discoveredStarlightRelics: getDiscoveredStarlightRelicCount(this.progress.treasures),
        totalStarlightRelics: STARLIGHT_RELIC_LIST.length,
        hasSuspendedRun: Boolean(this.suspendedRun),
        suspendedRunSummary: this.getSuspendedRunSummary(),
        isEndless: Boolean(this.battle?.isEndless),
        endlessFloor: this.battle?.endlessFloor ?? 0,
        endlessBestFloor: this.progress.endlessBestFloor,
        endlessDepthZone: this.battle?.isEndless
          ? getEndlessDepthTheme(this.battle.endlessFloor).zoneName
          : null,
        endlessDepthLevel: this.battle?.isEndless
          ? getEndlessDepthTheme(this.battle.endlessFloor).depthLevel
          : 0,
        endlessTransitionActive: Boolean(this.battle?.endlessTransition),
        endlessBlessings: this.battle?.isEndless ? { ...this.battle.endlessBlessings } : {},
        endlessBlessingCount: this.battle?.isEndless
          ? getTotalBlessingStacks(this.battle.endlessBlessings)
          : 0,
        endlessBlessingChoicesCount: this.battle?.endlessBlessingChoices.length ?? 0,
        player: {
          hp: this.battle ? this.battle.playerHp : this.getMaxHp(),
          maxHp: this.battle ? this.battle.playerMaxHp : this.getMaxHp(),
          energy: this.battle ? this.battle.energy : BASE_MAX_ENERGY,
          maxEnergy: this.battle ? this.battle.maxEnergy : BASE_MAX_ENERGY,
          starlight: this.battle ? this.battle.starlight : 0,
          maxStarlight: this.battle ? this.battle.maxStarlight : currentMaxStarlight,
          block: this.battle ? this.battle.playerBlock : 0,
          strength: this.battle ? this.battle.playerStrength : 0,
          reflect: this.battle ? this.battle.playerReflect : 0,
          weakTurns: this.battle ? this.battle.playerWeakTurns : 0,
          vulnerableTurns: this.battle ? this.battle.playerVulnerableTurns : 0,
          retainBlockTurns: this.battle ? this.battle.retainBlockTurns : 0,
          retainBlockPermanent: this.battle ? this.battle.retainBlockPermanent : false,
        },
        battlePhase: this.battle?.phase ?? null,
        turn: this.battle?.turn ?? 0,
        enemyHp: this.battle?.enemy.hp ?? 0,
        enemyIsBoss: Boolean(this.battle?.enemy.template.isBoss),
        enemyIsElite: Boolean(this.battle?.enemy.template.isElite),
        enemyIntentType: this.battle?.enemy.currentIntent.type ?? null,
        enemyIntentLabel: this.battle?.enemy.currentIntent.label ?? null,
        enemyThorns: this.battle?.enemy.thorns ?? 0,
        enemyIsCharged: Boolean(this.battle?.enemy.isCharged),
        bossPhase2: Boolean(this.battle?.enemy.phase2Triggered),
        bossIntroCutinActive: Boolean(this.battle?.bossIntroCutin),
        bossPhase2CutinActive: Boolean(this.battle?.bossPhase2Cutin),
        starlightBurstCutinActive: Boolean(this.battle?.starlightBurstCutin),
        isBossVictory: Boolean(this.battle?.isBossVictory),
        bgmMode: gameAudio.getBgmMode(),
        bossPlaybackRate: gameAudio.getBossPlaybackRate(),
        pendingDiscardRequired: this.battle?.pendingDiscard?.requiredCount ?? 0,
        pendingDiscardSelected: this.battle?.pendingDiscard?.selectedIndices.length ?? 0,
        hpSpentCount: this.battle?.hpSpentCount ?? 0,
        discardedCountThisBattle: this.battle?.discardedCountThisBattle ?? 0,
        cardsPlayedThisTurn: this.battle?.cardsPlayedThisTurn ?? 0,
        phantomMirrorStacks: this.battle?.phantomMirrorStacks ?? 0,
        handCount: this.battle?.hand.length ?? 0,
        maxHandSize: MAX_HAND_SIZE,
        drawPileCount: this.battle?.drawPile.length ?? 0,
        discardPileCount: this.battle?.discardPile.length ?? 0,
      },
      sim: (seconds: number) => {
        if (this.paused || !this.scene) return;
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.scene.update(0, 16.67);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startHub: () => {
        void this.enterHubFromTitle();
      },
      selectDeck: (index: number) => {
        this.selectDeck(index);
      },
      startStage: (stageId: number, waveIndex?: number) => {
        this.startStage(stageId, waveIndex);
      },
      startEndless: (startFloor?: number) => {
        this.startEndless(startFloor);
      },
      suspendToHub: () => {
        this.suspendToHub();
      },
      resumeSuspendedRun: () => {
        this.resumeSuspendedRun();
      },
      discardSuspendedRun: () => {
        this.discardSuspendedRun();
      },
      playCardByIndex: (index: number) => {
        this.playCard(index);
      },
      endTurn: () => {
        this.endTurn();
      },
      chooseEndlessBlessing: (index: number) => {
        this.chooseEndlessBlessing(index);
      },
      openEndlessBlessingTest: () => {
        if (this.battle?.isEndless) {
          this.openEndlessBlessingEvent();
        }
      },
      grantTreasureForTest: (treasureId: string) => {
        if (TREASURE_TEMPLATES[treasureId]) {
          this.grantTreasure(treasureId);
          void savePlayerProgress(this.progress);
          this.notify();
        }
      },
      skipBossDefeat: () => {
        this.skipBossDefeatSequence();
      },
      dismissBossIntroCutin: () => {
        this.dismissBossIntroCutin();
      },
      dismissPhase2Cutin: () => {
        this.dismissBossPhase2Cutin();
      },
      dismissStarlightBurstCutin: () => {
        this.dismissStarlightBurstCutin();
      },
      triggerStarlightBurstTest: (consumed = 6, cardName = '超新星ロマン砲') => {
        if (!this.battle) return;
        const tplId =
          cardName === '銀河崩壊砲'
            ? 'galaxy_obliteration'
            : cardName === '星雨の連撃'
              ? 'meteor_shower_star'
              : 'supernova_cannon';
        const hits = tplId === 'meteor_shower_star' ? 4 : 1;
        const dmg = 46 + consumed * 36;
        gameAudio.playStarlightBurst(consumed, {
          isHeavy: true,
          hits,
          maxStarlight: this.battle.maxStarlight,
        });
        this.scene?.playStarlightBurst(`✨ 星力砲 -${dmg}!`, consumed);
        this.showStarlightBurstCutin(
          this.buildStarlightBurstCutin(
            cardName,
            tplId,
            consumed,
            this.battle.maxStarlight,
            dmg,
            hits,
          ),
        );
        this.notify();
      },
    };
  }
}
