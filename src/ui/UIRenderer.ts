import { gameAudio } from '../audio';
import {
  CARD_TEMPLATES,
  CARD_THEME_ORDER,
  formatCardDescription,
  getCardTheme,
  getCardThemeChapterMeta,
  getCardThemeLabel,
  getCardTypeLabel,
  getEffectiveCardStats,
  getRarityLabel,
  getSalvageValue,
  getUpgradeCost,
} from '../data/cards';
import {
  ABYSS_BLESSINGS,
  ABYSS_BLESSING_LIST,
  formatBlessingEffectAtStack,
  getBlessingRarityLabel,
  getTotalBlessingStacks,
  shouldTriggerEndlessBlessing,
  type AbyssBlessingId,
} from '../data/blessings';
import { getEndlessDepthTheme, shouldTriggerEndlessEvent } from '../data/endless';
import { STAGE_CHAPTERS, STAGES } from '../data/stages';
import {
  ABYSS_RELIC_LIST,
  BASE_MAX_STARLIGHT,
  getDiscoveredAbyssRelicCount,
  getDiscoveredStarlightRelicCount,
  getDiscoveredTreasureTypeCount,
  getTreasureCategoryLabel,
  getTreasureDiscoveredCount,
  getTreasureOwnedCount,
  getTreasureRarityLabel,
  STARLIGHT_RELIC_LIST,
  TREASURE_LIST,
  TREASURE_TEMPLATES,
} from '../data/treasures';
import { DECK_SIZE, GameController, MAX_HAND_SIZE } from '../game/GameController';
import type {
  BattleEnemyState,
  CardInstance,
  CardRarity,
  CardTemplate,
  CardTheme,
  EnemyIntent,
  ForgeFilterMode,
  FoundTreasureInfo,
  SortMode,
  ThemeFilterMode,
  TreasureFilterMode,
} from '../types';

type CatalogThemeFilter = 'all' | CardTheme | 'special';
type CatalogTypeFilter = 'all' | 'attack' | 'skill' | 'curse';
type CatalogOwnershipFilter = 'all' | 'owned' | 'unowned';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSortModeLabel(mode: SortMode): string {
  switch (mode) {
    case 'rarity':
      return 'レア度順';
    case 'name':
      return '同じカード順';
    case 'cost':
      return 'コスト順';
    case 'type':
      return '種類順';
    case 'level':
      return '強化順';
  }
}

export class UIRenderer {
  private root: HTMLElement;
  private controller: GameController;
  private renamingDeck = false;
  private renameDraft = '';
  private copyMenuOpen = false;
  private cardCatalogOpen = false;
  private catalogThemeFilter: CatalogThemeFilter = 'all';
  private catalogTypeFilter: CatalogTypeFilter = 'all';
  private catalogOwnershipFilter: CatalogOwnershipFilter = 'all';
  private rewardRevealInstant = false;
  private blessingDrawerOpen = false;
  private confirmDiscardRun = false;
  private lastBattlePhase: string | null = null;

  constructor(root: HTMLElement, controller: GameController) {
    this.root = root;
    this.controller = controller;
    this.controller.subscribe(() => this.render());
    this.bindDelegatedEvents();
    this.render();
  }

  private bindDelegatedEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (this.controller.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.controller.enterHubFromTitle();
      } else if (this.controller.screen === 'hub' && this.cardCatalogOpen && e.key === 'Escape') {
        e.preventDefault();
        this.cardCatalogOpen = false;
        gameAudio.playSfx('click', 0.92);
        this.render();
      } else if (
        this.controller.screen === 'battle' &&
        this.controller.battle?.bossIntroCutin &&
        (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')
      ) {
        e.preventDefault();
        this.controller.dismissBossIntroCutin();
      } else if (
        this.controller.screen === 'battle' &&
        this.controller.battle?.bossPhase2Cutin &&
        (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')
      ) {
        e.preventDefault();
        this.controller.dismissBossPhase2Cutin();
      } else if (
        this.controller.screen === 'battle' &&
        this.controller.battle?.starlightBurstCutin &&
        (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')
      ) {
        e.preventDefault();
        this.controller.dismissStarlightBurstCutin();
      } else if (
        this.controller.screen === 'battle' &&
        this.controller.battle?.phase === 'boss_defeat' &&
        (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')
      ) {
        e.preventDefault();
        this.controller.skipBossDefeatSequence();
      }
    });

    this.root.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement | null;
      if (target && target.id === 'deck-rename-input') {
        this.renameDraft = target.value;
      }
    });

