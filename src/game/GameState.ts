import { BERRY_TIERS, BIOMES, RING_UNLOCK_COSTS, TOOL_TIERS, formatMoney } from './Config';

export type UpgradeId =
  | 'toolPower'
  | 'regrowth'
  | 'berryTier'
  | 'pitPegs'
  | 'pitBlades'
  | 'windmills'
  | 'chutes'
  | 'launchpads'
  | 'mortar'
  | 'refinery'
  | 'railcarts'
  | 'expansion'
  | 'overdrive';

export type PitLayoutId = 'pinball' | 'spiral' | 'bounce';

export interface PitLayoutDef {
  id: PitLayoutId;
  name: string;
  desc: string;
  coreCost: number;
  bonusLabel: string;
}

export const PIT_LAYOUTS: PitLayoutDef[] = [
  {
    id: 'pinball',
    name: 'Pinball Matrix',
    desc: 'Classic vertical drop lined with dense brass pegs & spinning paddles.',
    coreCost: 0,
    bonusLabel: 'Balanced Ricochet',
  },
  {
    id: 'spiral',
    name: 'Spiral Vortex Track',
    desc: 'Helical timber-and-brass pit rails swirl falling fruits smoothly down the funnel.',
    coreCost: 1,
    bonusLabel: '+25% Pit Value',
  },
  {
    id: 'bounce',
    name: 'Dual Bounce Ring',
    desc: 'Elastic inner bumper ring kicks falling fruits back upward toward the Neon Hoop & pegs!',
    coreCost: 2,
    bonusLabel: 'Mid-Pit Re-Launch',
  },
];

export interface SpireStageDef {
  stage: number;
  name: string;
  coreCost: number;
  bonusText: string;
}

export const SPIRE_STAGES: SpireStageDef[] = [
  { stage: 1, name: 'Limestone Foundation', coreCost: 1, bonusText: '+15% Pit Value' },
  { stage: 2, name: 'Brass Gearwork Drum', coreCost: 2, bonusText: '+20% Machine Speed' },
  { stage: 3, name: 'Timber Windframe', coreCost: 3, bonusText: '+20% Regrowth Speed' },
  { stage: 4, name: 'Curing Vault Gallery', coreCost: 4, bonusText: '+25% Offline Harvest' },
  { stage: 5, name: 'Dual-Axis Turbine', coreCost: 5, bonusText: '+1.0x Neon Hoop Mult' },
  { stage: 6, name: 'Amber Pendulum Bell', coreCost: 6, bonusText: '+35% Pit Value' },
  { stage: 7, name: 'Solar Prism Crown', coreCost: 8, bonusText: '+50% Permanent Pit Core' },
];

export type ChallengeId = 'manualMastery' | 'trickShotAce' | 'colossalHunter';

export interface ChallengeDef {
  id: ChallengeId;
  name: string;
  ruleText: string;
  target: number;
  unitLabel: string;
  rewardCores: number;
  permBonusText: string;
}

export const STRATUM_CHALLENGES: ChallengeDef[] = [
  {
    id: 'manualMastery',
    name: 'Manual Mastery',
    ruleText: 'Earn 600 Pit Depth while Windmills, Railcarts & Mortar are paused.',
    target: 600,
    unitLabel: 'Depth',
    rewardCores: 2,
    permBonusText: '-25% Skill CD & +40% Tool Power',
  },
  {
    id: 'trickShotAce',
    name: 'Trick-Shot Ace',
    ruleText: 'Earn 350 Pit Depth from Neon Hoop or Launchpad fruits only.',
    target: 350,
    unitLabel: 'Trick Depth',
    rewardCores: 2,
    permBonusText: '+1.0x Permanent Hoop Multiplier',
  },
  {
    id: 'colossalHunter',
    name: 'Colossal Hunter',
    ruleText: 'Shatter 3 Colossal Mega-Fruits (2.5x faster sprouts while active).',
    target: 3,
    unitLabel: 'Colossals',
    rewardCores: 2,
    permBonusText: '+60% Permanent Colossal Value',
  },
];

export type ToolSkinId = 'classic' | 'gilded' | 'frost' | 'amethyst' | 'obsidian';
export type PitSkinId = 'sandstone' | 'marble' | 'quartz' | 'obsidianBrass';

export interface SkinDef<T extends string> {
  id: T;
  name: string;
  unlockDrops: number;
  swatchHex: string;
}

export const TOOL_SKINS: SkinDef<ToolSkinId>[] = [
  { id: 'classic', name: 'Classic Cedar', unlockDrops: 0, swatchHex: '#c98842' },
  { id: 'gilded', name: 'Gilded Gold', unlockDrops: 1500, swatchHex: '#f5c23b' },
  { id: 'frost', name: 'Frost Titanium', unlockDrops: 8000, swatchHex: '#5ce1e6' },
  { id: 'amethyst', name: 'Amethyst Prism', unlockDrops: 35000, swatchHex: '#b366ff' },
  { id: 'obsidian', name: 'Solar Obsidian', unlockDrops: 150000, swatchHex: '#ff6b2b' },
];

export const PIT_SKINS: SkinDef<PitSkinId>[] = [
  { id: 'sandstone', name: 'Sandstone Brick', unlockDrops: 0, swatchHex: '#c8b496' },
  { id: 'marble', name: 'Royal Marble', unlockDrops: 2500, swatchHex: '#f1f5f9' },
  { id: 'quartz', name: 'Glowing Quartz', unlockDrops: 15000, swatchHex: '#ffd8a8' },
  { id: 'obsidianBrass', name: 'Obsidian Brass', unlockDrops: 75000, swatchHex: '#373049' },
];

export type BlueprintId =
  | 'bp_pegChain'
  | 'bp_hoopSize'
  | 'bp_launchpad'
  | 'bp_offline'
  | 'bp_autobuy'
  | 'bp_railBoost'
  | 'bp_discount'
  | 'bp_megaFreq'
  | 'bp_coreSurge';

export type CompendiumCondition = 'sun' | 'dew' | 'hoop' | 'colossal';

export const COMPENDIUM_CONDITIONS: { id: CompendiumCondition; label: string }[] = [
  { id: 'sun', label: 'Sun-Ripened' },
  { id: 'dew', label: 'Dew-Glazed' },
  { id: 'hoop', label: 'Hoop-Charged' },
  { id: 'colossal', label: 'Colossal' },
];

export interface BlueprintDef {
  id: BlueprintId;
  branch: 'Physics' | 'Automation' | 'Economy';
  name: string;
  desc: string;
  maxRank: number;
  baseCoreCost: number;
  formatEffect: (rank: number) => string;
}

