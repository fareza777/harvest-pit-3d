import * as THREE from 'three';
import {
  BERRY_TIERS,
  WORLD_CONSTANTS,
  WeatherDef,
  formatMoney,
  getTerrainHeight,
  getTerrainNormal,
} from './Config';
import { ProceduralTextureSet } from './ProceduralTextures';
import { MultiplierPeg, WorldBuilder } from './WorldBuilder';
import { VFXSystem } from './VFXSystem';
import { SoundEngine } from '../audio/SoundEngine';
import { PitLayoutId } from './GameState';

export interface RollingBerry {
  active: boolean;
  tier: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Quaternion;
  radius: number;
  scaleMult: number;
  valueMult: number;
  pegHits: number;
  hitHoop: boolean;
  hitSecondHoop: boolean;
  hitLaunchpad: boolean;
  hitBounceRing: boolean;
  refined: boolean;
  lastPegId: number;
  pegCooldown: number;
  squash: number;
  age: number;
  inPit: boolean;
  sparkleTimer: number;
}

export interface DepositEvent {
  tier: number;
  valueMult: number;
  pegHits: number;
  hitHoop: boolean;
  hitLaunchpad: boolean;
  isTrickShot: boolean;
  isGiant: boolean;
  worldPos: THREE.Vector3;
}

const MAX_ROLLING_BERRIES = 240;
const GRAVITY = 24.5;
const CELL_SIZE = 1.15;

export class BerryPhysics {
  private readonly scene: THREE.Scene;
  private readonly world: WorldBuilder;
  private readonly vfx: VFXSystem;
  private readonly audio: SoundEngine;

  public readonly berries: RollingBerry[] = [];
  public activeCount = 0;

  private readonly tierMeshes: THREE.InstancedMesh[] = [];
  private readonly grid = new Map<number, number[]>();

  private readonly normalTmp = { x: 0, y: 1, z: 0 };
  private readonly tempMatrix = new THREE.Matrix4();
  private readonly tempScale = new THREE.Vector3();
  private readonly spinAxis = new THREE.Vector3();
  private readonly spinDelta = new THREE.Quaternion();
  private readonly tmpVec = new THREE.Vector3();

  private spawnCursor = 0;
  public dynamicMaxBerries = MAX_ROLLING_BERRIES;