    this.root.addEventListener('keydown', (e) => {
      const target = e.target as HTMLInputElement | null;
      if (!target || target.id !== 'deck-rename-input') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        this.renamingDeck = false;
        this.controller.renameActiveDeck(target.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.renamingDeck = false;
        this.render();
      }
    });

    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      switch (action) {
        case 'start-game':
          void this.controller.enterHubFromTitle();
          break;
        case 'toggle-mute':
          this.controller.toggleMute();
          break;
        case 'tab-deck':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.setHubTab('deck');
          break;
        case 'tab-forge':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.setHubTab('forge');
          break;
        case 'tab-treasure':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.setHubTab('treasure');
          break;
        case 'tab-stage':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.setHubTab('stage');
          break;
        case 'open-card-catalog':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.cardCatalogOpen = true;
          gameAudio.playSfx('click', 1.08);
          this.render();
          break;
        case 'close-card-catalog':
          if (this.cardCatalogOpen) {
            this.cardCatalogOpen = false;
            gameAudio.playSfx('click', 0.92);
            this.render();
          }
          break;
        case 'close-card-catalog-backdrop':
          if (e.target === target && this.cardCatalogOpen) {
            this.cardCatalogOpen = false;
            gameAudio.playSfx('click', 0.92);
            this.render();
          }
          break;
        case 'catalog-theme-filter': {
          const mode = target.dataset.value as CatalogThemeFilter | undefined;
          if (mode && this.catalogThemeFilter !== mode) {
            this.catalogThemeFilter = mode;
            gameAudio.playSfx('click', 1.04);
            this.render();
          }
          break;
        }
        case 'catalog-type-filter': {
          const mode = target.dataset.value as CatalogTypeFilter | undefined;
          if (mode && this.catalogTypeFilter !== mode) {
            this.catalogTypeFilter = mode;
            gameAudio.playSfx('click', 1.04);
            this.render();
          }
          break;
        }
        case 'catalog-ownership-filter': {
          const mode = target.dataset.value as CatalogOwnershipFilter | undefined;
          if (mode && this.catalogOwnershipFilter !== mode) {
            this.catalogOwnershipFilter = mode;
            gameAudio.playSfx('click', 1.04);
            this.render();
          }
          break;
        }
        case 'select-deck': {
          const idx = Number(target.dataset.deckIndex);
          if (Number.isFinite(idx)) {
            this.renamingDeck = false;
            this.copyMenuOpen = false;
            this.controller.selectDeck(idx);
          }
          break;
        }
        case 'open-rename-deck': {
          this.copyMenuOpen = false;
          this.renamingDeck = true;
          this.renameDraft = this.controller.getActiveDeck().name;
          gameAudio.playSfx('click');
          this.render();
          const input = this.root.querySelector<HTMLInputElement>('#deck-rename-input');
          if (input) {
            input.focus();
            input.select();
          }
          break;
        }
        case 'save-rename-deck': {
          const input = this.root.querySelector<HTMLInputElement>('#deck-rename-input');
          const nextName = input ? input.value : this.renameDraft;
          this.renamingDeck = false;
          this.controller.renameActiveDeck(nextName);
          break;
        }
        case 'cancel-rename-deck':
          this.renamingDeck = false;
          gameAudio.playSfx('click');
          this.render();
          break;
        case 'toggle-copy-deck':
          this.renamingDeck = false;
          this.copyMenuOpen = !this.copyMenuOpen;
          gameAudio.playSfx('click');
          this.render();
          break;
        case 'copy-deck-to': {
          const targetIdx = Number(target.dataset.targetIndex);
          if (Number.isFinite(targetIdx)) {
            this.copyMenuOpen = false;
            this.controller.copyActiveDeckTo(targetIdx);
          }
          break;
        }
        case 'clear-active-deck':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.clearActiveDeck();
          break;
        case 'treasure-filter': {
          const mode = target.dataset.value as TreasureFilterMode;
          if (mode) this.controller.setTreasureFilter(mode);
          break;
        }
        case 'sell-curio': {
          const treasureId = target.dataset.treasureId;
          if (treasureId) this.controller.sellCurio(treasureId);
          break;
        }
        case 'cycle-sort':
          this.controller.cycleSortMode();
          break;
        case 'filter': {
          const mode = target.dataset.value as 'all' | 'attack' | 'skill' | 'deck' | 'favorite';
          if (mode) this.controller.setFilterMode(mode);
          break;
        }
        case 'theme-filter': {
          const mode = target.dataset.value as ThemeFilterMode;
          if (mode) this.controller.setThemeFilter(mode);
          break;
        }
        case 'toggle-forge-deck-only':
          this.controller.toggleForgeDeckOnly();
          break;
        case 'forge-filter': {
          const mode = target.dataset.value as ForgeFilterMode;
          if (mode) this.controller.setForgeFilterMode(mode);
          break;
        }
        case 'forge-theme-filter': {
          const mode = target.dataset.value as ThemeFilterMode;
          if (mode) this.controller.setForgeThemeFilter(mode);
          break;
        }
        case 'auto-salvage':
          this.controller.autoSalvageWeakCards();
          break;
        case 'toggle-sell-mode':
          this.renamingDeck = false;
          this.copyMenuOpen = false;
          this.controller.toggleSellMode();
          break;
        case 'exit-sell-mode':
          this.controller.exitSellMode();
          break;
        case 'confirm-selective-sell':
          this.controller.confirmSelectiveSell();
          break;
        case 'toggle-favorite': {
          const uid = target.dataset.uid;
          if (uid) this.controller.toggleCardFavorite(uid);
          break;
        }
        case 'toggle-sell-card': {
          const uid = target.dataset.uid;
          if (uid) this.controller.toggleCardSellSelection(uid);
          break;
        }
        case 'toggle-deck-card': {
          const uid = target.dataset.uid;
          if (uid) this.controller.toggleCardInDeck(uid);
          break;
        }
        case 'select-forge-card': {
          const uid = target.dataset.uid;
          if (uid) this.controller.selectForgeCard(uid);
          break;
        }
        case 'upgrade-card':
          this.controller.upgradeSelectedCard();
          break;
        case 'enter-stage': {
          const stageId = Number(target.dataset.stageId);
          if (Number.isFinite(stageId)) this.controller.startStage(stageId);
          break;
        }
        case 'enter-endless':
          this.rewardRevealInstant = false;
          this.blessingDrawerOpen = false;
          this.controller.startEndless(1);
          break;
        case 'play-card': {
          const idx = Number(target.dataset.handIndex);
          if (Number.isFinite(idx)) this.controller.playCard(idx);
          break;
        }
        case 'confirm-discard':
          this.controller.confirmDiscardSelection();
          break;
        case 'cancel-discard':
          this.controller.cancelDiscardSelection();
          break;
        case 'end-turn':
          this.controller.endTurn();
          break;
        case 'return-hub':
          this.rewardRevealInstant = false;
          this.blessingDrawerOpen = false;
          this.confirmDiscardRun = false;
          this.controller.returnToHub();
          break;
        case 'suspend-to-hub':
          this.rewardRevealInstant = false;
          this.blessingDrawerOpen = false;
          this.confirmDiscardRun = false;
          this.controller.suspendToHub();
          break;
        case 'resume-run':
          this.rewardRevealInstant = false;
          this.blessingDrawerOpen = false;
          this.confirmDiscardRun = false;
          this.controller.resumeSuspendedRun();
          break;
        case 'ask-discard-run':
          this.confirmDiscardRun = true;
          this.render();
          break;
        case 'cancel-discard-run':
          this.confirmDiscardRun = false;
          this.render();
          break;
        case 'confirm-discard-run':
          this.confirmDiscardRun = false;
          this.controller.discardSuspendedRun();
          break;
        case 'victory-next':
          this.rewardRevealInstant = false;
          this.blessingDrawerOpen = false;
          this.controller.proceedAfterVictory();
          break;
        case 'skip-boss-defeat':
          this.controller.skipBossDefeatSequence();
          break;
        case 'dismiss-phase2-cutin':
          this.controller.dismissBossPhase2Cutin();
          break;
        case 'dismiss-starlight-cutin':
          this.controller.dismissStarlightBurstCutin();
          break;
        case 'reveal-rewards-now':
          if (!this.rewardRevealInstant) {
            this.rewardRevealInstant = true;
            this.render();
          }
          break;
        case 'event-mining':
          this.controller.chooseEventMining();
          break;
        case 'event-fountain':
          this.controller.chooseEventFountain();
          break;
        case 'event-buy':
          this.controller.chooseEventMerchantBuy();
          break;
        case 'event-buy-treasure':
          this.controller.chooseEventMerchantTreasureBuy();
          break;
        case 'event-continue':
          this.blessingDrawerOpen = false;
          this.controller.continueToNextWave();
          break;
        case 'choose-blessing': {
          const blessingId = target.dataset.blessingId;
          if (blessingId) {
            this.blessingDrawerOpen = false;
            this.controller.chooseEndlessBlessing(blessingId);
          }
          break;
        }
        case 'toggle-blessing-drawer':
          this.blessingDrawerOpen = !this.blessingDrawerOpen;
          gameAudio.playSfx('click', this.blessingDrawerOpen ? 1.12 : 0.92);
          this.render();
          break;
        case 'close-blessing-drawer':
          if (this.blessingDrawerOpen) {
            this.blessingDrawerOpen = false;
            gameAudio.playSfx('click', 0.92);
            this.render();
          }
          break;
      }
    });
  }

  private renderCardHtml(
    card: CardInstance,
    opts: {
      action?: string;
      extraAttr?: string;
      inDeck?: boolean;
      inOtherDeck?: boolean;
      selected?: boolean;
      unplayable?: boolean;
      discardSource?: boolean;
      discardSelected?: boolean;
      freeCostUid?: string | null;
      firstCardFree?: boolean;
      extraStrength?: number;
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
      showFavoriteBtn?: boolean;
      showThemeBadge?: boolean;
      sellMode?: boolean;
      sellSelected?: boolean;
      sellBlockedReason?: 'favorite' | 'deck' | 'both' | null;
      sellValue?: number;
      catalogMode?: boolean;
      ownedCount?: number;
      catalogSpecialTag?: 'token' | 'status' | null;
    } = {},
  ): string {
    const stats = getEffectiveCardStats(card, opts.freeCostUid, Boolean(opts.firstCardFree));
    const tpl = stats.tpl;
    const isStatusCard = stats.isStatusCard;
    const isPhantom = !isStatusCard && Boolean(card.isTemporary || stats.isToken || stats.ethereal);
    const isFav = Boolean(card.favorite);
    const cardTheme = getCardTheme(tpl);
    let themeBadgeHtml = '';
    if (opts.catalogMode) {
      if (isStatusCard) {
        themeBadgeHtml =
          '<div class="card-theme-row"><span class="card-theme-badge theme-special">敵の妨害</span></div>';
      } else if (isPhantom) {
        themeBadgeHtml = `<div class="card-theme-row"><span class="card-theme-badge theme-${cardTheme}">${getCardThemeLabel(cardTheme)}・生成</span></div>`;
      } else if (tpl.type === 'curse') {
        themeBadgeHtml =
          '<div class="card-theme-row"><span class="card-theme-badge theme-special">呪い・特殊</span></div>';
      } else {
        themeBadgeHtml = `<div class="card-theme-row"><span class="card-theme-badge theme-${cardTheme}">${getCardThemeLabel(cardTheme)}</span></div>`;
      }
    } else if (opts.showThemeBadge && !isStatusCard && !isPhantom) {
      themeBadgeHtml = `<div class="card-theme-row"><span class="card-theme-badge theme-${cardTheme}">${getCardThemeLabel(cardTheme)}</span></div>`;
    }
    const desc = formatCardDescription(card, opts.extraStrength ?? 0, {
      hpSpentCount: opts.hpSpentCount,
      discardedCountThisBattle: opts.discardedCountThisBattle,
      isLowHp: opts.isLowHp,
      cardsPlayedThisTurn: opts.cardsPlayedThisTurn,
      playerBlock: opts.playerBlock,
      playerReflect: opts.playerReflect,
      playerStarlight: opts.playerStarlight,
      playerMaxStarlight: opts.playerMaxStarlight,
      starlightGainAmp: opts.starlightGainAmp,
      firstAttackBonus: opts.firstAttackBonus,
      blessingAttackBonus: opts.blessingAttackBonus,
      bossEliteDamageBonusPercent: opts.bossEliteDamageBonusPercent,
      playerWeak: opts.playerWeak,
      currentEnergy: opts.currentEnergy,
    });
    const catalogOwned = Boolean(opts.catalogMode && !opts.catalogSpecialTag && (opts.ownedCount ?? 0) > 0);
    const catalogUnowned = Boolean(opts.catalogMode && !opts.catalogSpecialTag && (opts.ownedCount ?? 0) === 0);
    const classes = [
      'game-card',
      opts.catalogMode ? 'catalog-card' : 'interactive',
      `rarity-${card.rarity}`,
      `type-${tpl.type}`,
      isStatusCard ? 'is-status-card' : '',
      isPhantom ? 'is-phantom' : '',
      opts.catalogMode && opts.catalogSpecialTag ? 'catalog-special' : '',
      catalogOwned ? 'catalog-owned' : '',
      catalogUnowned ? 'catalog-unowned' : '',
      isFav && opts.showFavoriteBtn ? 'is-favorite' : '',
      opts.inDeck && !opts.sellMode ? 'in-deck' : '',
      opts.selected ? 'selected' : '',
      opts.sellMode && opts.sellBlockedReason ? 'sell-blocked' : '',
      opts.sellMode && !opts.sellBlockedReason ? 'sell-eligible' : '',
      opts.sellMode && opts.sellSelected ? 'sell-selected' : '',
      opts.discardSource ? 'discard-source' : '',
      opts.discardSelected ? 'discard-selected' : '',
      opts.unplayable ? 'unplayable' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const costLabel = stats.unplayable ? '✕' : stats.isXCost ? 'X' : String(stats.cost);
    const costClass = stats.unplayable
      ? 'card-cost cost-unplayable'
      : stats.isXCost
        ? 'card-cost cost-x'
        : stats.cost === 0
          ? 'card-cost cost-zero'
          : 'card-cost';
    const hpCostBadge =
      stats.selfDamage > 0
        ? `<span class="card-hp-cost">HP-${stats.selfDamage}</span>`
        : stats.xSelfDamage > 0
          ? `<span class="card-hp-cost">HP-${stats.xSelfDamage}X</span>`
          : '';
    const starlightBadge =
      stats.starlightCost > 0
        ? `<span class="card-starlight-cost">✨-${stats.starlightCost}</span>`
        : stats.consumeAllStarlight
          ? '<span class="card-starlight-cost">✨全消費</span>'
          : '';
    const phantomBadge = isStatusCard
      ? '<span class="card-status-badge">妨害</span>'
      : isPhantom
        ? '<span class="card-phantom-badge">幻影</span>'
        : '';
    const actionAttr = opts.action ? `data-action="${opts.action}"` : '';
    const extraAttr = opts.extraAttr ?? '';

    const favBtnHtml = opts.showFavoriteBtn
      ? `<button type="button" class="card-fav-btn ${isFav ? 'active' : ''}" data-action="toggle-favorite" data-uid="${escapeHtml(card.uid)}" title="${isFav ? 'お気に入り解除' : 'お気に入り登録（売却保護）'}" aria-label="${isFav ? 'お気に入り解除' : 'お気に入り登録'}">${isFav ? '★' : '☆'}</button>`
      : '';

    let footerRightTag = '';
    if (opts.catalogMode) {
      if (opts.catalogSpecialTag === 'status') {
        footerRightTag = '<span class="catalog-special-badge status">敵付与</span>';
      } else if (opts.catalogSpecialTag === 'token') {
        footerRightTag = '<span class="catalog-special-badge token">生成専用</span>';
      } else if ((opts.ownedCount ?? 0) > 0) {
        footerRightTag = `<span class="catalog-owned-badge">所持 ×${opts.ownedCount}</span>`;
      } else {
        footerRightTag = '<span class="catalog-unowned-badge">未所持</span>';
      }
    } else if (opts.sellMode) {
      if (opts.sellBlockedReason === 'both') {
        footerRightTag =
          '<span class="card-footer-tags"><span class="sell-lock-tag fav">★ お気に入り</span><span class="sell-lock-tag deck">デッキ中</span></span>';
      } else if (opts.sellBlockedReason === 'favorite') {
        footerRightTag = '<span class="sell-lock-tag fav">★ お気に入り</span>';
      } else if (opts.sellBlockedReason === 'deck') {
        footerRightTag = '<span class="sell-lock-tag deck">デッキ中</span>';
      } else if (opts.sellSelected) {
        footerRightTag = `<span class="sell-selected-tag">✓ 売却 +${opts.sellValue ?? 0}G</span>`;
      } else {
        footerRightTag = `<span class="sell-price-tag">+${opts.sellValue ?? 0}G</span>`;
      }
    } else if (opts.discardSelected) {
      footerRightTag = '<span class="discard-tag">破棄対象</span>';
    } else if (opts.discardSource) {
      footerRightTag = '<span class="discard-source-tag">発動中</span>';
    } else if (isStatusCard) {
      footerRightTag = stats.unplayable
        ? '<span class="status-card-tag">プレイ不可</span>'
        : '<span class="status-card-tag">使用で消滅</span>';
    } else if (isPhantom) {
      footerRightTag = '<span class="phantom-ethereal-tag">消滅</span>';
    } else {
      const tags: string[] = [];
      if (isFav && opts.showFavoriteBtn) {
        tags.push('<span class="fav-tag">★ 保護中</span>');
      }
      if (opts.inDeck) {
        tags.push('<span class="deck-tag">編成中</span>');
      } else if (opts.inOtherDeck) {
        tags.push('<span class="other-deck-tag">他デッキ</span>');
      }
      if (tags.length > 0) {
        footerRightTag = `<span class="card-footer-tags">${tags.join('')}</span>`;
      }
    }

    const innerHtml = `
        <div class="card-header">
          <div class="card-cost-group">
            <span class="${costClass}">${costLabel}</span>
            ${hpCostBadge}
            ${starlightBadge}
            ${phantomBadge}
          </div>
          <div class="card-header-right">
            <span class="card-type-badge ${tpl.type}">${getCardTypeLabel(tpl.type)}</span>
            ${favBtnHtml}
          </div>
        </div>
        <div class="card-name">
          ${escapeHtml(tpl.name)}${card.level > 0 ? `<span class="card-level">+${card.level}</span>` : ''}
        </div>
        <div class="card-desc">${escapeHtml(desc)}</div>
        ${card.affix ? `<div class="card-affix">★ ${escapeHtml(card.affix.label)}</div>` : ''}
        ${themeBadgeHtml}
        <div class="card-footer">
          <span class="rarity-label ${card.rarity}">${isStatusCard ? '状態異常' : isPhantom ? '幻影生成' : getRarityLabel(card.rarity)}</span>
          ${footerRightTag}
        </div>
    `;

    if (opts.catalogMode) {
      return `<div class="${classes}" ${extraAttr}>${innerHtml}</div>`;
    }

    if (opts.showFavoriteBtn) {
      return `<div role="button" tabindex="0" class="${classes}" ${actionAttr} ${extraAttr}>${innerHtml}</div>`;
    }

    return `<button type="button" class="${classes}" ${actionAttr} ${extraAttr} ${opts.unplayable ? 'disabled' : ''}>${innerHtml}</button>`;
  }

  public render(): void {
    const c = this.controller;
    if (c.screen !== 'hub' && this.cardCatalogOpen) {
      this.cardCatalogOpen = false;
    }
    const muteLabel = gameAudio.isMuted() ? '🔇 ミュート中' : '🔊 音声ON';
    let html = '';

    if (c.screen === 'title') {
      const resumeSummary = c.getSuspendedRunSummary();
      html = `
        <div class="title-screen">
          <div class="title-top-row">
            <button type="button" class="btn btn-sm interactive" data-action="toggle-mute">${muteLabel}</button>
          </div>
          <div class="title-hero-box">
            <div class="title-badge">黒猫の星降る洞窟ハクスラRPG</div>
            <h1 class="title-heading">深淵のカード鍛冶師</h1>
            <p class="title-sub">カードを集め、鍛え、自分だけの最強デッキで星降る洞窟の深淵へ挑め</p>
          </div>
          <div class="title-actions">
            <button type="button" id="start-btn" aria-label="Start" class="btn btn-primary title-start-btn interactive" data-action="start-game">
              ⚔️ 冒険をはじめる
            </button>
            ${
              resumeSummary
                ? `
              <button type="button" class="btn title-resume-btn interactive" data-action="resume-run">
                <span>▶ 中断した探索を続きから再開</span>
                <span class="title-resume-sub">${escapeHtml(resumeSummary)}</span>
              </button>
            `
                : ''
            }
          </div>
        </div>
      `;
    } else if (c.screen === 'hub') {
      html = this.renderHubScreen(muteLabel);
    } else if (c.screen === 'battle') {
      html = this.renderBattleScreen(muteLabel);
    }

    if (c.toastMessage) {
      html += `<div class="toast-banner">${escapeHtml(c.toastMessage)}</div>`;
    }

    const savedScrolls = new Map<string, { top: number; left: number }>();
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-scroll-key]')) {
      const key = el.dataset.scrollKey;
      if (key) {
        savedScrolls.set(key, { top: el.scrollTop, left: el.scrollLeft });
      }
    }

    this.root.innerHTML = html;

    if (savedScrolls.size > 0) {
      for (const el of this.root.querySelectorAll<HTMLElement>('[data-scroll-key]')) {
        const key = el.dataset.scrollKey;
        if (!key) continue;
        const pos = savedScrolls.get(key);
        if (pos) {
          el.scrollTop = pos.top;
          el.scrollLeft = pos.left;
        }
      }
    }
  }

  private getDeckCountStatus(count: number): {
    status: 'valid' | 'over' | 'incomplete';
    diff: number;
    note: string;
    shortAction: string;
  } {
    if (count === DECK_SIZE) {
      return {
        status: 'valid',
        diff: 0,
        note: '出撃OK',
        shortAction: '',
      };
    }
    if (count > DECK_SIZE) {
      const over = count - DECK_SIZE;
      return {
        status: 'over',
        diff: over,
        note: `あと${over}枚外してください`,
        shortAction: `あと${over}枚外す`,
      };
    }
    const shortage = DECK_SIZE - count;
    return {
      status: 'incomplete',
      diff: shortage,
      note: `あと${shortage}枚追加してください`,
      shortAction: `あと${shortage}枚追加`,
    };
  }

  private renderCardCatalogModal(): string {
    const allTemplates = Object.values(CARD_TEMPLATES);
    const ownedCountMap = new Map<string, number>();
    for (const card of this.controller.progress.inventory) {
      ownedCountMap.set(card.templateId, (ownedCountMap.get(card.templateId) ?? 0) + 1);
    }

    const collectibleTemplates = allTemplates.filter((tpl) => !tpl.isToken && !tpl.isStatusCard);
    const ownedCollectibleTypes = collectibleTemplates.filter(
      (tpl) => (ownedCountMap.get(tpl.templateId) ?? 0) > 0,
    ).length;
    const collectPct =
      collectibleTemplates.length > 0
        ? Math.round((ownedCollectibleTypes / collectibleTemplates.length) * 100)
        : 0;

    interface CatalogSection {
      key: CardTheme | 'special';
      title: string;
      range: string;
      templates: CardTemplate[];
      isSpecial?: boolean;
    }

    const sections: CatalogSection[] = [];
    for (const theme of CARD_THEME_ORDER) {
      const meta = getCardThemeChapterMeta(theme);
      const group = allTemplates.filter(
        (tpl) =>
          !tpl.isToken &&
          !tpl.isStatusCard &&
          tpl.type !== 'curse' &&
          getCardTheme(tpl) === theme,
      );
      if (group.length > 0) {
        sections.push({
          key: theme,
          title: `${meta.chapter}：${meta.label}`,
          range: meta.range,
          templates: group,
        });
      }
    }

    const specialGroup = allTemplates.filter(
      (tpl) => tpl.type === 'curse' || tpl.isToken || tpl.isStatusCard,
    );
    if (specialGroup.length > 0) {
      sections.push({
        key: 'special',
        title: '特殊・生成・呪い・妨害カード',
        range: '呪い・戦闘中生成・敵付与',
        templates: specialGroup,
        isSpecial: true,
      });
    }

    const matchesFilters = (tpl: CardTemplate): boolean => {
      if (this.catalogTypeFilter !== 'all' && tpl.type !== this.catalogTypeFilter) {
        return false;
      }
      const owned = ownedCountMap.get(tpl.templateId) ?? 0;
      const isNonCollectible = Boolean(tpl.isToken || tpl.isStatusCard);
      if (this.catalogOwnershipFilter === 'owned') {
        return owned > 0;
      }
      if (this.catalogOwnershipFilter === 'unowned') {
        return !isNonCollectible && owned === 0;
      }
      return true;
    };

    let visibleCount = 0;
    const sectionsHtml = sections
      .filter((sec) => this.catalogThemeFilter === 'all' || this.catalogThemeFilter === sec.key)
      .map((sec) => {
        const filtered = sec.templates.filter(matchesFilters);
        if (filtered.length === 0) return '';
        visibleCount += filtered.length;

        const secCollectible = sec.templates.filter((tpl) => !tpl.isToken && !tpl.isStatusCard);
        const secOwned = secCollectible.filter(
          (tpl) => (ownedCountMap.get(tpl.templateId) ?? 0) > 0,
        ).length;
        const metaText = sec.isSpecial
          ? `表示 ${filtered.length} / ${sec.templates.length}種`
          : `所持 ${secOwned} / ${secCollectible.length}種（表示 ${filtered.length}種）`;

        const cardsHtml = filtered
          .map((tpl) => {
            const baseRarity: CardRarity = tpl.minRarity ?? 'common';
            const previewCard: CardInstance = {
              uid: `catalog_${tpl.templateId}`,
              templateId: tpl.templateId,
              rarity: baseRarity,
              level: 0,
            };
            const ownedCount = ownedCountMap.get(tpl.templateId) ?? 0;
            const specialTag: 'token' | 'status' | null = tpl.isStatusCard
              ? 'status'
              : tpl.isToken
                ? 'token'
                : null;
            return this.renderCardHtml(previewCard, {
              catalogMode: true,
              ownedCount,
              catalogSpecialTag: specialTag,
            });
          })
          .join('');

        return `
          <section class="card-catalog-section">
            <div class="card-catalog-section-head theme-${sec.key}">
              <div class="card-catalog-section-title">
                <span>${escapeHtml(sec.title)}</span>
                <span class="card-catalog-section-range">（${escapeHtml(sec.range)}）</span>
              </div>
              <span class="card-catalog-section-meta">${metaText}</span>
            </div>
            <div class="card-grid">
              ${cardsHtml}
            </div>
          </section>
        `;
      })
      .filter(Boolean)
      .join('');

    const themeFilterBtns = CARD_THEME_ORDER.map(
      (theme) =>
        `<button type="button" class="filter-chip theme-chip theme-${theme} ${this.catalogThemeFilter === theme ? 'active' : ''}" data-action="catalog-theme-filter" data-value="${theme}">${getCardThemeLabel(theme)}</button>`,
    ).join('');

    const contentHtml =
      sectionsHtml ||
      '<div class="empty-card-state">条件に一致するカードがありません。絞り込み条件を変更してみてください。</div>';

    return `
      <div class="modal-backdrop card-catalog-backdrop interactive" data-action="close-card-catalog-backdrop" role="dialog" aria-modal="true" aria-label="カード一覧">
        <div class="card-catalog-modal">
          <div class="card-catalog-header">
            <div class="card-catalog-title-group">
              <div class="card-catalog-title-row">
                <h2 class="card-catalog-title">📖 カード一覧</h2>
                <div class="card-catalog-summary-pills">
                  <span class="catalog-pill progress">収集率: ${ownedCollectibleTypes} / ${collectibleTemplates.length}種 (${collectPct}%)</span>
                  <span class="catalog-pill">全収録: ${allTemplates.length}種</span>
                  <span class="catalog-pill showing">表示中: ${visibleCount}種</span>
                </div>
              </div>
              <div class="card-catalog-note">※未所持カードも含めて全カードを確認できます。数値は初期レアリティ・強化+0（アフィックスなし）時の基本値です。</div>
            </div>
            <button type="button" class="btn btn-sm" data-action="close-card-catalog">✕ 閉じる</button>
          </div>
          <div class="card-catalog-filters">
            <div class="card-catalog-filter-row">
              <div class="card-catalog-filter-group" role="group" aria-label="所持状況絞り込み">
                <span class="card-catalog-filter-label">所持:</span>
                <button type="button" class="filter-chip ${this.catalogOwnershipFilter === 'all' ? 'active' : ''}" data-action="catalog-ownership-filter" data-value="all">すべて</button>
                <button type="button" class="filter-chip ${this.catalogOwnershipFilter === 'owned' ? 'active' : ''}" data-action="catalog-ownership-filter" data-value="owned">所持のみ</button>
                <button type="button" class="filter-chip ${this.catalogOwnershipFilter === 'unowned' ? 'active' : ''}" data-action="catalog-ownership-filter" data-value="unowned">未所持のみ</button>
              </div>
              <div class="card-catalog-filter-group" role="group" aria-label="種別絞り込み">
                <span class="card-catalog-filter-label">種別:</span>
                <button type="button" class="filter-chip ${this.catalogTypeFilter === 'all' ? 'active' : ''}" data-action="catalog-type-filter" data-value="all">すべて</button>
                <button type="button" class="filter-chip ${this.catalogTypeFilter === 'attack' ? 'active' : ''}" data-action="catalog-type-filter" data-value="attack">アタック</button>
                <button type="button" class="filter-chip ${this.catalogTypeFilter === 'skill' ? 'active' : ''}" data-action="catalog-type-filter" data-value="skill">スキル</button>
                <button type="button" class="filter-chip ${this.catalogTypeFilter === 'curse' ? 'active' : ''}" data-action="catalog-type-filter" data-value="curse">呪い・妨害</button>
              </div>
            </div>
            <div class="card-catalog-filter-row" role="group" aria-label="テーマ絞り込み">
              <span class="card-catalog-filter-label">テーマ:</span>
              <button type="button" class="filter-chip theme-chip ${this.catalogThemeFilter === 'all' ? 'active' : ''}" data-action="catalog-theme-filter" data-value="all">すべて</button>
              ${themeFilterBtns}
              <button type="button" class="filter-chip theme-chip theme-special ${this.catalogThemeFilter === 'special' ? 'active' : ''}" data-action="catalog-theme-filter" data-value="special">特殊</button>
            </div>
          </div>
          <div class="card-catalog-scroll" data-scroll-key="hub-card-catalog">
            ${contentHtml}
          </div>
        </div>
      </div>
    `;
  }

  private renderHubScreen(muteLabel: string): string {
    const c = this.controller;
    const activeDeck = c.getActiveDeck();
    const deckCount = activeDeck.cardUids.length;
    const deckStatus = this.getDeckCountStatus(deckCount);
    const deckClass =
      deckStatus.status === 'valid'
        ? 'deck-ok'
        : deckStatus.status === 'over'
          ? 'deck-over'
          : 'deck-warn';
    const discoveredTypes = getDiscoveredTreasureTypeCount(c.progress.treasures, c.progress.starlitGems);

    let bodyHtml = '';
    if (c.hubTab === 'deck') {
      bodyHtml = this.renderDeckTab();
    } else if (c.hubTab === 'forge') {
      bodyHtml = this.renderForgeTab();
    } else if (c.hubTab === 'treasure') {
      bodyHtml = this.renderTreasureTab();
    } else {
      bodyHtml = this.renderStageTab();
    }

    return `
      <div class="hub-screen">
        <div class="top-bar interactive">
          <div class="stat-group">
            <span class="stat-pill hp">❤️ 最大HP: ${c.getMaxHp()}</span>
            <span class="stat-pill gold">💰 所持ゴールド: ${c.progress.gold}G</span>
            <button type="button" class="stat-pill gem gem-btn" data-action="tab-treasure" title="お宝・収集品図鑑を開く">💎 お宝図鑑: ${discoveredTypes} / ${TREASURE_LIST.length}</button>
            <button type="button" class="stat-pill ${deckClass} deck-pill-btn" data-action="tab-deck" title="デッキ編成を開く（出撃時は${DECK_SIZE}枚ちょうど必要・編集中は一時超過OK）">🃏 ${escapeHtml(activeDeck.name)}: ${deckCount} / ${DECK_SIZE} 枚</button>
          </div>
          <div class="hub-tabs">
            <button type="button" class="tab-btn ${c.hubTab === 'deck' ? 'active' : ''}" data-action="tab-deck">デッキ編成</button>
            <button type="button" class="tab-btn ${c.hubTab === 'forge' ? 'active' : ''}" data-action="tab-forge">カード強化</button>
            <button type="button" class="tab-btn ${c.hubTab === 'treasure' ? 'active' : ''}" data-action="tab-treasure">お宝・収集品</button>
            <button type="button" class="tab-btn ${c.hubTab === 'stage' ? 'active' : ''}" data-action="tab-stage">ステージ選択</button>
            <button type="button" class="btn btn-sm btn-catalog" data-action="open-card-catalog" title="未所持を含む全カード一覧を確認">📖 カード一覧</button>
            <button type="button" class="btn btn-sm" data-action="toggle-mute">${muteLabel}</button>
          </div>
        </div>
        <div class="hub-body interactive">
          ${this.renderSuspendedRunBanner()}
          ${bodyHtml}
        </div>
        ${this.cardCatalogOpen ? this.renderCardCatalogModal() : ''}
      </div>
    `;
  }

  private renderSuspendedRunBanner(): string {
    const c = this.controller;
    const run = c.suspendedRun;
    const summary = c.getSuspendedRunSummary();
    if (!run || !summary) return '';
    const isEndless = run.battle.isEndless;
    const actionsHtml = this.confirmDiscardRun
      ? `
        <button type="button" class="btn btn-sm btn-danger-outline" data-action="confirm-discard-run">本当に破棄する</button>
        <button type="button" class="btn btn-sm" data-action="cancel-discard-run">キャンセル</button>
      `
      : `
        <button type="button" class="btn btn-sm btn-cyan" data-action="resume-run">▶ 続きから再開</button>
        <button type="button" class="btn btn-sm btn-danger-outline" data-action="ask-discard-run">🗑 破棄</button>
      `;
    return `
      <div class="suspended-run-banner ${isEndless ? 'is-endless' : ''}" role="region" aria-label="中断セーブデータ">
        <div class="suspended-run-info">
          <div class="suspended-run-title">💾 中断中の探索データがあります</div>
          <div class="suspended-run-summary">${isEndless ? '🌌 ' : '⚔️ '}${escapeHtml(summary)}</div>
        </div>
        <div class="suspended-run-actions">
          ${actionsHtml}
        </div>
      </div>
    `;
  }

  private renderDeckTab(): string {
    const c = this.controller;
    const activeDeck = c.getActiveDeck();
    const deckSet = new Set(activeDeck.cardUids);
    const otherDeckSet = c.getOtherSavedDeckUidSet();
    const cards = c.getSortedFilteredInventory();
    const deckCount = activeDeck.cardUids.length;
    const deckStatus = this.getDeckCountStatus(deckCount);

    const slotsHtml = c.progress.decks
      .map((slot, idx) => {
        const isActive = idx === c.progress.activeDeckIndex;
        const slotStatus = this.getDeckCountStatus(slot.cardUids.length);
        const overTag = slotStatus.status === 'over' ? ` (+${slotStatus.diff})` : '';
        return `
          <button
            type="button"
            class="deck-slot-btn ${isActive ? 'active' : ''} ${slotStatus.status}"
            data-action="select-deck"
            data-deck-index="${idx}"
          >
            <span class="deck-slot-head">
              <span class="deck-slot-name">${escapeHtml(slot.name)}</span>
              ${isActive ? '<span class="deck-slot-active-badge">出撃中</span>' : ''}
            </span>
            <span class="deck-slot-count ${slotStatus.status}">${slot.cardUids.length} / ${DECK_SIZE} 枚${overTag}</span>
          </button>
        `;
      })
      .join('');

    const renameBarHtml = this.renamingDeck
      ? `
        <div class="deck-inline-bar">
          <label for="deck-rename-input" class="deck-inline-label">デッキ名変更:</label>
          <input
            id="deck-rename-input"
            class="deck-rename-input"
            type="text"
            maxlength="16"
            value="${escapeHtml(this.renameDraft)}"
            placeholder="デッキ名を入力"
          />
          <button type="button" class="btn btn-sm btn-primary" data-action="save-rename-deck">保存</button>
          <button type="button" class="btn btn-sm" data-action="cancel-rename-deck">キャンセル</button>
        </div>
      `
      : '';

    const copyBarHtml = this.copyMenuOpen
      ? `
        <div class="deck-inline-bar">
          <span class="deck-inline-label">「${escapeHtml(activeDeck.name)}」を複製する先を選択:</span>
          <div class="deck-copy-targets">
            ${c.progress.decks
              .map((slot, idx) =>
                idx === c.progress.activeDeckIndex
                  ? ''
                  : `<button type="button" class="btn btn-sm btn-cyan" data-action="copy-deck-to" data-target-index="${idx}">${escapeHtml(slot.name)} (${slot.cardUids.length}/${DECK_SIZE}) に上書き</button>`,
              )
              .join('')}
            <button type="button" class="btn btn-sm" data-action="toggle-copy-deck">閉じる</button>
          </div>
        </div>
      `
      : '';

    const warnBanner =
      deckStatus.status === 'over'
        ? `<div class="deck-warning-banner is-over"><span>⚠ 「${escapeHtml(activeDeck.name)}」は現在 <strong>${deckCount} / ${DECK_SIZE} 枚</strong> です（一時超過中）。出撃前に${deckStatus.note}。</span></div>`
        : deckStatus.status === 'incomplete'
          ? `<div class="deck-warning-banner"><span>⚠ 「${escapeHtml(activeDeck.name)}」は現在 <strong>${deckCount} / ${DECK_SIZE} 枚</strong> です。出撃前に${deckStatus.note}。</span></div>`
          : '';

    const allDeckSet = c.getAllSavedDeckUidSet();
    const favCount = c.progress.inventory.filter((card) => Boolean(card.favorite)).length;
    const sellSummary = c.sellMode ? c.getSelectedSellSummary() : { count: 0, totalGold: 0 };

    const sellModeBarHtml = c.sellMode
      ? `
        <div class="sell-mode-bar">
          <div class="sell-mode-info">
            <span class="sell-mode-badge">💰 選択売却モード</span>
            <span class="sell-mode-summary">選択中: <strong>${sellSummary.count}枚</strong> / 獲得予定: <strong class="sell-gold-val">+${sellSummary.totalGold}G</strong></span>
            <span class="sell-mode-hint">※ デッキ編成中・★お気に入りは売却不可</span>
          </div>
          <div class="sell-mode-actions">
            <button type="button" class="btn btn-sm" data-action="exit-sell-mode">キャンセル</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="confirm-selective-sell" ${sellSummary.count === 0 ? 'disabled' : ''}>
              💰 売却する (+${sellSummary.totalGold}G)
            </button>
          </div>
        </div>
      `
      : '';

    let deckEmptyMessage = '該当するカードがありません。';
    if (c.filterMode === 'favorite' && c.themeFilter === 'all') {
      deckEmptyMessage = '★ お気に入り登録されたカードはありません。カードの ☆ ボタンで保護登録できます。';
    } else if (c.themeFilter !== 'all') {
      deckEmptyMessage = `「${getCardThemeLabel(c.themeFilter)}」テーマに該当するカードがありません。絞り込み条件を変更してください。`;
    }

    const cardsGridHtml =
      cards.length === 0
        ? `<div class="empty-card-state">${deckEmptyMessage}</div>`
        : this.renderCardCollectionHtml(cards, (card) => {
            const inAnyDeck = allDeckSet.has(card.uid);
            const isFav = Boolean(card.favorite);
            const sellBlockedReason: 'favorite' | 'deck' | 'both' | null =
              isFav && inAnyDeck ? 'both' : isFav ? 'favorite' : inAnyDeck ? 'deck' : null;
            return this.renderCardHtml(card, {
              action: c.sellMode ? 'toggle-sell-card' : 'toggle-deck-card',
              extraAttr: `data-uid="${escapeHtml(card.uid)}"`,
              inDeck: deckSet.has(card.uid),
              inOtherDeck: !deckSet.has(card.uid) && otherDeckSet.has(card.uid),
              showFavoriteBtn: true,
              showThemeBadge: true,
              sellMode: c.sellMode,
              sellSelected: c.sellMode && c.selectedSellUids.has(card.uid),
              sellBlockedReason,
              sellValue: getSalvageValue(card),
            });
          });

    const isDeckFiltered = c.filterMode !== 'all' || c.themeFilter !== 'all';
    const deckCountLabel = isDeckFiltered
      ? `${cards.length}/${c.progress.inventory.length}枚`
      : `${c.progress.inventory.length}枚`;

    return `
      <div class="deck-slot-panel">
        <div class="deck-slot-bar" role="tablist" aria-label="保存デッキスロット">
          ${slotsHtml}
        </div>
        <div class="deck-slot-actions">
          <span class="deck-editing-label">編集中: <strong>${escapeHtml(activeDeck.name)}</strong>（<span class="deck-count-emphasis ${deckStatus.status}">${deckCount} / ${DECK_SIZE} 枚</span>・<span class="deck-count-hint ${deckStatus.status}">${deckStatus.note}</span>）</span>
          <div class="deck-action-btns">
            <button type="button" class="btn btn-sm" data-action="open-rename-deck">✏️ 名前変更</button>
            <button type="button" class="btn btn-sm" data-action="toggle-copy-deck" ${deckCount === 0 ? 'disabled' : ''}>📋 他スロットへ複製</button>
            <button type="button" class="btn btn-sm" data-action="clear-active-deck" ${deckCount === 0 ? 'disabled' : ''}>🗑️ 全解除</button>
          </div>
        </div>
        ${renameBarHtml}
        ${copyBarHtml}
      </div>
      ${warnBanner}
      <div class="hub-toolbar">
        <div class="hub-toolbar-left">
          <strong style="font-size:14px;margin-right:4px;">所持カード一覧 (${deckCountLabel} / 出撃時${DECK_SIZE}枚・一時超過OK)</strong>
          <button type="button" class="filter-chip ${c.filterMode === 'all' ? 'active' : ''}" data-action="filter" data-value="all">すべて</button>
          <button type="button" class="filter-chip ${c.filterMode === 'attack' ? 'active' : ''}" data-action="filter" data-value="attack">アタック</button>
          <button type="button" class="filter-chip ${c.filterMode === 'skill' ? 'active' : ''}" data-action="filter" data-value="skill">スキル</button>
          <button type="button" class="filter-chip ${c.filterMode === 'deck' ? 'active' : ''}" data-action="filter" data-value="deck">編成中</button>
          <button type="button" class="filter-chip fav-chip ${c.filterMode === 'favorite' ? 'active' : ''}" data-action="filter" data-value="favorite">★ お気に入り${favCount > 0 ? ` (${favCount})` : ''}</button>
        </div>
        <div class="hub-toolbar-right">
          <button type="button" class="btn btn-sm" data-action="cycle-sort">並び替え: ${getSortModeLabel(c.sortMode)}</button>
          <button type="button" class="btn btn-sm ${c.sellMode ? 'btn-primary' : 'btn-sell-toggle'}" data-action="toggle-sell-mode">${c.sellMode ? '✕ 選択売却中' : '💰 選択売却'}</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="auto-salvage">不要カードを一括売却</button>
        </div>
      </div>
      ${this.renderThemeFilterBar(c.themeFilter, 'theme-filter')}
      <div class="scroll-area" data-scroll-key="hub-deck-cards">
        ${cardsGridHtml}
      </div>
      ${sellModeBarHtml}
    `;
  }

  private renderThemeFilterBar(activeTheme: ThemeFilterMode, actionName: string): string {
    const themeBtns = CARD_THEME_ORDER.map(
      (theme) =>
        `<button type="button" class="filter-chip theme-chip theme-${theme} ${activeTheme === theme ? 'active' : ''}" data-action="${actionName}" data-value="${theme}">${getCardThemeLabel(theme)}</button>`,
    ).join('');

    return `
      <div class="theme-filter-bar" role="group" aria-label="テーマ絞り込み">
        <span class="theme-filter-label">テーマ:</span>
        <button type="button" class="filter-chip theme-chip ${activeTheme === 'all' ? 'active' : ''}" data-action="${actionName}" data-value="all">すべて</button>
        ${themeBtns}
      </div>
    `;
  }

  private renderCardCollectionHtml(
    cards: CardInstance[],
    renderCard: (card: CardInstance) => string,
  ): string {
    return `<div class="card-grid">${cards.map(renderCard).join('')}</div>`;
  }

  private renderForgeTab(): string {
    const c = this.controller;
    const activeDeck = c.getActiveDeck();
    const deckSet = new Set(activeDeck.cardUids);
    const otherDeckSet = c.getOtherSavedDeckUidSet();
    const cards = c.getSortedFilteredForgeInventory();
    const selected = cards.find((card) => card.uid === c.selectedForgeUid) ?? cards[0] ?? null;

    const favScope = c.forgeDeckOnly
      ? c.progress.inventory.filter((card) => deckSet.has(card.uid) && Boolean(card.favorite))
      : c.progress.inventory.filter((card) => Boolean(card.favorite));
    const favCount = favScope.length;

    let panelHtml =
      cards.length === 0
        ? '<p style="color:#cbd5e1;font-size:13px;">表示中のカードがありません。絞り込み条件を変更してください。</p>'
        : '<p style="color:#cbd5e1;font-size:13px;">強化するカードを選択してください。</p>';
    if (selected) {
      const tpl = CARD_TEMPLATES[selected.templateId];
      const selectedTheme = getCardTheme(tpl);
      const baseCost = getUpgradeCost(selected);
      const cost = c.getEffectiveUpgradeCost(selected);
      const discount = c.getPassiveBonuses().upgradeDiscountPercent;
      const canAfford = c.progress.gold >= cost;
      const currentDesc = formatCardDescription(selected);
      const nextCard: CardInstance = { ...selected, level: selected.level + 1 };
      const nextDesc = formatCardDescription(nextCard);

      panelHtml = `
        <h3 class="forge-title">🔥 カード強化（鍛冶場）</h3>
        <div class="forge-selected-head">
          <span>${escapeHtml(tpl?.name ?? 'カード')} <span class="card-level">+${selected.level}</span> <span class="forge-arrow">→ +${selected.level + 1}</span></span>
          <span class="card-theme-badge theme-${selectedTheme}">${getCardThemeLabel(selectedTheme)}</span>
        </div>
        <div class="forge-compare">
          <div><span style="color:#94a3b8;">現在:</span> ${escapeHtml(currentDesc)}</div>
          <div class="forge-arrow">強化後: ${escapeHtml(nextDesc)}</div>
          ${selected.affix ? `<div style="color:#fde68a;">付与効果: ${escapeHtml(selected.affix.label)}</div>` : ''}
        </div>
        <div style="font-size:13px;color:#fde68a;font-weight:700;">
          強化費用: ${cost}G${discount > 0 && cost < baseCost ? ` <span style="color:#4ade80;font-size:12px;">(古槌割引 -${discount}%)</span>` : ''}（所持: ${c.progress.gold}G）
        </div>
        <button type="button" class="btn btn-primary" data-action="upgrade-card" ${canAfford ? '' : 'disabled'}>
          🔨 ${cost}G で強化する
        </button>
      `;
    }

    let emptyMessage = '該当するカードがありません。';
    if (c.forgeDeckOnly && activeDeck.cardUids.length === 0) {
      emptyMessage = `「${escapeHtml(activeDeck.name)}」にカードが編成されていません。デッキ編成タブで追加するか、「デッキ内のみ」を解除してください。`;
    } else if (c.forgeDeckOnly) {
      emptyMessage = `「${escapeHtml(activeDeck.name)}」内に該当するカードがありません。絞り込み条件を変更してください。`;
    } else if (c.forgeFilterMode === 'favorite' && c.forgeThemeFilter === 'all') {
      emptyMessage = '★ お気に入り登録されたカードはありません。カードの ☆ ボタンで保護登録できます。';
    } else if (c.forgeThemeFilter !== 'all') {
      emptyMessage = `「${getCardThemeLabel(c.forgeThemeFilter)}」テーマに該当するカードがありません。絞り込み条件を変更してください。`;
    }

    const cardsGridHtml =
      cards.length === 0
        ? `<div class="empty-card-state">${emptyMessage}</div>`
        : this.renderCardCollectionHtml(cards, (card) =>
            this.renderCardHtml(card, {
              action: 'select-forge-card',
              extraAttr: `data-uid="${escapeHtml(card.uid)}"`,
              inDeck: deckSet.has(card.uid),
              inOtherDeck: !deckSet.has(card.uid) && otherDeckSet.has(card.uid),
              selected: selected?.uid === card.uid,
              showFavoriteBtn: true,
              showThemeBadge: true,
            }),
          );

    return `
      <div class="hub-toolbar">
        <div class="hub-toolbar-left">
          <strong style="font-size:14px;margin-right:4px;">強化するカード (${cards.length}枚)</strong>
          <button
            type="button"
            class="filter-chip deck-only-chip ${c.forgeDeckOnly ? 'active' : ''}"
            data-action="toggle-forge-deck-only"
            aria-pressed="${c.forgeDeckOnly ? 'true' : 'false'}"
            title="現在のアクティブデッキ「${escapeHtml(activeDeck.name)}」に含まれるカードのみ表示"
          >${c.forgeDeckOnly ? '✓ ' : ''}🃏 デッキ内のみ (${activeDeck.cardUids.length})</button>
          <span class="toolbar-divider" aria-hidden="true"></span>
          <button type="button" class="filter-chip ${c.forgeFilterMode === 'all' ? 'active' : ''}" data-action="forge-filter" data-value="all">すべて</button>
          <button type="button" class="filter-chip ${c.forgeFilterMode === 'attack' ? 'active' : ''}" data-action="forge-filter" data-value="attack">アタック</button>
          <button type="button" class="filter-chip ${c.forgeFilterMode === 'skill' ? 'active' : ''}" data-action="forge-filter" data-value="skill">スキル</button>
          <button type="button" class="filter-chip fav-chip ${c.forgeFilterMode === 'favorite' ? 'active' : ''}" data-action="forge-filter" data-value="favorite">★ お気に入り${favCount > 0 ? ` (${favCount})` : ''}</button>
        </div>
        <div class="hub-toolbar-right">
          <button type="button" class="btn btn-sm" data-action="cycle-sort">並び替え: ${getSortModeLabel(c.sortMode)}</button>
        </div>
      </div>
      ${this.renderThemeFilterBar(c.forgeThemeFilter, 'forge-theme-filter')}
      <div class="forge-layout">
        <div class="scroll-area" data-scroll-key="hub-forge-cards">
          ${cardsGridHtml}
        </div>
        <div class="forge-panel" data-scroll-key="hub-forge-panel">
          ${panelHtml}
        </div>
      </div>
    `;
  }

  private renderTreasureTab(): string {
    const c = this.controller;
    const bonuses = c.getPassiveBonuses();
    const discoveredTypes = getDiscoveredTreasureTypeCount(c.progress.treasures, c.progress.starlitGems);
    const discoveredAbyss = getDiscoveredAbyssRelicCount(c.progress.treasures);
    const discoveredStarlight = getDiscoveredStarlightRelicCount(c.progress.treasures);

    const filtered = TREASURE_LIST.filter((t) => {
      if (c.treasureFilter === 'all') return true;
      if (c.treasureFilter === 'starlight') return Boolean(t.starlightRelic);
      return t.category === c.treasureFilter;
    });

    const cardsHtml = filtered
      .map((tpl) => {
        const owned =
          tpl.id === 'stardust_gem'
            ? Math.max(getTreasureOwnedCount(c.progress.treasures, tpl.id), c.progress.starlitGems)
            : getTreasureOwnedCount(c.progress.treasures, tpl.id);
        const discovered =
          tpl.id === 'stardust_gem'
            ? Math.max(getTreasureDiscoveredCount(c.progress.treasures, tpl.id), owned)
            : getTreasureDiscoveredCount(c.progress.treasures, tpl.id);
        const isDiscovered = discovered > 0;
        const isAbyss = Boolean(tpl.abyssExclusive);
        const isStarlight = Boolean(tpl.starlightRelic);
        const specialClass = isAbyss
          ? ' is-abyss-exclusive'
          : isStarlight
            ? ' is-starlight-relic'
            : '';
        const specialBadgeHtml = isAbyss
          ? '<span class="treasure-abyss-badge">🌌 深淵限定</span>'
          : isStarlight
            ? '<span class="treasure-starlight-badge">✨ 星力レリック</span>'
            : '';

        if (!isDiscovered) {
          return `
            <div class="treasure-card undiscovered${specialClass}">
              <div class="treasure-card-top">
                <div class="treasure-icon-orb">${isAbyss ? '✦' : isStarlight ? '✨' : '?'}</div>
                <div class="treasure-card-head">
                  <div class="treasure-name-row">
                    <span class="treasure-name">？？？</span>
                    ${specialBadgeHtml}
                    <span class="treasure-cat-tag ${tpl.category}">${getTreasureCategoryLabel(tpl.category)}</span>
                    <span class="rarity-label ${tpl.rarity}">${getTreasureRarityLabel(tpl.rarity)}</span>
                  </div>
                  <div class="treasure-counts">
                    <span>未発見</span>
                  </div>
                </div>
              </div>
              <div class="treasure-lore">${
                isAbyss
                  ? '無限の深淵（エンドレスモード）でのみ発見できる伝説のレリック。エリート・ボス撃破や探索イベントで入手できます。'
                  : isStarlight
                    ? '第6章（星力チャージ編）や無限の深淵で発見できる星力特化レリック。星力チャージの限界や増幅力を大きく引き上げます。'
                    : 'まだ見ぬ洞窟の秘宝。探索イベントや強敵撃破で発見できます。'
              }</div>
              <div class="treasure-card-footer">
                <span>ヒント: ${escapeHtml(tpl.sourceHint)}</span>
              </div>
            </div>
          `;
        }

        const stackNote =
          tpl.maxPassiveStacks && owned >= tpl.maxPassiveStacks
            ? ' <span style="color:#4ade80;">(効果上限達成)</span>'
            : (isAbyss || isStarlight) && owned > 0
              ? ' <span style="color:#fde047;">(発動中)</span>'
              : '';

        let activeExtraNote = '';
        if (owned > 0) {
          if (tpl.id === 'abyss_slayer_claw') {
            activeExtraNote = ` ／ 現在発動中: +${bonuses.bossEliteDamageBonusPercent}%`;
          } else if (tpl.id === 'celestial_star_vessel') {
            activeExtraNote = ` ／ 現在発動中: 上限${BASE_MAX_STARLIGHT + bonuses.bonusMaxStarlight}・初期星力+${bonuses.bonusStartStarlight}`;
          } else if (tpl.id === 'lunar_starlight_core') {
            activeExtraNote = ` ／ 現在発動中: 毎T+${bonuses.bonusTurnStartStarlight}・獲得+${bonuses.bonusStarlightGainAmp}`;
          } else if (tpl.id === 'comet_discharge_charm') {
            activeExtraNote = ` ／ 現在発動中: 消費1につき盾+${bonuses.starlightSpendBlockPerPoint}・追撃${bonuses.starlightSpendDamagePerPoint}`;
          }
        }

        const sellButton =
          tpl.category === 'curio' && tpl.sellPrice
            ? `<button type="button" class="btn btn-sm ${owned > 0 ? 'btn-primary' : ''}" data-action="sell-curio" data-treasure-id="${escapeHtml(tpl.id)}" ${owned > 0 ? '' : 'disabled'}>💰 ${owned > 0 ? `1個売却 (+${tpl.sellPrice}G)` : '所持なし'}</button>`
            : '';

        return `
          <div class="treasure-card rarity-${tpl.rarity}${specialClass}" style="--treasure-accent:${tpl.accentColor};">
            <div class="treasure-card-top">
              <div class="treasure-icon-orb">${tpl.icon}</div>
              <div class="treasure-card-head">
                <div class="treasure-name-row">
                  <span class="treasure-name">${escapeHtml(tpl.name)}</span>
                  ${specialBadgeHtml}
                  <span class="treasure-cat-tag ${tpl.category}">${getTreasureCategoryLabel(tpl.category)}</span>
                  <span class="rarity-label ${tpl.rarity}">${getTreasureRarityLabel(tpl.rarity)}</span>
                </div>
                <div class="treasure-counts">
                  <span>所持: <strong>${owned}個</strong>${stackNote}</span>
                  <span>累計発見: ${discovered}回</span>
                </div>
              </div>
            </div>
            <div class="treasure-effect${isAbyss ? ' abyss-effect' : isStarlight ? ' starlight-effect' : ''}">${escapeHtml(tpl.shortEffect)}${escapeHtml(activeExtraNote)}</div>
            <div class="treasure-lore">${escapeHtml(tpl.lore)}</div>
            <div class="treasure-card-footer">
              <span>入手先: ${escapeHtml(tpl.sourceHint)}</span>
              ${sellButton}
            </div>
          </div>
        `;
      })
      .join('');

    const relicCount = ABYSS_RELIC_LIST.length;
    const starlightRelicCount = STARLIGHT_RELIC_LIST.length;
    const gemCount = TREASURE_LIST.filter((t) => t.category === 'gem').length;
    const curioCount = TREASURE_LIST.filter((t) => t.category === 'curio').length;
    const currentMaxStarlight = BASE_MAX_STARLIGHT + bonuses.bonusMaxStarlight;

    return `
      <div class="treasure-summary-bar">
        <div class="treasure-summary-head">
          <div class="treasure-progress-badge">
            💎 お宝・収集品図鑑：${discoveredTypes} / ${TREASURE_LIST.length} 種 発見済
          </div>
          <div class="treasure-starlight-progress-badge">
            ✨ 星力レリック：${discoveredStarlight} / ${starlightRelicCount} 種
          </div>
          <div class="treasure-abyss-progress-badge">
            🌌 深淵限定レリック：${discoveredAbyss} / ${relicCount} 種
          </div>
        </div>
        <div class="treasure-bonus-pills">
          <span class="bonus-pill ${bonuses.bonusMaxHp > 0 ? 'active' : ''}">❤️ 最大HP +${bonuses.bonusMaxHp}</span>
          <span class="bonus-pill ${bonuses.bonusStartStrength > 0 ? 'active' : ''}">⚔️ 初期攻撃 +${bonuses.bonusStartStrength}</span>
          <span class="bonus-pill ${bonuses.bonusStartBlock + bonuses.abyssStartBlock > 0 ? 'active' : ''}">🛡️ 初期防御 +${bonuses.bonusStartBlock + bonuses.abyssStartBlock}</span>
          <span class="bonus-pill ${bonuses.bonusStartReflect + bonuses.abyssStartReflect > 0 ? 'active' : ''}">🌵 初期反射 +${bonuses.bonusStartReflect + bonuses.abyssStartReflect}</span>
          <span class="bonus-pill ${bonuses.firstAttackBonusDamage > 0 ? 'active' : ''}">✴️ 初撃強化 +${bonuses.firstAttackBonusDamage}</span>
          <span class="bonus-pill ${bonuses.bonusFirstTurnDraw + bonuses.abyssStartDraw > 0 ? 'active' : ''}">⏱️ 1Tドロー +${bonuses.bonusFirstTurnDraw + bonuses.abyssStartDraw}</span>
          <span class="bonus-pill ${bonuses.postBattleHeal > 0 ? 'active' : ''}">🔔 勝利回復 +${bonuses.postBattleHeal}</span>
          <span class="bonus-pill ${bonuses.lootRarityBonusPercent > 0 ? 'active' : ''}">💠 レア率 +${bonuses.lootRarityBonusPercent}%</span>
          <span class="bonus-pill ${bonuses.goldBonusPercent > 0 ? 'active' : ''}">💰 獲得G +${bonuses.goldBonusPercent}%</span>
          <span class="bonus-pill ${bonuses.upgradeDiscountPercent > 0 ? 'active' : ''}">🔨 強化割引 -${bonuses.upgradeDiscountPercent}%</span>
        </div>
        <div class="treasure-starlight-bonus-row">
          <span class="treasure-starlight-row-label">✨ 星力レリック発動効果:</span>
          <div class="treasure-bonus-pills">
            <span class="bonus-pill starlight-pill ${bonuses.bonusMaxStarlight > 0 ? 'active' : ''}" title="星穹の貯星器：星力チャージ最大値＆戦闘開始時の星力アップ">🪐 星力上限 ${currentMaxStarlight} (+${bonuses.bonusMaxStarlight}) / 初期+${bonuses.bonusStartStarlight}</span>
            <span class="bonus-pill starlight-pill ${bonuses.bonusTurnStartStarlight > 0 ? 'active' : ''}" title="月光の星力炉：毎ターン開始時に星力獲得＆星力獲得量アップ">🌙 毎T星力 +${bonuses.bonusTurnStartStarlight} / 獲得+${bonuses.bonusStarlightGainAmp}</span>
            <span class="bonus-pill starlight-pill ${bonuses.starlightTurnStartAmplify > 0 ? 'active' : ''}" title="星辰共鳴の増幅鏡：ターン開始時に所持星力を1.5倍増幅＆星力5以上で攻撃力+1">💫 ターン開始${bonuses.starlightTurnStartAmplify > 0 ? '1.5倍増幅' : '未解放'} / 星力5+攻+${bonuses.starlightTurnStartStrength}</span>
            <span class="bonus-pill starlight-pill ${bonuses.starlightSpendDamagePerPoint > 0 ? 'active' : ''}" title="流星解放の護符：星力消費時に消費1につきブロック＆追加ダメージ">☄️ 消費時 盾+${bonuses.starlightSpendBlockPerPoint} / 追撃+${bonuses.starlightSpendDamagePerPoint}</span>
          </div>
        </div>
        <div class="treasure-abyss-bonus-row">
          <span class="treasure-abyss-row-label">🌌 深淵レリック発動効果:</span>
          <div class="treasure-bonus-pills">
            <span class="bonus-pill abyss-pill ${bonuses.firstCardEnergyGain > 0 ? 'active' : ''}" title="深淵の星冠：毎ターン最初のカード使用時にエナジー+1">👑 初手エナジー +${bonuses.firstCardEnergyGain}</span>
            <span class="bonus-pill abyss-pill ${bonuses.abyssStartDraw > 0 ? 'active' : ''}" title="虚空の懐中星盤：戦闘開始時に+2ドロー＆ブロック+8">🧭 星盤 +${bonuses.abyssStartDraw}枚/+${bonuses.abyssStartBlock}盾</span>
            <span class="bonus-pill abyss-pill ${bonuses.bossEliteDamageBonusPercent > 0 ? 'active' : ''}" title="深淵殺しの魔爪：ボス・エリートへの与ダメージ増加">🗡️ 強敵与ダメ +${bonuses.bossEliteDamageBonusPercent}%</span>
            <span class="bonus-pill abyss-pill ${bonuses.combo3StrengthGain > 0 ? 'active' : ''}" title="星屑の連環指輪：3枚使用ごと攻撃+1＆手札破棄ごと防御+3">💍 3連撃攻+${bonuses.combo3StrengthGain} / 破棄盾+${bonuses.discardBlockGain}</span>
            <span class="bonus-pill abyss-pill ${bonuses.bloodCostBlockGain > 0 ? 'active' : ''}" title="深紅の反射聖杯：HP消費時ブロック+5・攻撃+1＆初期反射+6">🏆 HP消費防+${bonuses.bloodCostBlockGain}/攻+${bonuses.bloodCostStrengthGain}・反射+${bonuses.abyssStartReflect}</span>
          </div>
        </div>
      </div>
      <div class="hub-toolbar">
        <div class="hub-toolbar-left">
          <strong style="font-size:14px;margin-right:4px;">カテゴリ絞り込み</strong>
          <button type="button" class="filter-chip ${c.treasureFilter === 'all' ? 'active' : ''}" data-action="treasure-filter" data-value="all">すべて (${TREASURE_LIST.length})</button>
          <button type="button" class="filter-chip starlight-filter-chip ${c.treasureFilter === 'starlight' ? 'active' : ''}" data-action="treasure-filter" data-value="starlight">✨ 星力レリック (${starlightRelicCount})</button>
          <button type="button" class="filter-chip abyss-filter-chip ${c.treasureFilter === 'relic' ? 'active' : ''}" data-action="treasure-filter" data-value="relic">🌌 深淵限定レリック (${relicCount})</button>
          <button type="button" class="filter-chip ${c.treasureFilter === 'gem' ? 'active' : ''}" data-action="treasure-filter" data-value="gem">宝石・遺物 (${gemCount})</button>
          <button type="button" class="filter-chip ${c.treasureFilter === 'curio' ? 'active' : ''}" data-action="treasure-filter" data-value="curio">収集品・売却可 (${curioCount})</button>
        </div>
      </div>
      <div class="scroll-area" data-scroll-key="hub-treasure-list">
        <div class="treasure-grid">
          ${cardsHtml}
        </div>
      </div>
    `;
  }

  private renderTreasureDiscoveryBox(info: FoundTreasureInfo | null, lavish = false): string {
    if (!info) return '';
    const tpl = TREASURE_TEMPLATES[info.treasureId];
    if (!tpl) return '';
    const isAbyss = Boolean(tpl.abyssExclusive);
    const isStarlight = Boolean(tpl.starlightRelic);
    const extraClass = `${lavish ? ' boss-treasure-reveal' : ''}${isAbyss ? ' is-abyss-exclusive' : isStarlight ? ' is-starlight-relic' : ''}`;
    const badgeHtml = isAbyss
      ? info.isFirstDiscovery
        ? '<span class="treasure-new-badge abyss">🌌 NEW! 深淵限定 初発見</span>'
        : '<span class="treasure-new-badge abyss">🌌 深淵限定レリック獲得！</span>'
      : isStarlight
        ? info.isFirstDiscovery
          ? '<span class="treasure-new-badge starlight">✨ NEW! 星力レリック初発見</span>'
          : '<span class="treasure-new-badge starlight">✨ 星力レリック獲得！</span>'
        : info.isFirstDiscovery
          ? '<span class="treasure-new-badge">NEW! 初発見</span>'
          : lavish
            ? '<span class="treasure-new-badge">✨ レア秘宝獲得！</span>'
            : '';
    return `
      <div class="treasure-discovery-box${extraClass}" style="--treasure-accent:${tpl.accentColor};">
        <div class="treasure-icon-orb">${tpl.icon}</div>
        <div class="treasure-discovery-body">
          <div class="treasure-discovery-title">
            ${badgeHtml}
            <span>${escapeHtml(tpl.name)}</span>
            ${isAbyss ? '<span class="treasure-abyss-badge">🌌 深淵限定</span>' : isStarlight ? '<span class="treasure-starlight-badge">✨ 星力レリック</span>' : ''}
            <span class="treasure-cat-tag ${tpl.category}">${getTreasureCategoryLabel(tpl.category)}</span>
          </div>
          <div class="treasure-discovery-effect">${escapeHtml(tpl.shortEffect)}</div>
          <div class="treasure-discovery-lore">${escapeHtml(tpl.lore)}</div>
        </div>
      </div>
    `;
  }

  private renderStageTab(): string {
    const c = this.controller;
    const activeDeck = c.getActiveDeck();
    const deckValid = c.isDeckValid();
    const deckCount = activeDeck.cardUids.length;
    const deckStatus = this.getDeckCountStatus(deckCount);

    const deckChipsHtml = c.progress.decks
      .map((slot, idx) => {
        const isActive = idx === c.progress.activeDeckIndex;
        const slotStatus = this.getDeckCountStatus(slot.cardUids.length);
        return `
          <button
            type="button"
            class="stage-deck-chip ${isActive ? 'active' : ''} ${slotStatus.status}"
            data-action="select-deck"
            data-deck-index="${idx}"
          >
            <span>${escapeHtml(slot.name)}</span>
            <span class="stage-deck-chip-count">${slot.cardUids.length}/${DECK_SIZE}</span>
          </button>
        `;
      })
      .join('');

    const stageDeckBar = `
      <div class="stage-deck-bar">
        <span class="stage-deck-label">⚔️ 出撃デッキ:</span>
        <div class="stage-deck-chips">${deckChipsHtml}</div>
      </div>
    `;

    const warnBanner = !deckValid
      ? `<div class="deck-warning-banner ${deckStatus.status === 'over' ? 'is-over' : ''}">
          <span>⚠ 出撃できません：「${escapeHtml(activeDeck.name)}」を${DECK_SIZE}枚ちょうどに調整してください（現在 <strong>${deckCount} / ${DECK_SIZE} 枚</strong>・${deckStatus.note}）</span>
          <button type="button" class="btn btn-sm deck-warn-jump-btn" data-action="tab-deck">🃏 デッキ編成へ</button>
        </div>`
      : '';

    const bonuses = c.getPassiveBonuses();
    const epicPrismBonusPct = Math.round(bonuses.lootRarityBonusPercent * 0.5);

    const chaptersHtml = STAGE_CHAPTERS.map((chapter) => {
      const chapterStages = STAGES.filter((s) => chapter.stageIds.includes(s.id));
      const themeClass =
        chapter.theme === 'starlight'
          ? 'theme-starlight'
          : chapter.theme === 'fortress'
            ? 'theme-fortress'
            : chapter.theme === 'combo'
              ? 'theme-combo'
              : chapter.theme === 'blood'
                ? 'theme-blood'
                : chapter.theme === 'discard'
                  ? 'theme-discard'
                  : 'theme-basic';
      return `
        <section class="chapter-section ${themeClass}">
          <div class="chapter-header">
            <div class="chapter-title-row">
              <span class="chapter-title">${escapeHtml(chapter.title)}</span>
              <span class="chapter-range">${escapeHtml(chapter.rangeLabel)}</span>
            </div>
            <span class="chapter-theme-pill ${themeClass}">🎴 ドロップテーマ: ${escapeHtml(chapter.lootThemeLabel)}</span>
          </div>
          <div class="chapter-desc">${escapeHtml(chapter.description)}</div>
          <div class="stage-grid">
            ${chapterStages
              .map((stage) => {
                const unlocked = stage.id <= c.progress.unlockedStage;
                const cleared = c.progress.clearedStages.includes(stage.id);
                const bossName = stage.waves[stage.waves.length - 1]?.name ?? '';
                const btnClass = !unlocked
                  ? 'btn'
                  : deckValid
                    ? 'btn btn-primary'
                    : 'btn deck-invalid-btn';
                const btnLabel = !unlocked
                  ? '🔒 未解放'
                  : !deckValid
                    ? `デッキ${DECK_SIZE}枚に調整（${deckStatus.shortAction}）`
                    : '⚔️ このステージへ挑む';
                return `
                  <div class="stage-card ${themeClass} ${unlocked ? '' : 'locked'}">
                    <div class="stage-name">
                      ${escapeHtml(stage.name)} ${cleared ? '<span style="color:#4ade80;font-size:12px;">✓ クリア済</span>' : ''}
                    </div>
                    <div class="stage-meta">
                      <div>${escapeHtml(stage.subtitle)}</div>
                      <div>目安: ${escapeHtml(stage.recommendedDeckLevel)} / 全${stage.waves.length}戦</div>
                      <div>ボス: ${escapeHtml(bossName)}</div>
                      <div style="color:#fde68a;">報酬目安: ${stage.goldRewardMin}〜${stage.goldRewardMax}G / エピック率 ${Math.round(stage.epicChance * 100)}%${epicPrismBonusPct > 0 ? ` <span style="color:#f0abfc;">(+${epicPrismBonusPct}%)</span>` : ''}</div>
                    </div>
                    <button
                      type="button"
                      class="${btnClass}"
                      data-action="enter-stage"
                      data-stage-id="${stage.id}"
                      ${!unlocked ? 'disabled' : ''}
                      ${unlocked && !deckValid ? 'aria-disabled="true"' : ''}
                    >
                      ${btnLabel}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      `;
    }).join('');

    const bestFloor = c.progress.endlessBestFloor;
    const endlessRecordLabel = bestFloor > 0 ? `第${bestFloor}階層` : '未挑戦';

    const endlessHtml = `
      <section class="endless-section" aria-label="無限の深淵（エンドレスモード）">
        <div class="endless-section-header">
          <div class="endless-title-group">
            <span class="endless-title">🌌 無限の深淵（エンドレス）</span>
            <span class="endless-badge">♾️ ステージ30以上・超高難度エンドコンテンツ</span>
          </div>
          <span class="endless-record-pill">🏆 最高到達: ${endlessRecordLabel}</span>
        </div>
        <div class="endless-body">
          <div class="endless-copy">
            <div>
              第1階層からステージ30以上の強敵・ボスが待ち受ける超高難度エンドコンテンツ！強化を極めた${DECK_SIZE}枚デッキとコンボがどこまで通用するか挑め。
              敗北しても獲得したカード・ゴールド・お宝はすべて持ち帰れ、途中中断セーブにも対応しています。
            </div>
            <div class="endless-meta-row">
              <span class="endless-meta-chip blessing-chip">✨ 毎3階層・ボス撃破後: 深淵の祝福（ラン限定パッシブ）</span>
              <span class="endless-meta-chip relic-chip">👑 深淵限定レリック5種ドロップ（永続パッシブ）</span>
              <span class="endless-meta-chip">🔥 第1階層からステージ30以上の強敵</span>
              <span class="endless-meta-chip">⚡ 毎3階層: 強敵エリート / 毎5階層: 形態変化ボス</span>
              <span class="endless-meta-chip">⛏️ 道中で採掘・泉・行商人発生</span>
              <span class="endless-meta-chip">🎴 全6章カード＋超高確率エピックドロップ</span>
            </div>
          </div>
          <button
            type="button"
            class="btn endless-cta-btn ${deckValid ? '' : 'deck-invalid-btn'}"
            data-action="enter-endless"
            ${deckValid ? '' : 'aria-disabled="true"'}
          >
            ${deckValid ? '♾️ 無限の深淵へ挑む' : `デッキ${DECK_SIZE}枚に調整（${deckStatus.shortAction}）`}
          </button>
        </div>
      </section>
    `;

    return `
      ${stageDeckBar}
      ${warnBanner}
      <div class="scroll-area" data-scroll-key="hub-stage-list">
        <div class="chapter-list">
          ${endlessHtml}
          ${chaptersHtml}
        </div>
      </div>
    `;
  }

  private formatEnemyIntentUi(
    intent: EnemyIntent,
    enemy: BattleEnemyState,
    playerVulnerable: boolean,
  ): {
    cssClass: string;
    icon: string;
    mainText: string;
    subHint: string;
    tooltip: string;
  } {
    const rawDmg = Math.max(0, intent.value + enemy.strength);
    const liveDmg = playerVulnerable ? Math.floor(rawDmg * 1.5) : rawDmg;
    const hits = intent.hits ?? 1;
    const dmgStr = hits > 1 ? `${liveDmg}×${hits}` : `${liveDmg}`;
    const vulnTag = playerVulnerable ? '（脆弱1.5倍）' : '';

    const debuffParts: string[] = [];
    if ((intent.debuffWeak ?? 0) > 0) debuffParts.push(`弱体${intent.debuffWeak}T`);
    if ((intent.debuffVulnerable ?? 0) > 0) debuffParts.push(`脆弱${intent.debuffVulnerable}T`);
    const debuffStr = debuffParts.join('・');

    const statusCardName = intent.statusCardId
      ? CARD_TEMPLATES[intent.statusCardId]?.name ?? '呪い'
      : '';
    const statusCardCount = intent.statusCardCount ?? 1;
    const statusDestLabel = intent.statusCardDest === 'draw' ? '山札' : '捨て札';

    switch (intent.type) {
      case 'attack':
      case 'multi_attack': {
        const isCharged = Boolean(intent.isChargedAttack);
        const extras: string[] = [];
        if (intent.statusCardId) extras.push(`${statusCardName}×${statusCardCount}`);
        if (debuffStr) extras.push(debuffStr);
        if ((intent.healValue ?? 0) > 0) extras.push(`吸収+${intent.healValue}`);
        const extraSuffix = extras.length > 0 ? ` + ${extras.join('・')}` : '';
        return {
          cssClass: isCharged ? 'charged-attack' : 'attack',
          icon: isCharged ? '💥' : '⚔️',
          mainText: `${intent.label} ${dmgStr}${extraSuffix}`,
          subHint: isCharged
            ? `🔥 必殺の大技！防御・反射で備えよ${vulnTag}`
            : playerVulnerable
              ? '💔 脆弱により被ダメージ1.5倍！'
              : '',
          tooltip: `${liveDmg}ダメージ${hits > 1 ? `×${hits}回` : ''}${vulnTag}${extraSuffix}`,
        };
      }
      case 'attack_defend': {
        const blk = intent.blockValue ?? 0;
        return {
          cssClass: 'hybrid',
          icon: '⚔️🛡️',
          mainText: `${intent.label} ${dmgStr} / 盾${blk}`,
          subHint: playerVulnerable ? '💔 脆弱により被ダメージ1.5倍！' : '',
          tooltip: `${liveDmg}ダメージ${hits > 1 ? `×${hits}回` : ''}${vulnTag}と同時にブロック+${blk}を獲得`,
        };
      }
      case 'defend': {
        const extraStr = (intent.strengthValue ?? 0) > 0 ? ` / 攻+${intent.strengthValue}` : '';
        return {
          cssClass: 'defend',
          icon: '🛡️',
          mainText: `${intent.label} 盾${intent.value}${extraStr}`,
          subHint: '',
          tooltip: `敵がブロック+${intent.value}を獲得${extraStr}`,
        };
      }
      case 'buff': {
        const extras: string[] = [];
        if ((intent.blockValue ?? 0) > 0) extras.push(`盾${intent.blockValue}`);
        if ((intent.thornsValue ?? 0) > 0) extras.push(`棘+${intent.thornsValue}`);
        if ((intent.enemySelfDamage ?? 0) > 0) extras.push(`自傷-${intent.enemySelfDamage}`);
        const extraStr = extras.length > 0 ? ` / ${extras.join('・')}` : '';
        return {
          cssClass: 'buff',
          icon: '🔥',
          mainText: `${intent.label} 攻+${intent.value}${extraStr}`,
          subHint: (intent.enemySelfDamage ?? 0) > 0 ? '🩸 自らのHPを捧げて大幅強化！' : '',
          tooltip: `敵の攻撃力が+${intent.value}上昇${extraStr}`,
        };
      }
      case 'thorns': {
        const blk = intent.blockValue ?? 0;
        const turns = intent.thornsTurns ?? 2;
        return {
          cssClass: 'thorns',
          icon: '🌵',
          mainText: `${intent.label} 棘+${intent.value}${blk > 0 ? ` / 盾${blk}` : ''}`,
          subHint: `攻撃すると反撃ダメージ（${turns}T）`,
          tooltip: `敵が棘+${intent.value}（${turns}ターン）を獲得。攻撃するたびに反撃ダメージを受ける${blk > 0 ? `／ブロック+${blk}` : ''}`,
        };
      }
      case 'debuff': {
        const extras: string[] = [];
        if ((intent.blockValue ?? 0) > 0) extras.push(`盾${intent.blockValue}`);
        if (intent.statusCardId) extras.push(`${statusCardName}×${statusCardCount}`);
        const extraStr = extras.length > 0 ? ` / ${extras.join('・')}` : '';
        return {
          cssClass: 'debuff',
          icon: '💀',
          mainText: `${intent.label} ${debuffStr}${extraStr}`,
          subHint: '',
          tooltip: `プレイヤーに${debuffStr}を付与${extraStr}`,
        };
      }
      case 'attack_debuff': {
        const extras: string[] = [];
        if (debuffStr) extras.push(debuffStr);
        if (intent.statusCardId) extras.push(`${statusCardName}×${statusCardCount}`);
        if ((intent.healValue ?? 0) > 0) extras.push(`吸収+${intent.healValue}`);
        const extraStr = extras.join('・');
        return {
          cssClass: 'attack-debuff',
          icon: '⚔️💀',
          mainText: `${intent.label} ${dmgStr}${extraStr ? ` + ${extraStr}` : ''}`,
          subHint: playerVulnerable ? '💔 脆弱により被ダメージ1.5倍！' : '',
          tooltip: `${liveDmg}ダメージ${hits > 1 ? `×${hits}回` : ''}${vulnTag}${extraStr ? `＋${extraStr}` : ''}`,
        };
      }
      case 'curse': {
        const blk = intent.blockValue ?? 0;
        return {
          cssClass: 'curse',
          icon: '🌀',
          mainText: `${intent.label} (${statusCardName}×${statusCardCount})${blk > 0 ? ` / 盾${blk}` : ''}`,
          subHint: `${statusDestLabel}に妨害カードを混入`,
          tooltip: `プレイヤーの${statusDestLabel}に「${statusCardName}」を${statusCardCount}枚混ぜる`,
        };
      }
      case 'charge': {
        const extras: string[] = [];
        if ((intent.blockValue ?? 0) > 0) extras.push(`盾${intent.blockValue}`);
        if ((intent.strengthValue ?? 0) > 0) extras.push(`攻+${intent.strengthValue}`);
        const extraStr = extras.length > 0 ? ` (${extras.join('・')})` : '';
        return {
          cssClass: 'charge',
          icon: '⚠️',
          mainText: `${intent.label}${extraStr}`,
          subHint: '次ターンに強力な大技！防御を固めよ',
          tooltip: `大技の溜め行動${extraStr}。次のターンに非常に強力な攻撃を放つ！`,
        };
      }
    }
  }

  private renderActiveBlessingsHud(
    activeBlessings: Record<string, number>,
    revivesRemaining: number,
    compact = false,
  ): string {
    const entries = ABYSS_BLESSING_LIST.filter((tpl) => (activeBlessings[tpl.id] ?? 0) > 0);
    const totalStacks = getTotalBlessingStacks(activeBlessings);

    if (entries.length === 0) {
      return `
        <button
          type="button"
          class="blessing-hud-btn empty ${compact ? 'compact' : ''}"
          data-action="toggle-blessing-drawer"
          title="深淵の祝福：毎3階層・ボス撃破後に獲得できるラン限定パッシブ"
        >
          <span class="blessing-hud-label">✨ 深淵の祝福</span>
          <span class="blessing-hud-count">0</span>
        </button>
      `;
    }

    const iconsHtml = entries
      .slice(0, compact ? 5 : 6)
      .map((tpl) => {
        const stacks = activeBlessings[tpl.id] ?? 0;
        const extraSoul =
          tpl.id === 'indomitable_soul' ? `（残り発動 ${revivesRemaining}回）` : '';
        const tip = `${tpl.name} Lv.${stacks}：${formatBlessingEffectAtStack(tpl, stacks)}${extraSoul}`;
        return `
          <span
            class="blessing-hud-icon-chip rarity-${tpl.rarity}"
            style="--blessing-accent:${tpl.accentColor};"
            title="${escapeHtml(tip)}"
          >
            <span>${tpl.icon}</span>${stacks > 1 ? `<span class="blessing-hud-stack">×${stacks}</span>` : ''}
          </span>
        `;
      })
      .join('');

    const moreHtml =
      entries.length > (compact ? 5 : 6)
        ? `<span class="blessing-hud-more">+${entries.length - (compact ? 5 : 6)}</span>`
        : '';

    return `
      <button
        type="button"
        class="blessing-hud-btn active ${compact ? 'compact' : ''}"
        data-action="toggle-blessing-drawer"
        title="タップ / クリックで発動中の深淵の祝福一覧を確認"
      >
        <span class="blessing-hud-label">✨ 祝福</span>
        <span class="blessing-hud-icons">${iconsHtml}${moreHtml}</span>
        <span class="blessing-hud-count">${totalStacks}</span>
      </button>
    `;
  }

  private renderBlessingDrawerModal(
    activeBlessings: Record<string, number>,
    revivesRemaining: number,
  ): string {
    if (!this.blessingDrawerOpen) return '';
    const entries = ABYSS_BLESSING_LIST.filter((tpl) => (activeBlessings[tpl.id] ?? 0) > 0);
    const totalStacks = getTotalBlessingStacks(activeBlessings);

    const listHtml =
      entries.length === 0
        ? `
          <div class="blessing-drawer-empty">
            <div class="blessing-drawer-empty-icon">🌌</div>
            <div>まだ「深淵の祝福」を獲得していません。</div>
            <div class="blessing-drawer-empty-sub">毎3階層（第3・6・9…階層）およびボス撃破後（第5・10…階層）に特別な祝福を選べます！</div>
          </div>
        `
        : `
          <div class="blessing-drawer-list">
            ${entries
              .map((tpl) => {
                const stacks = activeBlessings[tpl.id] ?? 0;
                const soulNote =
                  tpl.id === 'indomitable_soul'
                    ? `<div class="blessing-drawer-soul-note">残り発動可能回数: <strong>${revivesRemaining}回</strong></div>`
                    : '';
                return `
                  <div class="blessing-drawer-item rarity-${tpl.rarity}" style="--blessing-accent:${tpl.accentColor};">
                    <div class="blessing-drawer-orb">${tpl.icon}</div>
                    <div class="blessing-drawer-body">
                      <div class="blessing-drawer-head">
                        <span class="blessing-drawer-name">${escapeHtml(tpl.name)}</span>
                        <span class="blessing-rarity-pill ${tpl.rarity}">${getBlessingRarityLabel(tpl.rarity)}</span>
                        <span class="blessing-stack-pill">Lv.${stacks}</span>
                      </div>
                      <div class="blessing-drawer-effect">${escapeHtml(formatBlessingEffectAtStack(tpl, stacks))}</div>
                      ${soulNote}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;

    return `
      <div class="modal-backdrop blessing-drawer-backdrop interactive" data-action="close-blessing-drawer">
        <div class="modal-box blessing-drawer-box" onclick="event.stopPropagation()">
          <div class="blessing-drawer-top">
            <div>
              <div class="blessing-kicker">✦ 無限の深淵・ラン限定パッシブ ✦</div>
              <h2 class="modal-title" style="margin:2px 0 0;">✨ 発動中の深淵の祝福（計 ${totalStacks}個）</h2>
            </div>
            <button type="button" class="btn btn-sm" data-action="close-blessing-drawer">✕ 閉じる</button>
          </div>
          ${listHtml}
          <div class="blessing-drawer-footer-note">※ 深淵の祝福はこの挑戦中ずっと有効です（拠点へ帰還または敗北するとリセットされます）</div>
        </div>
      </div>
    `;
  }

  private renderBattleScreen(muteLabel: string): string {
    const b = this.controller.battle;
    if (!b) return '';

    if (this.lastBattlePhase !== b.phase) {
      if (b.phase !== 'victory') {
        this.rewardRevealInstant = false;
      }
      if (b.phase === 'blessing') {
        this.blessingDrawerOpen = false;
      }
      this.lastBattlePhase = b.phase;
    }

    const stage = STAGES.find((s) => s.id === b.stageId) ?? STAGES[0];
    const bestFloor = this.controller.progress.endlessBestFloor;
    const isEndless = b.isEndless;
    const endlessNextHasBlessing = isEndless && shouldTriggerEndlessBlessing(b.endlessFloor);
    const endlessNextHasEvent = isEndless && shouldTriggerEndlessEvent(b.endlessFloor);
    const bonuses = this.controller.getPassiveBonuses();
    const blessingBonuses = this.controller.getEndlessBlessingBonuses();
    const firstCardFree = this.controller.isFirstCardFreeActive();
    const activeFirstAttackBonus = !b.firstAttackUsedThisTurn ? bonuses.firstAttackBonusDamage : 0;
    const totalBlessingStacks = isEndless ? getTotalBlessingStacks(b.endlessBlessings) : 0;
    const playerPct = Math.max(0, Math.min(100, (b.playerHp / b.playerMaxHp) * 100));
    const enemyPct = Math.max(0, Math.min(100, (b.enemy.hp / b.enemy.maxHp) * 100));

    const intentUi = this.formatEnemyIntentUi(
      b.enemy.currentIntent,
      b.enemy,
      b.playerVulnerableTurns > 0,
    );

    let modalHtml = '';
    if (b.phase === 'boss_defeat') {
      modalHtml = `
        <div class="boss-defeat-overlay interactive" data-action="skip-boss-defeat" role="button" tabindex="0" aria-label="ボス撃破演出をスキップして報酬へ進む">
          <div class="boss-defeat-slash-banner">
            <div class="boss-defeat-kicker">${isEndless ? `⚡ 無限の深淵 第${b.endlessFloor}階層ボス討伐 ⚡` : '⚡ 形態変化ボス討伐 ⚡'}</div>
            <div class="boss-defeat-title">BOSS撃破！</div>
            <div class="boss-defeat-sub">${escapeHtml(b.enemy.template.name)} を完全撃破！</div>
          </div>
          <div class="boss-defeat-skip-pill">タップで報酬へ進む ➔</div>
        </div>
      `;
    } else if (b.phase === 'victory') {
      if (b.isBossVictory) {
        const lootSlotsHtml = b.lastLootCards
          .map((card, idx) => {
            const delaySec = (0.3 + idx * 0.17).toFixed(2);
            const ribbon =
              card.rarity === 'epic'
                ? '<span class="loot-rarity-ribbon epic">✦ エピック！ ✦</span>'
                : card.rarity === 'rare'
                  ? '<span class="loot-rarity-ribbon rare">★ レア</span>'
                  : '';
            return `
              <div class="loot-reveal-slot rarity-${card.rarity}" style="--reveal-delay:${delaySec}s;">
                ${ribbon}
                ${this.renderCardHtml(card)}
              </div>
            `;
          })
          .join('');

        const stageBadgeHtml = isEndless
          ? `<span class="victory-unlock-pill">♾️ 第${b.endlessFloor}階層 突破！</span>${
              b.endlessNewRecord && b.endlessFloor === bestFloor
                ? '<span class="endless-new-record-badge">🌟 最高記録更新！</span>'
                : ''
            }`
          : b.stageJustUnlocked
            ? '<span class="victory-unlock-pill">🔓 新ステージ解放！</span>'
            : b.waveIndex + 1 >= b.totalWaves
              ? '<span class="victory-unlock-pill">🌟 ステージクリア！</span>'
              : '';

        const bossNextLabel = isEndless
          ? endlessNextHasBlessing
            ? `✨ 深淵の祝福を選ぶ（次: 第${b.endlessFloor + 1}階層） ➔`
            : endlessNextHasEvent
              ? `探索イベントへ進む（次: 第${b.endlessFloor + 1}階層） ➔`
              : `第${b.endlessFloor + 1}階層へ進む ➔`
          : b.waveIndex + 1 < b.totalWaves
            ? '次へ進む ➔'
            : '🏆 報酬を受け取って拠点へ戻る';

        modalHtml = `
          <div class="modal-backdrop boss-victory-backdrop interactive">
            <div class="modal-box victory boss-victory ${this.rewardRevealInstant ? 'reveal-instant' : ''}" data-action="reveal-rewards-now">
              <div class="boss-victory-header">
                <div class="boss-victory-kicker">${isEndless ? `✨ 無限の深淵・第${b.endlessFloor}階層 BOSS撃破！ ✨` : '✨ BOSS撃破！ ✨'}</div>
                <h2 class="modal-title boss-victory-title">🏆 大勝利！ 🏆</h2>
                <p class="modal-subtitle">${escapeHtml(b.enemy.template.name)} を打ち倒し、深淵の秘宝を獲得した！</p>
                <div class="boss-victory-reward-pills">
                  <span class="victory-gold-pill">💰 +${b.lastVictoryGold}G</span>
                  ${b.lastVictoryHeal > 0 ? `<span class="victory-heal-pill">🔔 星猫の鈴 HP +${b.lastVictoryHeal}</span>` : ''}
                  ${b.lastVictoryBlessingHeal > 0 ? `<span class="victory-heal-pill">💚 深淵の再生 HP +${b.lastVictoryBlessingHeal}</span>` : ''}
                  ${stageBadgeHtml}
                </div>
              </div>
              ${this.renderTreasureDiscoveryBox(b.lastVictoryTreasure, true)}
              <div class="boss-loot-section-label">✨ ボス討伐報酬カード（所持カードに追加済） ✨</div>
              <div class="loot-row boss-loot-row">
                ${lootSlotsHtml}
              </div>
              <div class="boss-victory-actions modal-action-row">
                <button type="button" class="btn btn-primary boss-victory-cta" data-action="victory-next">
                  ${bossNextLabel}
                </button>
                ${
                  isEndless
                    ? '<button type="button" class="btn" data-action="return-hub">💾 中断して拠点へ戻る</button>'
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      } else {
        const nextLabel = isEndless
          ? endlessNextHasBlessing
            ? `✨ 深淵の祝福を選ぶ（次: 第${b.endlessFloor + 1}階層） ➔`
            : endlessNextHasEvent
              ? `探索イベントへ進む（次: 第${b.endlessFloor + 1}階層） ➔`
              : `第${b.endlessFloor + 1}階層へ進む ➔`
          : b.waveIndex + 1 < b.totalWaves
            ? '次へ進む ➔'
            : '拠点へ戻る';

        const endlessRecordPill = isEndless
          ? `<div class="boss-victory-reward-pills" style="margin-bottom:6px;">
              <span class="victory-unlock-pill">♾️ 第${b.endlessFloor}階層 突破！</span>
              <span class="stat-pill endless-best-pill">🏆 最高到達: 第${bestFloor}階層</span>
              ${b.endlessNewRecord && b.endlessFloor === bestFloor ? '<span class="endless-new-record-badge">🌟 最高記録更新！</span>' : ''}
            </div>`
          : '';

        modalHtml = `
          <div class="modal-backdrop interactive">
            <div class="modal-box victory">
              <h2 class="modal-title">${isEndless ? `🏆 第${b.endlessFloor}階層 勝利!` : '🏆 勝利!'}</h2>
              ${endlessRecordPill}
              <p class="modal-subtitle">
                ${escapeHtml(b.enemy.template.name)} を撃破！ 獲得ゴールド: <strong style="color:#fde68a;">+${b.lastVictoryGold}G</strong>${
                  b.lastVictoryHeal > 0
                    ? ` ／ <strong style="color:#6ee7b7;">🔔 星猫の鈴 HP +${b.lastVictoryHeal}回復</strong>`
                    : ''
                }${
                  b.lastVictoryBlessingHeal > 0
                    ? ` ／ <strong style="color:#6ee7b7;">💚 深淵の再生 HP +${b.lastVictoryBlessingHeal}回復</strong>`
                    : ''
                }
              </p>
              ${this.renderTreasureDiscoveryBox(b.lastVictoryTreasure)}
              <div style="font-size:13px;font-weight:700;color:#cbd5e1;">ドロップカード（所持カードに追加されました）</div>
              <div class="loot-row">
                ${b.lastLootCards.map((card) => this.renderCardHtml(card)).join('')}
              </div>
              <div class="modal-action-row">
                <button type="button" class="btn btn-primary" data-action="victory-next">
                  ${nextLabel}
                </button>
                ${
                  isEndless
                    ? '<button type="button" class="btn" data-action="return-hub">💾 中断して拠点へ戻る</button>'
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      }
    } else if (b.phase === 'blessing') {
      const selectedId = b.endlessBlessingSelectedId;
      const cardsHtml = b.endlessBlessingChoices
        .map((id) => {
          const tpl = ABYSS_BLESSINGS[id as AbyssBlessingId];
          if (!tpl) return '';
          const owned = b.endlessBlessings[tpl.id] ?? 0;
          const isChosen = selectedId === tpl.id;
          const isDimmed = Boolean(selectedId && !isChosen);
          const stackBadgeHtml =
            owned > 0 && !isChosen
              ? `<span class="blessing-upgrade-badge">所持 Lv.${owned} → Lv.${owned + 1}</span>`
              : isChosen
                ? `<span class="blessing-upgrade-badge chosen">✦ 獲得 Lv.${owned} ✦</span>`
                : '<span class="blessing-new-badge">NEW</span>';
          const upgradePreviewHtml =
            owned > 0 && !isChosen
              ? `<div class="blessing-card-preview">獲得後効果: ${escapeHtml(formatBlessingEffectAtStack(tpl, owned + 1))}</div>`
              : '';

          return `
            <button
              type="button"
              class="blessing-choice-card rarity-${tpl.rarity} ${isChosen ? 'is-chosen' : ''} ${isDimmed ? 'is-dimmed' : ''}"
              style="--blessing-accent:${tpl.accentColor};"
              data-action="choose-blessing"
              data-blessing-id="${escapeHtml(tpl.id)}"
              ${selectedId ? 'disabled' : ''}
            >
              <div class="blessing-card-glow" aria-hidden="true"></div>
              <div class="blessing-card-top">
                <span class="blessing-rarity-pill ${tpl.rarity}">${getBlessingRarityLabel(tpl.rarity)}</span>
                ${stackBadgeHtml}
              </div>
              <div class="blessing-icon-orb">${tpl.icon}</div>
              <div class="blessing-card-name">${escapeHtml(tpl.name)}</div>
              <div class="blessing-card-effect">${escapeHtml(tpl.shortDesc)}</div>
              ${upgradePreviewHtml}
              <div class="blessing-card-stack-hint">${escapeHtml(tpl.stackDesc)}</div>
              <div class="blessing-card-flavor">「${escapeHtml(tpl.flavor)}」</div>
              <div class="blessing-card-cta">${isChosen ? '✦ 祝福が宿った！ ✦' : '✨ この祝福を受ける'}</div>
            </button>
          `;
        })
        .join('');

      modalHtml = `
        <div class="modal-backdrop blessing-modal-backdrop interactive ${selectedId ? 'blessing-flash' : ''}">
          <div class="modal-box blessing-modal-box">
            <div class="blessing-modal-header">
              <div class="blessing-kicker">✦ 無限の深淵・第${b.endlessFloor}階層 突破恩恵 ✦</div>
              <h2 class="modal-title blessing-modal-title">🌌 深淵の祝福</h2>
              <p class="modal-subtitle">
                深淵の星辰が共鳴した。この挑戦中ずっと有効なパッシブ祝福を <strong>1つ</strong> 選んでください。
              </p>
            </div>
            <div class="blessing-cards-grid">
              ${cardsHtml}
            </div>
            <div class="blessing-modal-footer">
              <span class="blessing-footer-hint">
                ${
                  endlessNextHasEvent
                    ? `※ 祝福獲得後、探索イベントを経て第${b.endlessFloor + 1}階層へ進みます`
                    : `※ 祝福獲得後、第${b.endlessFloor + 1}階層へ進みます`
                }
              </span>
              <button type="button" class="btn btn-sm" data-action="return-hub" ${selectedId ? 'disabled' : ''}>
                💾 中断して拠点へ戻る
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (b.phase === 'defeat') {
      const endlessSummaryHtml = isEndless
        ? `
          <div class="endless-result-summary">
            <div class="endless-result-row">
              <span>到達階層</span>
              <span>第${b.endlessFloor}階層（${b.endlessRunDefeated}階層突破）</span>
            </div>
            <div class="endless-result-row">
              <span>🏆 最高到達記録</span>
              <span>
                ${bestFloor > 0 ? `第${bestFloor}階層` : '未記録'}
                ${b.endlessNewRecord ? '<span class="endless-new-record-badge" style="margin-left:6px;">🌟 新記録！</span>' : ''}
              </span>
            </div>
            <div class="endless-result-row">
              <span>今回の獲得ゴールド</span>
              <span style="color:#fde68a;">+${b.endlessRunGold}G</span>
            </div>
            ${
              totalBlessingStacks > 0
                ? `
              <div class="endless-result-row">
                <span>✨ 獲得した深淵の祝福</span>
                <span style="color:#d8b4fe;">${totalBlessingStacks}個（挑戦終了でリセット）</span>
              </div>
            `
                : ''
            }
          </div>
        `
        : '';

      modalHtml = `
        <div class="modal-backdrop interactive">
          <div class="modal-box defeat">
            <h2 class="modal-title">${isEndless ? '🌌 深淵探索終了...' : '敗北...'}</h2>
            ${endlessSummaryHtml}
            <p class="modal-subtitle">
              黒猫は拠点へ撤退しました。<br>
              手に入れたカード・ゴールド・お宝は失われません！デッキを強化して再挑戦しましょう。
            </p>
            <div class="modal-action-row">
              <button type="button" class="btn btn-primary" data-action="return-hub">拠点へ戻る</button>
              ${
                isEndless
                  ? '<button type="button" class="btn endless-cta-btn" data-action="enter-endless">♾️ もう一度挑む</button>'
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    } else if (b.phase === 'event') {
      const offer = b.merchantOffer;
      const tOffer = b.merchantTreasureOffer;
      const tOfferTpl = tOffer ? TREASURE_TEMPLATES[tOffer.treasureId] : null;
      const nextStepLabel = isEndless
        ? `第${b.endlessFloor + 1}階層`
        : `第${b.waveIndex + 2}戦`;
      const eventBlessingBar = isEndless
        ? `<div class="event-blessing-bar">${this.renderActiveBlessingsHud(b.endlessBlessings, b.endlessRevivesRemaining, true)}</div>`
        : '';
      modalHtml = `
        <div class="modal-backdrop interactive">
          <div class="modal-box">
            <h2 class="modal-title">${isEndless ? '✨ 深淵の探索イベント' : '✨ 洞窟の探索イベント'}</h2>
            ${eventBlessingBar}
            <p class="modal-subtitle">次の戦闘（${nextStepLabel}）の前に立ち寄る場所を選んでください（所持ゴールド: ${this.controller.progress.gold}G）</p>
            ${
              b.eventResolvedText
                ? `
                  <div style="padding:10px 14px;border-radius:10px;background:rgba(56,189,248,0.18);border:1px solid #38bdf8;color:#e0f2fe;font-weight:700;">${escapeHtml(b.eventResolvedText)}</div>
                  ${this.renderTreasureDiscoveryBox(b.eventFoundTreasure)}
                `
                : `
              <div class="event-options">
                <div class="event-choice-card">
                  <div class="event-choice-title">⛏ 気まぐれ採掘</div>
                  <div class="event-choice-desc">爪で鉱脈を引っ掻き、星屑の宝石・珍しいお宝・追加ゴールドを掘り出す。</div>
                  <button type="button" class="btn btn-cyan btn-sm" data-action="event-mining">採掘する</button>
                </div>
                <div class="event-choice-card">
                  <div class="event-choice-title">💧 祝福の泉</div>
                  <div class="event-choice-desc">HPを30%回復し、次の戦闘でデッキの1枚のコストを0にする。（稀に泉の底からお宝を発見）</div>
                  <button type="button" class="btn btn-cyan btn-sm" data-action="event-fountain">泉で休む</button>
                </div>
                ${
                  offer
                    ? `
                  <div class="event-choice-card">
                    <div class="event-choice-title">🎒 行商人の露店</div>
                    <div class="event-choice-desc">限定アフィックス付きカードを購入（${offer.price}G）</div>
                    ${this.renderCardHtml(offer.card)}
                    <button type="button" class="btn btn-primary btn-sm" data-action="event-buy" ${
                      this.controller.progress.gold >= offer.price && !offer.bought ? '' : 'disabled'
                    }>${offer.price}G で購入</button>
                    ${
                      tOffer && tOfferTpl
                        ? `
                      <div class="merchant-treasure-box${tOfferTpl.abyssExclusive ? ' is-abyss-exclusive' : tOfferTpl.starlightRelic ? ' is-starlight-relic' : ''}">
                        <div class="merchant-treasure-label">
                          ${tOfferTpl.icon} ${tOfferTpl.abyssExclusive ? '深淵限定レリック' : tOfferTpl.starlightRelic ? '星力レリック' : '掘り出し物'}：${escapeHtml(tOfferTpl.name)}
                          ${tOfferTpl.abyssExclusive ? '<span class="treasure-abyss-badge">🌌 深淵限定</span>' : tOfferTpl.starlightRelic ? '<span class="treasure-starlight-badge">✨ 星力レリック</span>' : ''}
                        </div>
                        <div style="font-size:11px;color:#cbd5e1;">${escapeHtml(tOfferTpl.shortEffect)}</div>
                        <button type="button" class="btn btn-cyan btn-sm" data-action="event-buy-treasure" ${
                          this.controller.progress.gold >= tOffer.price && !tOffer.bought ? '' : 'disabled'
                        }>${tOffer.price}G で${tOfferTpl.abyssExclusive || tOfferTpl.starlightRelic ? 'レリックを購入' : 'お宝を購入'}</button>
                      </div>
                    `
                        : ''
                    }
                  </div>
                `
                    : ''
                }
              </div>
            `
            }
            <div class="modal-action-row">
              <button type="button" class="btn btn-primary" data-action="event-continue">
                ${isEndless ? `第${b.endlessFloor + 1}階層へ進む ⚔️` : '次の戦闘へ進む ⚔️'}
              </button>
              ${
                isEndless
                  ? '<button type="button" class="btn" data-action="return-hub">💾 中断して拠点へ戻る</button>'
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    }

    const pd = b.pendingDiscard;
    const discardPromptHtml = pd
      ? `
        <div class="discard-prompt-bar">
          <span>🃏 捨てるカードを ${pd.requiredCount}枚 選択してください（${pd.selectedIndices.length} / ${pd.requiredCount}）</span>
          <div class="discard-prompt-actions">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              data-action="confirm-discard"
              ${pd.selectedIndices.length === pd.requiredCount ? '' : 'disabled'}
            >
              破棄して発動 (${pd.selectedIndices.length}/${pd.requiredCount})
            </button>
            <button type="button" class="btn btn-sm" data-action="cancel-discard">キャンセル</button>
          </div>
        </div>
      `
      : '';

    const isBoss = Boolean(b.enemy.template.isBoss);
    const isPhase2 = b.enemy.phase2Triggered;
    const isBossDefeating = b.phase === 'boss_defeat';
    const bgmMode = gameAudio.getBgmMode();
    const bgmPillHtml = isPhase2
      ? bgmMode === 'climax'
        ? '<span class="stat-pill boss-bgm-pill accelerated">🔥 決戦BGM加速中</span>'
        : '<span class="stat-pill boss-bgm-pill accelerated">🔥 BGM加速中</span>'
      : bgmMode === 'climax'
        ? isBoss
          ? '<span class="stat-pill boss-bgm-pill climax">🔥 決戦BGM</span>'
          : '<span class="stat-pill boss-bgm-pill climax">⚡ 強敵戦BGM</span>'
        : isBoss
          ? '<span class="stat-pill boss-bgm-pill">🎵 ボス戦BGM</span>'
          : '';
    const bossBannerHtml = b.bossBanner
      ? `
        <div class="boss-callout-banner ${b.bossBanner.kind}" role="status" aria-live="polite">
          <div class="boss-callout-inner">
            <div class="boss-callout-kicker">${b.bossBanner.kind === 'phase2' ? '⚡ 第二形態覚醒・BGM加速 ⚡' : '⚠️ 強敵出現 ⚠️'}</div>
            <div class="boss-callout-title">${escapeHtml(b.bossBanner.title)}</div>
            <div class="boss-callout-sub">${escapeHtml(b.bossBanner.subtitle)}</div>
          </div>
        </div>
      `
      : '';

    const introCutin = b.bossIntroCutin;
    const bossIntroCutinHtml = introCutin
      ? `
        <div
          class="boss-intro-cutin-overlay interactive ${introCutin.isMajorBoss ? 'is-major' : ''} ${introCutin.closing ? 'closing' : ''}"
          style="--boss-accent: ${introCutin.accentColor};"
          data-action="dismiss-boss-intro-cutin"
          role="button"
          tabindex="0"
          aria-label="深淵ボス登場演出をスキップ"
        >
          <div class="boss-intro-flash" aria-hidden="true"></div>
          <div class="boss-intro-rays" aria-hidden="true"></div>
          <div class="boss-intro-band">
            <div class="boss-intro-portrait-wrap">
              <div class="boss-intro-aura-ring" aria-hidden="true"></div>
              <img
                class="boss-intro-silhouette"
                src="assets/sprites/${escapeHtml(introCutin.spriteKey)}.png"
                alt=""
                aria-hidden="true"
              />
              <img
                class="boss-intro-sprite"
                src="assets/sprites/${escapeHtml(introCutin.spriteKey)}.png"
                alt="${escapeHtml(introCutin.bossName)}"
              />
            </div>
            <div class="boss-intro-copy">
              <div class="boss-intro-kicker">${escapeHtml(introCutin.kicker)}</div>
              <div class="boss-intro-title-tag">${introCutin.zoneIcon} ${escapeHtml(introCutin.zoneName)} ／ ${escapeHtml(introCutin.bossTitle)}</div>
              <div class="boss-intro-boss-name">${escapeHtml(introCutin.bossName)}</div>
              <div class="boss-intro-subtitle">${escapeHtml(introCutin.subtitle)}</div>
            </div>
          </div>
          <div class="boss-intro-skip-hint">タップ / クリック・Enter / Space / Esc でスキップ ▸</div>
        </div>
      `
      : '';

    const cutin = b.bossPhase2Cutin;
    const bossPhase2CutinHtml = cutin
      ? `
        <div
          class="boss-phase2-cutin-overlay interactive ${cutin.closing ? 'closing' : ''}"
          data-action="dismiss-phase2-cutin"
          role="button"
          tabindex="0"
          aria-label="形態変化カットインをスキップ"
        >
          <div class="boss-phase2-red-flash" aria-hidden="true"></div>
          <div class="boss-phase2-cutin-band">
            <div class="boss-phase2-portrait-wrap">
              <img
                class="boss-phase2-silhouette"
                src="assets/sprites/${escapeHtml(cutin.spriteKey)}.png"
                alt=""
                aria-hidden="true"
              />
              <img
                class="boss-phase2-sprite"
                src="assets/sprites/${escapeHtml(cutin.spriteKey)}.png"
                alt="${escapeHtml(cutin.bossName)}"
              />
            </div>
            <div class="boss-phase2-copy">
              <div class="boss-phase2-kicker">${escapeHtml(cutin.kicker)}</div>
              <div class="boss-phase2-boss-name">${escapeHtml(cutin.bossName)}</div>
              <div class="boss-phase2-headline">${escapeHtml(cutin.headline)}</div>
              <div class="boss-phase2-quote">「${escapeHtml(cutin.quote)}」</div>
            </div>
          </div>
          <div class="boss-phase2-skip-hint">タップ / クリックでスキップ ▸</div>
        </div>
      `
      : '';

    const starCutin = b.starlightBurstCutin;
    const starlightBurstCutinHtml = starCutin
      ? `
        <div
          class="starlight-burst-cutin-overlay tier-${starCutin.tier} interactive ${starCutin.closing ? 'closing' : ''}"
          data-action="dismiss-starlight-cutin"
          role="button"
          tabindex="0"
          aria-label="星力解放カットインをスキップ"
        >
          <div class="starlight-burst-screen-flash" aria-hidden="true"></div>
          <div class="starlight-burst-rays" aria-hidden="true"></div>
          <div class="starlight-burst-cutin-band">
            <div class="starlight-burst-portrait-wrap">
              <img
                class="starlight-burst-silhouette"
                src="assets/sprites/cat_hero.png"
                alt=""
                aria-hidden="true"
              />
              <img
                class="starlight-burst-sprite"
                src="assets/sprites/cat_hero.png"
                alt="冒険家の黒猫"
              />
            </div>
            <div class="starlight-burst-copy">
              <div class="starlight-burst-kicker">${escapeHtml(starCutin.kicker)}</div>
              <div class="starlight-burst-card-name">
                <span>${escapeHtml(starCutin.cardName)}</span>
                ${
                  starCutin.totalDamage > 0
                    ? `<span class="starlight-burst-dmg-pill">${
                        starCutin.totalHits > 1
                          ? `${starCutin.totalDamage} ダメージ（${starCutin.totalHits}連撃）`
                          : `${starCutin.totalDamage} ダメージ`
                      }</span>`
                    : ''
                }
              </div>
              <div class="starlight-burst-headline">${escapeHtml(starCutin.headline)}</div>
              <div class="starlight-burst-quote">「${escapeHtml(starCutin.quote)}」</div>
            </div>
          </div>
          <div class="starlight-burst-skip-hint">タップ / クリック・Enter / Space / Esc でスキップ ▸</div>
        </div>
      `
      : '';

    const depthTheme = isEndless ? getEndlessDepthTheme(b.endlessFloor) : null;
    const abyssDepthVignetteHtml =
      isEndless && depthTheme && depthTheme.depthLevel >= 1
        ? `<div class="abyss-depth-vignette depth-tier-${depthTheme.id}" style="--abyss-accent:${depthTheme.accentHex};--abyss-vig-alpha:${depthTheme.vignetteAlpha.toFixed(2)};--abyss-pulse-dur:${(6.0 / depthTheme.vignettePulseSpeed).toFixed(2)}s;" aria-hidden="true"></div>`
        : '';
    const transition = b.endlessTransition;
    const endlessTransitionHtml = transition
      ? `
        <div
          class="endless-descent-overlay ${transition.isZoneShift ? 'zone-shift' : ''} ${transition.closing ? 'closing' : ''}"
          style="--descent-accent: ${transition.accentColor};"
          role="status"
          aria-live="polite"
        >
          <div class="endless-descent-card">
            <div class="endless-descent-kicker">${
              transition.isZoneShift
                ? '✦ 新たな深層域へ到達 ✦'
                : transition.isEntering
                  ? '▼ 無限の深淵へ突入 ▼'
                  : '▼ より深い闇へ降下 ▼'
            }</div>
            <div class="endless-descent-floor">第 ${transition.floor} 層へ</div>
            <div class="endless-descent-zone">${transition.zoneIcon} ${escapeHtml(transition.zoneName)}</div>
            <div class="endless-descent-sub">${escapeHtml(transition.zoneSubtitle)}</div>
          </div>
        </div>
      `
      : '';

    const topProgressPillsHtml = isEndless
      ? `
          <strong style="font-size:14px;">🌌 無限の深淵</strong>
          <span class="stat-pill endless-floor-pill">♾️ 第 ${b.endlessFloor} 階層</span>
          ${
            depthTheme
              ? `<span class="stat-pill endless-zone-pill" style="--zone-accent:${depthTheme.accentHex};">${depthTheme.icon} ${escapeHtml(depthTheme.zoneName)}</span>`
              : ''
          }
          <span class="stat-pill endless-best-pill">🏆 最高到達: ${bestFloor > 0 ? `第${bestFloor}階層` : '未記録'}</span>
        `
      : `
          <strong style="font-size:14px;">${escapeHtml(stage.name)}</strong>
          <span class="stat-pill">第 ${b.waveIndex + 1} / ${b.totalWaves} 戦</span>
        `;

    const topBlessingsHtml = isEndless
      ? this.renderActiveBlessingsHud(b.endlessBlessings, b.endlessRevivesRemaining, false)
      : '';
    const blessingDrawerHtml = isEndless
      ? this.renderBlessingDrawerModal(b.endlessBlessings, b.endlessRevivesRemaining)
      : '';

    return `
      <div class="battle-screen ${isEndless ? 'endless-mode' : ''} ${depthTheme ? `depth-tier-${depthTheme.id}` : ''} ${isBoss ? 'boss-battle-active' : ''} ${isPhase2 ? 'boss-phase2-active' : ''} ${introCutin ? 'boss-intro-cutin-active' : ''} ${cutin ? 'phase2-cutin-active' : ''} ${starCutin ? 'starlight-cutin-active' : ''} ${isBossDefeating ? 'boss-defeating' : ''}">
        ${abyssDepthVignetteHtml}
        ${isPhase2 ? '<div class="boss-phase2-vignette"></div>' : ''}
        ${endlessTransitionHtml}
        ${bossBannerHtml}
        ${bossIntroCutinHtml}
        ${bossPhase2CutinHtml}
        ${starlightBurstCutinHtml}
        <div class="battle-top interactive">
          <div class="stat-group">
            ${topProgressPillsHtml}
            <span class="stat-pill">ターン ${b.turn}</span>
            ${topBlessingsHtml}
            ${bgmPillHtml}
          </div>
          <div class="stat-group">
            <button type="button" class="btn btn-sm" data-action="toggle-mute">${muteLabel}</button>
            <button type="button" class="btn btn-sm" data-action="suspend-to-hub" title="現在の探索を中断セーブして拠点へ戻る">💾 中断して拠点へ</button>
          </div>
        </div>

        <div class="battle-middle">
          <div class="combatant-hud">
            <div class="combatant-name-row">
              <span>🐾 黒猫の冒険家</span>
            </div>
            <div class="hp-bar-track">
              <div class="hp-bar-fill player" style="width:${playerPct}%"></div>
              <div class="hp-bar-text">HP ${b.playerHp} / ${b.playerMaxHp}</div>
            </div>
            <div class="status-row">
              ${b.playerBlock > 0 ? `<span class="status-badge block">🛡️ ブロック ${b.playerBlock}</span>` : ''}
              ${b.playerReflect > 0 ? `<span class="status-badge reflect">🌵 反射 ${b.playerReflect}</span>` : ''}
              ${
                b.retainBlockPermanent
                  ? '<span class="status-badge fortify">🏰 ブロック永続維持</span>'
                  : b.retainBlockTurns > 0
                    ? `<span class="status-badge fortify">🏰 ブロック維持 (${b.retainBlockTurns}T)</span>`
                    : ''
              }
              ${b.playerStrength > 0 ? `<span class="status-badge str">⚔️ 攻撃+${b.playerStrength}</span>` : ''}
              ${
                blessingBonuses.bonusAttackDamage > 0
                  ? `<span class="status-badge blessing-atk" title="深淵の祝福「血と星辰の契約」：アタックカードのダメージ+${blessingBonuses.bonusAttackDamage}">✨ 祝福攻+${blessingBonuses.bonusAttackDamage}</span>`
                  : ''
              }
              ${
                firstCardFree
                  ? '<span class="status-badge blessing-echo" title="深淵の祝福「幻影の残響」：このターン最初に使うカードのコストが0">🪞 残響: 初手コスト0</span>'
                  : ''
              }
              ${
                b.endlessRevivesRemaining > 0
                  ? `<span class="status-badge blessing-soul" title="深淵の祝福「不屈の魂」：致命ダメージをHP1で耐え、ブロック+15を得る">🔥 不屈の魂 ×${b.endlessRevivesRemaining}</span>`
                  : ''
              }
              ${
                b.playerWeakTurns > 0
                  ? `<span class="status-badge debuff-weak" title="弱体：与える攻撃ダメージが25%減少">💫 弱体 ${b.playerWeakTurns}T</span>`
                  : ''
              }
              ${
                b.playerVulnerableTurns > 0
                  ? `<span class="status-badge debuff-vuln" title="脆弱：敵から受けるダメージが50%増加">💔 脆弱 ${b.playerVulnerableTurns}T</span>`
                  : ''
              }
              ${activeFirstAttackBonus > 0 ? `<span class="status-badge resonance">✴️ 初撃+${activeFirstAttackBonus}</span>` : ''}
              ${
                !b.abyssCrownUsedThisTurn && bonuses.firstCardEnergyGain > 0
                  ? `<span class="status-badge abyss-relic" title="深淵の星冠：このターン最初にカードを使用するとエナジー+${bonuses.firstCardEnergyGain}">👑 星冠: 初手+${bonuses.firstCardEnergyGain}⚡</span>`
                  : ''
              }
              ${
                (b.enemy.template.isBoss || b.enemy.template.isElite) && bonuses.bossEliteDamageBonusPercent > 0
                  ? `<span class="status-badge abyss-relic-slayer" title="深淵殺しの魔爪：ボス・エリートへの与ダメージ+${bonuses.bossEliteDamageBonusPercent}%">🗡️ 強敵特効 +${bonuses.bossEliteDamageBonusPercent}%</span>`
                  : ''
              }
              ${
                bonuses.combo3StrengthGain > 0
                  ? `<span class="status-badge abyss-relic" title="星屑の連環指輪：1ターンに3枚使うたび攻撃力+${bonuses.combo3StrengthGain}＆手札破棄1枚ごとにブロック+${bonuses.discardBlockGain}">💍 連環指輪</span>`
                  : ''
              }
              ${
                bonuses.bloodCostBlockGain > 0
                  ? `<span class="status-badge abyss-relic" title="深紅の反射聖杯：HP消費カード使用時にブロック+${bonuses.bloodCostBlockGain}・攻撃力+${bonuses.bloodCostStrengthGain}">🏆 反射聖杯</span>`
                  : ''
              }
              ${
                bonuses.bonusTurnStartStarlight > 0
                  ? `<span class="status-badge starlight-relic" title="月光の星力炉：毎ターン開始時に星力+${bonuses.bonusTurnStartStarlight}＆星力獲得量+${bonuses.bonusStarlightGainAmp}">🌙 星力炉 +${bonuses.bonusTurnStartStarlight}/T</span>`
                  : ''
              }
              ${
                bonuses.starlightTurnStartAmplify > 0
                  ? `<span class="status-badge starlight-relic" title="星辰共鳴の増幅鏡：ターン開始時に所持星力を1.5倍増幅＆星力5以上で攻撃力+${bonuses.starlightTurnStartStrength}">💫 増幅鏡 ×1.5</span>`
                  : ''
              }
              ${
                bonuses.starlightSpendDamagePerPoint > 0
                  ? `<span class="status-badge starlight-relic" title="流星解放の護符：星力消費1につきブロック+${bonuses.starlightSpendBlockPerPoint}・敵に${bonuses.starlightSpendDamagePerPoint}追加ダメージ">☄️ 流星護符</span>`
                  : ''
              }
              ${b.phantomMirrorStacks > 0 ? `<span class="status-badge phantom">🪞 無限の鏡 ×${b.phantomMirrorStacks}</span>` : ''}
              ${b.hpSpentCount > 0 ? `<span class="status-badge blood">🩸 HP消費 ${b.hpSpentCount}回</span>` : ''}
              ${b.discardedCountThisBattle > 0 ? `<span class="status-badge discard">🌀 累計破棄 ${b.discardedCountThisBattle}枚</span>` : ''}
              ${b.playerHp <= b.playerMaxHp * 0.5 ? `<span class="status-badge low-hp">⚡ 窮地</span>` : ''}
            </div>
          </div>

          <div class="combatant-hud enemy-hud ${isPhase2 ? 'enraged' : ''}">
            <div class="combatant-name-row">
              <span>${escapeHtml(b.enemy.template.name)}</span>
            </div>
            <div class="hp-bar-track">
              <div class="hp-bar-fill ${isPhase2 ? 'boss-enraged' : 'enemy'}" style="width:${enemyPct}%"></div>
              <div class="hp-bar-text">HP ${b.enemy.hp} / ${b.enemy.maxHp}</div>
            </div>
            <div class="intent-banner ${intentUi.cssClass}" title="${escapeHtml(intentUi.tooltip)}">
              <div class="intent-banner-main">
                <span>次:</span>
                <span>${intentUi.icon}</span>
                <span>${escapeHtml(intentUi.mainText)}</span>
              </div>
              ${intentUi.subHint ? `<div class="intent-banner-sub">${escapeHtml(intentUi.subHint)}</div>` : ''}
            </div>
            <div class="status-row">
              ${b.enemy.block > 0 ? `<span class="status-badge block">🛡️ 防御 ${b.enemy.block}</span>` : ''}
              ${b.enemy.strength > 0 ? `<span class="status-badge str">🔥 強化 +${b.enemy.strength}</span>` : ''}
              ${
                b.enemy.thorns > 0
                  ? `<span class="status-badge enemy-thorns" title="棘の構え：攻撃するたびに${b.enemy.thorns}ダメージの反撃を受ける">🌵 棘 ${b.enemy.thorns} (${b.enemy.thornsTurns}T)</span>`
                  : ''
              }
              ${
                b.enemy.isCharged
                  ? '<span class="status-badge enemy-charged" title="大技チャージ中！次のターンに強力な攻撃が来る">⚠️ 大技チャージ中</span>'
                  : ''
              }
              ${isPhase2 ? `<span class="status-badge phase2">⚡ 形態変化・本気モード</span>` : ''}
            </div>
          </div>
        </div>

        <div class="battle-bottom interactive">
          ${discardPromptHtml}
          <div class="battle-controls-row">
            <div class="battle-controls-left">
              <div
                class="energy-orb ${b.energy > b.maxEnergy ? 'overcharged' : ''}"
                title="毎ターン基本エナジー${b.maxEnergy}。余ったエナジーはターン終了時に星力へ変換されます"
              >⚡ エナジー ${b.energy} / ${b.maxEnergy}</div>
              <div
                class="starlight-orb ${b.starlight >= b.maxStarlight ? 'maxed' : b.starlight >= 5 ? 'supercharged' : b.starlight > 0 ? 'charged' : ''}"
                title="星力（上限 ${b.maxStarlight}）：ターン終了時の余りエナジーや専用カードで蓄積し、星力消費カードで大技を放つ！"
              >
                ✨ 星力: <strong>${b.starlight}</strong><span class="starlight-cap"> / ${b.maxStarlight}</span>
              </div>
              <div class="combo-pill ${b.cardsPlayedThisTurn >= 3 ? 'hot' : b.cardsPlayedThisTurn > 0 ? 'active' : ''}">
                🌀 コンボ: <strong>${b.cardsPlayedThisTurn}</strong>枚
              </div>
            </div>
            <div class="pile-group">
              <span class="pile-pill" title="山札の残り枚数（0枚になると捨て札を自動でリシャッフルします）">山札: ${b.drawPile.length}</span>
              <span class="pile-pill ${b.hand.length >= MAX_HAND_SIZE ? 'hand-full' : ''}" title="現在の手札枚数（上限 ${MAX_HAND_SIZE}枚・上限到達時は残りのカードが山札に残ります）">手札: ${b.hand.length}/${MAX_HAND_SIZE}</span>
              <span class="pile-pill" title="捨て札の枚数（山札が切れるとシャッフルして山札に戻ります）">捨て札: ${b.discardPile.length}</span>
            </div>
            <button
              type="button"
              class="btn btn-primary"
              data-action="end-turn"
              ${b.phase === 'player_turn' && !b.busy && !pd ? '' : 'disabled'}
            >
              ターン終了
            </button>
          </div>
          <div class="hand-row">
            ${b.hand
              .map((card, idx) => {
                const stats = getEffectiveCardStats(card, b.freeCostCardUid, firstCardFree);
                const isDiscardSource = Boolean(pd && pd.sourceHandIndex === idx);
                const isDiscardSelected = Boolean(pd && pd.selectedIndices.includes(idx));
                const insufficientHp = stats.selfDamage > 0 && b.playerHp <= stats.selfDamage;
                const insufficientStarlight = stats.starlightCost > 0 && b.starlight < stats.starlightCost;
                const unplayable = pd
                  ? false
                  : b.phase !== 'player_turn' ||
                    b.busy ||
                    stats.unplayable ||
                    (!stats.isXCost && stats.cost > b.energy) ||
                    insufficientHp ||
                    insufficientStarlight;
                const activeBossEliteBonus =
                  b.enemy.template.isBoss || b.enemy.template.isElite
                    ? bonuses.bossEliteDamageBonusPercent
                    : 0;
                return this.renderCardHtml(card, {
                  action: 'play-card',
                  extraAttr: `data-hand-index="${idx}"`,
                  unplayable,
                  discardSource: isDiscardSource,
                  discardSelected: isDiscardSelected,
                  freeCostUid: b.freeCostCardUid,
                  firstCardFree,
                  extraStrength: b.playerStrength,
                  hpSpentCount: b.hpSpentCount,
                  discardedCountThisBattle: b.discardedCountThisBattle,
                  isLowHp: b.playerHp <= b.playerMaxHp * 0.5,
                  cardsPlayedThisTurn: b.cardsPlayedThisTurn,
                  playerBlock: b.playerBlock,
                  playerReflect: b.playerReflect,
                  playerStarlight: b.starlight,
                  playerMaxStarlight: b.maxStarlight,
                  starlightGainAmp: bonuses.bonusStarlightGainAmp,
                  firstAttackBonus: activeFirstAttackBonus,
                  blessingAttackBonus: blessingBonuses.bonusAttackDamage,
                  bossEliteDamageBonusPercent: activeBossEliteBonus,
                  playerWeak: b.playerWeakTurns > 0,
                  currentEnergy: b.energy,
                });
              })
              .join('')}
          </div>
        </div>
        ${modalHtml}
        ${blessingDrawerHtml}
      </div>
    `;
  }
}
