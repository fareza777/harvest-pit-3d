export interface BerryTierDef {
  id: number;
  name: string;
  baseValue: number;
  radius: number;
  mass: number;
  bounciness: number;
  color: number;
  emissive: number;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  depthPoints: number;
}

export const BERRY_TIERS: BerryTierDef[] = [
  {
    id: 0,
    name: 'Sunberry',
    baseValue: 2,
    radius: 0.25,
    mass: 1.0,
    bounciness: 0.56,
    color: 0xe6291c,
    emissive: 0x5c0c04,
    emissiveIntensity: 0.2,
    roughness: 0.2,
    metalness: 0.06,
    depthPoints: 1,
  },
  {
    id: 1,
    name: 'Golden Plum',
    baseValue: 9,
    radius: 0.28,
    mass: 1.25,
    bounciness: 0.6,
    color: 0xff9e0a,
    emissive: 0x7a3d00,
    emissiveIntensity: 0.26,
    roughness: 0.16,
    metalness: 0.22,
    depthPoints: 2.2,
  },
  {
    id: 2,
    name: 'Frost Grape',
    baseValue: 36,
    radius: 0.27,
    mass: 1.15,
    bounciness: 0.66,
    color: 0x10b8f5,
    emissive: 0x06486e,
    emissiveIntensity: 0.36,
    roughness: 0.12,
    metalness: 0.2,
    depthPoints: 4.8,
  },
  {
    id: 3,
    name: 'Giant Melon',
    baseValue: 150,
    radius: 0.42,
    mass: 2.3,
    bounciness: 0.48,
    color: 0x26b543,
    emissive: 0x093b14,
    emissiveIntensity: 0.16,
    roughness: 0.24,
    metalness: 0.05,
    depthPoints: 11,
  },
  {
    id: 4,
    name: 'Prism Crystal',
    baseValue: 640,
    radius: 0.33,
    mass: 1.6,
    bounciness: 0.72,
    color: 0xd436ff,
    emissive: 0x6b1296,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.6,
    depthPoints: 24,
  },
  {
    id: 5,
    name: 'Solar Amber',
    baseValue: 2800,
    radius: 0.37,
    mass: 1.9,
    bounciness: 0.76,
    color: 0xffd426,
    emissive: 0xe66800,
    emissiveIntensity: 0.68,
    roughness: 0.06,
    metalness: 0.78,
    depthPoints: 55,
  },
];

export interface BiomeDef {
  id: number;
  name: string;
  subtitle: string;
  logbookTitle: string;
  logbookEntry: string;
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  sunColor: number;
  hemiSky: number;
  hemiGround: number;
  grassInner: number;
  grassOuter: number;
  stoneRim: number;
  pitWall: number;
  pitGlow: number;
  foliageA: number;
  foliageB: number;
  trunkColor: number;
}

