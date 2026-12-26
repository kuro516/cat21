import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CARD_TEMPLATES, createStarterInventory, makeCardUid } from './data/cards';
import { STAGES } from './data/stages';
import { TREASURE_TEMPLATES } from './data/treasures';
import type {
  BattleState,
  CardInstance,
  DeckSlot,
  PlayerProgress,
  SuspendedRunSave,
  TreasureRecord,
} from './types';

const SAVE_KEY = 'abyss_card_smith_save_v1';
const SAVE_RUN_KEY = 'abyss_card_smith_run_v1';
const REQUIRED_DECK_SIZE = 25;
export const DECK_SLOT_COUNT = 4;
export const MAX_DECK_NAME_LENGTH = 16;

export function getDefaultDeckName(index: number): string {
  return `デッキ${index + 1}`;
}

export function sanitizeDeckName(rawName: unknown, index: number): string {
  if (typeof rawName !== 'string') return getDefaultDeckName(index);
  const trimmed = rawName.trim().slice(0, MAX_DECK_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : getDefaultDeckName(index);
}

function createDefaultDecks(slot1Uids: string[]): DeckSlot[] {
  const decks: DeckSlot[] = [];
  for (let i = 0; i < DECK_SLOT_COUNT; i++) {
    decks.push({
      id: `deck_${i + 1}`,
      name: getDefaultDeckName(i),
      cardUids: i === 0 ? [...slot1Uids] : [],
    });
  }
  return decks;
}

function sanitizeDeckUids(rawUids: unknown, invSet: Set<string>): string[] {
  if (!Array.isArray(rawUids)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const id of rawUids) {
    if (typeof id === 'string' && invSet.has(id) && !seen.has(id)) {
      seen.add(id);
      valid.push(id);
    }
  }
  return valid;
}

export function createDefaultProgress(): PlayerProgress {
  const { inventory, deckUids } = createStarterInventory();
  const decks = createDefaultDecks(deckUids);
  return {
    schemaVersion: 4,
    gold: 60,
    starlitGems: 0,
    baseMaxHp: 60,
    unlockedStage: 1,
    clearedStages: [],
    inventory,
    deckUids: [...decks[0].cardUids],
    decks,
    activeDeckIndex: 0,
    totalVictories: 0,
    endlessBestFloor: 0,
    treasures: {},
  };
}

export async function loadPlayerProgress(): Promise<PlayerProgress> {
  const defaults = createDefaultProgress();
  try {
    const raw = await loadState<Partial<PlayerProgress> | null>(SAVE_KEY, null);
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    const validInventory: CardInstance[] = Array.isArray(raw.inventory)
      ? raw.inventory
          .filter(
            (c): c is CardInstance =>
              Boolean(c) &&
              typeof c.uid === 'string' &&
              typeof c.templateId === 'string' &&
              Boolean(CARD_TEMPLATES[c.templateId]) &&
              (c.rarity === 'common' || c.rarity === 'rare' || c.rarity === 'epic') &&
              Number.isFinite(c.level),
          )
          .map((c) => ({
            ...c,
            affix:
              c.affix && (c.affix.bonusEnergy ?? 0) > 1
                ? { ...c.affix, bonusEnergy: 1, label: 'エナジー+1' }
                : c.affix,
            favorite: c.favorite ? true : undefined,
          }))
      : [];

    if (validInventory.length === 0) {
      return defaults;
    }

    // Ensure players migrating from older saves always have at least 25 cards in inventory
    const fillerTemplates = ['strike', 'defend'];
    let fillerIdx = 0;
    while (validInventory.length < REQUIRED_DECK_SIZE) {
      validInventory.push({
        uid: makeCardUid(),
        templateId: fillerTemplates[fillerIdx % fillerTemplates.length],
        rarity: 'common',
        level: 0,
      });
      fillerIdx += 1;
    }

    const invSet = new Set(validInventory.map((c) => c.uid));
    const isLegacyV1 = (raw.schemaVersion ?? 1) < 2;

    // Build / migrate multi-deck slots
    let decks: DeckSlot[];
    let activeDeckIndex = 0;

    if (Array.isArray(raw.decks) && raw.decks.length > 0) {
      decks = [];
      for (let i = 0; i < DECK_SLOT_COUNT; i++) {
        const rawSlot = raw.decks[i];
        const cardUids =
          rawSlot && typeof rawSlot === 'object'
            ? sanitizeDeckUids((rawSlot as Partial<DeckSlot>).cardUids, invSet)
            : [];
        const name =
          rawSlot && typeof rawSlot === 'object'
            ? sanitizeDeckName((rawSlot as Partial<DeckSlot>).name, i)
            : getDefaultDeckName(i);
        decks.push({
          id: `deck_${i + 1}`,
          name,
          cardUids,
        });
      }

      if (
        Number.isFinite(raw.activeDeckIndex) &&
        (raw.activeDeckIndex as number) >= 0 &&
        (raw.activeDeckIndex as number) < DECK_SLOT_COUNT
      ) {
        activeDeckIndex = Math.floor(raw.activeDeckIndex as number);
      }

      // If every single deck is empty (e.g. corrupted slot list), recover from legacy deckUids or inventory
      const allEmpty = decks.every((d) => d.cardUids.length === 0);
      if (allEmpty) {
        const recovered = sanitizeDeckUids(raw.deckUids, invSet);
        if (recovered.length > 0) {
          decks[0].cardUids = recovered;
        } else {
          decks[0].cardUids = validInventory.slice(0, REQUIRED_DECK_SIZE).map((c) => c.uid);
        }
        activeDeckIndex = 0;
      }
    } else {
      // Legacy save (v1 / v2): migrate existing deckUids cleanly into Slot 1 ("デッキ1")
      const validDeck = sanitizeDeckUids(raw.deckUids, invSet);
      const finalSlot1 = [...validDeck];
      if (finalSlot1.length === 0 || (isLegacyV1 && finalSlot1.length < REQUIRED_DECK_SIZE)) {
        const deckSet = new Set(finalSlot1);
        for (const card of validInventory) {
          if (finalSlot1.length >= REQUIRED_DECK_SIZE) break;
          if (!deckSet.has(card.uid)) {
            deckSet.add(card.uid);
            finalSlot1.push(card.uid);
          }
        }
      }
      decks = createDefaultDecks(finalSlot1);
      activeDeckIndex = 0;
    }

    const activeDeckUids = [...decks[activeDeckIndex].cardUids];

    const isLegacy4StageChapters = (raw.schemaVersion ?? 1) < 4;
    const mapLegacyStageId = (oldId: number, isCleared: boolean): number => {
      const clamped = Math.max(1, Math.min(24, Math.floor(oldId)));
      const chapterIdx = Math.floor((clamped - 1) / 4);
      const posInChapter = (clamped - 1) % 4;
      if (posInChapter < 3) {
        return chapterIdx * 5 + posInChapter + 1;
      }
      // Old 4th stage was the Chapter Boss: cleared maps to new 5th stage (boss),
      // while unlocked maps to new 4th stage right before the boss.
      return chapterIdx * 5 + (isCleared ? 5 : 4);
    };

    const rawClearedStages = Array.isArray(raw.clearedStages)
      ? raw.clearedStages.filter((n): n is number => Number.isFinite(n) && n >= 1)
      : [];
    const clearedStages = Array.from(
      new Set(
        rawClearedStages
          .map((n) => (isLegacy4StageChapters ? mapLegacyStageId(n, true) : Math.floor(n)))
          .filter((n) => n >= 1 && n <= STAGES.length),
      ),
    ).sort((a, b) => a - b);
    const maxCleared = clearedStages.length > 0 ? Math.max(...clearedStages) : 0;
    const rawSavedUnlocked =
      Number.isFinite(raw.unlockedStage) && (raw.unlockedStage as number) >= 1
        ? Math.floor(raw.unlockedStage as number)
        : 1;
    const savedUnlocked = isLegacy4StageChapters
      ? mapLegacyStageId(rawSavedUnlocked, false)
      : rawSavedUnlocked;
    const unlockedStage = Math.min(STAGES.length, Math.max(savedUnlocked, maxCleared + 1));

    const legacyStarlitGems =
      Number.isFinite(raw.starlitGems) && (raw.starlitGems as number) >= 0
        ? Math.floor(raw.starlitGems as number)
        : 0;

    const validTreasures: Record<string, TreasureRecord> = {};
    if (raw.treasures && typeof raw.treasures === 'object') {
      for (const [id, rec] of Object.entries(raw.treasures)) {
        if (!TREASURE_TEMPLATES[id] || !rec || typeof rec !== 'object') continue;
        const owned = Number.isFinite(rec.owned) && rec.owned >= 0 ? Math.floor(rec.owned) : 0;
        const discovered =
          Number.isFinite(rec.discovered) && rec.discovered >= 0 ? Math.floor(rec.discovered) : owned;
        if (owned > 0 || discovered > 0) {
          validTreasures[id] = {
            owned,
            discovered: Math.max(discovered, owned),
          };
        }
      }
    }

    // Keep legacy starlitGems and treasures.stardust_gem synchronized
    const syncedStardustOwned = Math.max(legacyStarlitGems, validTreasures.stardust_gem?.owned ?? 0);
    const syncedStardustDiscovered = Math.max(
      syncedStardustOwned,
      validTreasures.stardust_gem?.discovered ?? 0,
    );
    if (syncedStardustOwned > 0 || syncedStardustDiscovered > 0) {
      validTreasures.stardust_gem = {
        owned: syncedStardustOwned,
        discovered: syncedStardustDiscovered,
      };
    }

    return {
      schemaVersion: 4,
      gold: Number.isFinite(raw.gold) && (raw.gold as number) >= 0 ? Math.floor(raw.gold as number) : defaults.gold,
      starlitGems: syncedStardustOwned,
      baseMaxHp:
        Number.isFinite(raw.baseMaxHp) && (raw.baseMaxHp as number) >= 40
          ? Math.floor(raw.baseMaxHp as number)
          : defaults.baseMaxHp,
      unlockedStage,
      clearedStages,
      inventory: validInventory,
      deckUids: activeDeckUids,
      decks,
      activeDeckIndex,
      totalVictories:
        Number.isFinite(raw.totalVictories) && (raw.totalVictories as number) >= 0
          ? Math.floor(raw.totalVictories as number)
          : 0,
      endlessBestFloor:
        Number.isFinite(raw.endlessBestFloor) && (raw.endlessBestFloor as number) >= 0
          ? Math.floor(raw.endlessBestFloor as number)
          : 0,
      treasures: validTreasures,
    };
  } catch {
    return defaults;
  }
}

export async function savePlayerProgress(progress: PlayerProgress): Promise<void> {
  try {
    await saveState(SAVE_KEY, progress);
  } catch {
    // Ignore transient storage errors
  }
}

function sanitizeCardList(rawList: unknown): CardInstance[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.filter(
    (c): c is CardInstance =>
      Boolean(c) &&
      typeof c === 'object' &&
      typeof (c as CardInstance).uid === 'string' &&
      typeof (c as CardInstance).templateId === 'string' &&
      Boolean(CARD_TEMPLATES[(c as CardInstance).templateId]) &&
      ((c as CardInstance).rarity === 'common' ||
        (c as CardInstance).rarity === 'rare' ||
        (c as CardInstance).rarity === 'epic') &&
      Number.isFinite((c as CardInstance).level),
  );
}

export function sanitizeBattleForSuspend(battle: BattleState): BattleState {
  const safePhase: BattleState['phase'] =
    battle.phase === 'boss_defeat'
      ? 'victory'
      : battle.phase === 'enemy_turn'
        ? 'player_turn'
        : battle.phase;
  return {
    ...battle,
    phase: safePhase,
    busy: false,
    pendingDiscard: null,
    bossBanner: null,
    bossIntroCutin: null,
    bossPhase2Cutin: null,
    starlightBurstCutin: null,
    endlessTransition: null,
    endlessBlessingSelectedId: null,
  };
}

export async function loadSuspendedRun(): Promise<SuspendedRunSave | null> {
  try {
    const raw = await loadState<Partial<SuspendedRunSave> | null>(SAVE_RUN_KEY, null);
    if (!raw || typeof raw !== 'object' || !raw.battle || typeof raw.battle !== 'object') {
      return null;
    }

    const b = raw.battle as Partial<BattleState>;
    const isEndless = Boolean(b.isEndless);
    const stageId = Number.isFinite(b.stageId) ? Math.floor(b.stageId as number) : 0;
    const endlessFloor = Number.isFinite(b.endlessFloor) ? Math.floor(b.endlessFloor as number) : 0;

    if (isEndless) {
      if (endlessFloor < 1) return null;
    } else {
      if (!STAGES.some((s) => s.id === stageId)) return null;
    }

    if (
      !b.enemy ||
      typeof b.enemy !== 'object' ||
      !b.enemy.template ||
      typeof b.enemy.template !== 'object' ||
      !Array.isArray(b.enemy.template.intents) ||
      b.enemy.template.intents.length === 0 ||
      !b.enemy.currentIntent ||
      typeof b.enemy.currentIntent !== 'object'
    ) {
      return null;
    }

    // Do not restore finished runs (defeat or cleared final wave of a normal stage)
    if (b.phase === 'defeat') return null;
    const totalWaves = Number.isFinite(b.totalWaves) ? Math.floor(b.totalWaves as number) : 0;
    const waveIndex = Number.isFinite(b.waveIndex) ? Math.floor(b.waveIndex as number) : 0;
    if (!isEndless && (b.phase === 'victory' || b.phase === 'boss_defeat') && totalWaves > 0 && waveIndex >= totalWaves - 1) {
      return null;
    }

    const validPhases = new Set<BattleState['phase']>([
      'player_turn',
      'enemy_turn',
      'boss_defeat',
      'victory',
      'event',
      'blessing',
    ]);
    const rawPhase = b.phase && validPhases.has(b.phase) ? b.phase : 'player_turn';

    const playerMaxHp = Number.isFinite(b.playerMaxHp) && (b.playerMaxHp as number) > 0 ? Math.floor(b.playerMaxHp as number) : 60;
    const playerHp = Number.isFinite(b.playerHp) ? Math.max(1, Math.min(playerMaxHp, Math.floor(b.playerHp as number))) : playerMaxHp;
    const enemyMaxHp = Number.isFinite(b.enemy.maxHp) && b.enemy.maxHp > 0 ? Math.floor(b.enemy.maxHp) : b.enemy.template.maxHp;
    const enemyHp = Number.isFinite(b.enemy.hp) ? Math.max(0, Math.min(enemyMaxHp, Math.floor(b.enemy.hp))) : enemyMaxHp;

    const sanitizedBattle = sanitizeBattleForSuspend({
      ...(b as BattleState),
      stageId,
      isEndless,
      endlessFloor,
      waveIndex: Math.max(0, waveIndex),
      totalWaves: Math.max(0, totalWaves),
      turn: Number.isFinite(b.turn) && (b.turn as number) >= 1 ? Math.floor(b.turn as number) : 1,
      playerHp,
      playerMaxHp,
      playerBlock: Number.isFinite(b.playerBlock) ? Math.max(0, Math.floor(b.playerBlock as number)) : 0,
      playerStrength: Number.isFinite(b.playerStrength) ? Math.floor(b.playerStrength as number) : 0,
      playerReflect: Number.isFinite(b.playerReflect) ? Math.max(0, Math.floor(b.playerReflect as number)) : 0,
      playerWeakTurns: Number.isFinite(b.playerWeakTurns) ? Math.max(0, Math.floor(b.playerWeakTurns as number)) : 0,
      playerVulnerableTurns: Number.isFinite(b.playerVulnerableTurns) ? Math.max(0, Math.floor(b.playerVulnerableTurns as number)) : 0,
      retainBlockTurns: Number.isFinite(b.retainBlockTurns) ? Math.max(0, Math.floor(b.retainBlockTurns as number)) : 0,
      retainBlockPermanent: Boolean(b.retainBlockPermanent),
      energy: Number.isFinite(b.energy) ? Math.max(0, Math.floor(b.energy as number)) : 3,
      maxEnergy: Number.isFinite(b.maxEnergy) && (b.maxEnergy as number) >= 1 ? Math.floor(b.maxEnergy as number) : 3,
      starlight: Number.isFinite(b.starlight) ? Math.max(0, Math.floor(b.starlight as number)) : 0,
      maxStarlight: Number.isFinite(b.maxStarlight) && (b.maxStarlight as number) >= 1 ? Math.floor(b.maxStarlight as number) : 10,
      drawPile: sanitizeCardList(b.drawPile),
      hand: sanitizeCardList(b.hand),
      discardPile: sanitizeCardList(b.discardPile),
      lastLootCards: sanitizeCardList(b.lastLootCards),
      endlessBlessings: b.endlessBlessings && typeof b.endlessBlessings === 'object' ? { ...b.endlessBlessings } : {},
      endlessBlessingChoices: Array.isArray(b.endlessBlessingChoices)
        ? b.endlessBlessingChoices.filter((id): id is string => typeof id === 'string')
        : [],
      endlessRevivesRemaining: Number.isFinite(b.endlessRevivesRemaining)
        ? Math.max(0, Math.floor(b.endlessRevivesRemaining as number))
        : 0,
      enemy: {
        ...b.enemy,
        hp: enemyHp,
        maxHp: enemyMaxHp,
        block: Number.isFinite(b.enemy.block) ? Math.max(0, Math.floor(b.enemy.block)) : 0,
        strength: Number.isFinite(b.enemy.strength) ? Math.floor(b.enemy.strength) : 0,
        thorns: Number.isFinite(b.enemy.thorns) ? Math.max(0, Math.floor(b.enemy.thorns)) : 0,
        thornsTurns: Number.isFinite(b.enemy.thornsTurns) ? Math.max(0, Math.floor(b.enemy.thornsTurns)) : 0,
        isCharged: Boolean(b.enemy.isCharged),
        phase2Triggered: Boolean(b.enemy.phase2Triggered),
        intentIndex: Number.isFinite(b.enemy.intentIndex) ? Math.max(0, Math.floor(b.enemy.intentIndex)) : 0,
      },
      phase: rawPhase,
    });

    const activeStageWaves = Array.isArray(raw.activeStageWaves)
      ? raw.activeStageWaves.filter(
          (w) => Boolean(w) && typeof w === 'object' && Array.isArray(w.intents) && w.intents.length > 0,
        )
      : [];

    return {
      schemaVersion: 1,
      savedAt: Number.isFinite(raw.savedAt) ? (raw.savedAt as number) : Date.now(),
      battle: sanitizedBattle,
      activeStageWaves,
      activeEndlessEncounter:
        raw.activeEndlessEncounter && typeof raw.activeEndlessEncounter === 'object'
          ? raw.activeEndlessEncounter
          : null,
      lastEndlessSpriteKey:
        typeof raw.lastEndlessSpriteKey === 'string' ? raw.lastEndlessSpriteKey : null,
    };
  } catch {
    return null;
  }
}

export async function saveSuspendedRun(run: SuspendedRunSave): Promise<void> {
  try {
    await saveState(SAVE_RUN_KEY, run);
  } catch {
    // Ignore transient storage errors
  }
}

export async function clearSuspendedRun(): Promise<void> {
  try {
    await deleteState(SAVE_RUN_KEY);
  } catch {
    // Ignore transient storage errors
  }
}

export function setupAutoSave(
  getProgress: () => PlayerProgress,
  getSuspendedRun?: () => SuspendedRunSave | null,
): () => void {
  return registerAutoSave(
    () => {
      const payload: Record<string, unknown> = {
        [SAVE_KEY]: getProgress(),
      };
      const run = getSuspendedRun?.();
      if (run) {
        payload[SAVE_RUN_KEY] = run;
      }
      return payload;
    },
    { intervalMs: 10000 },
  );
}
