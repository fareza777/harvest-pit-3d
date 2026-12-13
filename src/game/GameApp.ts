import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BERRY_TIERS,
  BIOMES,
  TOOL_TIERS,
  WEATHERS,
  WORLD_CONSTANTS,
  WeatherDef,
  formatMoney,
  formatTimer,
  getTerrainHeight,
} from './Config';
import { TOOL_TIER_ICONS, UPGRADE_ICONS, WEATHER_ICONS } from '../ui/Icons';
import { createProceduralTextures } from './ProceduralTextures';
import { WorldBuilder } from './WorldBuilder';
import { VFXSystem } from './VFXSystem';
import { BerryPhysics } from './BerryPhysics';
import { ToolViewModel } from './ToolViewModel';
import { InputController } from './InputController';
import {
  ACHIEVEMENTS,
  BLUEPRINT_DEFS,
  COMPENDIUM_CONDITIONS,
  CURING_BATCHES,
  GameStateManager,
  PIT_LAYOUTS,
  PIT_SKINS,
  SAVE_KEY,
  SPIRE_STAGES,
  STRATUM_CHALLENGES,
  TOOL_SKINS,
  UPGRADE_DEFS,
  UpgradeId,
  WEEKLY_TIERS,
  computeBulkPurchase,
  getActiveBladeCount,
  getActiveChuteCount,
  getActiveLaunchpadCount,
  getActivePegCount,
  getActiveRailcartCount,
  getActiveWindmillCount,
  getBlueprintCost,
  getExcavationCoreReward,
  getExcavationTarget,
  getMaxBerryTier,
  getMortarInterval,
  getMortarVolleySize,
  getPegBonusPerHit,
  getPitCoreMultiplier,
  getRefineryMultiplier,
  getToolTierIndex,
  getUpgradeCost,
} from './GameState';
import { SoundEngine } from '../audio/SoundEngine';
import { CrazyGamesBridge } from '../sdk/CrazyGamesBridge';

const WEATHER_DURATION_SEC = 150; // Rotate weather every 2.5 minutes

interface SpecialEventDef {
  id: 'doubleHoop' | 'cometShower' | 'overclock';
  name: string;
  shortName: string;
  durationSec: number;
  desc: string;
}

const SPECIAL_EVENTS: SpecialEventDef[] = [
  {
    id: 'doubleHoop',
    name: 'Double Hoop Frenzy',
    shortName: 'Double Hoop',
    durationSec: 45,
    desc: '2nd Neon Hoop spawned above the pit — chain both for ×8!',
  },
  {
    id: 'cometShower',
    name: 'Comet Geode Shower',
    shortName: 'Comet Geodes',
    durationSec: 48,
    desc: 'Rapid Colossal Geodes sprouting across your orchard!',
  },
  {
    id: 'overclock',
    name: 'Clockwork Overclock',
    shortName: '3x Clockwork',
    durationSec: 50,
    desc: 'All Windmills, Railcarts & Mortar operating at 3x speed!',
  },
];