export const BIOMES: BiomeDef[] = [
  {
    id: 0,
    name: 'Sunlit Meadow',
    subtitle: 'Stratum I — Upper Orchard',
    logbookTitle: 'Entry I: The Great Brass Funnel',
    logbookEntry:
      'At the center of the terraced hillside sits the ancient stone Harvest Pit. Its inward slope guides every shaken Sunberry directly toward the glowing amber core below, turning simple botanical gravity into steady mechanical motion.',
    skyTop: 0x1678e8,
    skyHorizon: 0x8ad2ff,
    fogColor: 0x99d6ff,
    sunColor: 0xfff0c4,
    hemiSky: 0x9fd8ff,
    hemiGround: 0x265e20,
    grassInner: 0x35b52f,
    grassOuter: 0x218c24,
    stoneRim: 0xa89b88,
    pitWall: 0x524c47,
    pitGlow: 0xffae1a,
    foliageA: 0x188c2c,
    foliageB: 0x2eb339,
    trunkColor: 0x733f1b,
  },
  {
    id: 1,
    name: 'Autumn Grove',
    subtitle: 'Stratum II — Copper Canopy',
    logbookTitle: 'Entry II: Mineral-Rich Copper Soil',
    logbookEntry:
      'Boring past the first bedrock seal exposes dense copper-rich clay beneath the hillside. The foliage shifts into crisp amber and vermilion blocks, infusing every harvested plum and melon with greater weight and pit resonance.',
    skyTop: 0x235cc4,
    skyHorizon: 0xffbe73,
    fogColor: 0xffc680,
    sunColor: 0xffd296,
    hemiSky: 0xffd6a8,
    hemiGround: 0x733a14,
    grassInner: 0xd17e1f,
    grassOuter: 0xa85516,
    stoneRim: 0xa88f76,
    pitWall: 0x4f3e34,
    pitGlow: 0xff6a14,
    foliageA: 0xd43b19,
    foliageB: 0xf58616,
    trunkColor: 0x542c15,
  },
  {
    id: 2,
    name: 'Crystal Canyon',
    subtitle: 'Stratum III — Quartz Basin',
    logbookTitle: 'Entry III: The Quartz Echo Chamber',
    logbookEntry:
      'Deeper excavation fractures an underground quartz aquifer. Shimmering prism seams surface along the outer terraces, and every brass peg mounted inside the canyon walls rings with heightened crystalline precision.',
    skyTop: 0x2a54cc,
    skyHorizon: 0xeba8e8,
    fogColor: 0xe6b5e8,
    sunColor: 0xffdcf4,
    hemiSky: 0xc2dfff,
    hemiGround: 0x633958,
    grassInner: 0xc4694e,
    grassOuter: 0x994a3d,
    stoneRim: 0xa38db0,
    pitWall: 0x3c2e4f,
    pitGlow: 0x1ee0ff,
    foliageA: 0x1496a3,
    foliageB: 0x3accc8,
    trunkColor: 0x4a314f,
  },
  {
    id: 3,
    name: 'Obsidian Geode',
    subtitle: 'Stratum IV — Deep Basalt Core',
    logbookTitle: 'Entry IV: The Resonant Basalt Hollow',
    logbookEntry:
      'Far beneath the canyon floor lies a luminous geode cavity lined with dark volcanic basalt and glowing turquoise moss. Fruits and amber crystals grown along these rings carry intense thermal buoyancy as they cascade down the funnel.',
    skyTop: 0x121942,
    skyHorizon: 0x52398a,
    fogColor: 0x352a61,
    sunColor: 0xc2dfff,
    hemiSky: 0x8294ff,
    hemiGround: 0x1d2338,
    grassInner: 0x263a59,
    grassOuter: 0x1a273d,
    stoneRim: 0x5f6b85,
    pitWall: 0x1e2233,
    pitGlow: 0x2effba,
    foliageA: 0x16a89c,
    foliageB: 0x6645f5,
    trunkColor: 0x2c253d,
  },
  {
    id: 4,
    name: 'Skyline Terrace',
    subtitle: 'Stratum V — Solar Crown',
    logbookTitle: 'Entry V: The Perpetual Sunlit Crown',
    logbookEntry:
      'At the pinnacle of excavation mastery, the brass turbines lift the entire orchard stratum into crisp golden sunlight above the clouds. Pure Solar Amber crystallizes in open air, completing the grand cycle of the mechanical orchard.',
    skyTop: 0x0f87e8,
    skyHorizon: 0xffe89e,
    fogColor: 0xfaecc0,
    sunColor: 0xfff4cf,
    hemiSky: 0xe3f5ff,
    hemiGround: 0x4c9e4e,
    grassInner: 0x42c462,
    grassOuter: 0x29a363,
    stoneRim: 0xe0d2b4,
    pitWall: 0x8f826c,
    pitGlow: 0xffd426,
    foliageA: 0x1aa872,
    foliageB: 0x56db5a,
    trunkColor: 0x916738,
  },
];

export type WeatherId = 'sunburst' | 'dew' | 'breeze' | 'crystalRain';

export interface WeatherDef {
  id: WeatherId;
  name: string;
  effectLabel: string;
  color: string;
  regrowthMult: number;
  rollBoost: number;
  windAssist: number;
  skyRainInterval: number; // 0 = none
}