export const BLUEPRINT_DEFS: BlueprintDef[] = [
  {
    id: 'bp_pegChain',
    branch: 'Physics',
    name: 'Extended Ricochet',
    desc: 'Allows each falling fruit to stack more Brass Peg bounces.',
    maxRank: 4,
    baseCoreCost: 1,
    formatEffect: (r) => `+${r * 2} max peg bounces/fruit`,
  },
  {
    id: 'bp_hoopSize',
    branch: 'Physics',
    name: 'Expanded Neon Hoop',
    desc: 'Permanently widens the floating Neon Multiplier Hoop above the pit.',
    maxRank: 3,
    baseCoreCost: 1,
    formatEffect: (r) => `+${r * 18}% hoop diameter`,
  },
  {
    id: 'bp_launchpad',
    branch: 'Physics',
    name: 'Brass Spring Calibration',
    desc: 'Boosts trick-shot value multiplier whenever a fruit bounces off a Launchpad.',
    maxRank: 4,
    baseCoreCost: 2,
    formatEffect: (r) => `Launchpad ×${(1.5 + r * 0.4).toFixed(1)}`,
  },
  {
    id: 'bp_offline',
    branch: 'Automation',
    name: 'Clockwork Overtime',
    desc: 'Increases Offline Harvest yield & extends offline vault cap up to 24h.',
    maxRank: 4,
    baseCoreCost: 1,
    formatEffect: (r) => `+${r * 35}% offline • ${12 + r * 3}h cap`,
  },
  {
    id: 'bp_autobuy',
    branch: 'Automation',
    name: 'Auto-Buyer Engine',
    desc: 'Unlocks an automatic upgrade buyer toggle for smooth multi-hour runs.',
    maxRank: 1,
    baseCoreCost: 2,
    formatEffect: (r) => (r > 0 ? 'Unlocked (Toggle in HUD)' : 'Locked'),
  },
  {
    id: 'bp_railBoost',
    branch: 'Automation',
    name: 'Turbo Clockwork',
    desc: 'Permanently accelerates all Windmills, Railcarts, and Refinery Presses.',
    maxRank: 4,
    baseCoreCost: 2,
    formatEffect: (r) => `+${r * 30}% machine speed`,
  },
  {
    id: 'bp_discount',
    branch: 'Economy',
    name: 'Master Joinery',
    desc: 'Reduces cash cost of every Orchard Upgrade across all excavations.',
    maxRank: 4,
    baseCoreCost: 1,
    formatEffect: (r) => `-${r * 8}% upgrade costs`,
  },
  {
    id: 'bp_megaFreq',
    branch: 'Economy',
    name: 'Colossal Fertility',
    desc: 'Colossal Mega-Fruits sprout sooner & shatter into more glowing berries.',
    maxRank: 4,
    baseCoreCost: 2,
    formatEffect: (r) => `+${r * 12} mega burst • -${r * 15}% spawn wait`,
  },
  {
    id: 'bp_coreSurge',
    branch: 'Economy',
    name: 'Resonant Pit Core',
    desc: 'Permanently amplifies your Pit Core Multiplier across every biome.',
    maxRank: 5,
    baseCoreCost: 2,
    formatEffect: (r) => `+${r * 25}% permanent Pit Core`,
  },
];

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  baseCost: number;
  growth: number;
  maxLevel: number;
  customCosts?: number[];
  formatStat: (level: number) => string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'toolPower',
    name: 'Tool Power & Tier',
    description: 'Wider reach, stronger blast, & tool evolutions at Lv 12 / 28 / 50.',
    baseCost: 25,
    growth: 1.38,
    maxLevel: 100,
    formatStat: (lvl) => {
      const t = getToolTierIndex(lvl);
      const radius = (4.1 + lvl * 0.14).toFixed(1);
      return `${TOOL_TIERS[t].name} • ${radius}m reach`;
    },
  },
  {
    id: 'regrowth',
    name: 'Regrowth Speed',
    description: 'Studded bushes & fruit trees sprout fresh berries significantly faster.',
    baseCost: 40,
    growth: 1.34,
    maxLevel: 80,
    formatStat: (lvl) => `${(100 + lvl * 18).toFixed(0)}% sprout speed`,
  },
  {
    id: 'berryTier',
    name: 'Berry Tiers & Mutations',
    description: 'Unlock Plums (Lv3), Frost Grapes (Lv10), Melons (Lv20), Prism (Lv32), Solar Amber (Lv46).',
    baseCost: 120,
    growth: 1.62,
    maxLevel: 60,
    formatStat: (lvl) => {
      const maxT = getMaxBerryTier(lvl);
      const valPct = Math.round((1 + lvl * 0.18) * 100);
      return `Up to ${BERRY_TIERS[maxT].name} • ${valPct}% val`;
    },
  },
  {
    id: 'pitPegs',
    name: 'Pit Multiplier Pegs',
    description: 'Install glowing brass bumper pegs inside the pit walls for ricochet bonuses.',
    baseCost: 85,
    growth: 1.46,
    maxLevel: 50,
    formatStat: (lvl) => {
      const pegs = getActivePegCount(lvl);
      const bonus = getPegBonusPerHit(lvl);
      return `${pegs}/36 Brass Pegs • +${bonus.toFixed(2)}x/hit`;
    },
  },
  {
    id: 'pitBlades',
    name: 'Pit Spinners & Neon Hoop',
    description: 'Adds spinning deflector paddles inside pit & boosts floating Neon Hoop bonus.',
    baseCost: 1800,
    growth: 1.56,
    maxLevel: 30,
    formatStat: (lvl) => {
      const blades = getActiveBladeCount(lvl);
      const hoop = getHoopMultiplier(lvl);
      return `${blades}/3 Spinners • Hoop ×${hoop.toFixed(1)}`;
    },
  },
  {
    id: 'windmills',
    name: 'Auto-Shaker Windmills',
    description: 'Build up to 8 automated blocky windmills that shake bushes continuously.',
    baseCost: 280,
    growth: 1.58,
    maxLevel: 40,
    formatStat: (lvl) => {
      const count = getActiveWindmillCount(lvl);
      const tempo = (1 + lvl * 0.08).toFixed(2);
      return `${count}/8 Windmills • ${tempo}x tempo`;
    },
  },
  {
    id: 'chutes',
    name: 'Gravity Chutes & Conveyors',
    description: 'Build up to 6 neon tycoon conveyor ramps channeling outer groves into the pit.',
    baseCost: 650,
    growth: 1.65,
    maxLevel: 30,
    formatStat: (lvl) => {
      const count = getActiveChuteCount(lvl);
      const bonus = 100 + lvl * 10;
      return `${count}/6 Chutes • ${bonus}% flow`;
    },
  },
  {
    id: 'launchpads',
    name: 'Spring Launchpads',
    description: 'Install brass trampoline pads launching outer fruit straight toward the Neon Hoop!',
    baseCost: 1200,
    growth: 1.68,
    maxLevel: 20,
    formatStat: (lvl) => {
      const pads = getActiveLaunchpadCount(lvl);
      const bonus = (1.35 + lvl * 0.1).toFixed(2);
      return `${pads}/4 Pads • ×${bonus} trick-shot`;
    },
  },
  {
    id: 'mortar',
    name: 'Brass Fruit Mortar',
    description: 'Ring 2 brass turret lobbing parabolic fruit volleys directly through the Neon Hoop!',
    baseCost: 2200,
    growth: 1.68,
    maxLevel: 20,
    formatStat: (lvl) =>
      lvl <= 0
        ? 'Not Built'
        : `${getMortarVolleySize(lvl)} fruits • every ${getMortarInterval(lvl).toFixed(1)}s`,
  },
  {
    id: 'refinery',
    name: 'Refinery Press Chute',
    description: 'Compresses every 5 chute berries into 1 Giant Compressed Fruit worth 8x–18x!',
    baseCost: 3200,
    growth: 1.74,
    maxLevel: 20,
    formatStat: (lvl) =>
      lvl <= 0 ? 'Not Built' : `Active • Compressed ×${getRefineryMultiplier(lvl).toFixed(1)}`,
  },
  {
    id: 'railcarts',
    name: 'Collector Railcarts',
    description: 'Deploy automated timber railcarts cruising outer terraces to sweep berries into chutes.',
    baseCost: 4500,
    growth: 1.72,
    maxLevel: 25,
    formatStat: (lvl) => {
      const carts = getActiveRailcartCount(lvl);
      const spd = (1 + lvl * 0.09).toFixed(2);
      return `${carts}/4 Railcarts • ${spd}x speed`;
    },
  },
  {
    id: 'expansion',
    name: 'Orchard Expansion',
    description: 'Lower terrace barriers to unlock 4 massive orchard rings packed with rare trees.',
    baseCost: 2500,
    growth: 14,
    maxLevel: 3,
    customCosts: RING_UNLOCK_COSTS,
    formatStat: (lvl) => `${lvl + 1}/4 Terraced Rings unlocked`,
  },
  {
    id: 'overdrive',
    name: 'Avalanche Overdrive',
    description: 'Faster Pit Surge charging & longer giant glowing fruit rain cascades.',
    baseCost: 350,
    growth: 1.48,
    maxLevel: 40,
    formatStat: (lvl) => `${(12 + lvl * 0.45).toFixed(1)}s rain • ${100 + lvl * 12}% surge`,
  },
];