export class GameApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly audio = new SoundEngine();
  private readonly sdk: CrazyGamesBridge;
  private readonly state: GameStateManager;
  private readonly world: WorldBuilder;
  private readonly vfx: VFXSystem;
  private readonly physics: BerryPhysics;
  private readonly toolView: ToolViewModel;
  private readonly input: InputController;

  // Player spatial state
  private readonly playerPos = new THREE.Vector3(0, 0, 12.6);
  private readonly playerVel = new THREE.Vector3();
  private playerVerticalVel = 0;
  private isGrounded = true;
  private readonly camForward = new THREE.Vector3();
  private readonly harvestOrigin = new THREE.Vector3();

  // Camera Juice (FOV sprint boost & optional subtle micro-shake)
  private camShakeTimer = 0;
  private camShakeAmp = 0;

  // Loop & Modes
  private started = false;
  private modalOpen: string | null = null;
  private frozenByAd = false;
  private photoMode = false;
  private elapsed = 0;
  private lastFrameTime = performance.now();

  // Gameplay Systems
  private harvestTickTimer = 0;
  private skillCooldown = 0;
  private toolCharge = 0;
  private dropsUntilNextMega = 55;
  private autoBuyerTimer = 0;
  private steamPuffTimer = 0;
  private windLiftCooldown = 0;
  private isLowPowerMobile = false;
  private fpsSampleCount = 0;
  private fpsSampleTime = 0;
  private feverStreak = 0;
  private feverTimer = 0;
  private weatherIndex = 0;
  private weatherTimer = WEATHER_DURATION_SEC;
  private weatherRainTimer = 0;
  private recentEarnings: { time: number; amount: number }[] = [];
  private overdriveActiveTimer = 0;
  private overdriveRainTimer = 0;
  private mortarTimer = 2.0;
  private specialEventIndex = 0;
  private specialEventCountdown = 115; // First event at ~01:55
  private specialEventActiveTimer = 0;
  private cometGeodesRemaining = 0;
  private cometGeodeTimer = 0;
  private autoSaveTimer = 0;
  private uiRefreshTimer = 0;
  private bulkMode: '1' | '10' | 'max' = '1';
  private pendingOffline: { secondsAway: number; amount: number } | null = null;
  private displayedCash = 0;
  private cashPulse = 0;

  // DOM References
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly hudEl = document.getElementById('hud')!;
  private readonly crosshairEl = document.getElementById('crosshair')!;
  private readonly mobileControlsEl = document.getElementById('mobile-controls')!;
  private readonly btnExitPhoto = document.getElementById('btn-exit-photo')!;

  private readonly hudCash = document.getElementById('hud-cash')!;
  private readonly hudRate = document.getElementById('hud-rate')!;
  private readonly hudCombo = document.getElementById('hud-combo')!;
  private readonly hudBoostBadge = document.getElementById('hud-boost-badge')!;
  private readonly hudBiomeName = document.getElementById('hud-biome-name')!;
  private readonly hudDepthLabel = document.getElementById('hud-depth-label')!;
  private readonly hudDepthFill = document.getElementById('hud-depth-fill')!;
  private readonly hudCoreMult = document.getElementById('hud-core-mult')!;
  private readonly hudBerriesCount = document.getElementById('hud-berries-count')!;
  private readonly hudToolName = document.getElementById('hud-tool-name')!;
  private readonly hudToolIcon = document.getElementById('hud-tool-icon')!;
  private readonly hudCashCard = document.querySelector('.hud-currency-card') as HTMLElement;

  // Weather, Quests, Active Skill, Radar DOM
  private readonly hudWeatherIcon = document.getElementById('hud-weather-icon')!;
  private readonly hudWeatherName = document.getElementById('hud-weather-name')!;
  private readonly hudWeatherEffect = document.getElementById('hud-weather-effect')!;
  private readonly hudWeatherTimer = document.getElementById('hud-weather-timer')!;
  private readonly hudEventPill = document.getElementById('hud-event-pill')!;
  private readonly hudEventBadge = document.getElementById('hud-event-badge')!;
  private readonly hudEventName = document.getElementById('hud-event-name')!;
  private readonly hudEventTimer = document.getElementById('hud-event-timer')!;
  private readonly challengeBanner = document.getElementById('challenge-banner')!;
  private readonly challengeBannerTitle = document.getElementById('challenge-banner-title')!;
  private readonly challengeBannerProgress = document.getElementById('challenge-banner-progress')!;
  private readonly challengeBannerFill = document.getElementById('challenge-banner-fill')!;
  private readonly hudQuestsList = document.getElementById('hud-quests-list')!;
  private readonly hudQuestsDone = document.getElementById('hud-quests-done')!;
  private readonly btnToolSkill = document.getElementById('btn-tool-skill')!;
  private readonly skillCdFill = document.getElementById('skill-cd-fill')!;
  private readonly hudSkillName = document.getElementById('hud-skill-name')!;
  private readonly hudSkillCd = document.getElementById('hud-skill-cd')!;
  private readonly radarCanvas = document.getElementById('hud-radar') as HTMLCanvasElement;
  private readonly radarCtx = this.radarCanvas.getContext('2d')!;

  private readonly btnOverdrive = document.getElementById('btn-overdrive')!;
  private readonly overdriveFill = document.getElementById('overdrive-fill')!;
  private readonly overdriveLabel = document.getElementById('overdrive-label')!;
  private readonly overdriveSub = document.getElementById('overdrive-sub')!;
  private readonly btnExcavate = document.getElementById('btn-excavate')!;
  private readonly upgradeAffordableBadge = document.getElementById('upgrade-affordable-badge')!;

  private readonly upgradeDrawer = document.getElementById('upgrade-drawer')!;
  private readonly upgradeList = document.getElementById('upgrade-list')!;
  private readonly drawerCash = document.getElementById('drawer-cash')!;

  private readonly prestigeModal = document.getElementById('prestige-modal')!;
  private readonly offlineModal = document.getElementById('offline-modal')!;
  private readonly settingsModal = document.getElementById('settings-modal')!;
  private readonly achievementsModal = document.getElementById('achievements-modal')!;
  private readonly dailyModal = document.getElementById('daily-modal')!;
  private readonly logbookModal = document.getElementById('logbook-modal')!;
  private readonly blueprintsModal = document.getElementById('blueprints-modal')!;
  private readonly barrelModal = document.getElementById('barrel-modal')!;
  private readonly megaFruitBanner = document.getElementById('mega-fruit-banner')!;
  private readonly megaFruitTitle = document.getElementById('mega-fruit-title')!;
  private readonly megaFruitHpText = document.getElementById('mega-fruit-hp-text')!;
  private readonly megaFruitHpFill = document.getElementById('mega-fruit-hp-fill')!;
  private readonly crosshairChargeArc = document.getElementById('crosshair-charge-arc')!;
  private readonly bpDot = document.getElementById('bp-dot')!;
  private readonly barrelDot = document.getElementById('barrel-dot')!;
  private readonly autoBuyerStrip = document.getElementById('autobuyer-strip')!;
  private readonly nextUnlockPill = document.getElementById('hud-next-unlock')!;
  private readonly nextUnlockName = document.getElementById('next-unlock-name')!;
  private readonly nextUnlockCost = document.getElementById('next-unlock-cost')!;
  private readonly nextUnlockFill = document.getElementById('next-unlock-fill')!;
  private readonly btnMobileAuto = document.getElementById('btn-mobile-auto')!;

  private readonly onboardingBanner = document.getElementById('onboarding-banner')!;
  private readonly onboardingStepPill = document.getElementById('onboarding-step-pill')!;
  private readonly onboardingText = document.getElementById('onboarding-text')!;
  private readonly toastStack = document.getElementById('toast-stack')!;

  private readonly dailyDot = document.getElementById('daily-dot')!;
  private readonly achDot = document.getElementById('ach-dot')!;
  private readonly iconVolOn = document.getElementById('icon-vol-on')!;
  private readonly iconVolOff = document.getElementById('icon-vol-off')!;
  private readonly btnPointerLock = document.getElementById('btn-pointer-lock')!;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.isLowPowerMobile =
      window.matchMedia('(pointer: coarse)').matches ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    // WebGL Context Loss Recovery for Mobile Safari / Android WebView
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isLowPowerMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 240);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envRT.texture;
    (this.scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.32;
    pmrem.dispose();

    const textures = createProceduralTextures();
    this.world = new WorldBuilder(this.scene, textures, this.isLowPowerMobile);
    this.vfx = new VFXSystem(this.scene, document.getElementById('floating-layer')!);
    this.physics = new BerryPhysics(
      this.scene,
      this.world,
      textures,
      this.vfx,
      this.audio,
      this.isLowPowerMobile
    );

    this.toolView = new ToolViewModel(textures);
    this.camera.add(this.toolView.root);
    this.toolView.root.visible = false;

    this.sdk = new CrazyGamesBridge(
      () => this.onAdStarted(),
      () => this.onAdFinished()
    );
    this.state = new GameStateManager(
      (k) => this.sdk.cloudGetItem(k),
      (k, v) => this.sdk.cloudSetItem(k, v)
    );
    this.sdk.init().then(() => {
      this.sdk.loadingStart();
      if (this.state.syncFromCloud(this.sdk.cloudGetItem(SAVE_KEY))) {
        this.displayedCash = this.state.data.cash;
        this.syncWorldWithState();
        this.refreshHUD();
      }
      this.sdk.loadingStop();
    });

    this.input = new InputController(
      this.canvas,
      document.getElementById('touch-joystick-zone')!,
      document.getElementById('joystick-knob')!,
      document.getElementById('btn-mobile-harvest')!,
      () => this.audio.unlock(),
      (code) => this.handleShortcut(code),
      (locked) => {
        this.btnPointerLock.classList.toggle('active', locked);
      }
    );

    this.playerPos.set(0, getTerrainHeight(0, 12.6) + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT, 12.6);
    this.input.setOrientation(0, -0.18);
    this.displayedCash = this.state.data.cash;

    this.applySavedSettings();
    this.syncWorldWithState();
    this.bindUI();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('beforeunload', () => this.state.save());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.state.save();
        this.audio.setSystemMuted(true);
      } else if (!this.frozenByAd && !this.modalOpen) {
        this.audio.setSystemMuted(false);
      }
    });

    this.spawnWelcomeCascade(10);
    requestAnimationFrame((t) => this.loop(t));
  }

  private getCurrentWeather(): WeatherDef {
    return WEATHERS[this.weatherIndex % WEATHERS.length];
  }

  private applySavedSettings(): void {
    const s = this.state.data.settings;
    document.documentElement.setAttribute('data-theme', s.theme);
    this.audio.setVolume(s.volume / 100);
    this.audio.setMuted(s.muted);
    this.input.sensitivity = s.sensitivity / 100;
    this.applyGraphicsQuality(s.quality);
    this.syncSettingsControlsUI();
    this.updateMobileControlsVisibility();
  }

  private applyGraphicsQuality(quality: 'high' | 'med'): void {
    const isHigh = quality === 'high';
    const dprCap = this.isLowPowerMobile ? (isHigh ? 1.45 : 1.1) : isHigh ? 2 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.shadowMap.enabled = isHigh && !this.isLowPowerMobile;
    this.world.setShadowsEnabled(isHigh && !this.isLowPowerMobile);
  }

  private updateMobileControlsVisibility(): void {
    const isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const show =
      this.started &&
      !this.photoMode &&
      (isTouchDevice || this.state.data.settings.forceTouchUI);
    this.mobileControlsEl.classList.toggle('hidden', !show);
  }

  private syncWorldWithState(): void {
    const u = this.state.data.upgrades;
    const target = getExcavationTarget(this.state.data.excavations);
    this.world.applyBiome(this.state.data.biomeIndex);
    this.world.setPitRimSkin(this.state.data.pitSkin);
    this.world.syncUpgrades({
      unlockedRings: 1 + u.expansion,
      pegCount: getActivePegCount(u.pitPegs),
      bladeCount: getActiveBladeCount(u.pitBlades),
      chuteCount: getActiveChuteCount(u.chutes),
      launchpadCount: getActiveLaunchpadCount(u.launchpads),
      mortarActive: u.mortar >= 1,
      refineryActive: u.refinery >= 1,
      windmillCount: getActiveWindmillCount(u.windmills),
      railcartCount: getActiveRailcartCount(u.railcarts),
      excavations: this.state.data.excavations,
      hoopScaleFactor: this.state.getHoopScaleFactor(),
      excavationReady: this.state.data.pitDepth >= target,
      pitLayout: this.state.data.pitLayout,
      spireStage: this.state.data.spireStage,
    });

    const toolTier = getToolTierIndex(u.toolPower);
    this.toolView.setTier(toolTier);
    this.toolView.setSkin(this.state.data.toolSkin);
    this.hudToolName.textContent = TOOL_TIERS[toolTier].name;
    this.hudSkillName.textContent = TOOL_TIERS[toolTier].skillName;
    if (this.hudToolIcon) {
      this.hudToolIcon.innerHTML = TOOL_TIER_ICONS[toolTier] ?? TOOL_TIER_ICONS[0];
    }

    this.world.updatePitStatsBoard(
      this.state.getCurrentBiomeName(),
      this.state.data.pitDepth,
      target,
      this.state.getCoreMultiplier(),
      this.state.data.stats.totalDropped
    );
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.updateMobileControlsVisibility();
  }

  private onAdStarted(): void {
    this.frozenByAd = true;
    this.audio.setSystemMuted(true);
    this.input.setEnabled(false);
    this.sdk.gameplayStop();
  }

  private onAdFinished(): void {
    this.frozenByAd = false;
    this.audio.setSystemMuted(false);
    if (this.started && !this.modalOpen) {
      this.input.setEnabled(true);
      this.sdk.gameplayStart();
    }
    this.lastFrameTime = performance.now();
  }

  private startGame(): void {
    this.audio.unlock();
    this.audio.playUiClick(true);
    this.started = true;
    this.titleOverlay.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    this.crosshairEl.classList.remove('hidden');
    this.toolView.root.visible = true;
    this.updateMobileControlsVisibility();
    this.refreshOnboardingUI();
    this.refreshHUD();

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.input.pitch, this.input.yaw, 0);
    this.displayedCash = this.state.data.cash;

    this.pendingOffline = this.state.computeOfflineEarnings();
    if (this.pendingOffline) {
      this.openModal('offline');
      document.getElementById('offline-amount')!.textContent = `$${formatMoney(this.pendingOffline.amount)}`;
      const mins = Math.max(1, Math.round(this.pendingOffline.secondsAway / 60));
      document.getElementById('offline-summary')!.textContent =
        `While you were away for ${mins >= 60 ? `${(mins / 60).toFixed(1)} hrs` : `${mins} min`}, your orchard windmills and railcarts kept rolling fruit into the Harvest Pit.`;
    } else {
      this.input.setEnabled(true);
      this.input.requestPointerLock();
      this.sdk.gameplayStart();
    }
  }

  private togglePhotoMode(): void {
    if (!this.started || this.modalOpen) return;
    this.photoMode = !this.photoMode;
    this.hudEl.classList.toggle('hidden', this.photoMode);
    this.crosshairEl.classList.toggle('hidden', this.photoMode);
    this.btnExitPhoto.classList.toggle('hidden', !this.photoMode);
    this.updateMobileControlsVisibility();
  }

  private openModal(name: string): void {
    if (this.photoMode) this.togglePhotoMode();
    this.modalOpen = name;
    this.input.setEnabled(false);
    this.audio.setToolAirflow(0, 0);
    this.sdk.gameplayStop();

    this.upgradeDrawer.classList.toggle('hidden', name !== 'upgrades');
    this.prestigeModal.classList.toggle('hidden', name !== 'prestige');
    this.offlineModal.classList.toggle('hidden', name !== 'offline');
    this.settingsModal.classList.toggle('hidden', name !== 'settings');
    this.achievementsModal.classList.toggle('hidden', name !== 'achievements');
    this.dailyModal.classList.toggle('hidden', name !== 'daily');
    this.logbookModal.classList.toggle('hidden', name !== 'logbook');
    this.blueprintsModal.classList.toggle('hidden', name !== 'blueprints');
    this.barrelModal.classList.toggle('hidden', name !== 'barrel');
    this.refreshOnboardingUI();

    if (name === 'upgrades') {
      this.renderUpgradeDrawer();
      if (this.state.data.onboardingStep === 1) {
        this.state.data.onboardingStep = 2;
        this.refreshOnboardingUI();
      }
    } else if (name === 'prestige') {
      this.renderPrestigeModal();
    } else if (name === 'achievements') {
      this.renderAchievementsModal();
    } else if (name === 'daily') {
      this.renderDailyModal();
    } else if (name === 'logbook') {
      this.renderLogbookModal();
    } else if (name === 'blueprints') {
      this.renderBlueprintsModal();
    } else if (name === 'barrel') {
      this.renderBarrelModal();
    } else if (name === 'settings') {
      this.syncSettingsControlsUI();
    }
  }

  private closeModals(): void {
    if (!this.modalOpen) return;
    this.modalOpen = null;
    this.upgradeDrawer.classList.add('hidden');
    this.prestigeModal.classList.add('hidden');
    this.offlineModal.classList.add('hidden');
    this.settingsModal.classList.add('hidden');
    this.achievementsModal.classList.add('hidden');
    this.dailyModal.classList.add('hidden');
    this.logbookModal.classList.add('hidden');
    this.blueprintsModal.classList.add('hidden');
    this.barrelModal.classList.add('hidden');

    if (this.started && !this.frozenByAd) {
      this.input.setEnabled(true);
      this.sdk.gameplayStart();
    }
    this.refreshOnboardingUI();
  }

  private handleShortcut(code: string): void {
    if (!this.started || this.frozenByAd) return;
    if (code === 'KeyU' || code === 'Tab') {
      this.audio.playUiClick();
      if (this.modalOpen === 'upgrades') this.closeModals();
      else this.openModal('upgrades');
    } else if (code === 'KeyJ') {
      this.audio.playUiClick();
      if (this.modalOpen === 'logbook') this.closeModals();
      else this.openModal('logbook');
    } else if (code === 'KeyB') {
      this.audio.playUiClick();
      if (this.modalOpen === 'blueprints') this.closeModals();
      else this.openModal('blueprints');
    } else if (code === 'KeyC') {
      this.audio.playUiClick();
      if (this.modalOpen === 'barrel') this.closeModals();
      else this.openModal('barrel');
    } else if (code === 'KeyH') {
      this.togglePhotoMode();
    } else if (code === 'KeyQ') {
      this.tryActivateOverdrive();
    } else if (code === 'KeyM') {
      this.toggleMute();
    } else if (code === 'KeyL') {
      if (!this.modalOpen) this.input.togglePointerLock();
    } else if (code === 'Escape') {
      if (this.photoMode) this.togglePhotoMode();
      else if (this.modalOpen) this.closeModals();
      else this.openModal('settings');
    }
  }

  private toggleMute(): void {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.state.data.settings.muted = next;
    this.iconVolOn.classList.toggle('hidden', next);
    this.iconVolOff.classList.toggle('hidden', !next);
    this.state.save();
  }

  private bindUI(): void {
    document.getElementById('btn-play')!.addEventListener('click', () => this.startGame());
    this.btnExitPhoto.addEventListener('click', () => this.togglePhotoMode());
    document.getElementById('btn-photo-mode')!.addEventListener('click', () => this.togglePhotoMode());

    document.getElementById('btn-upgrades')!.addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.modalOpen === 'upgrades') this.closeModals();
      else this.openModal('upgrades');
    });
    document.getElementById('btn-close-upgrades')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
    });

    document.querySelectorAll<HTMLButtonElement>('.bulk-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.bulkMode = (btn.dataset.bulk as '1' | '10' | 'max') || '1';
        document.querySelectorAll('.bulk-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderUpgradeDrawer();
      });
    });

    this.btnToolSkill.addEventListener('click', () => this.triggerActiveToolSkill());
    this.btnOverdrive.addEventListener('click', () => this.tryActivateOverdrive());

    this.btnExcavate.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('prestige');
    });
    document.getElementById('btn-close-prestige')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-cancel-prestige')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-confirm-prestige')!.addEventListener('click', () => {
      this.executeDeepExcavation();
    });

    const activate2xBoost = () => {
      this.audio.playUiClick();
      this.sdk.requestRewardedAd(() => {
        this.state.data.boost2xRemaining += 180;
        this.state.save();
        this.showToast('2x Pit Value active for 3 minutes!');
        this.refreshHUD();
      });
    };
    document.getElementById('btn-ad-boost')!.addEventListener('click', activate2xBoost);
    document.getElementById('btn-drawer-ad-boost')!.addEventListener('click', activate2xBoost);

    document.getElementById('btn-drawer-ad-overdrive')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.sdk.requestRewardedAd(() => {
        this.closeModals();
        this.state.data.overdriveCharge = 100;
        this.tryActivateOverdrive();
      });
    });

    document.getElementById('btn-drawer-ad-mega')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.sdk.requestRewardedAd(() => {
        this.closeModals();
        const unlockedRings = 1 + this.state.data.upgrades.expansion;
        const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);
        this.world.spawnMegaFruit(unlockedRings, maxT);
        this.audio.playEarthRumble();
        this.showToast(`Colossal ${BERRY_TIERS[maxT].name} Summoned! Check the yellow Radar dot!`);
        this.refreshHUD();
      });
    });

    // Welcome Back Claim -> Triggers celebratory 24-berry cascade + fresh Colossal Mega-Fruit!
    const triggerWelcomeBackAction = () => {
      this.spawnWelcomeCascade(24);
      if (!this.world.megaFruit.active) {
        this.world.spawnMegaFruit(
          1 + this.state.data.upgrades.expansion,
          getMaxBerryTier(this.state.data.upgrades.berryTier)
        );
      }
    };

    document.getElementById('btn-claim-offline')!.addEventListener('click', () => {
      if (this.pendingOffline) {
        this.state.data.cash += this.pendingOffline.amount;
        this.state.data.lifetimeCash += this.pendingOffline.amount;
        this.showToast(`Collected $${formatMoney(this.pendingOffline.amount)} Offline Harvest!`);
        this.pendingOffline = null;
        this.state.save();
        triggerWelcomeBackAction();
      }
      this.audio.playUiClick(true);
      this.closeModals();
    });

    document.getElementById('btn-claim-offline-2x')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.sdk.requestRewardedAd(() => {
        if (this.pendingOffline) {
          const doubled = this.pendingOffline.amount * 2;
          this.state.data.cash += doubled;
          this.state.data.lifetimeCash += doubled;
          this.showToast(`2x Offline Harvest! +$${formatMoney(doubled)}`);
          this.pendingOffline = null;
          this.state.save();
          triggerWelcomeBackAction();
        }
        this.closeModals();
      });
    });

    // Curing Barrel & Mobile Ergonomic Action Buttons
    document.getElementById('btn-barrel')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('barrel');
    });
    document.getElementById('btn-close-barrel')!.addEventListener('click', () => this.closeModals());

    this.btnMobileAuto.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.state.data.settings.autoHarvest = !this.state.data.settings.autoHarvest;
      this.syncSettingsControlsUI();
      this.state.save();
      this.showToast(
        this.state.data.settings.autoHarvest ? 'Auto-Harvest Assist ON!' : 'Auto-Harvest Assist OFF'
      );
    });
    document.getElementById('btn-mobile-skill')!.addEventListener('click', () => {
      this.audio.unlock();
      this.triggerActiveToolSkill();
    });
    document.getElementById('btn-mobile-jump')!.addEventListener('click', () => {
      this.audio.unlock();
      this.input.jumpRequested = true;
    });

    document.getElementById('btn-logbook')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('logbook');
    });
    document.getElementById('btn-close-logbook')!.addEventListener('click', () => this.closeModals());

    document.getElementById('btn-blueprints')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('blueprints');
    });
    document.getElementById('btn-close-blueprints')!.addEventListener('click', () => this.closeModals());

    const autoBuyerToggle = document.getElementById('toggle-autobuyer') as HTMLInputElement;
    autoBuyerToggle.addEventListener('change', () => {
      this.state.data.autoBuyerEnabled = autoBuyerToggle.checked;
      this.state.save();
    });

    document.getElementById('btn-mute')!.addEventListener('click', () => this.toggleMute());
    this.btnPointerLock.addEventListener('click', () => {
      this.audio.playUiClick();
      this.input.togglePointerLock();
    });
    document.getElementById('btn-settings')!.addEventListener('click', () => {
      this.audio.playUiClick();
      if (this.modalOpen === 'settings') this.closeModals();
      else this.openModal('settings');
    });
    document.getElementById('btn-close-settings')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-resume-game')!.addEventListener('click', () => this.closeModals());

    document.getElementById('btn-achievements')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('achievements');
    });
    document.getElementById('btn-close-achievements')!.addEventListener('click', () => this.closeModals());

    document.getElementById('btn-daily')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openModal('daily');
    });
    document.getElementById('btn-close-daily')!.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-claim-daily')!.addEventListener('click', () => {
      const reward = this.state.claimDaily();
      if (reward > 0) {
        this.audio.playUiClick(true);
        this.showToast(`Daily Crate: +$${formatMoney(reward)} & +10% Pit Core Streak!`);
        this.renderDailyModal();
        this.syncWorldWithState();
        this.refreshHUD();
      }
    });

    document.getElementById('btn-theme-light')!.addEventListener('click', () => {
      this.state.data.settings.theme = 'light';
      document.documentElement.setAttribute('data-theme', 'light');
      this.syncSettingsControlsUI();
      this.state.save();
    });
    document.getElementById('btn-theme-dark')!.addEventListener('click', () => {
      this.state.data.settings.theme = 'dark';
      document.documentElement.setAttribute('data-theme', 'dark');
      this.syncSettingsControlsUI();
      this.state.save();
    });

    const volRange = document.getElementById('range-volume') as HTMLInputElement;
    volRange.addEventListener('input', () => {
      const v = Number(volRange.value);
      this.state.data.settings.volume = v;
      this.audio.setVolume(v / 100);
      this.state.save();
    });

    const sensRange = document.getElementById('range-sensitivity') as HTMLInputElement;
    sensRange.addEventListener('input', () => {
      const v = Number(sensRange.value);
      this.state.data.settings.sensitivity = v;
      this.input.sensitivity = v / 100;
      this.state.save();
    });

    document.getElementById('btn-qual-high')!.addEventListener('click', () => {
      this.state.data.settings.quality = 'high';
      this.applyGraphicsQuality('high');
      this.syncSettingsControlsUI();
      this.state.save();
    });
    document.getElementById('btn-qual-med')!.addEventListener('click', () => {
      this.state.data.settings.quality = 'med';
      this.applyGraphicsQuality('med');
      this.syncSettingsControlsUI();
      this.state.save();
    });

    const touchToggle = document.getElementById('toggle-touch-ui') as HTMLInputElement;
    touchToggle.addEventListener('change', () => {
      this.state.data.settings.forceTouchUI = touchToggle.checked;
      this.updateMobileControlsVisibility();
      this.state.save();
    });

    const autoHarvestToggle = document.getElementById('toggle-auto-harvest') as HTMLInputElement;
    autoHarvestToggle.addEventListener('change', () => {
      this.state.data.settings.autoHarvest = autoHarvestToggle.checked;
      this.syncSettingsControlsUI();
      this.state.save();
    });

    const shakeToggle = document.getElementById('toggle-cam-shake') as HTMLInputElement;
    shakeToggle.addEventListener('change', () => {
      this.state.data.settings.cameraShake = shakeToggle.checked;
      this.state.save();
    });

    document.getElementById('btn-reset-save')!.addEventListener('click', () => {
      if (window.confirm('Reset all Harvest Pit 3D progress, biomes, logbook, and upgrades?')) {
        this.state.resetAll();
        this.physics.clearAll();
        this.displayedCash = 0;
        this.syncWorldWithState();
        this.refreshHUD();
        this.showToast('Orchard reset to fresh Sunlit Meadow.');
        this.closeModals();
      }
    });

    document.getElementById('btn-dismiss-onboarding')!.addEventListener('click', () => {
      this.state.data.onboardingStep = 3;
      this.onboardingBanner.classList.add('hidden');
      this.state.save();
    });

    document.getElementById('btn-abandon-challenge')!.addEventListener('click', () => {
      this.audio.playUiClick();
      this.state.abandonChallenge();
      this.showToast('Stratum Challenge abandoned.');
      this.refreshHUD();
    });
  }

  private syncSettingsControlsUI(): void {
    const s = this.state.data.settings;
    document.getElementById('btn-theme-light')!.classList.toggle('active', s.theme === 'light');
    document.getElementById('btn-theme-dark')!.classList.toggle('active', s.theme === 'dark');
    document.getElementById('btn-qual-high')!.classList.toggle('active', s.quality === 'high');
    document.getElementById('btn-qual-med')!.classList.toggle('active', s.quality === 'med');
    (document.getElementById('range-volume') as HTMLInputElement).value = String(s.volume);
    (document.getElementById('range-sensitivity') as HTMLInputElement).value = String(s.sensitivity);
    (document.getElementById('toggle-touch-ui') as HTMLInputElement).checked = s.forceTouchUI;
    (document.getElementById('toggle-auto-harvest') as HTMLInputElement).checked = s.autoHarvest;
    (document.getElementById('toggle-cam-shake') as HTMLInputElement).checked = s.cameraShake;
    this.btnMobileAuto.classList.toggle('on', s.autoHarvest);
    this.btnMobileAuto.textContent = s.autoHarvest ? 'AUTO ON' : 'AUTO';
    this.iconVolOn.classList.toggle('hidden', s.muted);
    this.iconVolOff.classList.toggle('hidden', !s.muted);
  }

  private refreshOnboardingUI(): void {
    const step = this.state.data.onboardingStep;
    if (step >= 3 || !this.started || this.modalOpen !== null) {
      this.onboardingBanner.classList.add('hidden');
      return;
    }
    this.onboardingBanner.classList.remove('hidden');
    if (step === 0) {
      this.onboardingStepPill.textContent = 'STEP 1/3';
      this.onboardingText.textContent =
        'Move mouse to aim freely, Click to shake bushes, and press Right-Click / R for Ground Slam!';
    } else if (step === 1) {
      this.onboardingStepPill.textContent = 'STEP 2/3';
      this.onboardingText.textContent =
        'Awesome cascade! Press U to open Upgrades—install Brass Pegs, Windmills, & Chutes!';
    } else if (step === 2) {
      this.onboardingStepPill.textContent = 'STEP 3/3';
      this.onboardingText.textContent =
        'Aim berries through the glowing cyan Neon Hoop for 2x+, complete Quests, & bore deeper!';
    }
  }

  private showToast(msg: string): void {
    const div = document.createElement('div');
    div.className = 'toast-item';
    div.textContent = msg;
    this.toastStack.appendChild(div);
    window.setTimeout(() => {
      div.remove();
    }, 3400);
  }

  private addCameraShake(amp: number, duration = 0.28): void {
    if (!this.state.data.settings.cameraShake) return;
    this.camShakeAmp = Math.max(this.camShakeAmp, amp);
    this.camShakeTimer = Math.max(this.camShakeTimer, duration);
  }

  /**
   * Active Tool Skill (Right-Click / R / HUD button):
   *  - Tier 0 (Harvest Scoop): Ground Slam (shakes all bushes in 9m!)
   *  - Tier 1 (Air Blower): Cyclone Gust (blasts loose berries ahead straight into pit!)
   *  - Tier 2 (Vortex Vacuum): Cluster Launch (launches nearby berries directly into Neon Hoop!)
   *  - Tier 3 (Seismic Harvester): Orchard Quake (harvests huge 18m wave + hoop launches!)
   */
  private triggerActiveToolSkill(): void {
    if (!this.started || this.modalOpen || this.skillCooldown > 0) return;

    const toolTier = getToolTierIndex(this.state.data.upgrades.toolPower);
    const def = TOOL_TIERS[toolTier];
    this.skillCooldown = def.skillCooldown * this.state.getSkillCooldownMult();
    this.state.data.stats.skillsUsed += 1;

    this.toolView.triggerKick(1.4);
    this.toolView.triggerSkillSlam();
    this.audio.playSeismicPulse();
    this.addCameraShake(0.08 + toolTier * 0.03, 0.3);

    const unlockedRings = 1 + this.state.data.upgrades.expansion;
    const slamRadius = toolTier === 3 ? 19.5 : toolTier === 2 ? 12.5 : toolTier === 1 ? 11.0 : 9.2;
    const slamRSq = slamRadius * slamRadius;

    this.vfx.spawnShockwave(
      new THREE.Vector3(this.playerPos.x, getTerrainHeight(this.playerPos.x, this.playerPos.z) + 0.2, this.playerPos.z),
      slamRadius * 0.9,
      toolTier >= 2 ? 0x52f2ff : 0xffd166
    );

    // Pop ripe berries in skill wave
    let popped = 0;
    for (const bush of this.world.bushes) {
      if (bush.ring >= unlockedRings) continue;
      if (bush.position.distanceToSquared(this.playerPos) > slamRSq) continue;

      let bushCount = 0;
      for (const slot of bush.slots) {
        if (slot.growth < 0.72) continue;
        slot.growth = 0;
        bushCount++;
        popped++;

        const rLen = Math.hypot(slot.worldPos.x, slot.worldPos.z) || 1;
        const vel = new THREE.Vector3(
          (-slot.worldPos.x / rLen) * (8.5 + toolTier * 2.2) + (Math.random() - 0.5) * 3.0,
          5.2 + Math.random() * 2.5,
          (-slot.worldPos.z / rLen) * (8.5 + toolTier * 2.2) + (Math.random() - 0.5) * 3.0
        );
        this.physics.spawnBerry(slot.worldPos, vel, slot.tier, 1.0, 1.0);
      }

      if (bushCount > 0) {
        bush.shakeTimer = 0.55;
        bush.shakeIntensity = 1.4;
      }
    }

    // Tier 1-3 also launch loose berries cleanly toward the Neon Hoop / Pit!
    const launched = this.physics.launchClusterTowardHoop(
      this.playerPos,
      slamRadius + 4,
      toolTier >= 2
    );

    if (popped > 0 || launched > 0) {
      this.audio.playRustle(1.2);
      this.vfx.spawnPopup(
        new THREE.Vector3(this.playerPos.x, this.playerPos.y - 0.5, this.playerPos.z - 2),
        `${def.skillName.toUpperCase()}!`,
        'jackpot'
      );
    }

    if (this.world.megaFruit.active && this.world.megaFruit.position.distanceTo(this.playerPos) <= slamRadius + 2.5) {
      this.damageMegaFruit(3);
    }

    const doneQuests = this.state.advanceQuests('useSkill', 1);
    for (const q of doneQuests) {
      this.showToast(`Quest Done: ${q.label} (+$${formatMoney(q.rewardCash)})`);
      this.sdk.happytime();
    }
    this.refreshHUD();
  }

  private damageMegaFruit(dmg: number): void {
    const mf = this.world.megaFruit;
    if (!mf.active) return;

    mf.hp -= dmg;
    mf.hitShakeTimer = 0.25;
    this.vfx.spawnBurst(
      new THREE.Vector3(mf.position.x, mf.position.y + 1.6, mf.position.z),
      8,
      BERRY_TIERS[mf.tier].color,
      6.2,
      1.05,
      7.0
    );

    if (mf.hp <= 0) {
      mf.active = false;
      mf.group.visible = false;
      this.audio.playMegaCrack(true);
      this.addCameraShake(0.14, 0.42);
      this.sdk.happytime();

      const burstCount = 48 + this.state.data.blueprints.bp_megaFreq * 12;
      const rLen = Math.hypot(mf.position.x, mf.position.z) || 1;
      const toPitX = -mf.position.x / rLen;
      const toPitZ = -mf.position.z / rLen;

      for (let i = 0; i < burstCount; i++) {
        const isGiant = i % 6 === 0;
        const vel = new THREE.Vector3(
          toPitX * (7.5 + Math.random() * 7.5) + (Math.random() - 0.5) * 6.5,
          6.0 + Math.random() * 5.5,
          toPitZ * (7.5 + Math.random() * 7.5) + (Math.random() - 0.5) * 6.5
        );
        this.physics.spawnBerry(
          new THREE.Vector3(
            mf.position.x + (Math.random() - 0.5) * 1.4,
            mf.position.y + 1.4 + Math.random() * 1.2,
            mf.position.z + (Math.random() - 0.5) * 1.4
          ),
          vel,
          mf.tier,
          isGiant ? 1.42 : 1.0,
          isGiant ? 1.8 : 1.25
        );
      }

      this.vfx.spawnShockwave(mf.position, 14, BERRY_TIERS[mf.tier].color);
      this.vfx.spawnPopup(
        new THREE.Vector3(mf.position.x, mf.position.y + 2.6, mf.position.z),
        'COLOSSAL SHATTER!',
        'jackpot'
      );

      this.state.data.stats.megaFruitsBroken += 1;
      if (this.state.data.stats.megaFruitsBroken === 1) {
        this.state.data.excavationCores += 1;
        this.showToast('First Colossal Shatter! +1 Permanent Excavation Core!');
      } else {
        this.showToast(`Colossal ${BERRY_TIERS[mf.tier].name} Shattered! ${burstCount} Fruit Cascade!`);
      }

      const doneQ = this.state.advanceQuests('breakMega', 1);
      for (const q of doneQ) {
        this.showToast(`Quest Done: ${q.label} (+$${formatMoney(q.rewardCash)})`);
      }
      const readyC = this.state.advanceDailyContracts('breakMega', 1);
      for (const c of readyC) {
        this.showToast(`Daily Contract Ready: ${c.label} (+${c.rewardCores} Core)`);
      }
      if (this.state.data.activeChallenge === 'colossalHunter') {
        const chDone = this.state.advanceChallengeProgress(1);
        if (chDone) {
          this.sdk.happytime();
          this.showToast(`CHALLENGE COMPLETE: ${chDone.name}! +${chDone.rewardCores} Cores & ${chDone.permBonusText}!`);
        }
      }
      this.checkAchievements();
      this.state.save();
    } else {
      this.audio.playMegaCrack(false);
    }
  }

  private renderUpgradeDrawer(): void {
    this.drawerCash.textContent = `$${this.state.formatCash()}`;
    const hasAutoBuyer = this.state.data.blueprints.bp_autobuy > 0;
    this.autoBuyerStrip.classList.toggle('hidden', !hasAutoBuyer);
    if (hasAutoBuyer) {
      (document.getElementById('toggle-autobuyer') as HTMLInputElement).checked =
        this.state.data.autoBuyerEnabled;
    }

    this.upgradeList.innerHTML = '';
    const disc = this.state.getDiscountRank();

    for (const def of UPGRADE_DEFS) {
      const lvl = this.state.data.upgrades[def.id];
      const maxed = lvl >= def.maxLevel;
      const bulk = computeBulkPurchase(def, lvl, this.state.data.cash, this.bulkMode, disc);
      const canAfford = !maxed && this.state.data.cash >= bulk.totalCost && bulk.count > 0;

      const iconMeta = UPGRADE_ICONS[def.id];
      const card = document.createElement('div');
      card.className = `upgrade-card ${canAfford ? 'affordable' : ''}`;
      card.innerHTML = `
        <div class="upgrade-icon-box" style="color:${iconMeta.color};background:${iconMeta.bg}">${iconMeta.svg}</div>
        <div class="upgrade-body">
          <div class="upgrade-title-row">
            <span class="upgrade-name">${def.name}</span>
            <span class="upgrade-lvl">Lv ${lvl}/${def.maxLevel}</span>
          </div>
          <p class="upgrade-desc">${def.description}</p>
          <div class="upgrade-stat">${def.formatStat(lvl)}</div>
        </div>
        <button class="btn-buy-upgrade" type="button" ${canAfford ? '' : 'disabled'}>
          <span>${maxed ? 'MAXED' : `$${formatMoney(bulk.totalCost)}`}</span>
          ${maxed ? '' : `<small>+${bulk.count} Lv</small>`}
        </button>
      `;

      const btn = card.querySelector('button')!;
      btn.addEventListener('click', () => this.buyUpgrade(def.id));
      this.upgradeList.appendChild(card);
    }
  }

  private buyUpgrade(id: UpgradeId): void {
    const def = UPGRADE_DEFS.find((d) => d.id === id);
    if (!def) return;
    const lvl = this.state.data.upgrades[id];
    if (lvl >= def.maxLevel) return;

    const bulk = computeBulkPurchase(
      def,
      lvl,
      this.state.data.cash,
      this.bulkMode,
      this.state.getDiscountRank()
    );
    if (bulk.count <= 0 || this.state.data.cash < bulk.totalCost) return;

    const prevToolTier = getToolTierIndex(this.state.data.upgrades.toolPower);
    const prevMaxBerry = getMaxBerryTier(this.state.data.upgrades.berryTier);
    const prevCarts = getActiveRailcartCount(this.state.data.upgrades.railcarts);
    const prevBlades = getActiveBladeCount(this.state.data.upgrades.pitBlades);
    const prevPads = getActiveLaunchpadCount(this.state.data.upgrades.launchpads);
    const prevMortar = this.state.data.upgrades.mortar;
    const prevRefinery = this.state.data.upgrades.refinery;

    this.state.data.cash -= bulk.totalCost;
    this.state.data.upgrades[id] += bulk.count;
    this.audio.playUiClick(true);

    this.syncWorldWithState();

    const newToolTier = getToolTierIndex(this.state.data.upgrades.toolPower);
    if (id === 'toolPower' && newToolTier > prevToolTier) {
      this.showToast(`Tool Evolved: ${TOOL_TIERS[newToolTier].name}! Skill: ${TOOL_TIERS[newToolTier].skillName}`);
      this.sdk.happytime();
    }
    const newMaxBerry = getMaxBerryTier(this.state.data.upgrades.berryTier);
    if (id === 'berryTier' && newMaxBerry > prevMaxBerry) {
      this.world.refreshSomeBushesForNewTier(newMaxBerry);
      this.showToast(`Unlocked ${BERRY_TIERS[newMaxBerry].name}!`);
    }
    if (id === 'expansion') {
      this.showToast(`Terrace Ring ${this.state.data.upgrades.expansion + 1} Unlocked!`);
      this.sdk.happytime();
    }
    if (id === 'railcarts' && getActiveRailcartCount(this.state.data.upgrades.railcarts) > prevCarts) {
      this.showToast('Collector Railcart Deployed on Ring Track!');
    }
    if (id === 'pitBlades' && getActiveBladeCount(this.state.data.upgrades.pitBlades) > prevBlades) {
      this.showToast('Spinning Brass Deflector Blade Installed in Pit!');
    }
    if (id === 'launchpads' && getActiveLaunchpadCount(this.state.data.upgrades.launchpads) > prevPads) {
      this.showToast('Brass Spring Launchpad Constructed!');
    }
    if (id === 'mortar' && prevMortar === 0) {
      this.showToast('Brass Fruit Mortar Deployed! Firing parabolic volleys through the Neon Hoop!');
    }
    if (id === 'refinery' && prevRefinery === 0) {
      this.showToast('Refinery Press Chute Online! 5 Fruits → 1 Giant Compressed Fruit!');
    }

    if (this.state.data.onboardingStep === 2) {
      this.state.data.onboardingStep = 3;
      this.refreshOnboardingUI();
    }

    this.checkAchievements();
    this.state.save();
    this.renderUpgradeDrawer();
    this.refreshHUD();
  }

  private renderPrestigeModal(): void {
    const curMult = this.state.getCoreMultiplier();
    const nextMult =
      getPitCoreMultiplier(
        this.state.data.excavations + 1,
        this.state.data.dailyStreakDaysTotal,
        this.state.data.blueprints.bp_coreSurge
      ) * this.state.getCompendiumMultiplier();
    const coresReward = getExcavationCoreReward(this.state.data.excavations);
    document.getElementById('prestige-current-mult')!.textContent = `${curMult.toFixed(2)}x`;
    document.getElementById('prestige-next-mult')!.textContent = `${nextMult.toFixed(2)}x (+${coresReward} Cores)`;
    document.getElementById('prestige-current-biome')!.textContent = this.state.getCurrentBiomeName();
    document.getElementById('prestige-next-biome')!.textContent = this.state.getNextBiomeName();
  }

  private executeDeepExcavation(): void {
    const target = getExcavationTarget(this.state.data.excavations);
    if (this.state.data.pitDepth < target) return;

    this.audio.playEarthRumble();
    this.sdk.happytime();
    this.closeModals();

    this.sdk.requestMidgameAd(() => {
      const { coresEarned, newFastestSec } = this.state.performDeepExcavation();
      this.physics.clearAll();
      this.displayedCash = 0;
      this.syncWorldWithState();
      this.playerPos.set(0, getTerrainHeight(0, 12.6) + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT, 12.6);
      this.input.setOrientation(0, -0.18);
      this.camera.rotation.set(-0.18, 0, 0);
      this.spawnWelcomeCascade(16);
      this.checkAchievements();
      this.refreshHUD();
      this.showToast(
        `Excavated into ${this.state.getCurrentBiomeName()}! +${coresEarned} Excavation Cores for Blueprints (B)!`
      );
      if (newFastestSec !== null) {
        this.showToast(`NEW PERSONAL RECORD! Fastest Excavation: ${formatTimer(newFastestSec)}!`);
      }
    });
  }

  private renderAchievementsModal(): void {
    const container = document.getElementById('achievements-list')!;
    container.innerHTML = '';
    for (const ach of ACHIEVEMENTS) {
      const done = this.state.data.achievementsClaimed.includes(ach.id);
      const reward = Math.round(ach.rewardCash * this.state.getCoreMultiplier());
      const item = document.createElement('div');
      item.className = `ach-item ${done ? 'done' : ''}`;
      item.innerHTML = `
        <div class="ach-title">${done ? '✓ ' : ''}${ach.title}</div>
        <div class="ach-desc">${ach.desc}</div>
        <div class="ach-reward">${done ? 'Completed' : `Reward: $${formatMoney(reward)}`}</div>
      `;
      container.appendChild(item);
    }
  }

  private renderDailyModal(): void {
    const grid = document.getElementById('daily-grid')!;
    grid.innerHTML = '';
    const streak = this.state.data.dailyStreak;
    const canClaim = this.state.canClaimDaily();
    const bonusPct = Math.min(7, this.state.data.dailyStreakDaysTotal) * 10;
    document.getElementById('daily-streak-banner')!.textContent =
      `Current Permanent Streak Bonus: +${bonusPct}% Pit Core Multiplier (Max +70%)`;

    for (let i = 0; i < 7; i++) {
      const div = document.createElement('div');
      const isClaimed = i < streak;
      const isToday = i === streak && canClaim;
      div.className = `daily-day ${isClaimed ? 'claimed' : ''} ${isToday ? 'today' : ''}`;
      div.innerHTML = `
        <span>DAY ${i + 1}</span>
        <strong>$${formatMoney(this.state.getDailyRewardForDay(i))}</strong>
      `;
      grid.appendChild(div);
    }

    const claimBtn = document.getElementById('btn-claim-daily') as HTMLButtonElement;
    claimBtn.disabled = !canClaim;
    claimBtn.textContent = canClaim ? "Claim Today's Crate (+10% Core)" : 'Already Claimed Today — Come Back Tomorrow!';

    this.state.ensureTodayContracts();
    const contractsList = document.getElementById('daily-contracts-list')!;
    contractsList.innerHTML = '';
    for (const c of this.state.data.dailyContracts) {
      const done = c.progress >= c.target;
      const row = document.createElement('div');
      row.className = 'contract-row';
      row.innerHTML = `
        <div class="contract-info">
          <strong>${c.label}</strong>
          <small>Progress: ${c.progress} / ${c.target} • Reward: +${c.rewardCores} Excavation Core</small>
        </div>
        <button class="btn-buy-upgrade" type="button" ${!done || c.claimed ? 'disabled' : ''}>
          <span>${c.claimed ? 'CLAIMED' : done ? `+${c.rewardCores} CORE` : 'IN PROGRESS'}</span>
        </button>
      `;
      const btn = row.querySelector('button')!;
      btn.addEventListener('click', () => {
        const cores = this.state.claimDailyContract(c.id);
        if (cores > 0) {
          this.audio.playUiClick(true);
          this.showToast(`Contract Claimed! +${cores} Permanent Excavation Core!`);
          this.renderDailyModal();
          this.refreshHUD();
        }
      });
      contractsList.appendChild(row);
    }
  }

  private renderBlueprintsModal(): void {
    const cores = this.state.data.excavationCores;
    document.getElementById('bp-cores-count')!.textContent = `${cores} Cores`;

    // V4: Modular Pit Contraption Layouts
    const layoutsGrid = document.getElementById('pit-layouts-grid')!;
    layoutsGrid.innerHTML = '';
    for (const lay of PIT_LAYOUTS) {
      const unlocked = this.state.data.unlockedPitLayouts.includes(lay.id);
      const active = this.state.data.pitLayout === lay.id;
      const canBuy = !unlocked && cores >= lay.coreCost;
      const card = document.createElement('div');
      card.className = `layout-card ${active ? 'active' : ''}`;
      card.innerHTML = `
        <div>
          <h4>${lay.name}</h4>
          <p>${lay.desc}</p>
          <div class="layout-bonus">${lay.bonusLabel}</div>
        </div>
        <button class="btn-buy-upgrade" style="min-width:0;padding:6px 8px;font-size:11.5px;" type="button" ${active || (!unlocked && !canBuy) ? 'disabled' : ''}>
          <span>${active ? 'ACTIVE' : unlocked ? 'EQUIP' : `UNLOCK (${lay.coreCost} Core${lay.coreCost > 1 ? 's' : ''})`}</span>
        </button>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        const res = this.state.unlockOrSelectPitLayout(lay.id);
        if (res !== 'insufficient') {
          this.audio.playUiClick(true);
          this.syncWorldWithState();
          this.renderBlueprintsModal();
          this.refreshHUD();
          this.showToast(
            res === 'unlocked'
              ? `Pit Layout Unlocked: ${lay.name}!`
              : `Switched Pit Layout to ${lay.name}!`
          );
        }
      });
      layoutsGrid.appendChild(card);
    }

    // V4: Grand Clockwork Spire 7-Stage Landmark Monument Builder
    const spireCard = document.getElementById('spire-builder-card')!;
    const stage = this.state.data.spireStage;
    const nextStage = stage < SPIRE_STAGES.length ? SPIRE_STAGES[stage] : null;
    const pipsHtml = SPIRE_STAGES.map(
      (st) => `<span class="spire-pip ${st.stage <= stage ? 'built' : ''}" title="Stage ${st.stage}: ${st.name}"></span>`
    ).join('');
    spireCard.innerHTML = `
      <div class="spire-info">
        <h4>Grand Clockwork Spire — Stage ${stage}/${SPIRE_STAGES.length}</h4>
        <p>${
          nextStage
            ? `Next: <strong>${nextStage.name}</strong> (${nextStage.bonusText})`
            : 'Monument Complete! All 7 permanent landmark bonuses active across your orchard!'
        }</p>
        <div class="spire-pips">${pipsHtml}</div>
      </div>
      <button id="btn-build-spire" class="btn-buy-upgrade" type="button" ${!nextStage || cores < nextStage.coreCost ? 'disabled' : ''}>
        <span>${nextStage ? `BUILD (${nextStage.coreCost} Core${nextStage.coreCost > 1 ? 's' : ''})` : 'COMPLETED'}</span>
      </button>
    `;
    const buildBtn = document.getElementById('btn-build-spire');
    if (buildBtn && nextStage) {
      buildBtn.addEventListener('click', () => {
        const built = this.state.buildNextSpireStage();
        if (built) {
          this.audio.playEarthRumble();
          this.sdk.happytime();
          this.syncWorldWithState();
          this.renderBlueprintsModal();
          this.refreshHUD();
          this.showToast(`Grand Spire Stage ${built.stage} Built: ${built.name} (${built.bonusText})!`);
        }
      });
    }

    const grid = document.getElementById('blueprints-grid')!;
    grid.innerHTML = '';

    for (const def of BLUEPRINT_DEFS) {
      const rank = this.state.data.blueprints[def.id];
      const maxed = rank >= def.maxRank;
      const cost = getBlueprintCost(def, rank);
      const canBuy = !maxed && cores >= cost;

      const card = document.createElement('div');
      card.className = `bp-card ${canBuy ? 'can-buy' : ''}`;
      card.innerHTML = `
        <div>
          <span class="bp-branch">${def.branch}</span>
          <h4>${def.name}</h4>
          <p>${def.desc}</p>
          <div class="bp-effect">${def.formatEffect(rank)}</div>
        </div>
        <div class="bp-foot">
          <span class="bp-rank">Rank ${rank}/${def.maxRank}</span>
          <button class="btn-buy-upgrade" type="button" ${canBuy ? '' : 'disabled'}>
            <span>${maxed ? 'MAXED' : `${cost} Core${cost > 1 ? 's' : ''}`}</span>
          </button>
        </div>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        if (this.state.buyBlueprint(def.id)) {
          this.audio.playUiClick(true);
          this.syncWorldWithState();
          this.renderBlueprintsModal();
          this.refreshHUD();
          this.showToast(`Blueprint Upgraded: ${def.name} (Rank ${this.state.data.blueprints[def.id]})!`);
        }
      });
      grid.appendChild(card);
    }
  }

  private renderBarrelModal(): void {
    const b = this.state.data.curingBarrel;
    const statusBox = document.getElementById('barrel-status-box')!;
    const grid = document.getElementById('barrel-batches-grid')!;

    if (b.active) {
      const remSec = Math.max(0, Math.ceil((b.endTimestamp - Date.now()) / 1000));
      const batch = CURING_BATCHES[b.tierIndex] ?? CURING_BATCHES[0];
      if (remSec <= 0) {
        statusBox.innerHTML = `
          <div><strong>${batch.name} is READY!</strong><br/><small>Claim +${batch.rewardCores} Excavation Core(s) &amp; Reserve Cash!</small></div>
          <button id="btn-claim-barrel-now" class="btn-primary" type="button">Claim Barrel</button>
        `;
        document.getElementById('btn-claim-barrel-now')!.addEventListener('click', () => {
          const reward = this.state.claimCuringBarrel();
          if (reward) {
            this.audio.playUiClick(true);
            this.sdk.happytime();
            this.showToast(`Curing Barrel Claimed! +${reward.cores} Core(s) & +$${formatMoney(reward.cash)}!`);
            this.renderBarrelModal();
            this.refreshHUD();
          }
        });
      } else {
        const hrs = Math.floor(remSec / 3600);
        const mins = Math.floor((remSec % 3600) / 60);
        const secs = remSec % 60;
        const tStr = hrs > 0 ? `${hrs}h ${mins}m ${secs}s` : `${mins}m ${secs}s`;
        statusBox.innerHTML = `
          <div><strong>Curing: ${batch.name}</strong><br/><small>Maturing steadily even while offline!</small></div>
          <strong style="font-size:18px;color:var(--accent);">${tStr}</strong>
        `;
      }
    } else {
      statusBox.innerHTML = `
        <div><strong>Barrel Ready for New Batch</strong><br/><small>Select a curing duration below to earn guaranteed Excavation Cores.</small></div>
      `;
    }

    grid.innerHTML = '';
    for (const def of CURING_BATCHES) {
      const estCash = Math.round(
        def.cashMultiplier * this.state.getCoreMultiplier() * (1 + this.state.data.upgrades.berryTier * 0.4)
      );
      const card = document.createElement('div');
      card.className = 'barrel-card';
      card.innerHTML = `
        <h4>${def.name}</h4>
        <div class="barrel-time">${def.durationLabel}</div>
        <div class="barrel-reward">+${def.rewardCores} Core${def.rewardCores > 1 ? 's' : ''} &amp; +$${formatMoney(estCash)}</div>
        <button class="btn-buy-upgrade" type="button" ${b.active ? 'disabled' : ''}>
          <span>${b.active ? 'IN USE' : 'SEAL BARREL'}</span>
        </button>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        if (this.state.startCuringBarrel(def.id)) {
          this.audio.playUiClick(true);
          this.showToast(`Sealed ${def.name}! Return in ${def.durationLabel} for +${def.rewardCores} Core(s)!`);
          this.renderBarrelModal();
          this.refreshHUD();
        }
      });
      grid.appendChild(card);
    }
  }

  private renderLogbookModal(): void {
    const s = this.state.data.stats;
    const offlinePerHr = Math.round(this.state.getEstimatedPassiveIncomePerSec() * 3600 * 0.7);
    const playMins = Math.floor(s.playSeconds / 60);

    const statsGrid = document.getElementById('logbook-stats-grid')!;
    statsGrid.innerHTML = `
      <div class="stat-tile"><span>Total Harvested</span><strong>${formatMoney(s.totalDropped)}</strong></div>
      <div class="stat-tile"><span>Max Peg Chain</span><strong>${s.maxSinglePegChain} hits</strong></div>
      <div class="stat-tile"><span>Neon Hoop Shots</span><strong>${formatMoney(s.totalHoopShots)}</strong></div>
      <div class="stat-tile"><span>Best Rate</span><strong>$${formatMoney(s.bestIncomePerSec)}/s</strong></div>
      <div class="stat-tile"><span>Offline Rate</span><strong>$${formatMoney(offlinePerHr)}/hr</strong></div>
      <div class="stat-tile"><span>Play Time</span><strong>${playMins}m • ${s.questsCompleted} Quests</strong></div>
    `;

    // V4: Personal Records Banner
    const rec = this.state.data.records;
    document.getElementById('personal-records-grid')!.innerHTML = `
      <div class="record-tile"><span>Biggest Single Fruit</span><strong>${rec.bestSingleFruit > 0 ? `$${formatMoney(rec.bestSingleFruit)}` : '—'}</strong></div>
      <div class="record-tile"><span>Longest Fever Streak</span><strong>${rec.bestFeverStreak > 0 ? `${rec.bestFeverStreak} Fruits` : '—'}</strong></div>
      <div class="record-tile"><span>Fastest Excavation</span><strong>${rec.fastestExcavationSec > 0 ? formatTimer(rec.fastestExcavationSec) : '—'}</strong></div>
    `;

    // V4: Stratum Challenge Runs
    const chGrid = document.getElementById('challenges-grid')!;
    chGrid.innerHTML = '';
    for (const ch of STRATUM_CHALLENGES) {
      const done = this.state.data.challengesCompleted.includes(ch.id);
      const isActive = this.state.data.activeChallenge === ch.id;
      const card = document.createElement('div');
      card.className = `challenge-card ${done ? 'completed' : ''}`;
      card.innerHTML = `
        <div>
          <h4>${done ? '✓ ' : ''}${ch.name}</h4>
          <p>${ch.ruleText}</p>
          <div class="challenge-perk">${ch.permBonusText}</div>
        </div>
        <button class="btn-buy-upgrade" style="min-width:0;padding:6px 8px;font-size:11px;" type="button" ${isActive ? 'disabled' : ''}>
          <span>${isActive ? 'ACTIVE' : done ? 'REPLAY (+2 Cores)' : 'START RUN'}</span>
        </button>
      `;
      card.querySelector('button')!.addEventListener('click', () => {
        if (this.state.startChallenge(ch.id)) {
          this.audio.playUiClick(true);
          this.closeModals();
          this.showToast(`Challenge Started: ${ch.name}! ${ch.ruleText}`);
          this.refreshHUD();
        }
      });
      chGrid.appendChild(card);
    }

    // V4: Zero-Paywall Mastery Skins (Tool Finishes & Pit Masonry Finishes)
    const drops = s.totalDropped;
    const toolSkinsGrid = document.getElementById('tool-skins-grid')!;
    toolSkinsGrid.innerHTML = '';
    for (const sk of TOOL_SKINS) {
      const unlocked = drops >= sk.unlockDrops;
      const active = this.state.data.toolSkin === sk.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skin-chip ${active ? 'active' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `<span class="skin-swatch" style="background:${sk.swatchHex}"></span><span>${sk.name}${unlocked ? '' : ` (${formatMoney(sk.unlockDrops)})`}</span>`;
      btn.addEventListener('click', () => {
        if (this.state.selectToolSkin(sk.id)) {
          this.audio.playUiClick(true);
          this.syncWorldWithState();
          this.renderLogbookModal();
          this.showToast(`Equipped Tool Finish: ${sk.name}!`);
        }
      });
      toolSkinsGrid.appendChild(btn);
    }

    const pitSkinsGrid = document.getElementById('pit-skins-grid')!;
    pitSkinsGrid.innerHTML = '';
    for (const sk of PIT_SKINS) {
      const unlocked = drops >= sk.unlockDrops;
      const active = this.state.data.pitSkin === sk.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skin-chip ${active ? 'active' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `<span class="skin-swatch" style="background:${sk.swatchHex}"></span><span>${sk.name}${unlocked ? '' : ` (${formatMoney(sk.unlockDrops)})`}</span>`;
      btn.addEventListener('click', () => {
        if (this.state.selectPitSkin(sk.id)) {
          this.audio.playUiClick(true);
          this.syncWorldWithState();
          this.renderLogbookModal();
          this.showToast(`Equipped Pit Masonry: ${sk.name}!`);
        }
      });
      pitSkinsGrid.appendChild(btn);
    }

    // Weekly Pit Depth Ladder
    this.state.ensureTodayContracts();
    document.getElementById('weekly-depth-label')!.textContent =
      `${formatMoney(this.state.data.weeklyDepth)} Depth this week`;
    const weeklyGrid = document.getElementById('weekly-ladder-grid')!;
    weeklyGrid.innerHTML = '';
    for (const wt of WEEKLY_TIERS) {
      const reached = this.state.data.weeklyDepth >= wt.targetDepth;
      const claimed = this.state.data.weeklyClaimed.includes(wt.id);
      const tile = document.createElement('div');
      tile.className = `weekly-tile ${claimed ? 'done' : ''}`;
      tile.innerHTML = `
        <strong>${wt.name}</strong>
        <small>${formatMoney(wt.targetDepth)} Depth</small>
        <button class="btn-buy-upgrade" style="min-width:0;padding:5px 6px;font-size:11px;" type="button" ${!reached || claimed ? 'disabled' : ''}>
          <span>${claimed ? 'CLAIMED' : reached ? `+${wt.rewardCores} CORE` : `+${wt.rewardCores} Core`}</span>
        </button>
      `;
      tile.querySelector('button')!.addEventListener('click', () => {
        const cores = this.state.claimWeeklyTier(wt.id);
        if (cores > 0) {
          this.audio.playUiClick(true);
          this.showToast(`Weekly Tier Claimed: ${wt.name} (+${cores} Core)!`);
          this.renderLogbookModal();
          this.refreshHUD();
        }
      });
      weeklyGrid.appendChild(tile);
    }

    // Unlocked Biomes Switcher
    const switcher = document.getElementById('biome-switcher-row')!;
    switcher.innerHTML = '';
    BIOMES.forEach((b, idx) => {
      const unlocked = idx <= this.state.data.maxUnlockedBiome;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `biome-chip ${this.state.data.biomeIndex === idx ? 'active' : ''}`;
      btn.disabled = !unlocked;
      btn.textContent = unlocked ? b.name : `${b.name} (Excavation ${idx})`;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        this.audio.playUiClick(true);
        this.state.data.biomeIndex = idx;
        this.syncWorldWithState();
        this.state.save();
        this.renderLogbookModal();
        this.refreshHUD();
      });
      switcher.appendChild(btn);
    });

    // Botanical & Crystal Compendium (24 Deterministic Variants)
    const compCount = this.state.data.compendiumUnlocked.length;
    document.getElementById('compendium-count')!.textContent = `${compCount}/24`;
    document.getElementById('compendium-bonus')!.textContent = `+${compCount * 5}% Pit Value`;
    const compGrid = document.getElementById('compendium-grid')!;
    compGrid.innerHTML = '';
    for (const tier of BERRY_TIERS) {
      for (const cond of COMPENDIUM_CONDITIONS) {
        const key = `${tier.id}:${cond.id}`;
        const found = this.state.data.compendiumUnlocked.includes(key);
        const cell = document.createElement('div');
        cell.className = `comp-cell ${found ? 'found' : ''}`;
        cell.textContent = found ? `${cond.label} ${tier.name}` : `??? (${tier.name})`;
        compGrid.appendChild(cell);
      }
    }

    // Environmental Field Logbook Entries
    const entries = document.getElementById('logbook-entries')!;
    entries.innerHTML = '';
    BIOMES.forEach((b, idx) => {
      const unlocked = idx <= this.state.data.maxUnlockedBiome;
      const div = document.createElement('div');
      div.className = `log-entry ${unlocked ? '' : 'locked'}`;
      div.innerHTML = `
        <h4>${unlocked ? b.logbookTitle : `Locked — Reach Excavation ${idx} (${b.name})`}</h4>
        <p>${unlocked ? b.logbookEntry : 'Excavate deeper beneath the Harvest Pit to uncover the next stratum log entry.'}</p>
      `;
      entries.appendChild(div);
    });
  }

  private tryActivateOverdrive(): void {
    if (this.overdriveActiveTimer > 0) return;
    if (this.state.data.overdriveCharge < 100) return;

    this.state.data.overdriveCharge = 0;
    this.overdriveActiveTimer = this.state.getOverdriveDuration();
    this.overdriveRainTimer = 0;
    this.state.data.stats.overdrivesUsed += 1;

    this.audio.playEarthRumble();
    this.addCameraShake(0.11, 0.45);
    this.sdk.happytime();
    this.vfx.spawnShockwave(new THREE.Vector3(0, 0.2, 0), 18, 0xffc642);
    this.showToast('AVALANCHE OVERDRIVE! Giant Fruit Rain Unleashed!');

    const doneQuests = this.state.advanceQuests('useOverdrive', 1);
    for (const q of doneQuests) {
      this.showToast(`Quest Done: ${q.label} (+$${formatMoney(q.rewardCash)})`);
    }
    this.checkAchievements();
    this.state.save();
    this.refreshHUD();
  }

  private checkAchievements(): void {
    const newly = this.state.checkNewAchievements();
    for (const a of newly) {
      this.showToast(`Milestone: ${a.title} (+$${formatMoney(a.rewardCash)})`);
      this.sdk.happytime();
    }
  }

  private spawnWelcomeCascade(count: number): void {
    const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
      const r = 7.4 + Math.random() * 2.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainHeight(x, z) + 1.2 + Math.random() * 1.4;
      const inv = 1 / r;
      this.physics.spawnBerry(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(-x * inv * 4.5 + (Math.random() - 0.5) * 2, 1.8, -z * inv * 4.5 + (Math.random() - 0.5) * 2),
        Math.min(maxT, i % (maxT + 1)),
        1.0,
        1.0
      );
    }
  }

  private performToolHarvest(dt: number): void {
    const u = this.state.data.upgrades;
    const toolTier = getToolTierIndex(u.toolPower);
    const radius = this.state.getToolRadius();
    const pushForce = this.state.getToolPushForce();
    const unlockedRings = 1 + u.expansion;

    this.camera.getWorldDirection(this.camForward);
    this.harvestOrigin
      .copy(this.playerPos)
      .addScaledVector(this.camForward, Math.min(4.8, radius * 0.55));
    this.harvestOrigin.y = getTerrainHeight(this.harvestOrigin.x, this.harvestOrigin.z) + 1.2;

    this.physics.applyToolForce(
      this.playerPos,
      this.camForward,
      radius + 3.5,
      pushForce,
      toolTier,
      dt
    );

    this.harvestTickTimer -= dt;
    if (this.harvestTickTimer > 0) return;

    const tickInterval = toolTier === 3 ? 0.24 : toolTier === 2 ? 0.13 : toolTier === 1 ? 0.15 : 0.19;
    this.harvestTickTimer = tickInterval;

    this.toolView.triggerKick(toolTier === 3 ? 1.3 : 0.75);
    if (toolTier === 3) {
      this.audio.playSeismicPulse();
      this.addCameraShake(0.04, 0.16);
      this.vfx.spawnShockwave(this.harvestOrigin, radius * 0.95, 0xffd166);
    }

    if (
      this.world.megaFruit.active &&
      (this.world.megaFruit.position.distanceTo(this.harvestOrigin) <= radius + 2.4 ||
        this.world.megaFruit.position.distanceTo(this.playerPos) <= radius + 2.4)
    ) {
      this.damageMegaFruit(1 + Math.floor(toolTier * 0.5));
    }

    let poppedAny = false;
    const maxR = radius + 1.6;
    const maxRSq = maxR * maxR;

    for (const bush of this.world.bushes) {
      if (bush.ring >= unlockedRings) continue;

      const dFocalSq = bush.position.distanceToSquared(this.harvestOrigin);
      const dPlayerSq = bush.position.distanceToSquared(this.playerPos);
      if (dFocalSq > maxRSq && dPlayerSq > maxRSq) continue;

      let bushPopped = 0;
      for (const slot of bush.slots) {
        if (slot.growth < 0.85) continue;
        slot.growth = 0;
        bushPopped++;
        poppedAny = true;

        const rx = slot.worldPos.x;
        const rz = slot.worldPos.z;
        const rLen = Math.hypot(rx, rz) || 1;
        const toPitX = -rx / rLen;
        const toPitZ = -rz / rLen;

        const burstSpeed = 4.6 + toolTier * 2.1 + Math.random() * 2.8;
        const vel = new THREE.Vector3(
          toPitX * burstSpeed + (Math.random() - 0.5) * 3.0,
          3.4 + Math.random() * 2.4 + toolTier * 0.6,
          toPitZ * burstSpeed + (Math.random() - 0.5) * 3.0
        );

        this.physics.spawnBerry(slot.worldPos, vel, slot.tier, 1.0, 1.0);
        this.audio.playPluk(slot.tier, 1.0);
      }

      if (bushPopped > 0) {
        bush.shakeTimer = 0.42;
        bush.shakeIntensity = 1.0 + toolTier * 0.25;
        this.vfx.spawnBurst(
          new THREE.Vector3(bush.position.x, bush.position.y + 1.2, bush.position.z),
          Math.min(8, bushPopped + 2),
          0x6ac458,
          3.8,
          0.95,
          6.5
        );
      }
    }

    if (poppedAny) {
      this.audio.playRustle(1.0);
      if (this.state.data.onboardingStep === 0) {
        this.state.data.onboardingStep = 1;
        this.refreshOnboardingUI();
      }
    }
  }

  private updateWindmills(dt: number): void {
    const wmLevel = this.state.data.upgrades.windmills;
    if (wmLevel <= 0) return;

    const tempo = 1 + wmLevel * 0.08;
    const interval = Math.max(0.58, 1.85 / tempo);
    const unlockedRings = 1 + this.state.data.upgrades.expansion;

    for (const wm of this.world.windmills) {
      if (!wm.active) continue;
      wm.thumpTimer -= dt;
      if (wm.thumpTimer > 0) continue;
      wm.thumpTimer = interval + Math.random() * 0.25;

      let shook = false;
      for (const bush of this.world.bushes) {
        if (bush.ring >= unlockedRings) continue;
        if (bush.position.distanceToSquared(wm.position) > 9.5 * 9.5) continue;

        let popped = 0;
        for (const slot of bush.slots) {
          if (slot.growth < 0.9 || popped >= 3) continue;
          slot.growth = 0;
          popped++;
          shook = true;

          const rLen = Math.hypot(slot.worldPos.x, slot.worldPos.z) || 1;
          const vel = new THREE.Vector3(
            (-slot.worldPos.x / rLen) * (6.2 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.6,
            3.2 + Math.random() * 1.6,
            (-slot.worldPos.z / rLen) * (6.2 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.6
          );
          this.physics.spawnBerry(slot.worldPos, vel, slot.tier, 1.0, 1.0);
        }

        if (popped > 0) {
          bush.shakeTimer = 0.35;
          bush.shakeIntensity = 0.9;
        }
      }

      if (shook) {
        this.vfx.spawnShockwave(wm.position, 5.5, 0xfff0c2);
        if (wm.position.distanceToSquared(this.playerPos) < 22 * 22) {
          this.audio.playMechanicalClick();
        }
      }
    }
  }

  private updateWeatherAndRain(dt: number): void {
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = WEATHER_DURATION_SEC;
      this.weatherIndex = (this.weatherIndex + 1) % WEATHERS.length;
      const w = this.getCurrentWeather();
      this.showToast(`Weather Shift: ${w.name} (${w.effectLabel})`);
    }

    const w = this.getCurrentWeather();
    if (w.skyRainInterval > 0) {
      this.weatherRainTimer -= dt;
      if (this.weatherRainTimer <= 0) {
        this.weatherRainTimer = w.skyRainInterval;
        const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);
        const a = Math.random() * Math.PI * 2;
        const r = 6.2 + Math.random() * 6.5;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const inv = 1 / r;
        this.physics.spawnBerry(
          new THREE.Vector3(x, 12 + Math.random() * 3, z),
          new THREE.Vector3(-x * inv * 3.2, -3.5, -z * inv * 3.2),
          maxT,
          1.12,
          1.2
        );
      }
    }
  }

  private updateOverdriveRain(dt: number): void {
    if (this.overdriveActiveTimer <= 0) return;
    this.overdriveActiveTimer = Math.max(0, this.overdriveActiveTimer - dt);

    this.overdriveRainTimer -= dt;
    if (this.overdriveRainTimer > 0) return;
    this.overdriveRainTimer = 0.14;

    const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);
    const a = Math.random() * Math.PI * 2;
    const r = 4.6 + Math.random() * 5.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = 9.5 + Math.random() * 4.5;
    const inv = 1 / r;

    const tier = Math.random() < 0.6 ? maxT : Math.max(0, maxT - 1);
    const scale = 1.35 + Math.random() * 0.28;

    this.physics.spawnBerry(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(-x * inv * 3.8 + (Math.random() - 0.5) * 2.5, -2.5, -z * inv * 3.8 + (Math.random() - 0.5) * 2.5),
      tier,
      scale,
      1.2
    );
    this.audio.playPluk(tier, 0.8);
  }

  /**
   * V4 Countdown Special Orchard Events:
   *  - Double Hoop Frenzy (2nd Neon Hoop above Pit for ×8!)
   *  - Comet Geode Shower (3 rapid Colossal Mega-Fruits!)
   *  - Clockwork Overclock (3x machine speed!)
   */
  private updateSpecialEvents(dt: number): void {
    const activeEvent = SPECIAL_EVENTS[this.specialEventIndex % SPECIAL_EVENTS.length];

    if (this.specialEventActiveTimer > 0) {
      this.specialEventActiveTimer = Math.max(0, this.specialEventActiveTimer - dt);

      if (activeEvent.id === 'cometShower' && this.cometGeodesRemaining > 0) {
        this.cometGeodeTimer -= dt;
        if (this.cometGeodeTimer <= 0 && !this.world.megaFruit.active) {
          this.cometGeodesRemaining -= 1;
          this.cometGeodeTimer = 14.0;
          const unlockedRings = 1 + this.state.data.upgrades.expansion;
          const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);
          this.world.spawnMegaFruit(unlockedRings, maxT);
          this.audio.playEarthRumble();
          this.showToast(`Comet Geode Landed! (${this.cometGeodesRemaining} more incoming)`);
        }
      }

      if (this.specialEventActiveTimer <= 0) {
        this.world.setSecondHoopActive(false);
        this.cometGeodesRemaining = 0;
        this.specialEventIndex = (this.specialEventIndex + 1) % SPECIAL_EVENTS.length;
        this.specialEventCountdown = 340; // Next event in ~5m 40s
        this.showToast(`${activeEvent.name} ended! Next Event: ${SPECIAL_EVENTS[this.specialEventIndex].name}`);
      }
      return;
    }

    this.specialEventCountdown -= dt;
    if (this.specialEventCountdown <= 0) {
      this.specialEventActiveTimer = activeEvent.durationSec;
      this.audio.playEarthRumble();
      this.sdk.happytime();
      this.showToast(`SPECIAL EVENT: ${activeEvent.name}! ${activeEvent.desc}`);

      if (activeEvent.id === 'doubleHoop') {
        this.world.setSecondHoopActive(true);
      } else if (activeEvent.id === 'cometShower') {
        this.cometGeodesRemaining = 3;
        this.cometGeodeTimer = 0.5;
      }
    }
  }

  /**
   * V4 Brass Fruit Mortar (Ring 2 automated turret):
   * Lobs parabolic volleys of 5-14 fruits directly toward the floating Neon Multiplier Hoop!
   */
  private updateBrassMortar(dt: number, machineMult: number): void {
    const lvl = this.state.data.upgrades.mortar;
    if (lvl <= 0 || !this.world.mortar.active) return;

    this.mortarTimer -= dt * machineMult;
    if (this.mortarTimer > 0) return;
    this.mortarTimer = getMortarInterval(lvl);

    const volley = getMortarVolleySize(lvl);
    const muzzle = this.world.mortar.muzzlePos;
    const target = this.world.hoopPosition;
    const maxT = getMaxBerryTier(this.state.data.upgrades.berryTier);

    const dx = target.x - muzzle.x;
    const dz = target.z - muzzle.z;
    const horizDist = Math.hypot(dx, dz) || 1;
    const flightT = Math.max(0.95, Math.min(1.4, horizDist / 13.5));

    for (let i = 0; i < volley; i++) {
      const spreadX = (Math.random() - 0.5) * 1.9;
      const spreadZ = (Math.random() - 0.5) * 1.9;
      const vx = dx / flightT + spreadX;
      const vz = dz / flightT + spreadZ;
      const vy = (target.y + 1.8 - muzzle.y) / flightT + 0.5 * 24.5 * flightT + (Math.random() - 0.5) * 1.4;
      const tier = Math.random() < 0.55 ? maxT : Math.max(0, maxT - 1);
      this.physics.spawnBerry(
        new THREE.Vector3(
          muzzle.x + (Math.random() - 0.5) * 0.4,
          muzzle.y + (Math.random() - 0.5) * 0.3,
          muzzle.z + (Math.random() - 0.5) * 0.4
        ),
        new THREE.Vector3(vx, vy, vz),
        tier,
        1.05,
        1.15
      );
    }

    this.world.triggerMortarFire();
    this.vfx.spawnBurst(muzzle, 8, 0xffd166, 5.2, 0.9, 4.0);
    if (this.world.mortar.position.distanceToSquared(this.playerPos) < 28 * 28) {
      this.audio.playSeismicPulse();
    }
  }

  private updatePlayerMovement(dt: number): void {
    this.input.poll(dt);

    if (this.input.skillRequested) {
      this.input.skillRequested = false;
      this.triggerActiveToolSkill();
    }

    // Subtle FOV juice on Sprint or Avalanche Overdrive
    const targetFov = this.input.isSprinting ? 70 : this.overdriveActiveTimer > 0 ? 67 : 64;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 8 * dt);
      this.camera.updateProjectionMatrix();
    }

    // Subtle camera micro-shake decay (zero permanent roll!)
    let shakeX = 0;
    let shakeY = 0;
    if (this.camShakeTimer > 0) {
      this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
      const decay = this.camShakeTimer * 3;
      shakeX = (Math.random() - 0.5) * this.camShakeAmp * Math.min(1, decay);
      shakeY = (Math.random() - 0.5) * this.camShakeAmp * Math.min(1, decay);
    } else {
      this.camShakeAmp = 0;
    }

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.input.pitch + shakeY, this.input.yaw + shakeX, 0);

    const speed = this.input.isSprinting ? 14.4 : 10.4;
    const sinY = Math.sin(this.input.yaw);
    const cosY = Math.cos(this.input.yaw);

    const wishX = -sinY * this.input.moveForward + cosY * this.input.moveRight;
    const wishZ = -cosY * this.input.moveForward - sinY * this.input.moveRight;

    const accel = 12.0;
    this.playerVel.x += (wishX * speed - this.playerVel.x) * Math.min(1, accel * dt);
    this.playerVel.z += (wishZ * speed - this.playerVel.z) * Math.min(1, accel * dt);

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;

    const maxUnlockedR = WORLD_CONSTANTS.RING_RADII[this.state.data.upgrades.expansion] + 1.2;
    const r = Math.hypot(this.playerPos.x, this.playerPos.z) || 0.001;
    if (r < WORLD_CONSTANTS.PLAYER_MIN_RADIUS) {
      const s = WORLD_CONSTANTS.PLAYER_MIN_RADIUS / r;
      this.playerPos.x *= s;
      this.playerPos.z *= s;
    } else if (r > maxUnlockedR) {
      const s = maxUnlockedR / r;
      this.playerPos.x *= s;
      this.playerPos.z *= s;
    }

    const groundY = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    const minEyeY = groundY + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT;

    if (this.input.jumpRequested) {
      this.input.jumpRequested = false;
      if (this.isGrounded) {
        this.playerVerticalVel = 10.6;
        this.isGrounded = false;
        this.audio.playUiClick(false);
      }
    }

    if (!this.isGrounded) {
      this.playerVerticalVel -= 28.0 * dt;
      this.playerPos.y += this.playerVerticalVel * dt;
      if (this.playerPos.y <= minEyeY) {
        this.playerPos.y = minEyeY;
        this.playerVerticalVel = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y += (minEyeY - this.playerPos.y) * Math.min(1, 18 * dt);
    }

    if (this.windLiftCooldown > 0) {
      this.windLiftCooldown = Math.max(0, this.windLiftCooldown - dt);
    }

    // Check Player Wind-Lift Fast-Travel Pads (launch player gracefully back to Pit Rim!)
    if (this.windLiftCooldown <= 0) {
      for (const lift of this.world.windLifts) {
        if (!lift.active) continue;
        const dx = this.playerPos.x - lift.position.x;
        const dz = this.playerPos.z - lift.position.z;
        if (dx * dx + dz * dz < 1.65 * 1.65 && this.isGrounded) {
          this.windLiftCooldown = 2.2;
          const rCur = Math.hypot(this.playerPos.x, this.playerPos.z) || 1;
          this.playerVel.x = (-this.playerPos.x / rCur) * 26;
          this.playerVel.z = (-this.playerPos.z / rCur) * 26;
          this.playerVerticalVel = 14.5;
          this.isGrounded = false;
          this.audio.playSpringLaunch();
          this.vfx.spawnShockwave(lift.position, 4.5, 0x38bdf8);
          this.showToast('Wind-Lift Boost to Pit Rim!');
          break;
        }
      }
    }

    this.camera.position.copy(this.playerPos);

    // 3D Target Highlight Ring + Optional Auto-Harvest Assist (great on Mobile!)
    const radius = this.state.getToolRadius();
    const unlockedRings = 1 + this.state.data.upgrades.expansion;
    this.camera.getWorldDirection(this.camForward);
    this.harvestOrigin
      .copy(this.playerPos)
      .addScaledVector(this.camForward, Math.min(4.8, radius * 0.55));
    this.harvestOrigin.y = getTerrainHeight(this.harvestOrigin.x, this.harvestOrigin.z) + 1.2;

    let bestTargetPos: THREE.Vector3 | null = null;
    let bestTargetRad = 1.6;
    let bestDistSq = (radius + 2.2) * (radius + 2.2);

    if (this.world.megaFruit.active) {
      const mdSq = this.world.megaFruit.position.distanceToSquared(this.playerPos);
      if (mdSq < (radius + 3.0) * (radius + 3.0)) {
        bestTargetPos = this.world.megaFruit.position;
        bestTargetRad = 2.2;
        bestDistSq = 0;
      }
    }
    if (!bestTargetPos) {
      for (const bush of this.world.bushes) {
        if (bush.ring >= unlockedRings) continue;
        let hasRipe = false;
        for (const sl of bush.slots) {
          if (sl.growth >= 0.85) {
            hasRipe = true;
            break;
          }
        }
        if (!hasRipe) continue;
        const dSq = Math.min(
          bush.position.distanceToSquared(this.harvestOrigin),
          bush.position.distanceToSquared(this.playerPos)
        );
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestTargetPos = bush.position;
          bestTargetRad = bush.radius + 0.3;
        }
      }
    }
    this.world.setTargetHighlight(bestTargetPos, bestTargetRad);

    const effectiveHarvest =
      this.input.isHarvesting || (this.state.data.settings.autoHarvest && bestTargetPos !== null);

    const toolTier = getToolTierIndex(this.state.data.upgrades.toolPower);
    this.crosshairEl.classList.toggle('active', effectiveHarvest);
    if (effectiveHarvest) {
      this.performToolHarvest(dt);
      this.audio.setToolAirflow(1.0, toolTier);

      this.toolCharge = Math.min(1, this.toolCharge + dt * 0.45);
      if (this.toolCharge >= 1) {
        this.toolCharge = 0;
        this.toolView.triggerKick(1.35);
        this.audio.playSeismicPulse();
        this.addCameraShake(0.05, 0.18);
        this.vfx.spawnShockwave(this.harvestOrigin, this.state.getToolRadius() * 1.1, 0xffdf59);
        this.physics.launchClusterTowardHoop(this.playerPos, this.state.getToolRadius() + 4.5, false);
        if (this.world.megaFruit.active && this.world.megaFruit.position.distanceTo(this.playerPos) <= this.state.getToolRadius() + 4) {
          this.damageMegaFruit(2);
        }
      }
    } else {
      this.toolCharge = Math.max(0, this.toolCharge - dt * 1.8);
      this.audio.setToolAirflow(0, toolTier);
    }
    this.crosshairChargeArc.setAttribute('stroke-dashoffset', (94.2 * (1 - this.toolCharge)).toFixed(1));

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    this.toolView.update(
      dt,
      effectiveHarvest,
      horizSpeed,
      this.elapsed,
      this.input.yaw,
      this.input.pitch,
      this.playerVerticalVel
    );
  }

  private drawMiniRadar(): void {
    const ctx = this.radarCtx;
    const size = 96;
    const half = size * 0.5;
    const scale = 42 / 36; // Maps world radius 36 -> 42px

    ctx.clearRect(0, 0, size, size);

    // Pit center glow circle
    ctx.fillStyle = 'rgba(255, 196, 46, 0.35)';
    ctx.beginPath();
    ctx.arc(half, half, WORLD_CONSTANTS.PIT_RIM_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffcb38';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Unlocked terrace ring guide
    const maxR = WORLD_CONSTANTS.RING_RADII[this.state.data.upgrades.expansion];
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, maxR * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Ripe bushes (bright green dots)
    const unlockedRings = 1 + this.state.data.upgrades.expansion;
    for (const b of this.world.bushes) {
      if (b.ring >= unlockedRings) continue;
      let ripe = 0;
      for (const sl of b.slots) if (sl.growth >= 0.85) ripe++;
      if (ripe === 0) continue;
      ctx.fillStyle = ripe >= 5 ? '#4ade80' : 'rgba(74, 222, 128, 0.45)';
      ctx.fillRect(half + b.position.x * scale - 1.5, half + b.position.z * scale - 1.5, 3, 3);
    }

    // Active windmills (cyan squares)
    ctx.fillStyle = '#38bdf8';
    for (const wm of this.world.windmills) {
      if (!wm.active) continue;
      ctx.fillRect(half + wm.position.x * scale - 2, half + wm.position.z * scale - 2, 4, 4);
    }

    // Active Colossal Mega-Fruit pulsing yellow dot on Radar
    if (this.world.megaFruit.active) {
      const mx = half + this.world.megaFruit.position.x * scale;
      const mz = half + this.world.megaFruit.position.z * scale;
      ctx.fillStyle = '#ffe03d';
      ctx.beginPath();
      ctx.arc(mx, mz, 4.5 + Math.sin(this.elapsed * 8) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player position & look arrow
    const px = half + this.playerPos.x * scale;
    const pz = half + this.playerPos.z * scale;
    const fx = -Math.sin(this.input.yaw);
    const fz = -Math.cos(this.input.yaw);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.lineTo(px + fx * 8, pz + fz * 8);
    ctx.stroke();

    ctx.fillStyle = '#ff8811';
    ctx.beginPath();
    ctx.arc(px, pz, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private getFeverMultiplier(): number {
    // Pit Fever streak multiplier (x1.0 -> x3.5)
    return 1 + Math.min(2.5, this.feverStreak * 0.035);
  }

  private refreshHUD(): void {
    const d = this.state.data;
    this.hudCash.textContent = formatMoney(Math.round(this.displayedCash));

    const cutoff = this.elapsed - 5;
    while (this.recentEarnings.length > 0 && this.recentEarnings[0].time < cutoff) {
      this.recentEarnings.shift();
    }
    let sum5 = 0;
    for (const r of this.recentEarnings) sum5 += r.amount;
    const rate = sum5 / 5;
    if (rate > d.stats.bestIncomePerSec) d.stats.bestIncomePerSec = Math.round(rate);
    this.hudRate.textContent = `+$${formatMoney(rate)}/s`;

    // Pit Fever pill
    const feverMult = this.getFeverMultiplier();
    this.hudCombo.classList.toggle('hidden', this.feverStreak < 4);
    this.hudCombo.textContent = `FEVER ×${feverMult.toFixed(1)}`;

    // 2x Boost timer
    if (d.boost2xRemaining > 0) {
      this.hudBoostBadge.classList.remove('hidden');
      this.hudBoostBadge.textContent = `2x VALUE ${formatTimer(d.boost2xRemaining)}`;
    } else {
      this.hudBoostBadge.classList.add('hidden');
    }

    // Weather pill
    const w = this.getCurrentWeather();
    this.hudWeatherIcon.innerHTML = WEATHER_ICONS[w.id];
    this.hudWeatherIcon.style.color = w.color;
    this.hudWeatherName.textContent = w.name;
    this.hudWeatherEffect.textContent = w.effectLabel;
    this.hudWeatherTimer.textContent = formatTimer(this.weatherTimer);

    // V4: Special Event Countdown Pill
    const curEvt = SPECIAL_EVENTS[this.specialEventIndex % SPECIAL_EVENTS.length];
    const evtActive = this.specialEventActiveTimer > 0;
    this.hudEventPill.classList.toggle('active', evtActive);
    this.hudEventBadge.textContent = evtActive ? 'LIVE EVENT' : 'NEXT EVENT';
    this.hudEventName.textContent = curEvt.shortName;
    this.hudEventTimer.textContent = formatTimer(evtActive ? this.specialEventActiveTimer : this.specialEventCountdown);

    // V4: Active Stratum Challenge Banner
    if (d.activeChallenge && !this.modalOpen) {
      const chDef = STRATUM_CHALLENGES.find((c) => c.id === d.activeChallenge);
      if (chDef) {
        this.challengeBanner.classList.remove('hidden');
        this.challengeBannerTitle.textContent = `CHALLENGE: ${chDef.name}`;
        this.challengeBannerProgress.textContent = `${Math.floor(d.challengeProgress)} / ${chDef.target} ${chDef.unitLabel}`;
        const chPct = Math.min(100, (d.challengeProgress / Math.max(1, chDef.target)) * 100);
        this.challengeBannerFill.style.width = `${chPct.toFixed(0)}%`;
      }
    } else {
      this.challengeBanner.classList.add('hidden');
    }

    // Active 3 Quests card
    this.hudQuestsDone.textContent = `${d.stats.questsCompleted} Done`;
    let qHtml = '';
    for (const q of d.quests) {
      const pct = Math.min(100, (q.progress / Math.max(1, q.target)) * 100);
      qHtml += `
        <div class="quest-row">
          <div class="quest-top">
            <span>${q.label} (${q.progress}/${q.target})</span>
            <span class="quest-reward">+$${formatMoney(q.rewardCash)}</span>
          </div>
          <div class="quest-bar"><div class="quest-bar-fill" style="width:${pct.toFixed(0)}%"></div></div>
        </div>
      `;
    }
    this.hudQuestsList.innerHTML = qHtml;

    // Active Tool Skill cooldown UI
    const toolTier = getToolTierIndex(d.upgrades.toolPower);
    const maxCd = TOOL_TIERS[toolTier].skillCooldown * this.state.getSkillCooldownMult();
    const ready = this.skillCooldown <= 0;
    this.btnToolSkill.classList.toggle('ready', ready);
    this.skillCdFill.style.width = ready ? '100%' : `${((1 - this.skillCooldown / maxCd) * 100).toFixed(0)}%`;
    this.hudSkillCd.textContent = ready ? 'READY (R / RMB)' : `${this.skillCooldown.toFixed(1)}s`;

    // Pit Depth & Biome bar + 3D Pit Monitor Board sync
    const target = getExcavationTarget(d.excavations);
    const pct = Math.min(100, (d.pitDepth / target) * 100);
    this.hudBiomeName.textContent = this.state.getCurrentBiomeName();
    this.hudDepthLabel.textContent = `Pit Depth ${formatMoney(d.pitDepth)} / ${formatMoney(target)}`;
    this.hudDepthFill.style.width = `${pct.toFixed(1)}%`;
    this.hudCoreMult.textContent = `Pit Core: ${this.state.getCoreMultiplier().toFixed(2)}x`;
    this.hudBerriesCount.textContent = `${this.physics.activeCount} Rolling`;

    this.world.updatePitStatsBoard(
      this.state.getCurrentBiomeName(),
      d.pitDepth,
      target,
      this.state.getCoreMultiplier(),
      d.stats.totalDropped
    );

    const readyExcavate = d.pitDepth >= target;
    this.btnExcavate.classList.toggle('hidden', !readyExcavate);

    if (this.overdriveActiveTimer > 0) {
      const dur = this.state.getOverdriveDuration();
      const frac = Math.min(100, (this.overdriveActiveTimer / dur) * 100);
      this.overdriveFill.style.width = `${frac.toFixed(1)}%`;
      this.overdriveLabel.textContent = `AVALANCHE ${this.overdriveActiveTimer.toFixed(1)}s`;
      this.overdriveSub.textContent = 'Giant Fruit Rain Active!';
      this.btnOverdrive.classList.add('active');
      this.btnOverdrive.classList.remove('ready');
    } else {
      const ch = Math.floor(d.overdriveCharge);
      this.overdriveFill.style.width = `${ch}%`;
      this.btnOverdrive.classList.remove('active');
      this.btnOverdrive.classList.toggle('ready', ch >= 100);
      this.overdriveLabel.textContent = ch >= 100 ? 'UNLEASH AVALANCHE!' : `PIT SURGE ${ch}%`;
      this.overdriveSub.textContent = ch >= 100 ? 'Click or Press Q!' : 'Drop berries to charge (Q)';
    }

    const affordable = this.state.countAffordableUpgrades();
    this.upgradeAffordableBadge.textContent = String(affordable);
    this.dailyDot.classList.toggle('hidden', !this.state.canClaimDaily() && !this.state.hasClaimableContract());
    this.bpDot.classList.toggle('hidden', this.state.data.excavationCores <= 0);
    const barrelReady = this.state.isCuringBarrelReady();
    this.barrelDot.classList.toggle('hidden', !barrelReady);
    this.world.setBarrelReadyVisual(barrelReady);
    this.achDot.classList.add('hidden');

    // Next Major Unlock Motivator Pill
    const nextUnlock = this.state.getNextMajorUnlock();
    if (nextUnlock) {
      this.nextUnlockPill.classList.remove('hidden');
      this.nextUnlockName.textContent = nextUnlock.name;
      this.nextUnlockCost.textContent = `$${formatMoney(nextUnlock.cost)}`;
      this.nextUnlockFill.style.width = `${nextUnlock.pct.toFixed(0)}%`;
    } else {
      this.nextUnlockPill.classList.add('hidden');
    }

    if (this.modalOpen === 'barrel') {
      this.renderBarrelModal();
    }

    if (this.world.megaFruit.active && !this.modalOpen) {
      const mf = this.world.megaFruit;
      this.megaFruitBanner.classList.remove('hidden');
      this.megaFruitTitle.textContent = `COLOSSAL ${BERRY_TIERS[mf.tier].name.toUpperCase()} SPROUTED!`;
      this.megaFruitHpText.textContent = `${Math.max(0, mf.hp)} / ${mf.maxHp} HP`;
      this.megaFruitHpFill.style.width = `${Math.max(0, (mf.hp / mf.maxHp) * 100).toFixed(0)}%`;
    } else {
      this.megaFruitBanner.classList.add('hidden');
    }

    if (this.modalOpen === 'upgrades') {
      this.drawerCash.textContent = `$${formatMoney(d.cash)}`;
    }

    this.drawMiniRadar();
  }

  private loop(now: number): void {
    requestAnimationFrame((t) => this.loop(t));

    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    if (this.frozenByAd) return;

    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsed += dt;

    // Adaptive Dynamic Performance Scaler (keeps Mobile CrazyGames locked near 60 FPS!)
    this.fpsSampleCount++;
    this.fpsSampleTime += rawDt;
    if (this.fpsSampleTime >= 2.2) {
      const avgFps = this.fpsSampleCount / Math.max(0.1, this.fpsSampleTime);
      if (avgFps < 44 && this.physics.dynamicMaxBerries > 120) {
        this.physics.dynamicMaxBerries = Math.max(120, this.physics.dynamicMaxBerries - 30);
      } else if (avgFps > 56 && this.physics.dynamicMaxBerries < (this.isLowPowerMobile ? 160 : 240)) {
        this.physics.dynamicMaxBerries = Math.min(this.isLowPowerMobile ? 160 : 240, this.physics.dynamicMaxBerries + 20);
      }
      this.fpsSampleCount = 0;
      this.fpsSampleTime = 0;
    }

    if (this.started && !this.modalOpen) {
      this.state.data.stats.playSeconds += dt;
      if (this.state.data.boost2xRemaining > 0) {
        this.state.data.boost2xRemaining = Math.max(0, this.state.data.boost2xRemaining - dt);
      }
      if (this.skillCooldown > 0) {
        this.skillCooldown = Math.max(0, this.skillCooldown - dt);
      }
    }

    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      if (this.feverTimer <= 0) {
        this.feverStreak = 0;
      }
    }

    if (!this.started) {
      const orbitA = Math.PI * 0.5 + Math.sin(this.elapsed * 0.2) * 0.36;
      const orbitR = 14.4;
      const cx = Math.cos(orbitA) * orbitR;
      const cz = Math.sin(orbitA) * orbitR;
      const cy = getTerrainHeight(cx, cz) + 4.4;
      this.camera.position.set(cx, cy, cz);
      const lookYaw = Math.atan2(cx, cz);
      const lookPitch = -Math.atan2(cy + 2.8, orbitR);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(lookPitch, lookYaw, 0);
    } else if (!this.modalOpen) {
      this.updatePlayerMovement(dt);
    }

    // Smooth cash roll-up tween
    const targetCash = this.state.data.cash;
    const diff = targetCash - this.displayedCash;
    if (Math.abs(diff) < 0.6) {
      this.displayedCash = targetCash;
    } else {
      this.displayedCash += diff * Math.min(1, 14 * dt);
    }
    if (this.cashPulse > 0) {
      this.cashPulse = Math.max(0, this.cashPulse - dt * 5.2);
      const sc = 1 + Math.sin(this.cashPulse * Math.PI) * 0.055;
      if (this.hudCashCard) this.hudCashCard.style.transform = `scale(${sc.toFixed(3)})`;
    } else if (this.hudCashCard && this.hudCashCard.style.transform) {
      this.hudCashCard.style.transform = '';
    }

    const weather = this.getCurrentWeather();
    const unlockedRings = 1 + this.state.data.upgrades.expansion;
    const maxBerryTier = getMaxBerryTier(this.state.data.upgrades.berryTier);
    const activeEvent = SPECIAL_EVENTS[this.specialEventIndex % SPECIAL_EVENTS.length];
    const overclockMult = this.specialEventActiveTimer > 0 && activeEvent.id === 'overclock' ? 3.0 : 1.0;
    const machinesPaused = this.state.data.activeChallenge === 'manualMastery';
    const machineMult = machinesPaused ? 0 : this.state.getMachineSpeedMult() * overclockMult;
    const railcartSpeed = machinesPaused ? 0 : (1 + this.state.data.upgrades.railcarts * 0.09) * machineMult;
    const feverIntensity = Math.min(1, this.feverStreak / 50);

    const windStrength = weather.id === 'breeze' ? 2.4 : weather.id === 'crystalRain' ? 1.45 : 1.0;

    const depthFrac = Math.min(
      1,
      this.state.data.pitDepth / Math.max(1, getExcavationTarget(this.state.data.excavations))
    );

    this.world.update(
      dt,
      this.elapsed,
      unlockedRings,
      this.state.getRegrowthRate(weather.regrowthMult),
      maxBerryTier,
      this.state.getMutationChance(),
      railcartSpeed,
      feverIntensity,
      windStrength,
      weather.id,
      depthFrac
    );

    if (this.started && !this.modalOpen) {
      this.updateWeatherAndRain(dt);
      this.updateSpecialEvents(dt);
      if (!machinesPaused) {
        this.updateWindmills(dt * machineMult);
        this.updateBrassMortar(dt, machineMult);
      }
      this.updateOverdriveRain(dt);

      // Pit Rim Steam Valve puffs when Pit Fever >= 1.8x or Avalanche Overdrive active!
      if (this.getFeverMultiplier() >= 1.8 || this.overdriveActiveTimer > 0) {
        this.steamPuffTimer -= dt;
        if (this.steamPuffTimer <= 0) {
          this.steamPuffTimer = 0.28;
          const a = Math.random() * Math.PI * 2;
          const r = WORLD_CONSTANTS.PIT_RIM_RADIUS + 0.5;
          this.vfx.spawnBurst(
            new THREE.Vector3(Math.cos(a) * r, 0.7, Math.sin(a) * r),
            3,
            0xffffff,
            2.4,
            1.1,
            -2.5
          );
        }
      }

      // Auto-Buyer Engine (when unlocked via Blueprint & toggled ON)
      if (this.state.data.blueprints.bp_autobuy > 0 && this.state.data.autoBuyerEnabled) {
        this.autoBuyerTimer -= dt;
        if (this.autoBuyerTimer <= 0) {
          this.autoBuyerTimer = 0.85;
          const autoTargets: UpgradeId[] = ['toolPower', 'regrowth', 'pitPegs', 'windmills', 'chutes'];
          const disc = this.state.getDiscountRank();
          for (const id of autoTargets) {
            const def = UPGRADE_DEFS.find((d) => d.id === id);
            if (!def) continue;
            const lvl = this.state.data.upgrades[id];
            if (lvl >= def.maxLevel) continue;
            const cost = getUpgradeCost(def, lvl, disc);
            if (this.state.data.cash >= cost * 1.2) {
              this.state.data.cash -= cost;
              this.state.data.upgrades[id] += 1;
              this.syncWorldWithState();
              break;
            }
          }
        }
      }
    }

    const pegBonus = getPegBonusPerHit(this.state.data.upgrades.pitPegs);
    const maxPegCap = this.state.getMaxPegChainCap();
    const hoopMult = this.state.getEffectiveHoopMultiplier();
    const launchpadMult = this.state.getLaunchpadTrickMultiplier();
    const refineryMult = getRefineryMultiplier(this.state.data.upgrades.refinery);

    this.physics.update(
      dt,
      pegBonus,
      maxPegCap,
      hoopMult,
      launchpadMult,
      refineryMult,
      weather,
      this.state.data.pitLayout,
      (evt) => {
        if (!this.started) return 0;

        this.feverStreak = Math.min(72, this.feverStreak + 1);
        this.feverTimer = 1.9;
        if (this.state.recordFeverStreak(this.feverStreak)) {
          this.showToast(`NEW PERSONAL RECORD! Longest Fever Streak: ${this.feverStreak} Fruits!`);
        }

        const res = this.state.recordDeposit({
          tier: evt.tier,
          valueMult: evt.valueMult,
          pegHits: evt.pegHits,
          hitHoop: evt.hitHoop,
          hitLaunchpad: evt.hitLaunchpad,
          isGiant: evt.isGiant,
          weatherId: weather.id,
          feverMult: this.getFeverMultiplier(),
          overdriveActive: this.overdriveActiveTimer > 0,
        });

        this.recentEarnings.push({ time: this.elapsed, amount: res.earned });
        this.cashPulse = Math.min(1, this.cashPulse + 0.55);

        if (!this.world.megaFruit.active) {
          const dropStep = this.state.data.activeChallenge === 'colossalHunter' ? 2.5 : 1;
          this.dropsUntilNextMega -= dropStep;
          if (this.dropsUntilNextMega <= 0) {
            const freqFactor = Math.max(0.4, 1 - this.state.data.blueprints.bp_megaFreq * 0.15);
            this.dropsUntilNextMega = Math.round(145 * freqFactor);
            this.world.spawnMegaFruit(unlockedRings, maxBerryTier);
            this.audio.playEarthRumble();
            this.showToast(`Colossal ${BERRY_TIERS[maxBerryTier].name} sprouted! Check the yellow Radar dot!`);
          }
        }

        if (res.newSingleFruitRecord) {
          this.showToast(`NEW PERSONAL RECORD! Biggest Single Fruit: $${formatMoney(res.earned)}!`);
        }
        if (res.completedChallenge) {
          this.sdk.happytime();
          this.showToast(
            `CHALLENGE COMPLETE: ${res.completedChallenge.name}! +${res.completedChallenge.rewardCores} Cores & ${res.completedChallenge.permBonusText}!`
          );
        }

        if (evt.isTrickShot) {
          this.showToast(`SUPER TRICK SHOT! +$${formatMoney(res.earned)}!`);
        }
        if (res.newCompendiumName) {
          this.showToast(`Compendium Discovery: ${res.newCompendiumName} (+5% Permanent Pit Value!)`);
        }
        if (res.milestoneReached !== null) {
          this.sdk.happytime();
          this.vfx.spawnShockwave(new THREE.Vector3(0, 0.2, 0), 12, 0xffd166);
          this.showToast(`Pit Depth ${res.milestoneReached}% Milestone Reached!`);
        }
        if (res.newlyExcavationReady) {
          this.sdk.happytime();
          this.audio.playEarthRumble();
          this.syncWorldWithState();
          this.showToast('Deep Excavation Ready! Click Deep Excavation to unlock the next Biome!');
        }
        for (const q of res.completedQuests) {
          this.showToast(`Quest Done: ${q.label} (+$${formatMoney(q.rewardCash)})`);
          this.sdk.happytime();
        }
        for (const c of res.contractsReady) {
          this.showToast(`Daily Contract Ready: ${c.label} — Claim Core in Daily Calendar!`);
        }

        return res.earned;
      },
      () => {
        this.state.data.stats.refineryCompressed += 1;
      }
    );

    this.vfx.update(dt, this.camera, window.innerWidth, window.innerHeight);

    this.uiRefreshTimer += dt;
    if (this.uiRefreshTimer >= 0.14) {
      this.uiRefreshTimer = 0;
      if (this.started) {
        this.checkAchievements();
        this.refreshHUD();
      }
    }

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 10) {
      this.autoSaveTimer = 0;
      if (this.started) this.state.save();
    }

    this.renderer.render(this.scene, this.camera);
  }
}