export const WEATHERS: WeatherDef[] = [
  {
    id: 'sunburst',
    name: 'Golden Sunburst',
    effectLabel: '+45% Sprout Speed',
    color: '#f59e0b',
    regrowthMult: 1.45,
    rollBoost: 1.0,
    windAssist: 0,
    skyRainInterval: 0,
  },
  {
    id: 'dew',
    name: 'Morning Dew',
    effectLabel: '1.6x Slick Roll Speed',
    color: '#0ea5e9',
    regrowthMult: 1.1,
    rollBoost: 1.6,
    windAssist: 0,
    skyRainInterval: 0,
  },
  {
    id: 'breeze',
    name: 'Tailwind Breeze',
    effectLabel: 'Downhill Wind Push',
    color: '#22c55e',
    regrowthMult: 1.15,
    rollBoost: 1.2,
    windAssist: 4.8,
    skyRainInterval: 0,
  },
  {
    id: 'crystalRain',
    name: 'Crystal Shower',
    effectLabel: 'Sky Fruit Drops!',
    color: '#a855f7',
    regrowthMult: 1.2,
    rollBoost: 1.1,
    windAssist: 1.2,
    skyRainInterval: 0.72,
  },
];

export const TOOL_TIERS = [
  {
    name: 'Harvest Scoop',
    minLevel: 1,
    skillName: 'Ground Slam',
    skillCooldown: 8,
    radius: 4.1,
    pushForce: 10.2,
  },
  {
    name: 'Air Blower',
    minLevel: 12,
    skillName: 'Cyclone Gust',
    skillCooldown: 9,
    radius: 5.8,
    pushForce: 16.5,
  },
  {
    name: 'Vortex Vacuum',
    minLevel: 28,
    skillName: 'Cluster Launch',
    skillCooldown: 10,
    radius: 7.4,
    pushForce: 22.0,
  },
  {
    name: 'Seismic Harvester',
    minLevel: 50,
    skillName: 'Orchard Quake',
    skillCooldown: 12,
    radius: 9.8,
    pushForce: 30.0,
  },
];

export const RING_UNLOCK_COSTS = [2500, 35000, 480000];

export const WORLD_CONSTANTS = {
  PIT_CORE_RADIUS: 2.35,
  PIT_RIM_RADIUS: 7.2,
  PIT_BOTTOM_Y: -15.5,
  OUTER_WORLD_RADIUS: 42.0,
  RING_RADII: [13.5, 20.5, 28.0, 35.5], // 4 terraced orchard rings
  PLAYER_EYE_HEIGHT: 2.1,
  PLAYER_MIN_RADIUS: 7.9,
};

export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const { PIT_CORE_RADIUS, PIT_RIM_RADIUS, PIT_BOTTOM_Y } = WORLD_CONSTANTS;

  if (r <= PIT_CORE_RADIUS) {
    return PIT_BOTTOM_Y;
  }

  if (r < PIT_RIM_RADIUS) {
    const t = (r - PIT_CORE_RADIUS) / (PIT_RIM_RADIUS - PIT_CORE_RADIUS);
    const shaped = Math.pow(t, 0.78);
    return PIT_BOTTOM_Y * (1 - shaped);
  }

  const dist = r - PIT_RIM_RADIUS;
  const baseSlope = dist * 0.145;
  const terraceWave = Math.sin(dist * 0.55) * 0.14;
  const organic = Math.sin(x * 0.12) * Math.cos(z * 0.12) * 0.18 * Math.min(1, dist / 8);
  return Math.max(0.05, baseSlope + terraceWave + organic);
}

export function getTerrainNormal(x: number, z: number, out: { x: number; y: number; z: number }): void {
  const eps = 0.12;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const invLen = 1 / Math.hypot(nx, ny, nz);
  out.x = nx * invLen;
  out.y = ny * invLen;
  out.z = nz * invLen;
}

export function formatMoney(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n < 1000) return Math.floor(n).toLocaleString('en-US');
  const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  let idx = 0;
  let val = n;
  while (val >= 1000 && idx < units.length - 1) {
    val /= 1000;
    idx++;
  }
  const decimals = val >= 100 ? 0 : val >= 10 ? 1 : 2;
  return `${val.toFixed(decimals)}${units[idx]}`;
}

export function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