export type QuestType =
  | 'dropBerries'
  | 'pegHits'
  | 'hoopShots'
  | 'rareBerries'
  | 'useSkill'
  | 'useOverdrive'
  | 'breakMega';

export interface OrchardQuest {
  id: number;
  type: QuestType;
  label: string;
  target: number;
  progress: number;
  rewardCash: number;
}

export interface DailyContract {
  id: string;
  type: 'breakMega' | 'hoopShots' | 'dropBerries';
  label: string;
  target: number;
  progress: number;
  rewardCores: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  rewardCash: number;
  check: (s: SaveData) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_drop',
    title: 'First Cascade',
    desc: 'Drop 25 berries into the Harvest Pit.',
    rewardCash: 60,
    check: (s) => s.stats.totalDropped >= 25,
  },
  {
    id: 'five_hundred_drop',
    title: 'Rolling Orchard',
    desc: 'Drop 500 berries into the Harvest Pit.',
    rewardCash: 450,
    check: (s) => s.stats.totalDropped >= 500,
  },
  {
    id: 'first_mega',
    title: 'Colossal Breaker',
    desc: 'Shatter your first Colossal Mega-Fruit.',
    rewardCash: 500,
    check: (s) => s.stats.megaFruitsBroken >= 1,
  },
  {
    id: 'peg_ricochet',
    title: 'Brass Pinball',
    desc: 'Trigger 150 brass multiplier peg ricochets.',
    rewardCash: 650,
    check: (s) => s.stats.totalPegHits >= 150,
  },
  {
    id: 'hoop_sharpshooter',
    title: 'Neon Hoop Ace',
    desc: 'Send 25 berries through the floating Neon Multiplier Hoop.',
    rewardCash: 1200,
    check: (s) => s.stats.totalHoopShots >= 25,
  },
  {
    id: 'air_blower',
    title: 'Pressurized Gust',
    desc: 'Evolve your tool to the Air Blower (Lv 12).',
    rewardCash: 1800,
    check: (s) => s.upgrades.toolPower >= 12,
  },
  {
    id: 'refinery_boss',
    title: 'Compression Engineer',
    desc: 'Compress 15 Giant Fruits via the Refinery Press.',
    rewardCash: 4500,
    check: (s) => s.stats.refineryCompressed >= 15,
  },
  {
    id: 'compendium_half',
    title: 'Botanical Archivist',
    desc: 'Discover 12 of 24 Compendium fruit variants.',
    rewardCash: 15000,
    check: (s) => s.compendiumUnlocked.length >= 12,
  },
  {
    id: 'first_excavation',
    title: 'Deep Excavator',
    desc: 'Complete your first Deep Excavation into Autumn Grove.',
    rewardCash: 12000,
    check: (s) => s.excavations >= 1,
  },
  {
    id: 'third_excavation',
    title: 'Obsidian Explorer',
    desc: 'Excavate down to the Obsidian Geode biome (Excavation 3).',
    rewardCash: 180000,
    check: (s) => s.excavations >= 3,
  },
  {
    id: 'solar_harvester',
    title: 'Solar Amber Sovereign',
    desc: 'Unlock Solar Amber crystals (Berry Tier Lv 46).',
    rewardCash: 500000,
    check: (s) => s.upgrades.berryTier >= 46,
  },
  {
    id: 'seismic_master',
    title: 'Seismic Harvester',
    desc: 'Evolve your tool to the Seismic Harvester (Lv 50).',
    rewardCash: 900000,
    check: (s) => s.upgrades.toolPower >= 50,
  },
];

export interface CuringBarrelState {
  active: boolean;
  tierIndex: number; // 0 = 15m, 1 = 1h, 2 = 4h
  endTimestamp: number;
}

export interface CuringBatchDef {
  id: number;
  name: string;
  durationSec: number;
  durationLabel: string;
  rewardCores: number;
  cashMultiplier: number;
}

export const CURING_BATCHES: CuringBatchDef[] = [
  { id: 0, name: 'Express Orchard Cask', durationSec: 15 * 60, durationLabel: '15 Min', rewardCores: 1, cashMultiplier: 180 },
  { id: 1, name: 'Artisan Reserve Barrel', durationSec: 60 * 60, durationLabel: '1 Hour', rewardCores: 2, cashMultiplier: 550 },
  { id: 2, name: 'Grand Harvest Vintage', durationSec: 4 * 3600, durationLabel: '4 Hours', rewardCores: 4, cashMultiplier: 1800 },
];

export interface WeeklyTierDef {
  id: string;
  name: string;
  targetDepth: number;
  rewardCores: number;
}

export const WEEKLY_TIERS: WeeklyTierDef[] = [
  { id: 'w_bronze', name: 'Bronze Excavator', targetDepth: 1500, rewardCores: 1 },
  { id: 'w_silver', name: 'Silver Excavator', targetDepth: 6500, rewardCores: 2 },
  { id: 'w_gold', name: 'Gold Excavator', targetDepth: 25000, rewardCores: 3 },
  { id: 'w_prism', name: 'Prism Sovereign', targetDepth: 95000, rewardCores: 5 },
];

export interface SaveData {
  version: number;
  cash: number;
  lifetimeCash: number;
  pitDepth: number;
  excavations: number;
  excavationCores: number; // Permanent meta currency for Clockwork Blueprints!
  biomeIndex: number;
  maxUnlockedBiome: number;
  upgrades: Record<UpgradeId, number>;
  blueprints: Record<BlueprintId, number>;
  autoBuyerEnabled: boolean;
  compendiumUnlocked: string[]; // e.g. "0:sun", "1:hoop", "3:colossal"
  dailyContractsDate: string;
  dailyContracts: DailyContract[];
  curingBarrel: CuringBarrelState;
  weeklyKey: string;
  weeklyDepth: number;
  weeklyClaimed: string[];
  pitLayout: PitLayoutId;
  unlockedPitLayouts: PitLayoutId[];
  spireStage: number;
  activeChallenge: ChallengeId | null;
  challengeProgress: number;
  challengesCompleted: ChallengeId[];
  toolSkin: ToolSkinId;
  pitSkin: PitSkinId;
  runStartTimeSec: number;
  records: {
    bestSingleFruit: number;
    bestFeverStreak: number;
    fastestExcavationSec: number;
  };
  overdriveCharge: number;
  boost2xRemaining: number;
  achievementsClaimed: string[];
  dailyStreak: number;
  dailyStreakDaysTotal: number;
  lastDailyClaimDate: string;
  quests: OrchardQuest[];
  nextQuestId: number;
  onboardingStep: number;
  settings: {
    theme: 'light' | 'dark';
    volume: number;
    muted: boolean;
    sensitivity: number;
    quality: 'high' | 'med';
    forceTouchUI: boolean;
    cameraShake: boolean;
    autoHarvest: boolean;
  };
  stats: {
    totalDropped: number;
    totalPegHits: number;
    totalHoopShots: number;
    maxSinglePegChain: number;
    bestIncomePerSec: number;
    overdrivesUsed: number;
    skillsUsed: number;
    questsCompleted: number;
    megaFruitsBroken: number;
    refineryCompressed: number;
    playSeconds: number;
  };
  lastSaveTimestamp: number;
}

export const SAVE_KEY = 'harvest_pit_3d_save_v3';