  constructor(
    scene: THREE.Scene,
    world: WorldBuilder,
    textures: ProceduralTextureSet,
    vfx: VFXSystem,
    audio: SoundEngine,
    isLowPowerMobile = false
  ) {
    this.scene = scene;
    this.world = world;
    this.vfx = vfx;
    this.audio = audio;
    if (isLowPowerMobile) {
      this.dynamicMaxBerries = 160;
    }

    // 6 glossy PBR InstancedMeshes (lightweight Standard shader on Mobile GPU for 60 FPS!)
    BERRY_TIERS.forEach((tier, idx) => {
      let geo: THREE.BufferGeometry;
      if (idx === 5) {
        geo = new THREE.IcosahedronGeometry(tier.radius * 1.1, 0);
      } else if (idx === 4) {
        geo = new THREE.OctahedronGeometry(tier.radius * 1.08, 0);
      } else if (idx === 3) {
        geo = new THREE.SphereGeometry(tier.radius, isLowPowerMobile ? 12 : 20, isLowPowerMobile ? 10 : 16);
        geo.scale(1.16, 0.92, 0.92);
      } else {
        geo = new THREE.SphereGeometry(tier.radius, isLowPowerMobile ? 12 : 18, isLowPowerMobile ? 10 : 14);
      }

      const mat = isLowPowerMobile
        ? new THREE.MeshStandardMaterial({
            color: idx === 3 ? 0xffffff : tier.color,
            map: idx === 3 ? textures.melonStripe : idx >= 4 ? textures.crystalFacet : textures.fruitSkin,
            emissive: tier.emissive,
            emissiveIntensity: tier.emissiveIntensity + 0.08,
            roughness: Math.max(0.12, tier.roughness),
            metalness: idx >= 4 ? 0.55 : Math.max(0.05, tier.metalness),
            flatShading: idx >= 4,
          })
        : new THREE.MeshPhysicalMaterial({
            color: idx === 3 ? 0xffffff : tier.color,
            map: idx === 3 ? textures.melonStripe : idx >= 4 ? textures.crystalFacet : textures.fruitSkin,
            bumpMap: idx < 4 ? textures.berryBump : undefined,
            bumpScale: 0.012,
            emissive: tier.emissive,
            emissiveIntensity: tier.emissiveIntensity + 0.08,
            roughness: Math.max(0.08, tier.roughness),
            metalness: idx >= 4 ? 0.62 : Math.max(0.05, tier.metalness),
            clearcoat: idx < 4 ? 0.78 : 0.95,
            clearcoatRoughness: 0.14,
            flatShading: idx >= 4,
          });

      const im = new THREE.InstancedMesh(geo, mat, MAX_ROLLING_BERRIES);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.castShadow = false;
      im.receiveShadow = true;
      im.frustumCulled = false;
      im.count = 0;
      this.scene.add(im);
      this.tierMeshes.push(im);
    });

    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      this.berries.push({
        active: false,
        tier: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Quaternion(),
        radius: 0.25,
        scaleMult: 1,
        valueMult: 1,
        pegHits: 0,
        hitHoop: false,
        hitSecondHoop: false,
        hitLaunchpad: false,
        hitBounceRing: false,
        refined: false,
        lastPegId: -1,
        pegCooldown: 0,
        squash: 0,
        age: 0,
        inPit: false,
        sparkleTimer: 0,
      });
    }
  }

  public spawnBerry(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    tier: number,
    scaleMult = 1.0,
    initialValueMult = 1.0
  ): RollingBerry {
    const cap = Math.min(MAX_ROLLING_BERRIES, this.dynamicMaxBerries);
    let chosen: RollingBerry | null = null;
    for (let i = 0; i < cap; i++) {
      const idx = (this.spawnCursor + i) % cap;
      if (!this.berries[idx].active) {
        chosen = this.berries[idx];
        this.spawnCursor = (idx + 1) % cap;
        break;
      }
    }
    if (!chosen) {
      chosen = this.berries[this.spawnCursor % cap];
      this.spawnCursor = (this.spawnCursor + 1) % cap;
    }

    const tIdx = Math.max(0, Math.min(BERRY_TIERS.length - 1, tier));
    const def = BERRY_TIERS[tIdx];

    chosen.active = true;
    chosen.tier = tIdx;
    chosen.pos.copy(pos);
    chosen.vel.copy(vel);
    chosen.rot.setFromEuler(
      new THREE.Euler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28)
    );
    chosen.scaleMult = scaleMult;
    chosen.radius = def.radius * scaleMult;
    chosen.valueMult = initialValueMult;
    chosen.pegHits = 0;
    chosen.hitHoop = false;
    chosen.hitSecondHoop = false;
    chosen.hitLaunchpad = false;
    chosen.hitBounceRing = false;
    chosen.refined = false;
    chosen.lastPegId = -1;
    chosen.pegCooldown = 0;
    chosen.squash = 0.24;
    chosen.age = 0;
    chosen.inPit = Math.hypot(pos.x, pos.z) < WORLD_CONSTANTS.PIT_RIM_RADIUS;
    chosen.sparkleTimer = 0;
    return chosen;
  }

  public applyToolForce(
    origin: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    pushForce: number,
    toolTier: number,
    dt: number
  ): void {
    const rSq = radius * radius;
    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      const b = this.berries[i];
      if (!b.active || b.inPit) continue;

      const dx = b.pos.x - origin.x;
      const dy = b.pos.y - origin.y;
      const dz = b.pos.z - origin.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > rSq || distSq < 0.01) continue;

      const dist = Math.sqrt(distSq);
      const dot = (dx * forward.x + dz * forward.z) / dist;
      if (toolTier < 3 && dot < 0.1) continue;

      const falloff = 1 - dist / radius;
      const rPit = Math.hypot(b.pos.x, b.pos.z) || 1;
      const toPitX = -b.pos.x / rPit;
      const toPitZ = -b.pos.z / rPit;

      const dirX = forward.x * 0.45 + toPitX * 0.75;
      const dirZ = forward.z * 0.45 + toPitZ * 0.75;
      const dirLen = Math.hypot(dirX, dirZ) || 1;

      const accel = pushForce * (1.2 + falloff * 1.4);
      b.vel.x += (dirX / dirLen) * accel * dt;
      b.vel.z += (dirZ / dirLen) * accel * dt;
      b.vel.y += (toolTier === 3 ? 4.2 : 1.6) * falloff * dt;
    }
  }

  public launchClusterTowardHoop(origin: THREE.Vector3, radius: number, aimHoop: boolean): number {
    let launched = 0;
    const rSq = radius * radius;
    const target = this.world.hoopPosition;

    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      const b = this.berries[i];
      if (!b.active || b.inPit) continue;
      if (b.pos.distanceToSquared(origin) > rSq) continue;

      const tx = aimHoop ? target.x : 0;
      const tz = aimHoop ? target.z : 0;
      const dx = tx - b.pos.x;
      const dz = tz - b.pos.z;
      const horizDist = Math.hypot(dx, dz) || 1;

      const flightTime = Math.max(0.55, Math.min(1.15, horizDist / 14));
      b.vel.x = dx / flightTime + (Math.random() - 0.5) * 1.1;
      b.vel.z = dz / flightTime + (Math.random() - 0.5) * 1.1;
      b.vel.y = (target.y + 1.2 - b.pos.y) / flightTime + 0.5 * GRAVITY * flightTime;
      launched++;
    }
    return launched;
  }

  public clearAll(): void {
    for (const b of this.berries) {
      b.active = false;
    }
    this.activeCount = 0;
  }

  private hashCell(cx: number, cz: number): number {
    return ((cx + 512) << 11) ^ (cz + 512);
  }

  public update(
    dt: number,
    pegBonusPerHit: number,
    maxPegChainCap: number,
    hoopMultiplier: number,
    launchpadMult: number,
    refineryMult: number,
    weather: WeatherDef,
    pitLayout: PitLayoutId,
    onDeposit: (evt: DepositEvent) => number,
    onRefineryCompressed?: () => void
  ): void {
    const stepDt = Math.min(dt, 0.033);
    const { PIT_CORE_RADIUS, PIT_RIM_RADIUS, PIT_BOTTOM_Y, OUTER_WORLD_RADIUS } = WORLD_CONSTANTS;

    // 1. Rebuild 2D spatial hash for O(N) berry-berry collisions
    this.grid.clear();
    let count = 0;
    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      const b = this.berries[i];
      if (!b.active) continue;
      count++;
      const cx = Math.floor(b.pos.x / CELL_SIZE);
      const cz = Math.floor(b.pos.z / CELL_SIZE);
      const key = this.hashCell(cx, cz);
      let bucket = this.grid.get(key);
      if (!bucket) {
        bucket = [];
        this.grid.set(key, bucket);
      }
      bucket.push(i);
    }
    this.activeCount = count;

    const hoopPos = this.world.hoopPosition;
    const hoopRad = this.world.hoopRadius;

    // 2. Integrate velocity, chutes, railcarts, neon hoop, pit blades, brass pegs, collisions & deposits
    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      const b = this.berries[i];
      if (!b.active) continue;

      const def = BERRY_TIERS[b.tier];
      b.age += stepDt;
      if (b.pegCooldown > 0) b.pegCooldown -= stepDt;
      if (b.squash > 0) b.squash = Math.max(0, b.squash - stepDt * 3.8);

      // Subtle natural sparkle mote drop ONLY for hoop-charged or crystal/amber berries (zero lines!)
      if (b.hitHoop || b.tier >= 4) {
        b.sparkleTimer -= stepDt;
        if (b.sparkleTimer <= 0) {
          b.sparkleTimer = b.hitHoop ? 0.14 : 0.24;
          this.vfx.spawnBurst(b.pos, 1, b.hitHoop ? 0x52f2ff : def.color, 1.4, 0.55, 2.5);
        }
      }

      b.vel.y -= GRAVITY * stepDt;

      // Weather Tailwind Breeze downhill assist
      const rHoriz = Math.hypot(b.pos.x, b.pos.z);
      if (weather.windAssist > 0 && rHoriz > PIT_RIM_RADIUS - 0.5) {
        const inv = 1 / (rHoriz || 1);
        b.vel.x += -b.pos.x * inv * weather.windAssist * stepDt;
        b.vel.z += -b.pos.z * inv * weather.windAssist * stepDt;
      }

      // Automated Collector Railcart Sweeping
      if (rHoriz > 11.5 && rHoriz < 19.2) {
        for (const cart of this.world.railcarts) {
          if (!cart.active) continue;
          const dx = b.pos.x - cart.position.x;
          const dz = b.pos.z - cart.position.z;
          if (dx * dx + dz * dz < 3.4 * 3.4) {
            const invR = 1 / (rHoriz || 1);
            b.vel.x = -b.pos.x * invR * 13.5 + (Math.random() - 0.5) * 1.5;
            b.vel.z = -b.pos.z * invR * 13.5 + (Math.random() - 0.5) * 1.5;
            b.vel.y = Math.max(b.vel.y, 4.2);
            this.vfx.spawnBurst(cart.position, 2, 0xffd166, 2.8, 0.55, 5.0);
            break;
          }
        }
      }

      // Active Spring Launchpads (trick-shot parabola aimed directly at Neon Multiplier Hoop!)
      if (!b.hitLaunchpad && rHoriz > PIT_RIM_RADIUS + 1.5 && rHoriz < 29.0) {
        for (const pad of this.world.launchpads) {
          if (!pad.active) continue;
          const dx = b.pos.x - pad.position.x;
          const dz = b.pos.z - pad.position.z;
          if (dx * dx + dz * dz < pad.radius * pad.radius && Math.abs(b.pos.y - pad.position.y) < 1.35) {
            b.hitLaunchpad = true;
            b.valueMult *= launchpadMult;
            pad.springTimer = 0.3;

            const tdx = hoopPos.x - b.pos.x;
            const tdz = hoopPos.z - b.pos.z;
            const dist = Math.hypot(tdx, tdz) || 1;
            const flightT = Math.max(0.68, Math.min(1.15, dist / 15));
            b.vel.x = tdx / flightT + (Math.random() - 0.5) * 0.8;
            b.vel.z = tdz / flightT + (Math.random() - 0.5) * 0.8;
            b.vel.y = (hoopPos.y + 1.5 - b.pos.y) / flightT + 0.5 * GRAVITY * flightT;

            this.audio.playSpringLaunch();
            this.vfx.spawnBurst(pad.position, 6, 0x2dd4bf, 4.6, 0.75, 6.0);
            this.tmpVec.copy(pad.position).setY(pad.position.y + 0.8);
            this.vfx.spawnPopup(this.tmpVec, `LAUNCH ×${launchpadMult.toFixed(1)}!`, 'peg');
            break;
          }
        }
      }

      // Refinery Press Arch on Chute #0: compresses every 5 regular berries into 1 Giant Compressed Fruit!
      if (this.world.refinery.active && !b.refined && b.scaleMult < 1.3) {
        const rp = this.world.refinery.position;
        const rdx = b.pos.x - rp.x;
        const rdz = b.pos.z - rp.z;
        if (rdx * rdx + rdz * rdz < 1.55 * 1.55 && Math.abs(b.pos.y - rp.y) < 1.8) {
          this.world.refinery.bufferCount += 1;
          if (this.world.refinery.bufferCount < 5) {
            b.active = false;
            this.vfx.spawnBurst(rp, 3, 0xffd15c, 3.0, 0.55, 4.0);
            continue;
          } else {
            this.world.refinery.bufferCount = 0;
            this.world.refinery.stampTimer = 0.35;
            b.refined = true;
            b.scaleMult = 1.58;
            b.radius = def.radius * b.scaleMult;
            b.valueMult *= refineryMult;
            b.vel.set(-14.5, 2.2, (Math.random() - 0.5) * 1.4);
            this.audio.playRefineryStamp();
            this.vfx.spawnBurst(rp, 10, 0xffb726, 6.2, 1.0, 7.0);
            this.tmpVec.copy(rp).setY(rp.y + 1.5);
            this.vfx.spawnPopup(this.tmpVec, `COMPRESSED ×${refineryMult.toFixed(0)}!`, 'jackpot');
            onRefineryCompressed?.();
          }
        }
      }

      // Active Gravity Chutes
      if (rHoriz > PIT_RIM_RADIUS - 0.6 && rHoriz < 33.0) {
        for (const ch of this.world.chutes) {
          if (!ch.active) continue;
          const cosA = Math.cos(ch.angle);
          const sinA = Math.sin(ch.angle);
          const along = b.pos.x * cosA + b.pos.z * sinA;
          if (along < ch.endR || along > ch.startR) continue;
          const perp = -b.pos.x * sinA + b.pos.z * cosA;
          if (Math.abs(perp) < ch.width * 0.7) {
            b.vel.x += (-cosA * 20.0 - -sinA * perp * 6.5) * stepDt;
            b.vel.z += (-sinA * 20.0 - cosA * perp * 6.5) * stepDt;
            break;
          }
        }
      }

      // Integrate position
      b.pos.addScaledVector(b.vel, stepDt);

      // Keep inside outer world radius
      const newR = Math.hypot(b.pos.x, b.pos.z);
      if (newR > OUTER_WORLD_RADIUS - 1.5) {
        const inv = (OUTER_WORLD_RADIUS - 1.5) / newR;
        b.pos.x *= inv;
        b.pos.z *= inv;
        b.vel.x *= -0.5;
        b.vel.z *= -0.5;
      }

      b.inPit = newR < PIT_RIM_RADIUS;

      // Floating Neon Multiplier Hoop pass-through
      if (!b.hitHoop && Math.abs(b.pos.y - hoopPos.y) < 1.15) {
        const hdx = b.pos.x - hoopPos.x;
        const hdz = b.pos.z - hoopPos.z;
        if (hdx * hdx + hdz * hdz < hoopRad * hoopRad) {
          b.hitHoop = true;
          b.valueMult *= hoopMultiplier;
          this.world.triggerHoopFlash();
          this.audio.playPegHit(4);
          this.vfx.spawnBurst(b.pos, 8, 0x52f2ff, 5.2, 0.9, 5.0);
          this.tmpVec.copy(b.pos).setY(b.pos.y + 0.7);
          this.vfx.spawnPopup(this.tmpVec, `HOOP ×${hoopMultiplier.toFixed(1)}!`, 'crystal');
        }
      }

      // V4: Second Neon Multiplier Hoop (Double Hoop Frenzy Event!)
      if (this.world.secondHoopActive && !b.hitSecondHoop) {
        const h2 = this.world.secondHoopPosition;
        if (Math.abs(b.pos.y - h2.y) < 1.25) {
          const h2dx = b.pos.x - h2.x;
          const h2dz = b.pos.z - h2.z;
          if (h2dx * h2dx + h2dz * h2dz < hoopRad * hoopRad) {
            b.hitSecondHoop = true;
            const doubleHit = b.hitHoop;
            b.hitHoop = true;
            const bonus = doubleHit ? 4.0 : hoopMultiplier;
            b.valueMult *= bonus;
            this.world.triggerSecondHoopFlash();
            this.audio.playPegHit(6);
            this.vfx.spawnBurst(b.pos, 10, 0xff6be6, 6.2, 1.0, 5.5);
            this.tmpVec.copy(b.pos).setY(b.pos.y + 0.8);
            this.vfx.spawnPopup(
              this.tmpVec,
              doubleHit ? 'DOUBLE HOOP ×8!' : `2ND HOOP ×${hoopMultiplier.toFixed(1)}!`,
              'jackpot'
            );
          }
        }
      }

      // V4 Modular Pit Contraption: Spiral Vortex Track swirling momentum
      if (pitLayout === 'spiral' && b.inPit && b.pos.y < -0.5 && b.pos.y > PIT_BOTTOM_Y + 1.5 && newR > 1.2) {
        const invR = 1 / newR;
        const tangX = -b.pos.z * invR;
        const tangZ = b.pos.x * invR;
        b.vel.x += tangX * 14.5 * stepDt;
        b.vel.z += tangZ * 14.5 * stepDt;
      }

      // V4 Modular Pit Contraption: Dual Bounce Ring mid-pit re-launch!
      if (
        pitLayout === 'bounce' &&
        b.inPit &&
        !b.hitBounceRing &&
        b.vel.y < -1.5 &&
        Math.abs(b.pos.y - -7.2) < 1.15 &&
        newR < 4.55
      ) {
        b.hitBounceRing = true;
        b.valueMult += 0.55;
        b.vel.y = 14.8;
        b.vel.x = -b.pos.x * 0.45 + (Math.random() - 0.5) * 3.4;
        b.vel.z = -b.pos.z * 0.45 + (Math.random() - 0.5) * 3.4;
        b.squash = 0.36;
        this.world.triggerBounceRingFlash();
        this.audio.playSpringLaunch();
        this.vfx.spawnBurst(b.pos, 7, 0x5eead4, 5.2, 0.85, 5.5);
        this.tmpVec.copy(b.pos).setY(b.pos.y + 0.7);
        this.vfx.spawnPopup(this.tmpVec, 'BOUNCE +0.55×!', 'peg');
      }

      // Exact heightfield ground/funnel collision
      const groundY = getTerrainHeight(b.pos.x, b.pos.z) + b.radius;
      if (b.pos.y <= groundY) {
        b.pos.y = groundY;
        getTerrainNormal(b.pos.x, b.pos.z, this.normalTmp);
        const nx = this.normalTmp.x;
        const ny = this.normalTmp.y;
        const nz = this.normalTmp.z;

        const vn = b.vel.x * nx + b.vel.y * ny + b.vel.z * nz;
        if (vn < 0) {
          const bounce = Math.abs(vn) > 2.2 ? def.bounciness : 0.12;
          b.vel.x -= (1 + bounce) * vn * nx;
          b.vel.y -= (1 + bounce) * vn * ny;
          b.vel.z -= (1 + bounce) * vn * nz;

          if (Math.abs(vn) > 3.2) {
            b.squash = Math.min(0.35, Math.abs(vn) * 0.032);
            this.audio.playBounce(Math.abs(vn), b.tier === 3 || b.scaleMult > 1.25);
          }
        }

        if (newR > PIT_RIM_RADIUS - 0.3) {
          const invR = 1 / (newR || 1);
          const slopeAssist = 3.1 * weather.rollBoost;
          b.vel.x += -b.pos.x * invR * slopeAssist * stepDt;
          b.vel.z += -b.pos.z * invR * slopeAssist * stepDt;
          const dragBase = weather.rollBoost > 1.3 ? 0.92 : 0.86;
          const drag = Math.pow(dragBase, stepDt * 60);
          b.vel.x *= drag;
          b.vel.z *= drag;
        } else {
          const invR = 1 / (newR || 1);
          b.vel.x += -b.pos.x * invR * 4.5 * stepDt;
          b.vel.z += -b.pos.z * invR * 4.5 * stepDt;
        }
      }

      // Spinning Brass Deflector Blades inside the Pit
      if (b.inPit && b.pegCooldown <= 0) {
        for (const blade of this.world.pitBlades) {
          if (!blade.active) continue;
          if (Math.abs(b.pos.y - blade.y) > 0.65) continue;
          if (newR > blade.radius + 0.3) continue;

          const dirX = Math.cos(blade.angle);
          const dirZ = -Math.sin(blade.angle);
          const perp = Math.abs(-b.pos.x * dirZ + b.pos.z * dirX);
          if (perp < b.radius + 0.34) {
            const tangX = -dirZ * Math.sign(blade.speed);
            const tangZ = dirX * Math.sign(blade.speed);
            b.vel.x = tangX * 9.5 + (Math.random() - 0.5) * 3.5;
            b.vel.z = tangZ * 9.5 + (Math.random() - 0.5) * 3.5;
            b.vel.y = Math.max(b.vel.y, 4.8);
            b.pegCooldown = 0.22;
            b.squash = 0.36;
            this.audio.playPegHit(2);
            this.vfx.spawnBurst(b.pos, 5, 0xffd15c, 4.8, 0.8, 6.0);
            break;
          }
        }
      }

      // Brass Multiplier Peg Ricochet inside the Pit
      if (b.inPit && b.pegCooldown <= 0 && b.pos.y > PIT_BOTTOM_Y + 1.2) {
        for (let pIdx = 0; pIdx < this.world.pegs.length; pIdx++) {
          const peg: MultiplierPeg = this.world.pegs[pIdx];
          if (!peg.active || pIdx === b.lastPegId) continue;

          const dx = b.pos.x - peg.position.x;
          const dy = b.pos.y - peg.position.y;
          const dz = b.pos.z - peg.position.z;
          const minDist = b.radius + peg.radius;
          const distSq = dx * dx + dy * dy + dz * dz;

          if (distSq < minDist * minDist && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;

            const overlap = minDist - dist;
            b.pos.x += nx * overlap;
            b.pos.y += ny * overlap;
            b.pos.z += nz * overlap;

            const vn = b.vel.x * nx + b.vel.y * ny + b.vel.z * nz;
            if (vn < 0) {
              b.vel.x -= 1.72 * vn * nx;
              b.vel.y -= 1.45 * vn * ny;
              b.vel.z -= 1.72 * vn * nz;
            }
            b.vel.y = Math.max(b.vel.y, 3.8);
            b.vel.x += (Math.random() - 0.5) * 2.4;
            b.vel.z += (Math.random() - 0.5) * 2.4;

            b.pegHits++;
            b.lastPegId = pIdx;
            b.pegCooldown = 0.14;
            b.squash = 0.36;
            if (b.pegHits <= maxPegChainCap) {
              b.valueMult += pegBonusPerHit;
            }

            this.world.triggerPegFlash(peg);
            this.audio.playPegHit(b.pegHits);
            this.vfx.spawnBurst(peg.position, 5, 0xffe27a, 4.6, 0.8, 6.0);

            if (b.pegHits === 1 || b.pegHits >= 3) {
              this.tmpVec.copy(peg.position).setY(peg.position.y + 0.55);
              this.vfx.spawnPopup(this.tmpVec, `×${b.valueMult.toFixed(1)}`, 'peg');
            }
            break;
          }
        }
      }

      // Berry-to-Berry Elastic Collision
      const cx = Math.floor(b.pos.x / CELL_SIZE);
      const cz = Math.floor(b.pos.z / CELL_SIZE);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const bucket = this.grid.get(this.hashCell(cx + ox, cz + oz));
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const j = bucket[k];
            if (j <= i) continue;
            const other = this.berries[j];
            if (!other.active) continue;

            const dx = other.pos.x - b.pos.x;
            const dy = other.pos.y - b.pos.y;
            const dz = other.pos.z - b.pos.z;
            const minD = b.radius + other.radius;
            const dSq = dx * dx + dy * dy + dz * dz;
            if (dSq < minD * minD && dSq > 0.0001) {
              const dist = Math.sqrt(dSq);
              const nx = dx / dist;
              const ny = dy / dist;
              const nz = dz / dist;
              const pen = (minD - dist) * 0.52;

              b.pos.x -= nx * pen;
              b.pos.y -= ny * pen;
              b.pos.z -= nz * pen;
              other.pos.x += nx * pen;
              other.pos.y += ny * pen;
              other.pos.z += nz * pen;

              const rvx = other.vel.x - b.vel.x;
              const rvy = other.vel.y - b.vel.y;
              const rvz = other.vel.z - b.vel.z;
              const relNorm = rvx * nx + rvy * ny + rvz * nz;
              if (relNorm < 0) {
                const imp = -0.68 * relNorm;
                b.vel.x -= imp * nx;
                b.vel.y -= imp * ny;
                b.vel.z -= imp * nz;
                other.vel.x += imp * nx;
                other.vel.y += imp * ny;
                other.vel.z += imp * nz;
              }
            }
          }
        }
      }

      // Natural rolling spin aligned to motion
      const hSpeed = Math.hypot(b.vel.x, b.vel.z);
      if (hSpeed > 0.15) {
        this.spinAxis.set(b.vel.z / hSpeed, 0, -b.vel.x / hSpeed);
        const angle = (hSpeed * stepDt) / Math.max(0.18, b.radius);
        this.spinDelta.setFromAxisAngle(this.spinAxis, angle);
        b.rot.premultiply(this.spinDelta);
      }

      // Pit Core Deposit!
      if (newR <= PIT_CORE_RADIUS + 0.55 && b.pos.y <= PIT_BOTTOM_Y + 1.8) {
        b.active = false;
        this.world.pulsePitCore(b.scaleMult > 1.2 || b.hitHoop ? 1.5 : 0.7);

        // Super Trick-Shot Bonus: Launchpad -> Hoop OR Hoop + 2+ Brass Pegs!
        const isTrickShot = (b.hitLaunchpad && b.hitHoop) || (b.hitHoop && b.pegHits >= 2);
        const finalMult = isTrickShot ? b.valueMult * 2.0 : b.valueMult;

        const earned = onDeposit({
          tier: b.tier,
          valueMult: finalMult,
          pegHits: b.pegHits,
          hitHoop: b.hitHoop,
          hitLaunchpad: b.hitLaunchpad,
          isTrickShot,
          isGiant: b.scaleMult > 1.25,
          worldPos: b.pos,
        });

        const isJackpot = isTrickShot || b.hitHoop || b.pegHits >= 2 || b.tier >= 3 || b.scaleMult > 1.25;
        this.audio.playDeposit(b.tier, isJackpot);
        this.vfx.spawnBurst(
          new THREE.Vector3(b.pos.x, PIT_BOTTOM_Y + 0.4, b.pos.z),
          isJackpot ? 9 : 4,
          isTrickShot ? 0x52f2ff : def.color,
          isJackpot ? 7.5 : 5.2,
          isJackpot ? 1.2 : 0.85,
          8.0
        );

        if (earned > 0) {
          this.tmpVec.set(b.pos.x * 0.65, PIT_BOTTOM_Y + 3.2, b.pos.z * 0.65);
          this.vfx.spawnPopup(
            this.tmpVec,
            isTrickShot ? `TRICK +$${formatMoney(earned)}!` : `+$${formatMoney(earned)}`,
            isTrickShot || b.tier >= 4 || b.hitHoop ? 'crystal' : isJackpot ? 'jackpot' : 'cash'
          );
        }
        continue;
      }

      if (b.age > 26) {
        b.active = false;
      }
    }

    // 3. Upload InstancedMesh transforms with juicy natural squash-and-stretch (ZERO unnatural lines!)
    const counts = [0, 0, 0, 0, 0, 0];

    for (let i = 0; i < MAX_ROLLING_BERRIES; i++) {
      const b = this.berries[i];
      if (!b.active) continue;
      const im = this.tierMeshes[b.tier];
      const idx = counts[b.tier]++;

      const sq = b.squash;
      // Subtle organic vertical stretch when falling fast + crisp squash on impact
      const fallStretch = sq < 0.04 && b.vel.y < -6.5 ? Math.min(0.14, (-b.vel.y - 6.5) * 0.012) : 0;
      const sy = b.scaleMult * (1 - sq * 0.44 + fallStretch);
      const sxz = b.scaleMult * (1 + sq * 0.3 - fallStretch * 0.45);

      this.tempScale.set(sxz, sy, sxz);
      this.tempMatrix.compose(b.pos, b.rot, this.tempScale);
      im.setMatrixAt(idx, this.tempMatrix);
    }

    for (let t = 0; t < this.tierMeshes.length; t++) {
      const im = this.tierMeshes[t];
      im.count = counts[t];
      im.instanceMatrix.needsUpdate = true;
    }
  }
}