export function getToolTierIndex(level: number): number {
  if (level >= TOOL_TIERS[3].minLevel) return 3;
  if (level >= TOOL_TIERS[2].minLevel) return 2;
  if (level >= TOOL_TIERS[1].minLevel) return 1;
  return 0;
}

export function getMaxBerryTier(berryUpgradeLevel: number): number {
  if (berryUpgradeLevel >= 46) return 5;
  if (berryUpgradeLevel >= 32) return 4;
  if (berryUpgradeLevel >= 20) return 3;
  if (berryUpgradeLevel >= 10) return 2;
  if (berryUpgradeLevel >= 3) return 1;
  return 0;
}

export function getActivePegCount(pegLevel: number): number {
  if (pegLevel <= 0) return 0;
  return Math.min(36, 3 + Math.floor(pegLevel * 0.9));
}

export function getPegBonusPerHit(pegLevel: number): number {
  if (pegLevel <= 0) return 0;
  return 0.22 + pegLevel * 0.045;
}

export function getActiveBladeCount(bladeLevel: number): number {
  if (bladeLevel <= 0) return 0;
  if (bladeLevel >= 18) return 3;
  if (bladeLevel >= 7) return 2;
  return 1;
}

export function getHoopMultiplier(bladeLevel: number): number {
  return 2.0 + bladeLevel * 0.12;
}

export function getActiveWindmillCount(level: number): number {
  const thresholds = [1, 4, 8, 13, 19, 25, 31, 37];
  let count = 0;
  for (const th of thresholds) if (level >= th) count++;
  return count;
}

export function getActiveChuteCount(level: number): number {
  const thresholds = [1, 5, 10, 16, 22, 28];
  let count = 0;
  for (const th of thresholds) if (level >= th) count++;
  return count;
}

export function getActiveLaunchpadCount(level: number): number {
  if (level <= 0) return 0;
  if (level >= 15) return 4;
  if (level >= 9) return 3;
  if (level >= 4) return 2;
  return 1;
}

export function getMortarVolleySize(level: number): number {
  if (level <= 0) return 0;
  return Math.min(14, 5 + Math.floor(level * 0.48));
}

export function getMortarInterval(level: number): number {
  if (level <= 0) return 999;
  return Math.max(2.6, 6.4 - level * 0.19);
}

export function getRefineryMultiplier(level: number): number {
  if (level <= 0) return 1;
  return 8.0 + (level - 1) * 0.65;
}

export function getActiveRailcartCount(level: number): number {
  if (level <= 0) return 0;
  if (level >= 18) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

export function getExcavationTarget(excavations: number): number {
  return Math.round(1800 * Math.pow(4.2, excavations));
}

export function getExcavationCoreReward(excavations: number): number {
  return 2 + excavations;
}

export function getBlueprintCost(def: BlueprintDef, currentRank: number): number {
  return def.baseCoreCost + currentRank;
}

export function getPitCoreMultiplier(
  excavations: number,
  streakDays = 0,
  coreSurgeRank = 0
): number {
  const base = Math.pow(1.8, excavations);
  const streakBonus = 1 + Math.min(7, streakDays) * 0.1;
  const bpBonus = 1 + coreSurgeRank * 0.25;
  return base * streakBonus * bpBonus;
}

export function getUpgradeCost(def: UpgradeDef, currentLevel: number, discountRank = 0): number {
  const raw =
    def.customCosts && currentLevel < def.customCosts.length
      ? def.customCosts[currentLevel]
      : Math.floor(def.baseCost * Math.pow(def.growth, currentLevel));
  const mult = Math.max(0.55, 1 - discountRank * 0.08);
  return Math.max(1, Math.floor(raw * mult));
}

export function computeBulkPurchase(
  def: UpgradeDef,
  currentLevel: number,
  cash: number,
  mode: '1' | '10' | 'max',
  discountRank = 0
): { count: number; totalCost: number } {
  const remaining = def.maxLevel - currentLevel;
  if (remaining <= 0) return { count: 0, totalCost: 0 };

  if (mode === '1') {
    return { count: 1, totalCost: getUpgradeCost(def, currentLevel, discountRank) };
  }

  if (mode === '10') {
    const want = Math.min(10, remaining);
    let total = 0;
    for (let i = 0; i < want; i++) {
      total += getUpgradeCost(def, currentLevel + i, discountRank);
    }
    return { count: want, totalCost: total };
  }

  let count = 0;
  let total = 0;
  for (let i = 0; i < remaining; i++) {
    const c = getUpgradeCost(def, currentLevel + i, discountRank);
    if (total + c <= cash) {
      total += c;
      count++;
    } else {
      break;
    }
  }
  if (count === 0) {
    return { count: 1, totalCost: getUpgradeCost(def, currentLevel, discountRank) };
  }
  return { count, totalCost: total };
}

function getWeekKey(): string {
  const now = new Date();
  const oneJan = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((now.getTime() - oneJan.getTime()) / 86400000) + 1;
  const week = Math.ceil(dayOfYear / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createDailyContracts(): DailyContract[] {
  return [
    {
      id: 'dc_mega',
      type: 'breakMega',
      label: 'Shatter 2 Colossal Mega-Fruits today',
      target: 2,
      progress: 0,
      rewardCores: 1,
      claimed: false,
    },
    {
      id: 'dc_hoop',
      type: 'hoopShots',
      label: 'Score 25 Neon Hoop Shots today',
      target: 25,
      progress: 0,
      rewardCores: 1,
      claimed: false,
    },
  ];
}

function generateQuest(id: number, scaleLevel: number, coreMult: number, maxTier: number): OrchardQuest {
  const pool: QuestType[] = ['dropBerries', 'pegHits', 'hoopShots', 'useSkill', 'breakMega', 'useOverdrive'];
  if (maxTier >= 1) pool.push('rareBerries');

  const type = pool[id % pool.length];
  const tierFactor = 1 + Math.floor(scaleLevel / 3) * 0.55;
  const baseReward = Math.round((85 + scaleLevel * 65) * Math.pow(1.16, Math.min(35, scaleLevel)) * coreMult);

  switch (type) {
    case 'dropBerries': {
      const target = Math.round(35 * tierFactor);
      return { id, type, label: `Drop ${target} berries into pit`, target, progress: 0, rewardCash: baseReward };
    }
    case 'pegHits': {
      const target = Math.round(18 * tierFactor);
      return { id, type, label: `Bounce ${target} Brass Pegs`, target, progress: 0, rewardCash: Math.round(baseReward * 1.15) };
    }
    case 'hoopShots': {
      const target = Math.max(3, Math.round(4 * tierFactor));
      return { id, type, label: `Score ${target} Neon Hoop shots`, target, progress: 0, rewardCash: Math.round(baseReward * 1.35) };
    }
    case 'rareBerries': {
      const target = Math.round(12 * tierFactor);
      return { id, type, label: `Drop ${target} Tier 2+ fruits`, target, progress: 0, rewardCash: Math.round(baseReward * 1.25) };
    }
    case 'useSkill': {
      const target = Math.max(2, Math.round(2 + scaleLevel * 0.2));
      return { id, type, label: `Trigger Tool Skill ${target}x (R)`, target, progress: 0, rewardCash: baseReward };
    }
    case 'breakMega': {
      return { id, type, label: 'Shatter 1 Colossal Mega-Fruit', target: 1, progress: 0, rewardCash: Math.round(baseReward * 1.65) };
    }
    case 'useOverdrive': {
      return { id, type, label: 'Unleash Avalanche Overdrive', target: 1, progress: 0, rewardCash: Math.round(baseReward * 1.5) };
    }
  }
}

export function createDefaultSave(): SaveData {
  return {
    version: 3,
    cash: 0,
    lifetimeCash: 0,
    pitDepth: 0,
    excavations: 0,
    excavationCores: 0,
    biomeIndex: 0,
    maxUnlockedBiome: 0,
    upgrades: {
      toolPower: 1,
      regrowth: 0,
      berryTier: 0,
      pitPegs: 0,
      pitBlades: 0,
      windmills: 0,
      chutes: 0,
      launchpads: 0,
      mortar: 0,
      refinery: 0,
      railcarts: 0,
      expansion: 0,
      overdrive: 0,
    },
    blueprints: {
      bp_pegChain: 0,
      bp_hoopSize: 0,
      bp_launchpad: 0,
      bp_offline: 0,
      bp_autobuy: 0,
      bp_railBoost: 0,
      bp_discount: 0,
      bp_megaFreq: 0,
      bp_coreSurge: 0,
    },
    autoBuyerEnabled: false,
    compendiumUnlocked: [],
    dailyContractsDate: getTodayStr(),
    dailyContracts: createDailyContracts(),
    curingBarrel: { active: false, tierIndex: 0, endTimestamp: 0 },
    weeklyKey: getWeekKey(),
    weeklyDepth: 0,
    weeklyClaimed: [],
    pitLayout: 'pinball',
    unlockedPitLayouts: ['pinball'],
    spireStage: 0,
    activeChallenge: null,
    challengeProgress: 0,
    challengesCompleted: [],
    toolSkin: 'classic',
    pitSkin: 'sandstone',
    runStartTimeSec: 0,
    records: {
      bestSingleFruit: 0,
      bestFeverStreak: 0,
      fastestExcavationSec: 0,
    },
    overdriveCharge: 0,
    boost2xRemaining: 0,
    achievementsClaimed: [],
    dailyStreak: 0,
    dailyStreakDaysTotal: 0,
    lastDailyClaimDate: '',
    quests: [
      generateQuest(1, 0, 1, 0),
      generateQuest(2, 1, 1, 0),
      generateQuest(3, 2, 1, 0),
    ],
    nextQuestId: 4,
    onboardingStep: 0,
    settings: {
      theme: 'light',
      volume: 80,
      muted: false,
      sensitivity: 100,
      quality: 'high',
      forceTouchUI: false,
      cameraShake: true,
      autoHarvest: false,
    },
    stats: {
      totalDropped: 0,
      totalPegHits: 0,
      totalHoopShots: 0,
      maxSinglePegChain: 0,
      bestIncomePerSec: 0,
      overdrivesUsed: 0,
      skillsUsed: 0,
      questsCompleted: 0,
      megaFruitsBroken: 0,
      refineryCompressed: 0,
      playSeconds: 0,
    },
    lastSaveTimestamp: Date.now(),
  };
}

export class GameStateManager {
  public data: SaveData;
  private lastMilestoneIndex = 0;
  private cloudWriter?: (key: string, val: string) => void;

  constructor(cloudReader?: (key: string) => string | null, cloudWriter?: (key: string, val: string) => void) {
    this.cloudWriter = cloudWriter;
    this.data = this.load(cloudReader);
    this.ensureTodayContracts();
    this.syncMilestoneCursor();
  }

  private mergeSave(raw: string | null): SaveData | null {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        upgrades: { ...def.upgrades, ...(parsed.upgrades ?? {}) },
        blueprints: { ...def.blueprints, ...(parsed.blueprints ?? {}) },
        settings: { ...def.settings, ...(parsed.settings ?? {}) },
        stats: { ...def.stats, ...(parsed.stats ?? {}) },
        achievementsClaimed: Array.isArray(parsed.achievementsClaimed) ? parsed.achievementsClaimed : [],
        compendiumUnlocked: Array.isArray(parsed.compendiumUnlocked) ? parsed.compendiumUnlocked : [],
        weeklyClaimed: Array.isArray(parsed.weeklyClaimed) ? parsed.weeklyClaimed : [],
        unlockedPitLayouts:
          Array.isArray(parsed.unlockedPitLayouts) && parsed.unlockedPitLayouts.length > 0
            ? parsed.unlockedPitLayouts
            : ['pinball'],
        challengesCompleted: Array.isArray(parsed.challengesCompleted) ? parsed.challengesCompleted : [],
        records: { ...def.records, ...(parsed.records ?? {}) },
        curingBarrel: { ...def.curingBarrel, ...(parsed.curingBarrel ?? {}) },
        dailyContracts:
          Array.isArray(parsed.dailyContracts) && parsed.dailyContracts.length > 0
            ? parsed.dailyContracts
            : def.dailyContracts,
        quests: Array.isArray(parsed.quests) && parsed.quests.length === 3 ? parsed.quests : def.quests,
      };
    } catch {
      return null;
    }
  }

  private load(cloudReader?: (key: string) => string | null): SaveData {
    let localSave: SaveData | null = null;
    try {
      localSave =
        this.mergeSave(localStorage.getItem(SAVE_KEY)) ??
        this.mergeSave(localStorage.getItem('harvest_pit_3d_save_v2'));
    } catch {
      localSave = null;
    }

    const cloudSave = cloudReader ? this.mergeSave(cloudReader(SAVE_KEY)) : null;

    if (cloudSave && localSave) {
      // Pick whichever save has more lifetime progress
      return cloudSave.lifetimeCash >= localSave.lifetimeCash ? cloudSave : localSave;
    }
    return cloudSave ?? localSave ?? createDefaultSave();
  }

  public syncFromCloud(cloudRaw: string | null): boolean {
    const cloudSave = this.mergeSave(cloudRaw);
    if (!cloudSave) return false;
    if (cloudSave.lifetimeCash > this.data.lifetimeCash) {
      this.data = cloudSave;
      this.ensureTodayContracts();
      this.syncMilestoneCursor();
      return true;
    }
    return false;
  }

  public ensureTodayContracts(): void {
    const today = getTodayStr();
    if (this.data.dailyContractsDate !== today) {
      this.data.dailyContractsDate = today;
      this.data.dailyContracts = createDailyContracts();
    }
    const wk = getWeekKey();
    if (this.data.weeklyKey !== wk) {
      this.data.weeklyKey = wk;
      this.data.weeklyDepth = 0;
      this.data.weeklyClaimed = [];
    }
  }

  public startCuringBarrel(tierIndex: number): boolean {
    if (this.data.curingBarrel.active) return false;
    const batch = CURING_BATCHES[tierIndex];
    if (!batch) return false;
    this.data.curingBarrel = {
      active: true,
      tierIndex,
      endTimestamp: Date.now() + batch.durationSec * 1000,
    };
    this.save();
    return true;
  }

  public isCuringBarrelReady(): boolean {
    return this.data.curingBarrel.active && Date.now() >= this.data.curingBarrel.endTimestamp;
  }

  public claimCuringBarrel(): { cores: number; cash: number } | null {
    if (!this.isCuringBarrelReady()) return null;
    const batch = CURING_BATCHES[this.data.curingBarrel.tierIndex] ?? CURING_BATCHES[0];
    const cash = Math.round(batch.cashMultiplier * this.getCoreMultiplier() * (1 + this.data.upgrades.berryTier * 0.4));
    this.data.excavationCores += batch.rewardCores;
    this.data.cash += cash;
    this.data.lifetimeCash += cash;
    this.data.curingBarrel = { active: false, tierIndex: 0, endTimestamp: 0 };
    this.save();
    return { cores: batch.rewardCores, cash };
  }

  public claimWeeklyTier(tierId: string): number {
    this.ensureTodayContracts();
    const def = WEEKLY_TIERS.find((w) => w.id === tierId);
    if (!def) return 0;
    if (this.data.weeklyClaimed.includes(tierId) || this.data.weeklyDepth < def.targetDepth) return 0;
    this.data.weeklyClaimed.push(tierId);
    this.data.excavationCores += def.rewardCores;
    this.save();
    return def.rewardCores;
  }

  public getNextMajorUnlock(): { name: string; cost: number; pct: number } | null {
    const u = this.data.upgrades;
    const disc = this.getDiscountRank();
    const milestones: { name: string; achieved: boolean; cost: number }[] = [
      {
        name: 'Golden Plum',
        achieved: u.berryTier >= 3,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'berryTier')!, u.berryTier, disc),
      },
      {
        name: 'Air Blower Tool',
        achieved: u.toolPower >= 12,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'toolPower')!, Math.min(11, u.toolPower), disc),
      },
      {
        name: 'Spring Launchpad',
        achieved: u.launchpads >= 1,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'launchpads')!, 0, disc),
      },
      {
        name: 'Ring 2 Terrace',
        achieved: u.expansion >= 1,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'expansion')!, 0, disc),
      },
      {
        name: 'Refinery Press',
        achieved: u.refinery >= 1,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'refinery')!, 0, disc),
      },
      {
        name: 'Collector Railcart',
        achieved: u.railcarts >= 1,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'railcarts')!, 0, disc),
      },
      {
        name: 'Frost Grape',
        achieved: u.berryTier >= 10,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'berryTier')!, u.berryTier, disc),
      },
      {
        name: 'Ring 3 Terrace',
        achieved: u.expansion >= 2,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'expansion')!, 1, disc),
      },
      {
        name: 'Vortex Vacuum',
        achieved: u.toolPower >= 28,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'toolPower')!, Math.min(27, u.toolPower), disc),
      },
      {
        name: 'Ring 4 Crystal Ridge',
        achieved: u.expansion >= 3,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'expansion')!, 2, disc),
      },
      {
        name: 'Seismic Harvester',
        achieved: u.toolPower >= 50,
        cost: getUpgradeCost(UPGRADE_DEFS.find((d) => d.id === 'toolPower')!, Math.min(49, u.toolPower), disc),
      },
    ];

    for (const m of milestones) {
      if (!m.achieved) {
        const pct = Math.min(100, (this.data.cash / Math.max(1, m.cost)) * 100);
        return { name: m.name, cost: m.cost, pct };
      }
    }
    return null;
  }

  public save(): void {
    this.data.lastSaveTimestamp = Date.now();
    const serialized = JSON.stringify(this.data);
    try {
      localStorage.setItem(SAVE_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
    this.cloudWriter?.(SAVE_KEY, serialized);
  }

  public resetAll(): void {
    const prevSettings = { ...this.data.settings };
    this.data = createDefaultSave();
    this.data.settings = prevSettings;
    this.syncMilestoneCursor();
    this.save();
  }

  private syncMilestoneCursor(): void {
    const target = getExcavationTarget(this.data.excavations);
    const frac = this.data.pitDepth / target;
    this.lastMilestoneIndex = frac >= 0.75 ? 3 : frac >= 0.5 ? 2 : frac >= 0.25 ? 1 : 0;
  }

  public getCompendiumMultiplier(): number {
    // +5% permanent Pit Value per unique Compendium variant (up to +120%!)
    return 1 + this.data.compendiumUnlocked.length * 0.05;
  }

  public getCoreMultiplier(): number {
    const spireValMult =
      (this.data.spireStage >= 1 ? 1.15 : 1) *
      (this.data.spireStage >= 6 ? 1.35 : 1) *
      (this.data.spireStage >= 7 ? 1.5 : 1);
    const spiralBonus = this.data.pitLayout === 'spiral' ? 1.25 : 1.0;
    return (
      getPitCoreMultiplier(
        this.data.excavations,
        this.data.dailyStreakDaysTotal,
        this.data.blueprints.bp_coreSurge
      ) *
      this.getCompendiumMultiplier() *
      spireValMult *
      spiralBonus
    );
  }

  public getEffectiveHoopMultiplier(): number {
    let base = getHoopMultiplier(this.data.upgrades.pitBlades);
    if (this.data.spireStage >= 5) base += 1.0;
    if (this.data.challengesCompleted.includes('trickShotAce')) base += 1.0;
    return base;
  }

  public getSkillCooldownMult(): number {
    return this.data.challengesCompleted.includes('manualMastery') ? 0.75 : 1.0;
  }

  public getToolPowerBonusMult(): number {
    return this.data.challengesCompleted.includes('manualMastery') ? 1.4 : 1.0;
  }

  public getColossalValueMult(): number {
    return this.data.challengesCompleted.includes('colossalHunter') ? 1.6 : 1.0;
  }

  public unlockOrSelectPitLayout(id: PitLayoutId): 'selected' | 'unlocked' | 'insufficient' {
    if (this.data.unlockedPitLayouts.includes(id)) {
      this.data.pitLayout = id;
      this.save();
      return 'selected';
    }
    const def = PIT_LAYOUTS.find((l) => l.id === id);
    if (!def || this.data.excavationCores < def.coreCost) return 'insufficient';
    this.data.excavationCores -= def.coreCost;
    this.data.unlockedPitLayouts.push(id);
    this.data.pitLayout = id;
    this.save();
    return 'unlocked';
  }

  public buildNextSpireStage(): SpireStageDef | null {
    if (this.data.spireStage >= SPIRE_STAGES.length) return null;
    const next = SPIRE_STAGES[this.data.spireStage];
    if (this.data.excavationCores < next.coreCost) return null;
    this.data.excavationCores -= next.coreCost;
    this.data.spireStage += 1;
    this.save();
    return next;
  }

  public startChallenge(id: ChallengeId): boolean {
    if (this.data.activeChallenge === id) return false;
    this.data.activeChallenge = id;
    this.data.challengeProgress = 0;
    this.save();
    return true;
  }

  public abandonChallenge(): void {
    this.data.activeChallenge = null;
    this.data.challengeProgress = 0;
    this.save();
  }

  public advanceChallengeProgress(delta: number): ChallengeDef | null {
    if (!this.data.activeChallenge) return null;
    const def = STRATUM_CHALLENGES.find((c) => c.id === this.data.activeChallenge);
    if (!def) return null;
    this.data.challengeProgress = Math.min(def.target, this.data.challengeProgress + delta);
    if (this.data.challengeProgress >= def.target) {
      this.data.activeChallenge = null;
      this.data.challengeProgress = 0;
      if (!this.data.challengesCompleted.includes(def.id)) {
        this.data.challengesCompleted.push(def.id);
      }
      this.data.excavationCores += def.rewardCores;
      this.save();
      return def;
    }
    return null;
  }

  public selectToolSkin(id: ToolSkinId): boolean {
    const def = TOOL_SKINS.find((s) => s.id === id);
    if (!def || this.data.stats.totalDropped < def.unlockDrops) return false;
    this.data.toolSkin = id;
    this.save();
    return true;
  }

  public selectPitSkin(id: PitSkinId): boolean {
    const def = PIT_SKINS.find((s) => s.id === id);
    if (!def || this.data.stats.totalDropped < def.unlockDrops) return false;
    this.data.pitSkin = id;
    this.save();
    return true;
  }

  public recordFeverStreak(streak: number): boolean {
    if (streak > this.data.records.bestFeverStreak) {
      const hadPrev = this.data.records.bestFeverStreak >= 25;
      this.data.records.bestFeverStreak = streak;
      return hadPrev || streak >= 25;
    }
    return false;
  }

  public getDiscountRank(): number {
    return this.data.blueprints.bp_discount;
  }

  public getMaxPegChainCap(): number {
    return 8 + this.data.blueprints.bp_pegChain * 2;
  }

  public getHoopScaleFactor(): number {
    return 1 + this.data.blueprints.bp_hoopSize * 0.18;
  }

  public getLaunchpadTrickMultiplier(): number {
    const lvl = this.data.upgrades.launchpads;
    const bp = this.data.blueprints.bp_launchpad;
    return 1.35 + lvl * 0.1 + bp * 0.4;
  }

  public getMachineSpeedMult(): number {
    const spireSpd = this.data.spireStage >= 2 ? 1.2 : 1.0;
    return (1 + this.data.blueprints.bp_railBoost * 0.3) * spireSpd;
  }

  public getCurrentBiomeName(): string {
    return BIOMES[this.data.biomeIndex % BIOMES.length].name;
  }

  public getNextBiomeName(): string {
    const nextIdx = Math.min(BIOMES.length - 1, this.data.excavations + 1);
    return BIOMES[nextIdx].name;
  }

  public getRegrowthRate(weatherMult = 1): number {
    const spireRegrow = this.data.spireStage >= 3 ? 1.2 : 1.0;
    return 0.125 * (1 + this.data.upgrades.regrowth * 0.18) * weatherMult * spireRegrow;
  }

  public getToolRadius(): number {
    return (4.1 + this.data.upgrades.toolPower * 0.14) * (1 + (this.getToolPowerBonusMult() - 1) * 0.45);
  }

  public getToolPushForce(): number {
    return (10.2 + this.data.upgrades.toolPower * 0.65) * this.getToolPowerBonusMult();
  }

  public getMutationChance(): number {
    return Math.min(0.55, 0.05 + this.data.upgrades.berryTier * 0.012);
  }

  public getOverdriveDuration(): number {
    return 12 + this.data.upgrades.overdrive * 0.45;
  }

  public getOverdriveChargeRate(): number {
    return 1 + this.data.upgrades.overdrive * 0.12;
  }

  public getEstimatedPassiveIncomePerSec(): number {
    const wm = getActiveWindmillCount(this.data.upgrades.windmills);
    const carts = getActiveRailcartCount(this.data.upgrades.railcarts);
    const mortarLvl = this.data.upgrades.mortar;
    if (wm <= 0 && carts <= 0 && mortarLvl <= 0) return 0;

    const avgTier = Math.min(5, getMaxBerryTier(this.data.upgrades.berryTier) * 0.55);
    const baseVal = BERRY_TIERS[Math.floor(avgTier)].baseValue;
    const berryValMult = 1 + this.data.upgrades.berryTier * 0.18;
    const pegAvg = 1 + Math.min(1.8, this.data.upgrades.pitPegs * 0.06);
    const chuteBonus = 1 + this.data.upgrades.chutes * 0.1;
    const core = this.getCoreMultiplier();
    const machineSpd = this.getMachineSpeedMult();
    const mortarRate = mortarLvl > 0 ? getMortarVolleySize(mortarLvl) / getMortarInterval(mortarLvl) : 0;
    const berriesPerSec = (wm * 0.42 + carts * 0.55 + mortarRate * 0.6) * machineSpd * (1 + this.data.upgrades.regrowth * 0.06);
    return berriesPerSec * baseVal * berryValMult * pegAvg * chuteBonus * core;
  }

  public computeOfflineEarnings(): { secondsAway: number; amount: number } | null {
    const now = Date.now();
    const elapsedSec = Math.floor((now - this.data.lastSaveTimestamp) / 1000);
    if (elapsedSec < 60) return null;
    const maxHours = 12 + this.data.blueprints.bp_offline * 3;
    const cappedSec = Math.min(elapsedSec, maxHours * 3600);
    const passivePerSec = Math.max(
      this.getEstimatedPassiveIncomePerSec(),
      this.data.stats.totalDropped > 15 ? 0.55 * this.getCoreMultiplier() : 0
    );
    if (passivePerSec <= 0) return null;
    const spireOffline = this.data.spireStage >= 4 ? 1.25 : 1.0;
    const offlineEff = 0.7 * (1 + this.data.blueprints.bp_offline * 0.35) * spireOffline;
    const amount = Math.floor(passivePerSec * cappedSec * offlineEff);
    if (amount < 20) return null;
    return { secondsAway: cappedSec, amount };
  }

  public recordCompendiumVariant(tier: number, cond: CompendiumCondition): string | null {
    const key = `${tier}:${cond}`;
    if (this.data.compendiumUnlocked.includes(key)) return null;
    this.data.compendiumUnlocked.push(key);
    const condLabel = COMPENDIUM_CONDITIONS.find((c) => c.id === cond)?.label ?? cond;
    return `${condLabel} ${BERRY_TIERS[tier].name}`;
  }

  public advanceDailyContracts(type: DailyContract['type'], delta: number): DailyContract[] {
    this.ensureTodayContracts();
    const newlyReady: DailyContract[] = [];
    for (const c of this.data.dailyContracts) {
      if (c.claimed || c.type !== type) continue;
      const wasDone = c.progress >= c.target;
      c.progress = Math.min(c.target, c.progress + delta);
      if (!wasDone && c.progress >= c.target) {
        newlyReady.push(c);
      }
    }
    return newlyReady;
  }

  public claimDailyContract(contractId: string): number {
    const c = this.data.dailyContracts.find((x) => x.id === contractId);
    if (!c || c.claimed || c.progress < c.target) return 0;
    c.claimed = true;
    this.data.excavationCores += c.rewardCores;
    const cashBonus = Math.round(450 * this.getCoreMultiplier());
    this.data.cash += cashBonus;
    this.data.lifetimeCash += cashBonus;
    this.save();
    return c.rewardCores;
  }

  public advanceQuests(type: QuestType, delta: number): OrchardQuest[] {
    const completed: OrchardQuest[] = [];
    const maxTier = getMaxBerryTier(this.data.upgrades.berryTier);

    for (let i = 0; i < this.data.quests.length; i++) {
      const q = this.data.quests[i];
      if (q.type !== type) continue;
      q.progress = Math.min(q.target, q.progress + delta);
      if (q.progress >= q.target) {
        this.data.cash += q.rewardCash;
        this.data.lifetimeCash += q.rewardCash;
        this.data.overdriveCharge = Math.min(100, this.data.overdriveCharge + 14);
        this.data.stats.questsCompleted += 1;
        completed.push({ ...q });

        const nextId = this.data.nextQuestId++;
        this.data.quests[i] = generateQuest(
          nextId,
          this.data.stats.questsCompleted,
          this.getCoreMultiplier(),
          maxTier
        );
      }
    }
    return completed;
  }

  public recordDeposit(params: {
    tier: number;
    valueMult: number;
    pegHits: number;
    hitHoop: boolean;
    hitLaunchpad: boolean;
    isGiant: boolean;
    weatherId: string;
    feverMult: number;
    overdriveActive: boolean;
  }): {
    earned: number;
    milestoneReached: number | null;
    newlyExcavationReady: boolean;
    completedQuests: OrchardQuest[];
    newCompendiumName: string | null;
    contractsReady: DailyContract[];
    newSingleFruitRecord: boolean;
    completedChallenge: ChallengeDef | null;
  } {
    const def = BERRY_TIERS[params.tier];
    const berryUpgradeMult = 1 + this.data.upgrades.berryTier * 0.18;
    const chuteBonus = 1 + this.data.upgrades.chutes * 0.1;
    const adBoost = this.data.boost2xRemaining > 0 ? 2.0 : 1.0;
    const giantMult = params.isGiant ? 1.85 * this.getColossalValueMult() : 1.0;
    const coreMult = this.getCoreMultiplier();

    const earned = Math.max(
      1,
      Math.round(
        def.baseValue *
          berryUpgradeMult *
          chuteBonus *
          params.valueMult *
          params.feverMult *
          giantMult *
          adBoost *
          coreMult
      )
    );

    this.data.cash += earned;
    this.data.lifetimeCash += earned;
    this.data.stats.totalDropped += 1;
    this.data.stats.totalPegHits += params.pegHits;
    if (params.pegHits > this.data.stats.maxSinglePegChain) {
      this.data.stats.maxSinglePegChain = params.pegHits;
    }
    if (params.hitHoop) {
      this.data.stats.totalHoopShots += 1;
    }

    let newSingleFruitRecord = false;
    if (earned > this.data.records.bestSingleFruit) {
      const prev = this.data.records.bestSingleFruit;
      this.data.records.bestSingleFruit = earned;
      if (earned >= 250 && (prev === 0 || earned >= prev * 1.15)) {
        newSingleFruitRecord = true;
      }
    }

    // Check deterministic Compendium discoveries!
    let newCompendiumName: string | null = null;
    if (params.isGiant) {
      newCompendiumName = this.recordCompendiumVariant(params.tier, 'colossal');
    } else if (params.hitHoop) {
      newCompendiumName = this.recordCompendiumVariant(params.tier, 'hoop');
    } else if (params.weatherId === 'dew' || params.weatherId === 'breeze') {
      newCompendiumName = this.recordCompendiumVariant(params.tier, 'dew');
    } else {
      newCompendiumName = this.recordCompendiumVariant(params.tier, 'sun');
    }

    const target = getExcavationTarget(this.data.excavations);
    const wasReady = this.data.pitDepth >= target;
    const depthGain = def.depthPoints * (params.isGiant ? 1.35 : 1);
    this.data.pitDepth += depthGain;
    this.data.weeklyDepth += depthGain;
    const isNowReady = this.data.pitDepth >= target;

    let completedChallenge: ChallengeDef | null = null;
    if (this.data.activeChallenge === 'manualMastery') {
      completedChallenge = this.advanceChallengeProgress(depthGain);
    } else if (this.data.activeChallenge === 'trickShotAce' && (params.hitHoop || params.hitLaunchpad)) {
      completedChallenge = this.advanceChallengeProgress(depthGain);
    }

    if (!params.overdriveActive) {
      const gain = (0.72 + params.pegHits * 0.18 + (params.hitHoop ? 1.2 : 0)) * this.getOverdriveChargeRate();
      this.data.overdriveCharge = Math.min(100, this.data.overdriveCharge + gain);
    }

    let milestoneReached: number | null = null;
    const frac = this.data.pitDepth / target;
    const nextIdx = frac >= 0.75 ? 3 : frac >= 0.5 ? 2 : frac >= 0.25 ? 1 : 0;
    if (nextIdx > this.lastMilestoneIndex) {
      this.lastMilestoneIndex = nextIdx;
      milestoneReached = nextIdx * 25;
      const bonus = Math.round(earned * 14 + 75 * coreMult);
      this.data.cash += bonus;
      this.data.lifetimeCash += bonus;
    }

    const completedQuests: OrchardQuest[] = [
      ...this.advanceQuests('dropBerries', 1),
      ...(params.pegHits > 0 ? this.advanceQuests('pegHits', params.pegHits) : []),
      ...(params.hitHoop ? this.advanceQuests('hoopShots', 1) : []),
      ...(params.tier >= 1 ? this.advanceQuests('rareBerries', 1) : []),
    ];

    const contractsReady: DailyContract[] = [
      ...(params.hitHoop ? this.advanceDailyContracts('hoopShots', 1) : []),
    ];

    return {
      earned,
      milestoneReached,
      newlyExcavationReady: !wasReady && isNowReady,
      completedQuests,
      newCompendiumName,
      contractsReady,
      newSingleFruitRecord,
      completedChallenge,
    };
  }

  public performDeepExcavation(): { coresEarned: number; newFastestSec: number | null } {
    const runDuration = Math.max(1, Math.round(this.data.stats.playSeconds - this.data.runStartTimeSec));
    let newFastestSec: number | null = null;
    if (
      this.data.records.fastestExcavationSec === 0 ||
      runDuration < this.data.records.fastestExcavationSec
    ) {
      this.data.records.fastestExcavationSec = runDuration;
      newFastestSec = runDuration;
    }
    this.data.runStartTimeSec = this.data.stats.playSeconds;

    const coresEarned = getExcavationCoreReward(this.data.excavations);
    this.data.excavationCores += coresEarned;
    this.data.excavations += 1;
    const nextBiome = Math.min(BIOMES.length - 1, this.data.excavations);
    this.data.maxUnlockedBiome = Math.max(this.data.maxUnlockedBiome, nextBiome);
    this.data.biomeIndex = nextBiome;
    this.data.cash = 0;
    this.data.pitDepth = 0;
    this.data.overdriveCharge = 25;
    this.data.upgrades = {
      toolPower: 1,
      regrowth: 0,
      berryTier: 0,
      pitPegs: 0,
      pitBlades: 0,
      windmills: 0,
      chutes: 0,
      launchpads: 0,
      mortar: 0,
      refinery: 0,
      railcarts: 0,
      expansion: 0,
      overdrive: 0,
    };
    this.lastMilestoneIndex = 0;
    this.save();
    return { coresEarned, newFastestSec };
  }

  public buyBlueprint(id: BlueprintId): boolean {
    const def = BLUEPRINT_DEFS.find((b) => b.id === id);
    if (!def) return false;
    const rank = this.data.blueprints[id];
    if (rank >= def.maxRank) return false;
    const cost = getBlueprintCost(def, rank);
    if (this.data.excavationCores < cost) return false;

    this.data.excavationCores -= cost;
    this.data.blueprints[id] += 1;
    if (id === 'bp_autobuy') {
      this.data.autoBuyerEnabled = true;
    }
    this.save();
    return true;
  }

  public checkNewAchievements(): AchievementDef[] {
    const newly: AchievementDef[] = [];
    for (const ach of ACHIEVEMENTS) {
      if (this.data.achievementsClaimed.includes(ach.id)) continue;
      if (ach.check(this.data)) {
        this.data.achievementsClaimed.push(ach.id);
        const scaledReward = Math.round(ach.rewardCash * this.getCoreMultiplier());
        this.data.cash += scaledReward;
        this.data.lifetimeCash += scaledReward;
        newly.push({ ...ach, rewardCash: scaledReward });
      }
    }
    return newly;
  }

  public getTodayDateKey(): string {
    return getTodayStr();
  }

  public canClaimDaily(): boolean {
    return this.data.lastDailyClaimDate !== this.getTodayDateKey();
  }

  public hasClaimableContract(): boolean {
    this.ensureTodayContracts();
    return this.data.dailyContracts.some((c) => !c.claimed && c.progress >= c.target);
  }

  public getDailyRewardForDay(dayIndex: number): number {
    const base = [180, 420, 950, 2100, 4800, 11000, 25000][dayIndex % 7];
    const scale = Math.max(1, this.getCoreMultiplier() * (1 + this.data.upgrades.berryTier * 0.35));
    return Math.round(base * scale);
  }

  public claimDaily(): number {
    if (!this.canClaimDaily()) return 0;
    const reward = this.getDailyRewardForDay(this.data.dailyStreak);
    this.data.cash += reward;
    this.data.lifetimeCash += reward;
    this.data.lastDailyClaimDate = this.getTodayDateKey();
    this.data.dailyStreak = (this.data.dailyStreak + 1) % 7;
    this.data.dailyStreakDaysTotal = Math.min(7, this.data.dailyStreakDaysTotal + 1);
    this.save();
    return reward;
  }

  public countAffordableUpgrades(): number {
    let n = 0;
    const disc = this.getDiscountRank();
    for (const def of UPGRADE_DEFS) {
      const lvl = this.data.upgrades[def.id];
      if (lvl >= def.maxLevel) continue;
      if (this.data.cash >= getUpgradeCost(def, lvl, disc)) n++;
    }
    return n;
  }

  public formatCash(): string {
    return formatMoney(this.data.cash);
  }
}
