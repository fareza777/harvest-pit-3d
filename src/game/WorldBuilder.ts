import * as THREE from 'three';
import {
  BERRY_TIERS,
  BIOMES,
  BiomeDef,
  RING_UNLOCK_COSTS,
  WORLD_CONSTANTS,
  formatMoney,
  getTerrainHeight,
} from './Config';
import { ProceduralTextureSet } from './ProceduralTextures';
import { PitLayoutId, PitSkinId } from './GameState';

export interface BushBerrySlot {
  localOffset: THREE.Vector3;
  worldPos: THREE.Vector3;
  growth: number;
  tier: number;
}

export interface OrchardBush {
  id: number;
  ring: number;
  isTree: boolean;
  position: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  canopyMesh: THREE.Group;
  shakeTimer: number;
  shakeIntensity: number;
  slots: BushBerrySlot[];
}

export interface MultiplierPeg {
  position: THREE.Vector3;
  radius: number;
  tierIndex: number;
  mesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  flashTimer: number;
  popProgress: number;
  active: boolean;
}

export interface PitSpinnerBlade {
  y: number;
  radius: number;
  angle: number;
  speed: number;
  group: THREE.Group;
  active: boolean;
}

export interface GravityChute {
  angle: number;
  startR: number;
  endR: number;
  width: number;
  group: THREE.Group;
  beltMaterial: THREE.MeshStandardMaterial;
  popProgress: number;
  active: boolean;
}

export interface ShakerWindmill {
  position: THREE.Vector3;
  angle: number;
  group: THREE.Group;
  blades: THREE.Group;
  thumperArm: THREE.Mesh;
  thumpTimer: number;
  popProgress: number;
  active: boolean;
}

export interface CollectorRailcart {
  angle: number;
  orbitRadius: number;
  position: THREE.Vector3;
  group: THREE.Group;
  sweepTimer: number;
  popProgress: number;
  active: boolean;
}

export interface SpringLaunchpad {
  position: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  plateMesh: THREE.Mesh;
  springTimer: number;
  popProgress: number;
  active: boolean;
}

export interface RefineryPress {
  position: THREE.Vector3;
  group: THREE.Group;
  pistonMesh: THREE.Mesh;
  stampTimer: number;
  bufferCount: number;
  active: boolean;
}

export interface ColossalMegaFruit {
  active: boolean;
  tier: number;
  hp: number;
  maxHp: number;
  position: THREE.Vector3;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  hitShakeTimer: number;
  popProgress: number;
}

export interface PlayerWindLiftPad {
  ringRequired: number;
  position: THREE.Vector3;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  active: boolean;
}

export interface BrassMortar {
  position: THREE.Vector3;
  muzzlePos: THREE.Vector3;
  group: THREE.Group;
  barrelPivot: THREE.Group;
  recoilTimer: number;
  popProgress: number;
  active: boolean;
}

function easeOutBack(t: number): number {
  const c1 = 1.7;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class WorldBuilder {
  public readonly scene: THREE.Scene;
  private readonly textures: ProceduralTextureSet;

  // Lighting & Atmosphere
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private pitPointLight!: THREE.PointLight;
  private skyMat!: THREE.ShaderMaterial;
  private clouds: THREE.Group[] = [];
  private pollenPoints!: THREE.Points;
  private pollenBasePos!: Float32Array;

  // Terrain & Pit
  private terrainMesh!: THREE.Mesh;
  private pitRimGroup = new THREE.Group();
  private pitDepthRings: THREE.Mesh[] = [];
  private pitCoreDisc!: THREE.Mesh;
  private pitCorePulse = 0;

  // Floating Dual-Ring Neon Multiplier Hoop above Pit Rim!
  public readonly hoopPosition = new THREE.Vector3(0, 2.2, 0);
  public hoopRadius = 2.25;
  private readonly baseHoopRadius = 2.25;
  private hoopScaleFactor = 1.0;
  private hoopGroup = new THREE.Group();
  private hoopMesh!: THREE.Mesh;
  private hoopInnerRing!: THREE.Mesh;
  private hoopFlashTimer = 0;

  // V4 Event 2nd Stacked Neon Hoop (Double Hoop Frenzy!)
  public readonly secondHoopPosition = new THREE.Vector3(0, 4.9, 0);
  public secondHoopActive = false;
  private secondHoopGroup = new THREE.Group();
  private secondHoopMesh!: THREE.Mesh;
  private secondHoopInnerRing!: THREE.Mesh;
  private secondHoopFlashTimer = 0;

  // V4 Modular Pit Contraptions (Spiral Vortex Track & Dual Bounce Ring)
  private spiralTrackGroup = new THREE.Group();
  private bounceRingMesh!: THREE.Mesh;
  private bounceRingPulse = 0;

  // V4 Grand Clockwork Spire (7-Stage Multi-Day Landmark Monument)
  private spireGroup = new THREE.Group();
  private spireStageGroups: THREE.Group[] = [];
  private spireGears: THREE.Group[] = [];
  private spireTurbine!: THREE.Group;
  private spirePendulum!: THREE.Group;
  private spireCrown!: THREE.Mesh;

  // V4 Brass Fruit Mortar (Ring 2 Turret)
  public mortar!: BrassMortar;
  private activePitSkin: PitSkinId = 'sandstone';

  // Animated Rim Lanterns, Monument Crowns, Clockwork Gears, Weather 3D
  private rimLanterns: THREE.Mesh[] = [];
  private monumentCrowns: THREE.Mesh[] = [];
  private clockworkGears: THREE.Group[] = [];
  private weatherPoints!: THREE.Points;
  private weatherPos!: Float32Array;
  private weatherSeed!: Float32Array;

  // V2 & V3 Gameplay Structures
  public readonly launchpads: SpringLaunchpad[] = [];
  public refinery!: RefineryPress;
  public megaFruit!: ColossalMegaFruit;
  public readonly windLifts: PlayerWindLiftPad[] = [];
  private targetRingMesh!: THREE.Mesh;
  private curingBarrelGroup!: THREE.Group;
  private curingBarrelHalo!: THREE.Mesh;
  private isLowPowerMobile = false;

  // Dynamic Orchard Entities
  public readonly bushes: OrchardBush[] = [];
  public readonly pegs: MultiplierPeg[] = [];
  public readonly pitBlades: PitSpinnerBlade[] = [];
  public readonly chutes: GravityChute[] = [];
  public readonly windmills: ShakerWindmill[] = [];
  public readonly railcarts: CollectorRailcart[] = [];
  private railTrackGroup = new THREE.Group();

  // Ring Lock Boundary Fences & 3D Roblox Tycoon Signboards
  private ringFences: THREE.Group[] = [];
  private monumentPillars: THREE.Group[] = [];
  private pitBoardCanvas!: HTMLCanvasElement;
  private pitBoardCtx!: CanvasRenderingContext2D;
  private pitBoardTex!: THREE.CanvasTexture;
  private lastBoardSummary = '';

  // Shared Roblox PBR Materials
  private foliageMatA!: THREE.MeshStandardMaterial;
  private foliageMatB!: THREE.MeshStandardMaterial;
  private foliageMatC!: THREE.MeshStandardMaterial;
  private trunkMat!: THREE.MeshStandardMaterial;
  private stoneMat!: THREE.MeshStandardMaterial;
  private woodMat!: THREE.MeshStandardMaterial;
  private brassMat!: THREE.MeshStandardMaterial;

  // Instanced meshes for berries growing visibly on bushes (6 tiers!)
  private bushBerryMeshes: THREE.InstancedMesh[] = [];
  private readonly tempMatrix = new THREE.Matrix4();
  private readonly tempScale = new THREE.Vector3();
  private readonly tempQuat = new THREE.Quaternion();
  private readonly tempPos = new THREE.Vector3();

  private currentBiomeIndex = 0;

  constructor(scene: THREE.Scene, textures: ProceduralTextureSet, isLowPowerMobile = false) {
    this.scene = scene;
    this.textures = textures;
    this.isLowPowerMobile = isLowPowerMobile;

    this.initSharedMaterials();
    this.buildLightingAndSky();
    this.buildTerrain();
    this.buildPitArchitecture();
    this.buildNeonMultiplierHoop();
    this.buildModularPitLayouts();
    this.buildMultiplierPegs();
    this.buildPitSpinnerBlades();
    this.buildOrchardFoliage();
    this.buildBushBerryInstances();
    this.buildGravityChutes();
    this.buildWindmills();
    this.buildCollectorRailcarts();
    this.buildSpringLaunchpads();
    this.buildBrassMortar();
    this.buildGrandClockworkSpire();
    this.buildRefineryPress();
    this.buildColossalMegaFruit();
    this.buildClockworkPitGears();
    this.buildCrystalOutcrops();
    this.buildCuringBarrelProp();
    this.buildPlayerWindLifts();
    this.buildTargetHighlightRing();
    this.buildRingBoundariesAndSignboards();
    this.buildPitStatsSignboard();
    this.buildExcavationMonuments();
    this.buildAmbientPollen();
    this.build3DWeatherParticles();

    this.applyBiome(0);
  }

  private initSharedMaterials(): void {
    const foliageStud = this.textures.studTile.clone();
    foliageStud.needsUpdate = true;
    foliageStud.repeat.set(2, 2);

    this.foliageMatA = new THREE.MeshStandardMaterial({
      color: 0x2fb344,
      map: foliageStud,
      bumpMap: this.textures.studBump,
      bumpScale: 0.04,
      roughness: 0.42,
      metalness: 0.04,
    });
    this.foliageMatB = new THREE.MeshStandardMaterial({
      color: 0x52d64f,
      map: foliageStud,
      bumpMap: this.textures.studBump,
      bumpScale: 0.04,
      roughness: 0.38,
      metalness: 0.04,
    });
    this.foliageMatC = new THREE.MeshStandardMaterial({
      color: 0x75e85f,
      map: foliageStud,
      bumpMap: this.textures.studBump,
      bumpScale: 0.035,
      roughness: 0.36,
      metalness: 0.04,
    });
    this.trunkMat = new THREE.MeshStandardMaterial({
      color: 0x8f562b,
      map: this.textures.woodGrain,
      bumpMap: this.textures.woodBump,
      bumpScale: 0.05,
      roughness: 0.58,
      metalness: 0.04,
    });
    this.stoneMat = new THREE.MeshStandardMaterial({
      color: 0xc7ccd4,
      map: this.textures.stoneBlock,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.06,
      roughness: 0.52,
      metalness: 0.08,
    });
    this.woodMat = new THREE.MeshStandardMaterial({
      color: 0xc47f3d,
      map: this.textures.woodGrain,
      bumpMap: this.textures.woodBump,
      bumpScale: 0.04,
      roughness: 0.48,
      metalness: 0.06,
    });
    this.brassMat = new THREE.MeshStandardMaterial({
      color: 0xffcb38,
      map: this.textures.brassMetal,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0x573402,
      emissiveIntensity: 0.28,
    });
  }

  private buildLightingAndSky(): void {
    // Clean distant linear fog so the playable orchard (0..45m) stays 100% rich & zero milky washout!
    this.scene.fog = new THREE.Fog(0x99d6ff, 56, 150);

    this.hemiLight = new THREE.HemisphereLight(0x9fd8ff, 0x265e20, 0.58);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0c4, 2.2);
    this.sunLight.position.set(32, 46, 24);
    this.sunLight.castShadow = true;
    const shadowSize = this.isLowPowerMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 115;
    const d = 36;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xffd296, 0.34);
    this.fillLight.position.set(-28, 18, -24);
    this.scene.add(this.fillLight);

    this.pitPointLight = new THREE.PointLight(0xffc82e, 16, 30, 1.3);
    this.pitPointLight.position.set(0, WORLD_CONSTANTS.PIT_BOTTOM_Y + 4.8, 0);
    this.scene.add(this.pitPointLight);

    const skyGeo = new THREE.SphereGeometry(148, 32, 22);
    const sunDir = this.sunLight.position.clone().normalize();
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x2f98f5) },
        midColor: { value: new THREE.Color(0x7ac8fc) },
        bottomColor: { value: new THREE.Color(0xbce6ff) },
        sunDir: { value: sunDir },
        sunColor: { value: new THREE.Color(0xfff7d6) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.28, h));
          col = mix(col, topColor, smoothstep(0.24, 0.85, h));
          float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
          float halo = pow(sunDot, 14.0) * 0.45;
          float disc = smoothstep(0.9965, 0.9985, sunDot) * 1.1;
          col += sunColor * (halo + disc);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));

    // Classic Roblox Blocky White Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0,
    });
    const puffGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 12; i++) {
      const grp = new THREE.Group();
      const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const rad = 48 + Math.random() * 34;
      const y = 26 + Math.random() * 14;
      grp.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      const puffCount = 3 + (i % 3);
      for (let p = 0; p < puffCount; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const s = 3.2 + Math.random() * 2.4;
        m.scale.set(s * 1.9, s * 0.75, s * 1.35);
        m.position.set((p - 1) * 3.4, (p % 2) * 0.9, (Math.random() - 0.5) * 1.8);
        grp.add(m);
      }
      grp.userData = { angle, rad, speed: 0.006 + Math.random() * 0.007 };
      this.scene.add(grp);
      this.clouds.push(grp);
    }
  }

  private buildTerrain(): void {
    const radialSegs = 60;
    const angularSegs = 80;
    const maxR = WORLD_CONSTANTS.OUTER_WORLD_RADIUS + 10;

    const positions: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let rIdx = 0; rIdx <= radialSegs; rIdx++) {
      const frac = rIdx / radialSegs;
      const r =
        frac < 0.36
          ? WORLD_CONSTANTS.PIT_CORE_RADIUS +
            (frac / 0.36) * (WORLD_CONSTANTS.PIT_RIM_RADIUS - WORLD_CONSTANTS.PIT_CORE_RADIUS)
          : WORLD_CONSTANTS.PIT_RIM_RADIUS +
            ((frac - 0.36) / 0.64) * (maxR - WORLD_CONSTANTS.PIT_RIM_RADIUS);

      for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
        const a = (aIdx / angularSegs) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = getTerrainHeight(x, z);

        positions.push(x, y, z);
        uvs.push(x * 0.08, z * 0.08);
        colors.push(1, 1, 1);
      }
    }

    const rowLen = angularSegs + 1;
    for (let rIdx = 0; rIdx < radialSegs; rIdx++) {
      for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
        const i0 = rIdx * rowLen + aIdx;
        const i1 = i0 + 1;
        const i2 = i0 + rowLen;
        const i3 = i2 + 1;
        indices.push(i0, i1, i2);
        indices.push(i1, i3, i2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.terrainDetail,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.055,
      roughness: 0.64,
      metalness: 0.04,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
  }

  private recolorTerrain(biome: BiomeDef): void {
    const geo = this.terrainMesh.geometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const col = geo.getAttribute('color') as THREE.BufferAttribute;

    const cInner = new THREE.Color(biome.grassInner);
    const cOuter = new THREE.Color(biome.grassOuter);
    const cRim = new THREE.Color(biome.stoneRim);
    const cPit = new THREE.Color(biome.pitWall);
    const cGlow = new THREE.Color(biome.pitGlow);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);

      if (r < WORLD_CONSTANTS.PIT_RIM_RADIUS - 0.12) {
        const depthT = Math.min(1, Math.max(0, -y / Math.abs(WORLD_CONSTANTS.PIT_BOTTOM_Y)));
        const stepBand = Math.sin(depthT * Math.PI * 12) * 0.055;
        const radialGroove = Math.sin(Math.atan2(z, x) * 18) * 0.025;
        tmp.copy(cPit).lerp(cRim, 0.34 * (1 - depthT));
        tmp.offsetHSL(0, 0, stepBand + radialGroove - depthT * 0.1);
        if (depthT > 0.66) {
          tmp.lerp(cGlow, (depthT - 0.66) * 2.0);
        }
      } else if (r < WORLD_CONSTANTS.PIT_RIM_RADIUS + 1.35) {
        const t = (r - (WORLD_CONSTANTS.PIT_RIM_RADIUS - 0.12)) / 1.47;
        tmp.copy(cRim).lerp(cInner, Math.max(0, t - 0.42) / 0.58);
      } else {
        const t = Math.min(1, (r - WORLD_CONSTANTS.PIT_RIM_RADIUS) / 34);
        tmp.copy(cInner).lerp(cOuter, t);
        const ridge = Math.sin((r - WORLD_CONSTANTS.PIT_RIM_RADIUS) * 0.55) * 0.055;
        tmp.offsetHSL(0, 0.02, ridge);
      }
      col.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    col.needsUpdate = true;
  }

  private buildPitArchitecture(): void {
    const { PIT_RIM_RADIUS, PIT_CORE_RADIUS, PIT_BOTTOM_Y } = WORLD_CONSTANTS;

    const blockGeo = new THREE.BoxGeometry(1.68, 0.56, 0.94);
    const capGeo = new THREE.BoxGeometry(1.76, 0.12, 1.02);
    const postGeo = new THREE.BoxGeometry(0.32, 2.35, 0.32);
    const lanternGeo = new THREE.OctahedronGeometry(0.28, 0);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffebb0,
      emissive: 0xffa829,
      emissiveIntensity: 1.7,
      roughness: 0.18,
    });

    const numSegments = 18;
    for (let i = 0; i < numSegments; i++) {
      const a = (i / numSegments) * Math.PI * 2;
      if (i % 3 === 0) {
        const lipGrp = new THREE.Group();
        lipGrp.position.set(Math.cos(a) * (PIT_RIM_RADIUS + 0.12), 0.05, Math.sin(a) * (PIT_RIM_RADIUS + 0.12));
        lipGrp.rotation.y = -a + Math.PI / 2;

        const lip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.15), this.woodMat);
        lip.receiveShadow = true;
        lipGrp.add(lip);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.14), this.brassMat);
        trim.position.set(0, 0.06, -0.52);
        lipGrp.add(trim);
        this.pitRimGroup.add(lipGrp);
        continue;
      }

      const bGrp = new THREE.Group();
      bGrp.position.set(Math.cos(a) * (PIT_RIM_RADIUS + 0.36), 0.22, Math.sin(a) * (PIT_RIM_RADIUS + 0.36));
      bGrp.rotation.y = -a + Math.PI / 2;

      const b = new THREE.Mesh(blockGeo, this.stoneMat);
      b.castShadow = true;
      b.receiveShadow = true;
      bGrp.add(b);

      const cap = new THREE.Mesh(capGeo, this.stoneMat);
      cap.position.y = 0.31;
      cap.castShadow = true;
      bGrp.add(cap);
      this.pitRimGroup.add(bGrp);

      if (i % 6 === 2) {
        const px = Math.cos(a) * (PIT_RIM_RADIUS + 0.72);
        const pz = Math.sin(a) * (PIT_RIM_RADIUS + 0.72);
        const py = getTerrainHeight(px, pz);

        const post = new THREE.Mesh(postGeo, this.woodMat);
        post.position.set(px, py + 1.18, pz);
        post.castShadow = true;
        this.pitRimGroup.add(post);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.38, 4), this.brassMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(px, py + 2.52, pz);
        this.pitRimGroup.add(roof);

        const lantern = new THREE.Mesh(lanternGeo, lanternMat);
        lantern.position.set(px, py + 2.12, pz);
        this.pitRimGroup.add(lantern);
        this.rimLanterns.push(lantern);
      }
    }

    const ringDepthFracs = [0.2, 0.43, 0.66, 0.87];
    for (const f of ringDepthFracs) {
      const r = PIT_RIM_RADIUS - (PIT_RIM_RADIUS - PIT_CORE_RADIUS) * f;
      const y = getTerrainHeight(r, 0) + 0.12;
      const torusGeo = new THREE.TorusGeometry(r - 0.06, 0.14, 12, 64);
      const torusMat = new THREE.MeshStandardMaterial({
        color: 0xffe084,
        emissive: 0xffa429,
        emissiveIntensity: 0.95,
        roughness: 0.22,
        metalness: 0.65,
      });
      const ringMesh = new THREE.Mesh(torusGeo, torusMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = y;
      this.pitRimGroup.add(ringMesh);
      this.pitDepthRings.push(ringMesh);
    }

    const coreGeo = new THREE.CircleGeometry(PIT_CORE_RADIUS + 0.38, 48);
    const coreMat = new THREE.MeshBasicMaterial({
      map: this.textures.pitCoreVortex,
      color: 0xffffff,
    });
    this.pitCoreDisc = new THREE.Mesh(coreGeo, coreMat);
    this.pitCoreDisc.rotation.x = -Math.PI / 2;
    this.pitCoreDisc.position.y = PIT_BOTTOM_Y + 0.18;
    this.pitRimGroup.add(this.pitCoreDisc);

    // Decorative blocky harvest crates
    const crateGeo = new THREE.BoxGeometry(0.95, 0.68, 0.95);
    const crateAngles = [0.85, 2.25, 4.1, 5.55];
    for (const ca of crateAngles) {
      const cx = Math.cos(ca) * (PIT_RIM_RADIUS + 2.1);
      const cz = Math.sin(ca) * (PIT_RIM_RADIUS + 2.1);
      const cy = getTerrainHeight(cx, cz);
      const crate = new THREE.Mesh(crateGeo, this.woodMat);
      crate.position.set(cx, cy + 0.32, cz);
      crate.rotation.y = ca + 0.4;
      crate.castShadow = true;
      crate.receiveShadow = true;
      this.pitRimGroup.add(crate);

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.1, 0.99), this.brassMat);
      band.position.set(cx, cy + 0.48, cz);
      band.rotation.y = ca + 0.4;
      this.pitRimGroup.add(band);
    }

    this.scene.add(this.pitRimGroup);
  }

  /**
   * Floating glowing Neon Multiplier Hoop hovering over the Harvest Pit!
   * Berries sailing through this glowing hoop get an instant 2x-5x value multiplier!
   */
  private buildNeonMultiplierHoop(): void {
    const hoopGeo = new THREE.TorusGeometry(this.hoopRadius, 0.16, 14, 44);
    const hoopMat = new THREE.MeshStandardMaterial({
      color: 0x52f2ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.5,
      roughness: 0.16,
      metalness: 0.45,
    });
    this.hoopMesh = new THREE.Mesh(hoopGeo, hoopMat);
    this.hoopMesh.rotation.x = Math.PI / 2;
    this.hoopGroup.add(this.hoopMesh);

    // Inner counter-rotating dashed golden energy ring for sleek depth!
    const innerGeo = new THREE.TorusGeometry(this.hoopRadius - 0.34, 0.06, 8, 24);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xffe875,
      emissive: 0xffb726,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    this.hoopInnerRing = new THREE.Mesh(innerGeo, innerMat);
    this.hoopInnerRing.rotation.x = Math.PI / 2;
    this.hoopGroup.add(this.hoopInnerRing);

    this.hoopGroup.position.copy(this.hoopPosition);
    this.scene.add(this.hoopGroup);

    // V4: Second Neon Multiplier Hoop (activates during Double Hoop Frenzy event!)
    const hoop2Mat = new THREE.MeshStandardMaterial({
      color: 0xff6be6,
      emissive: 0xe11d9e,
      emissiveIntensity: 1.65,
      roughness: 0.16,
      metalness: 0.3,
    });
    this.secondHoopMesh = new THREE.Mesh(hoopGeo, hoop2Mat);
    this.secondHoopMesh.rotation.x = Math.PI / 2;
    this.secondHoopGroup.add(this.secondHoopMesh);

    const inner2Mat = new THREE.MeshStandardMaterial({
      color: 0xffe45c,
      emissive: 0xffae00,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    this.secondHoopInnerRing = new THREE.Mesh(innerGeo, inner2Mat);
    this.secondHoopInnerRing.rotation.x = Math.PI / 2;
    this.secondHoopGroup.add(this.secondHoopInnerRing);

    this.secondHoopGroup.position.copy(this.secondHoopPosition);
    this.secondHoopGroup.visible = false;
    this.scene.add(this.secondHoopGroup);
  }

  public triggerHoopFlash(): void {
    this.hoopFlashTimer = 0.35;
  }

  public triggerSecondHoopFlash(): void {
    this.secondHoopFlashTimer = 0.35;
  }

  public setSecondHoopActive(active: boolean): void {
    this.secondHoopActive = active;
    this.secondHoopGroup.visible = active;
  }

  public triggerBounceRingFlash(): void {
    this.bounceRingPulse = 0.32;
  }

  public triggerMortarFire(): void {
    if (this.mortar) this.mortar.recoilTimer = 0.32;
  }

  /**
   * V4 Modular Pit Contraptions:
   * - Spiral Vortex Track: helical timber & brass guide rail winding down the pit funnel
   * - Dual Bounce Ring: elastic glowing bumper ring halfway down the pit (y = -7.2)
   */
  private buildModularPitLayouts(): void {
    // 1. Spiral Vortex Track (2 full helical turns inside the pit funnel!)
    const steps = 42;
    const ribGeo = new THREE.BoxGeometry(0.95, 0.26, 0.42);
    const railNeonMat = new THREE.MeshStandardMaterial({
      color: 0x67f5ff,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.15,
      roughness: 0.22,
    });
    const trimGeo = new THREE.BoxGeometry(0.96, 0.08, 0.46);

    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const angle = t * Math.PI * 4.2;
      const r = 6.2 - t * 3.15;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = getTerrainHeight(x, z) + 0.38;

      const seg = new THREE.Group();
      seg.position.set(x, y, z);
      seg.rotation.y = -angle;
      seg.rotation.x = 0.22;

      const plank = new THREE.Mesh(ribGeo, i % 3 === 0 ? this.brassMat : this.woodMat);
      seg.add(plank);
      const neon = new THREE.Mesh(trimGeo, railNeonMat);
      neon.position.y = 0.14;
      seg.add(neon);
      this.spiralTrackGroup.add(seg);
    }
    this.spiralTrackGroup.visible = false;
    this.scene.add(this.spiralTrackGroup);

    // 2. Dual Bounce Ring (elastic glowing teal-gold bumper torus at y = -7.2)
    const bounceGeo = new THREE.TorusGeometry(3.85, 0.34, 12, 32);
    const bounceMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.35,
    });
    this.bounceRingMesh = new THREE.Mesh(bounceGeo, bounceMat);
    this.bounceRingMesh.rotation.x = Math.PI / 2;
    this.bounceRingMesh.position.set(0, -7.2, 0);
    this.bounceRingMesh.visible = false;
    this.scene.add(this.bounceRingMesh);
  }

  /**
   * V4 Brass Fruit Mortar: Ring 2 chunky timber-and-brass turret lobbing fruit volleys
   * directly through the Neon Multiplier Hoop!
   */
  private buildBrassMortar(): void {
    const angle = 2.05;
    const r = 16.5;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = getTerrainHeight(x, z);

    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    // Aim horizontally toward the pit center (0, 0, 0)
    grp.rotation.y = Math.atan2(-x, -z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 2.5), this.woodMat);
    base.position.y = 0.28;
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 1.9), this.woodMat);
    cheekL.position.set(-0.85, 0.85, 0);
    grp.add(cheekL);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.85;
    grp.add(cheekR);

    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.24, 12);
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-0.75, 0.75]) {
        const w = new THREE.Mesh(wheelGeo, this.brassMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.45, sz);
        grp.add(w);
      }
    }

    const barrelPivot = new THREE.Group();
    barrelPivot.position.set(0, 1.15, 0.1);
    barrelPivot.rotation.x = -0.62; // Elevated parabolic mortar pitch!

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 2.2, 14), this.brassMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.7;
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    const muzzleLip = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.12, 8, 16), this.brassMat);
    muzzleLip.position.z = 1.8;
    barrelPivot.add(muzzleLip);

    const glowBore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.15, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffdf7a,
        emissive: 0xff8c1a,
        emissiveIntensity: 1.4,
      })
    );
    glowBore.rotation.x = Math.PI / 2;
    glowBore.position.z = 1.76;
    barrelPivot.add(glowBore);

    grp.add(barrelPivot);
    grp.visible = false;
    this.scene.add(grp);

    // Precompute world muzzle spawn point
    const dirX = -Math.cos(angle);
    const dirZ = -Math.sin(angle);
    const muzzlePos = new THREE.Vector3(x + dirX * 1.5, y + 2.35, z + dirZ * 1.5);

    this.mortar = {
      position: new THREE.Vector3(x, y, z),
      muzzlePos,
      group: grp,
      barrelPivot,
      recoilTimer: 0,
      popProgress: 0,
      active: false,
    };
  }

  /**
   * V4 Grand Clockwork Spire: 7-Stage Multi-Day Architectural Landmark Monument!
   * Strictly inanimate timber, limestone, brass gears, wind turbine, pendulum, & prism crystal crown.
   */
  private buildGrandClockworkSpire(): void {
    const angle = -Math.PI * 0.25;
    const r = 17.5;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = getTerrainHeight(x, z);

    this.spireGroup.position.set(x, y, z);

    const accentGold = new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff981a,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.85,
    });
    const prismMat = new THREE.MeshStandardMaterial({
      color: 0x80f5ff,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      roughness: 0.12,
      metalness: 0.55,
      flatShading: true,
    });

    // Stage 1: Limestone Foundation (y: 0 -> 2.0)
    const st1 = new THREE.Group();
    const plinthA = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 4.4), this.stoneMat);
    plinthA.position.y = 0.5;
    plinthA.castShadow = true;
    plinthA.receiveShadow = true;
    st1.add(plinthA);
    const plinthB = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.0, 3.5), this.stoneMat);
    plinthB.position.y = 1.5;
    plinthB.castShadow = true;
    st1.add(plinthB);
    this.spireStageGroups.push(st1);

    // Stage 2: Brass Gearwork Drum (y: 2.0 -> 4.6)
    const st2 = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.8), this.woodMat);
    drum.position.y = 3.3;
    drum.castShadow = true;
    st2.add(drum);
    for (let side = 0; side < 4; side++) {
      const g = new THREE.Group();
      const sa = (side * Math.PI) / 2;
      g.position.set(Math.cos(sa) * 1.48, 3.3, Math.sin(sa) * 1.48);
      g.rotation.y = -sa + Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.14, 8, 16), this.brassMat);
      g.add(rim);
      for (let t = 0; t < 8; t++) {
        const ta = (t / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.18), this.brassMat);
        tooth.position.set(Math.cos(ta) * 0.96, Math.sin(ta) * 0.96, 0);
        tooth.rotation.z = ta;
        g.add(tooth);
      }
      st2.add(g);
      this.spireGears.push(g);
    }
    this.spireStageGroups.push(st2);

    // Stage 3: Timber Windframe Pillars (y: 4.6 -> 7.6)
    const st3 = new THREE.Group();
    for (const px of [-1.05, 1.05]) {
      for (const pz of [-1.05, 1.05]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.0, 0.45), this.woodMat);
        col.position.set(px, 6.1, pz);
        col.castShadow = true;
        st3.add(col);
      }
    }
    const deck3 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 3.2), this.brassMat);
    deck3.position.y = 7.65;
    st3.add(deck3);
    this.spireStageGroups.push(st3);

    // Stage 4: Curing Vault Gallery (y: 7.8 -> 10.2)
    const st4 = new THREE.Group();
    const gallery = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, 2.3), this.stoneMat);
    gallery.position.y = 8.95;
    gallery.castShadow = true;
    st4.add(gallery);
    const band4 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 2.6), accentGold);
    band4.position.y = 10.15;
    st4.add(band4);
    this.spireStageGroups.push(st4);

    // Stage 5: Dual-Axis Clockwork Wind Turbine (y: 10.3 -> 12.6)
    const st5 = new THREE.Group();
    const mast5 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 2.4, 10), this.brassMat);
    mast5.position.y = 11.4;
    st5.add(mast5);
    this.spireTurbine = new THREE.Group();
    this.spireTurbine.position.y = 11.5;
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2;
      const vane = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.14), accentGold);
      vane.position.set(Math.cos(ba) * 1.4, 0, Math.sin(ba) * 1.4);
      vane.rotation.y = -ba;
      vane.rotation.x = 0.25;
      this.spireTurbine.add(vane);
    }
    st5.add(this.spireTurbine);
    this.spireStageGroups.push(st5);

    // Stage 6: Amber Pendulum Belfry (y: 12.6 -> 15.2)
    const st6 = new THREE.Group();
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 2.4), this.woodMat);
    roofCap.position.y = 15.0;
    st6.add(roofCap);
    for (const px of [-0.9, 0.9]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.32), this.brassMat);
      strut.position.set(px, 13.8, 0);
      st6.add(strut);
    }
    this.spirePendulum = new THREE.Group();
    this.spirePendulum.position.set(0, 14.8, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8), this.brassMat);
    rod.position.y = -0.9;
    this.spirePendulum.add(rod);
    const bob = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), accentGold);
    bob.position.y = -1.8;
    this.spirePendulum.add(bob);
    st6.add(this.spirePendulum);
    this.spireStageGroups.push(st6);

    // Stage 7: Solar Prism Crown (y: 15.2 -> 18.2)
    const st7 = new THREE.Group();
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.18, 10, 20), accentGold);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 15.9;
    st7.add(crownRing);
    this.spireCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), prismMat);
    this.spireCrown.position.y = 16.8;
    st7.add(this.spireCrown);
    this.spireStageGroups.push(st7);

    for (const st of this.spireStageGroups) {
      st.visible = false;
      this.spireGroup.add(st);
    }
    this.scene.add(this.spireGroup);
  }

  private buildMultiplierPegs(): void {
    const pegGeo = new THREE.CylinderGeometry(0.27, 0.36, 0.62, 12);
    const haloGeo = new THREE.TorusGeometry(0.42, 0.065, 10, 20);

    const tiers = [
      { radius: 5.8, count: 14, offset: 0 },
      { radius: 4.5, count: 12, offset: 0.26 },
      { radius: 3.35, count: 10, offset: 0.52 },
    ];

    tiers.forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const a = (i / tier.count) * Math.PI * 2 + tier.offset;
        const x = Math.cos(a) * tier.radius;
        const z = Math.sin(a) * tier.radius;
        const y = getTerrainHeight(x, z) + 0.26;

        const pegMat = this.brassMat.clone();
        const mesh = new THREE.Mesh(pegGeo, pegMat);
        mesh.position.set(x, y, z);
        mesh.lookAt(0, y + 2.4, 0);
        mesh.rotateX(Math.PI / 2);
        mesh.visible = false;
        this.scene.add(mesh);

        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xffea88,
          transparent: true,
          opacity: 0.78,
        });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.position.set(x, y + 0.22, z);
        haloMesh.rotation.x = Math.PI / 2;
        haloMesh.visible = false;
        this.scene.add(haloMesh);

        this.pegs.push({
          position: new THREE.Vector3(x, y, z),
          radius: 0.45,
          tierIndex: tIdx,
          mesh,
          haloMesh,
          flashTimer: 0,
          popProgress: 0,
          active: false,
        });
      }
    });
  }

  /**
   * Up to 3 Spinning Brass Deflector Blades rotating inside the Harvest Pit!
   * Tosses tumbling berries horizontally so they chain even more brass peg bounces!
   */
  private buildPitSpinnerBlades(): void {
    const configs = [
      { y: -4.2, radius: 5.0, speed: 1.35 },
      { y: -7.8, radius: 3.9, speed: -1.75 },
      { y: -11.2, radius: 3.0, speed: 2.1 },
    ];

    const neonMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffaa1d,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    for (const cfg of configs) {
      const grp = new THREE.Group();
      grp.position.set(0, cfg.y, 0);

      // Center axle hub
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.42, 10), this.brassMat);
      grp.add(hub);

      // Twin chunky Roblox deflector paddles
      const paddleGeo = new THREE.BoxGeometry(cfg.radius * 1.82, 0.34, 0.38);
      const paddle = new THREE.Mesh(paddleGeo, this.brassMat);
      grp.add(paddle);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(cfg.radius * 1.84, 0.12, 0.42), neonMat);
      trim.position.y = 0.16;
      grp.add(trim);

      grp.visible = false;
      this.scene.add(grp);

      this.pitBlades.push({
        y: cfg.y,
        radius: cfg.radius * 0.92,
        angle: Math.random() * Math.PI * 2,
        speed: cfg.speed,
        group: grp,
        active: false,
      });
    }
  }

  private buildOrchardFoliage(): void {
    const ringConfigs = [
      { ring: 0, rMin: 10.6, rMax: 13.4, count: 14, treeRatio: 0.15 },
      { ring: 1, rMin: 16.2, rMax: 19.6, count: 18, treeRatio: 0.35 },
      { ring: 2, rMin: 22.5, rMax: 27.0, count: 22, treeRatio: 0.5 },
      { ring: 3, rMin: 29.8, rMax: 34.4, count: 24, treeRatio: 0.6 },
    ];

    const lobeGeo = new THREE.BoxGeometry(1.7, 1.4, 1.7);
    const trunkGeo = new THREE.BoxGeometry(0.66, 2.7, 0.66);
    const flowerGeo = new THREE.BoxGeometry(0.28, 0.08, 0.28);
    const flowerMatA = new THREE.MeshStandardMaterial({ color: 0xffe44d, roughness: 0.35 });
    const flowerMatB = new THREE.MeshStandardMaterial({ color: 0xff7aa8, roughness: 0.35 });

    let bushId = 0;

    for (const cfg of ringConfigs) {
      for (let i = 0; i < cfg.count; i++) {
        const baseA = (i / cfg.count) * Math.PI * 2 + cfg.ring * 0.27;
        let a = baseA;
        for (let c = 0; c < 6; c++) {
          const ca = (c / 6) * Math.PI * 2;
          const diff = Math.atan2(Math.sin(a - ca), Math.cos(a - ca));
          if (Math.abs(diff) < 0.14) {
            a += diff >= 0 ? 0.16 : -0.16;
          }
        }

        let r = cfg.rMin + ((i * 37) % 100) / 100 * (cfg.rMax - cfg.rMin);
        if (cfg.ring === 0 && i === 0) {
          a = Math.PI * 0.5 - 0.24;
          r = 10.6;
        } else if (cfg.ring === 0 && i === 1) {
          a = Math.PI * 0.5 + 0.24;
          r = 10.6;
        }

        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = getTerrainHeight(x, z);

        const isTree = cfg.ring > 0 && ((i * 17) % 10) / 10 < cfg.treeRatio;
        const grp = new THREE.Group();
        grp.position.set(x, y, z);

        const canopyGrp = new THREE.Group();
        const slots: BushBerrySlot[] = [];
        const mainMat = i % 2 === 0 ? this.foliageMatA : this.foliageMatB;

        if (isTree) {
          const trunk = new THREE.Mesh(trunkGeo, this.trunkMat);
          trunk.position.y = 1.3;
          trunk.castShadow = true;
          trunk.receiveShadow = true;
          grp.add(trunk);

          const lobes = [
            { px: 0, py: 3.1, pz: 0, sx: 1.65, sy: 1.15, sz: 1.65, m: mainMat },
            { px: 0.85, py: 2.85, pz: 0.45, sx: 0.95, sy: 0.82, sz: 0.95, m: this.foliageMatB },
            { px: -0.85, py: 2.9, pz: -0.5, sx: 1.0, sy: 0.85, sz: 1.0, m: this.foliageMatA },
            { px: 0, py: 4.15, pz: 0, sx: 1.05, sy: 0.85, sz: 1.05, m: this.foliageMatC },
          ];
          for (const l of lobes) {
            const m = new THREE.Mesh(lobeGeo, l.m);
            m.position.set(l.px, l.py, l.pz);
            m.scale.set(l.sx, l.sy, l.sz);
            m.castShadow = true;
            m.receiveShadow = true;
            canopyGrp.add(m);
          }
          grp.add(canopyGrp);

          const slotCount = 8;
          for (let s = 0; s < slotCount; s++) {
            const sa = (s / slotCount) * Math.PI * 2 + i * 0.4;
            const sr = 1.68 + (s % 2) * 0.25;
            const sy = 2.6 + (s % 3) * 0.42;
            const localOffset = new THREE.Vector3(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);
            slots.push({
              localOffset,
              worldPos: new THREE.Vector3(x + localOffset.x, y + localOffset.y, z + localOffset.z),
              growth: 1,
              tier: Math.min(5, cfg.ring),
            });
          }
        } else {
          const bushLobes = [
            { px: 0, py: 0.72, pz: 0, sx: 1.12, sy: 0.92, sz: 1.12, m: mainMat },
            { px: 0.64, py: 0.52, pz: 0.38, sx: 0.68, sy: 0.68, sz: 0.68, m: this.foliageMatB },
            { px: -0.62, py: 0.5, pz: -0.35, sx: 0.72, sy: 0.64, sz: 0.72, m: this.foliageMatA },
            { px: 0, py: 1.38, pz: 0, sx: 0.66, sy: 0.52, sz: 0.66, m: this.foliageMatC },
          ];
          for (const l of bushLobes) {
            const m = new THREE.Mesh(lobeGeo, l.m);
            m.position.set(l.px, l.py, l.pz);
            m.scale.set(l.sx, l.sy, l.sz);
            m.castShadow = true;
            m.receiveShadow = true;
            canopyGrp.add(m);
          }
          grp.add(canopyGrp);

          for (let f = 0; f < 3; f++) {
            const fa = i + f * 2.1;
            const fl = new THREE.Mesh(flowerGeo, f % 2 === 0 ? flowerMatA : flowerMatB);
            fl.position.set(Math.cos(fa) * 1.48, 0.09, Math.sin(fa) * 1.48);
            fl.rotation.y = fa;
            grp.add(fl);
          }

          const slotCount = 7;
          for (let s = 0; s < slotCount; s++) {
            const sa = (s / slotCount) * Math.PI * 2 + i * 0.5;
            const sr = 1.08 + (s % 2) * 0.16;
            const sy = 0.72 + (s % 3) * 0.25;
            const localOffset = new THREE.Vector3(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);
            slots.push({
              localOffset,
              worldPos: new THREE.Vector3(x + localOffset.x, y + localOffset.y, z + localOffset.z),
              growth: 1,
              tier: Math.min(5, cfg.ring),
            });
          }
        }

        this.scene.add(grp);
        this.bushes.push({
          id: bushId++,
          ring: cfg.ring,
          isTree,
          position: new THREE.Vector3(x, y, z),
          radius: isTree ? 2.2 : 1.55,
          group: grp,
          canopyMesh: canopyGrp,
          shakeTimer: 0,
          shakeIntensity: 0,
          slots,
        });
      }
    }

    // Perimeter scenic Roblox blocky trees & studded boulders
    const rockGeo = new THREE.BoxGeometry(2.2, 1.6, 2.0);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + 0.1;
      const r = 39 + (i % 3) * 2.3;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainHeight(x, z);

      if (i % 3 === 0) {
        const rock = new THREE.Mesh(rockGeo, this.stoneMat);
        rock.position.set(x, y + 0.65, z);
        rock.scale.set(1.2, 0.85 + (i % 2) * 0.45, 1.1);
        rock.rotation.y = i * 0.6;
        this.scene.add(rock);
      } else {
        const bgTree = new THREE.Group();
        bgTree.position.set(x, y, z);
        const tr = new THREE.Mesh(trunkGeo, this.trunkMat);
        tr.position.y = 1.8;
        tr.scale.set(1.4, 1.5, 1.4);
        bgTree.add(tr);

        const c1 = new THREE.Mesh(lobeGeo, i % 2 === 0 ? this.foliageMatA : this.foliageMatB);
        c1.position.y = 4.3;
        c1.scale.set(2.1, 1.45, 2.1);
        bgTree.add(c1);

        const c2 = new THREE.Mesh(lobeGeo, this.foliageMatC);
        c2.position.set(0, 5.7, 0);
        c2.scale.set(1.3, 1.0, 1.3);
        bgTree.add(c2);
        this.scene.add(bgTree);
      }
    }
  }

  private buildBushBerryInstances(): void {
    const maxSlots = this.bushes.reduce((acc, b) => acc + b.slots.length, 0) + 16;

    BERRY_TIERS.forEach((tier, idx) => {
      let geo: THREE.BufferGeometry;
      if (idx === 5) {
        // Faceted glowing Solar Amber Crystal Star
        geo = new THREE.IcosahedronGeometry(tier.radius * 1.1, 0);
      } else if (idx === 4) {
        geo = new THREE.OctahedronGeometry(tier.radius * 1.08, 0);
      } else if (idx === 3) {
        geo = new THREE.SphereGeometry(tier.radius, 18, 14);
        geo.scale(1.16, 0.92, 0.92);
      } else {
        geo = new THREE.SphereGeometry(tier.radius, 16, 12);
      }

      // Use lightweight Standard material on Mobile GPU to keep locked 60 FPS!
      const mat = this.isLowPowerMobile
        ? new THREE.MeshStandardMaterial({
            color: idx === 3 ? 0xffffff : tier.color,
            map: idx === 3 ? this.textures.melonStripe : idx >= 4 ? this.textures.crystalFacet : this.textures.fruitSkin,
            emissive: tier.emissive,
            emissiveIntensity: tier.emissiveIntensity + 0.08,
            roughness: Math.max(0.12, tier.roughness),
            metalness: idx >= 4 ? 0.55 : Math.max(0.05, tier.metalness),
            flatShading: idx >= 4,
          })
        : new THREE.MeshPhysicalMaterial({
            color: idx === 3 ? 0xffffff : tier.color,
            map: idx === 3 ? this.textures.melonStripe : idx >= 4 ? this.textures.crystalFacet : this.textures.fruitSkin,
            bumpMap: idx < 4 ? this.textures.berryBump : undefined,
            bumpScale: 0.012,
            emissive: tier.emissive,
            emissiveIntensity: tier.emissiveIntensity + 0.08,
            roughness: Math.max(0.08, tier.roughness),
            metalness: idx >= 4 ? 0.62 : Math.max(0.05, tier.metalness),
            clearcoat: idx < 4 ? 0.78 : 0.95,
            clearcoatRoughness: 0.14,
            flatShading: idx >= 4,
          });

      const im = new THREE.InstancedMesh(geo, mat, maxSlots);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.count = 0;
      im.frustumCulled = false;
      this.scene.add(im);
      this.bushBerryMeshes.push(im);
    });
  }

  private buildGravityChutes(): void {
    const count = 6;
    const startR = 32.0;
    const endR = WORLD_CONSTANTS.PIT_RIM_RADIUS - 0.55;
    const length = startR - endR;
    const midR = (startR + endR) * 0.5;
    const width = 1.98;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const grp = new THREE.Group();

      const yStart = getTerrainHeight(Math.cos(angle) * startR, Math.sin(angle) * startR) + 0.55;
      const yEnd = getTerrainHeight(Math.cos(angle) * endR, Math.sin(angle) * endR) + 0.45;
      const dy = yStart - yEnd;
      const slopeAngle = Math.atan2(dy, length);
      const hyp = Math.hypot(length, dy);

      const beltMat = new THREE.MeshStandardMaterial({
        map: this.textures.conveyorBelt.clone(),
        roughness: 0.42,
        metalness: 0.25,
      });
      beltMat.map!.wrapS = THREE.RepeatWrapping;
      beltMat.map!.wrapT = THREE.RepeatWrapping;
      beltMat.map!.repeat.set(1, 10);

      const bed = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, hyp), beltMat);
      grp.add(bed);

      const railGeo = new THREE.BoxGeometry(0.18, 0.5, hyp);
      const railL = new THREE.Mesh(railGeo, this.woodMat);
      railL.position.set(-width * 0.5, 0.2, 0);
      grp.add(railL);

      const railR = new THREE.Mesh(railGeo, this.woodMat);
      railR.position.set(width * 0.5, 0.2, 0);
      grp.add(railR);

      const trimGeo = new THREE.BoxGeometry(0.12, 0.1, hyp);
      const trimL = new THREE.Mesh(trimGeo, this.brassMat);
      trimL.position.set(-width * 0.5, 0.48, 0);
      grp.add(trimL);
      const trimR = new THREE.Mesh(trimGeo, this.brassMat);
      trimR.position.set(width * 0.5, 0.48, 0);
      grp.add(trimR);

      grp.position.set(Math.cos(angle) * midR, (yStart + yEnd) * 0.5, Math.sin(angle) * midR);
      grp.rotation.order = 'YXZ';
      grp.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));
      grp.rotation.x = slopeAngle;
      grp.visible = false;

      this.scene.add(grp);
      this.chutes.push({
        angle,
        startR,
        endR,
        width,
        group: grp,
        beltMaterial: beltMat,
        popProgress: 0,
        active: false,
      });
    }
  }

  private buildWindmills(): void {
    const spots = [
      { ring: 0, angle: 0.52, r: 12.2 },
      { ring: 0, angle: 3.65, r: 12.2 },
      { ring: 1, angle: 1.55, r: 17.8 },
      { ring: 1, angle: 4.72, r: 17.8 },
      { ring: 2, angle: 0.78, r: 24.8 },
      { ring: 2, angle: 2.88, r: 24.8 },
      { ring: 3, angle: 1.85, r: 31.8 },
      { ring: 3, angle: 5.05, r: 31.8 },
    ];

    const towerGeo = new THREE.BoxGeometry(1.15, 4.3, 1.15);
    const roofGeo = new THREE.ConeGeometry(0.95, 1.0, 4);
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const bladeGeo = new THREE.BoxGeometry(0.62, 2.45, 0.08);
    const armGeo = new THREE.BoxGeometry(0.28, 0.28, 2.1);

    for (const s of spots) {
      const x = Math.cos(s.angle) * s.r;
      const z = Math.sin(s.angle) * s.r;
      const y = getTerrainHeight(x, z);

      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.lookAt(0, y, 0);

      const tower = new THREE.Mesh(towerGeo, this.woodMat);
      tower.position.y = 2.1;
      tower.castShadow = true;
      grp.add(tower);

      const band = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.26, 1.28), this.brassMat);
      band.position.y = 2.0;
      grp.add(band);

      const roof = new THREE.Mesh(roofGeo, this.brassMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.7;
      grp.add(roof);

      const blades = new THREE.Group();
      blades.position.set(0, 3.65, 0.72);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), this.brassMat);
      blades.add(hub);

      for (let b = 0; b < 4; b++) {
        const pivot = new THREE.Group();
        pivot.rotation.z = (b * Math.PI) / 2;
        const sail = new THREE.Mesh(bladeGeo, sailMat);
        sail.position.y = 1.38;
        pivot.add(sail);
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), this.woodMat);
        spar.position.y = 1.32;
        pivot.add(spar);
        blades.add(pivot);
      }
      grp.add(blades);

      const thumperArm = new THREE.Mesh(armGeo, this.brassMat);
      thumperArm.position.set(0, 0.9, 1.0);
      grp.add(thumperArm);

      grp.visible = false;
      this.scene.add(grp);

      this.windmills.push({
        position: new THREE.Vector3(x, y, z),
        angle: s.angle,
        group: grp,
        blades,
        thumperArm,
        thumpTimer: Math.random() * 1.2,
        popProgress: 0,
        active: false,
      });
    }
  }

  /**
   * Automated Roblox Timber Collector Railcarts gliding along a circular ring track (r = 15.2)
   * that scoop up loose berries and launch them straight toward the Harvest Pit!
   */
  private buildCollectorRailcarts(): void {
    const trackR = 15.1;
    const sleepers = 44;
    const sleeperGeo = new THREE.BoxGeometry(1.3, 0.12, 0.26);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x5c6675, roughness: 0.35, metalness: 0.8 });

    for (let i = 0; i < sleepers; i++) {
      const a = (i / sleepers) * Math.PI * 2;
      const x = Math.cos(a) * trackR;
      const z = Math.sin(a) * trackR;
      const y = getTerrainHeight(x, z) + 0.08;
      const sl = new THREE.Mesh(sleeperGeo, this.woodMat);
      sl.position.set(x, y, z);
      sl.rotation.y = -a;
      this.railTrackGroup.add(sl);
    }

    // Twin metallic circular rails
    const yRing = getTerrainHeight(trackR, 0) + 0.18;
    const innerRail = new THREE.Mesh(new THREE.TorusGeometry(trackR - 0.38, 0.055, 8, 72), railMat);
    innerRail.rotation.x = Math.PI / 2;
    innerRail.position.y = yRing;
    this.railTrackGroup.add(innerRail);

    const outerRail = new THREE.Mesh(new THREE.TorusGeometry(trackR + 0.38, 0.055, 8, 72), railMat);
    outerRail.rotation.x = Math.PI / 2;
    outerRail.position.y = yRing;
    this.railTrackGroup.add(outerRail);

    this.railTrackGroup.visible = false;
    this.scene.add(this.railTrackGroup);

    // 4 Blocky Roblox Collector Railcarts
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x52f2ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.4,
    });

    for (let i = 0; i < 4; i++) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.55), this.woodMat);
      body.position.y = 0.58;
      body.castShadow = true;
      grp.add(body);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.62), this.brassMat);
      trim.position.y = 0.92;
      grp.add(trim);

      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), beaconMat);
      beacon.position.set(0, 1.08, 0);
      grp.add(beacon);

      for (const wx of [-0.54, 0.54]) {
        for (const wz of [-0.46, 0.46]) {
          const w = new THREE.Mesh(wheelGeo, railMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(wx, 0.24, wz);
          grp.add(w);
        }
      }

      grp.visible = false;
      this.scene.add(grp);

      const startAngle = (i / 4) * Math.PI * 2;
      this.railcarts.push({
        angle: startAngle,
        orbitRadius: trackR,
        position: new THREE.Vector3(Math.cos(startAngle) * trackR, yRing, Math.sin(startAngle) * trackR),
        group: grp,
        sweepTimer: 0,
        popProgress: 0,
        active: false,
      });
    }
  }

  /**
   * 4 Chunky Roblox Brass Spring Launchpads on Rings 1-3 that bounce fruit directly into the Neon Hoop!
   */
  private buildSpringLaunchpads(): void {
    const spots = [
      { angle: 1.05, r: 11.4 },
      { angle: 4.15, r: 11.4 },
      { angle: 2.55, r: 18.0 },
      { angle: 5.75, r: 24.5 },
    ];

    const padNeonMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });

    for (const s of spots) {
      const x = Math.cos(s.angle) * s.r;
      const z = Math.sin(s.angle) * s.r;
      const y = getTerrainHeight(x, z);

      const grp = new THREE.Group();
      grp.position.set(x, y, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 2.3), this.stoneMat);
      base.position.y = 0.14;
      grp.add(base);

      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.34, 12), this.brassMat);
      coil.position.y = 0.38;
      grp.add(coil);

      const plate = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 2.05), padNeonMat);
      plate.position.y = 0.62;
      plate.castShadow = true;
      grp.add(plate);

      const rim = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 2.15), this.brassMat);
      rim.position.y = 0.56;
      grp.add(rim);

      grp.visible = false;
      this.scene.add(grp);

      this.launchpads.push({
        position: new THREE.Vector3(x, y + 0.6, z),
        radius: 1.45,
        group: grp,
        plateMesh: plate,
        springTimer: 0,
        popProgress: 0,
        active: false,
      });
    }
  }

  /**
   * Refinery Press Archway straddling Chute #0 (angle = 0, r = 13.0):
   * Compresses every 5 passing fruits into 1 Giant Compressed Fruit!
   */
  private buildRefineryPress(): void {
    const r = 12.2;
    const x = r;
    const z = 0;
    const y = getTerrainHeight(x, z);

    const grp = new THREE.Group();
    grp.position.set(x, y, z);

    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), this.brassMat);
    pillarL.position.set(0, 1.6, -1.25);
    grp.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.z = 1.25;
    grp.add(pillarR);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 3.0), this.woodMat);
    beam.position.set(0, 3.2, 0);
    grp.add(beam);

    const neonAccent = new THREE.Mesh(
      new THREE.BoxGeometry(1.46, 0.16, 3.06),
      new THREE.MeshStandardMaterial({ color: 0xffd15c, emissive: 0xff9f1a, emissiveIntensity: 1.4 })
    );
    neonAccent.position.set(0, 3.55, 0);
    grp.add(neonAccent);

    const pistonMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.85), this.brassMat);
    pistonMesh.position.set(0, 2.35, 0);
    grp.add(pistonMesh);

    grp.visible = false;
    this.scene.add(grp);

    this.refinery = {
      position: new THREE.Vector3(x, y + 0.8, z),
      group: grp,
      pistonMesh,
      stampTimer: 0,
      bufferCount: 0,
      active: false,
    };
  }

  /**
   * Colossal Mega-Fruit 3D Event Entity (giant inanimate fruit/crystal geode with Sky Beacon!)
   */
  private buildColossalMegaFruit(): void {
    const grp = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(1.55, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffc83d,
      map: this.textures.crystalFacet,
      emissive: 0xff7b1a,
      emissiveIntensity: 0.48,
      roughness: 0.1,
      metalness: 0.4,
      clearcoat: 0.9,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 1.65;
    coreMesh.castShadow = true;
    grp.add(coreMesh);

    // Clean grounded golden aura ring around Colossal Mega-Fruit (no unnatural vertical sky beam!)
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.13, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.85 })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.2;
    grp.add(baseRing);

    grp.visible = false;
    this.scene.add(grp);

    this.megaFruit = {
      active: false,
      tier: 1,
      hp: 0,
      maxHp: 6,
      position: new THREE.Vector3(),
      group: grp,
      coreMesh,
      beaconMesh: baseRing,
      hitShakeTimer: 0,
      popProgress: 0,
    };
  }

  public spawnMegaFruit(unlockedRings: number, maxTier: number): void {
    const ringIdx = Math.min(unlockedRings - 1, Math.floor(Math.random() * unlockedRings));
    const rad = WORLD_CONSTANTS.RING_RADII[ringIdx] - 1.6;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = getTerrainHeight(x, z);

    const tier = Math.min(5, Math.max(0, maxTier));
    const def = BERRY_TIERS[tier];

    this.megaFruit.active = true;
    this.megaFruit.tier = tier;
    this.megaFruit.maxHp = 6 + ringIdx * 2;
    this.megaFruit.hp = this.megaFruit.maxHp;
    this.megaFruit.position.set(x, y, z);
    this.megaFruit.group.position.set(x, y, z);
    this.megaFruit.group.visible = true;
    this.megaFruit.popProgress = 0.01;
    this.megaFruit.hitShakeTimer = 0;

    const mat = this.megaFruit.coreMesh.material as THREE.MeshPhysicalMaterial;
    mat.color.setHex(def.color);
    mat.emissive.setHex(def.emissive);
    (this.megaFruit.beaconMesh.material as THREE.MeshBasicMaterial).color.setHex(def.color);
  }

  /**
   * 4 Monumental Rotating Roblox Brass Clockwork Gears lining the outer pit rim wall!
   */
  private buildClockworkPitGears(): void {
    const gearAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    const r = WORLD_CONSTANTS.PIT_RIM_RADIUS + 0.55;

    for (let g = 0; g < gearAngles.length; g++) {
      const a = gearAngles[g];
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      const gear = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.16, 8, 16), this.brassMat);
      gear.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10), this.brassMat);
      hub.rotation.x = Math.PI / 2;
      gear.add(hub);

      for (let t = 0; t < 8; t++) {
        const ta = (t / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.22), this.brassMat);
        tooth.position.set(Math.cos(ta) * 1.22, Math.sin(ta) * 1.22, 0);
        tooth.rotation.z = ta;
        gear.add(tooth);
      }

      gear.position.set(x, -1.35, z);
      gear.lookAt(0, -1.35, 0);
      gear.visible = false; // Appears from Excavation 1+ or Pit Blades Lv 1+!
      this.scene.add(gear);
      this.clockworkGears.push(gear);
    }
  }

  /**
   * Decorative Faceted Crystal Cluster Outcrops along Rings 2-3 (strictly inanimate mineral clusters).
   */
  private buildCrystalOutcrops(): void {
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.4,
      clearcoat: 0.9,
      flatShading: true,
    });
    const spireGeo = new THREE.ConeGeometry(0.32, 1.8, 5);

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      const r = i % 2 === 0 ? 27.6 : 34.8;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainHeight(x, z);

      const cluster = new THREE.Group();
      cluster.position.set(x, y, z);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(spireGeo, crystalMat);
        sp.position.set((s - 1) * 0.32, 0.72 + (s === 1 ? 0.35 : 0), (s % 2) * 0.22);
        sp.rotation.set((s - 1) * 0.18, s, (s - 1) * 0.22);
        sp.scale.setScalar(s === 1 ? 1.15 : 0.78);
        cluster.add(sp);
      }
      this.scene.add(cluster);
    }
  }

  /**
   * Chunky Brass-Banded Oak Curing Barrel prop standing near the Pit Rim (glows gold when ready!).
   */
  private buildCuringBarrelProp(): void {
    const a = 0.58;
    const r = WORLD_CONSTANTS.PIT_RIM_RADIUS + 2.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);

    this.curingBarrelGroup = new THREE.Group();
    this.curingBarrelGroup.position.set(x, y, z);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 1.55, 12), this.woodMat);
    body.position.y = 0.8;
    body.castShadow = true;
    this.curingBarrelGroup.add(body);

    for (const hy of [0.4, 1.2]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.065, 8, 20), this.brassMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      this.curingBarrelGroup.add(hoop);
    }

    this.curingBarrelHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe04d, transparent: true, opacity: 0.85 })
    );
    this.curingBarrelHalo.rotation.x = Math.PI / 2;
    this.curingBarrelHalo.position.y = 1.65;
    this.curingBarrelHalo.visible = false;
    this.curingBarrelGroup.add(this.curingBarrelHalo);

    this.scene.add(this.curingBarrelGroup);
  }

  /**
   * 3 Glowing Cyan Player Wind-Lift Fast-Travel Pads on Outer Rings 2-3
   * that launch the player gracefully straight back to the Pit Rim!
   */
  private buildPlayerWindLifts(): void {
    const spots = [
      { ringRequired: 2, angle: 0.35, r: 23.0 },
      { ringRequired: 2, angle: 3.45, r: 23.0 },
      { ringRequired: 3, angle: 1.9, r: 30.8 },
    ];

    const liftMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });

    for (const s of spots) {
      const x = Math.cos(s.angle) * s.r;
      const z = Math.sin(s.angle) * s.r;
      const y = getTerrainHeight(x, z);

      const grp = new THREE.Group();
      grp.position.set(x, y, z);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.24, 14), this.brassMat);
      pad.position.y = 0.12;
      grp.add(pad);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 14), liftMat);
      core.position.y = 0.15;
      grp.add(core);

      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.07, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
      );
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.65;
      grp.add(ringMesh);

      grp.visible = false;
      this.scene.add(grp);

      this.windLifts.push({
        ringRequired: s.ringRequired,
        position: new THREE.Vector3(x, y, z),
        group: grp,
        ringMesh,
        active: false,
      });
    }
  }

  /**
   * 3D Visual Ground Target Highlight Ring showing which ripe bush / Mega-Fruit is in harvest reach!
   */
  private buildTargetHighlightRing(): void {
    const geo = new THREE.RingGeometry(1.35, 1.65, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe45e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetRingMesh = new THREE.Mesh(geo, mat);
    this.targetRingMesh.visible = false;
    this.scene.add(this.targetRingMesh);
  }

  public setTargetHighlight(pos: THREE.Vector3 | null, radius = 1.6): void {
    if (!pos) {
      this.targetRingMesh.visible = false;
      return;
    }
    this.targetRingMesh.visible = true;
    this.targetRingMesh.position.set(pos.x, pos.y + 0.16, pos.z);
    const sc = radius / 1.5;
    this.targetRingMesh.scale.set(sc, 1, sc);
  }

  public setBarrelReadyVisual(ready: boolean): void {
    this.curingBarrelHalo.visible = ready;
  }

  /**
   * True 3D Weather Particle System (Dew drops, Wind leaves, Crystal Shower sparks, Autumn leaves).
   */
  private build3DWeatherParticles(): void {
    const count = 160;
    this.weatherPos = new Float32Array(count * 3);
    this.weatherSeed = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      this.weatherPos[i * 3] = (Math.random() - 0.5) * 62;
      this.weatherPos[i * 3 + 1] = Math.random() * 24;
      this.weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 62;
      this.weatherSeed[i] = Math.random() * 100;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.weatherPos, 3));

    const mat = new THREE.PointsMaterial({
      map: this.textures.softGlow,
      size: 0.42,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffffff,
    });

    this.weatherPoints = new THREE.Points(geo, mat);
    this.scene.add(this.weatherPoints);
  }

  /**
   * Locked Terrace Ring Fences + Iconic Roblox Tycoon 3D World Signboards!
   */
  private buildRingBoundariesAndSignboards(): void {
    const boundaryRadii = [14.7, 21.3, 28.6];
    const ringLabels = ['RING 2 • SUN TERRACE', 'RING 3 • HIGH ORCHARD', 'RING 4 • CRYSTAL RIDGE'];
    const postGeo = new THREE.BoxGeometry(0.32, 1.15, 0.32);
    const railGeo = new THREE.BoxGeometry(2.6, 0.16, 0.16);

    boundaryRadii.forEach((rad, rIdx) => {
      const grp = new THREE.Group();
      const segs = Math.floor((rad * Math.PI * 2) / 3.4);
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const x = Math.cos(a) * rad;
        const z = Math.sin(a) * rad;
        const y = getTerrainHeight(x, z);

        const post = new THREE.Mesh(postGeo, this.stoneMat);
        post.position.set(x, y + 0.45, z);
        grp.add(post);

        const rail = new THREE.Mesh(railGeo, this.woodMat);
        const aMid = a + Math.PI / segs;
        const rx = Math.cos(aMid) * rad;
        const rz = Math.sin(aMid) * rad;
        const ry = getTerrainHeight(rx, rz);
        rail.position.set(rx, ry + 0.72, rz);
        rail.rotation.y = -aMid + Math.PI / 2;
        grp.add(rail);
      }

      // Add 2 bold Roblox 3D Unlock Signboards facing inward toward the pit
      for (const signA of [Math.PI * 0.5, -Math.PI * 0.5]) {
        const sx = Math.cos(signA) * (rad - 0.55);
        const sz = Math.sin(signA) * (rad - 0.55);
        const sy = getTerrainHeight(sx, sz);

        const signBoard = this.createSignboardMesh(
          ringLabels[rIdx],
          `UNLOCK $${formatMoney(RING_UNLOCK_COSTS[rIdx])}`,
          '#ff9a1f'
        );
        signBoard.position.set(sx, sy + 1.55, sz);
        signBoard.lookAt(0, sy + 1.55, 0);
        grp.add(signBoard);
      }

      this.scene.add(grp);
      this.ringFences.push(grp);
    });
  }

  private createSignboardMesh(title: string, subtitle: string, accentHex: string): THREE.Group {
    const grp = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.18, 1.7, 0.18);
    const legL = new THREE.Mesh(legGeo, this.woodMat);
    legL.position.set(-1.15, -0.75, 0);
    grp.add(legL);
    const legR = new THREE.Mesh(legGeo, this.woodMat);
    legR.position.set(1.15, -0.75, 0);
    grp.add(legR);

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 178);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 76);

    ctx.fillStyle = '#4ade80';
    ctx.font = '900 48px "Trebuchet MS", sans-serif';
    ctx.fillText(subtitle, 256, 144);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 0.18), this.woodMat);
    grp.add(frame);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 1.08),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.z = 0.1;
    grp.add(face);
    return grp;
  }

  /**
   * Giant Live 3D Pit Stats Signboard standing prominently beside the Pit Rim!
   */
  private buildPitStatsSignboard(): void {
    this.pitBoardCanvas = document.createElement('canvas');
    this.pitBoardCanvas.width = 512;
    this.pitBoardCanvas.height = 320;
    this.pitBoardCtx = this.pitBoardCanvas.getContext('2d')!;
    this.pitBoardTex = new THREE.CanvasTexture(this.pitBoardCanvas);
    this.pitBoardTex.colorSpace = THREE.SRGBColorSpace;

    const grp = new THREE.Group();
    const angle = -Math.PI * 0.5; // Straight across pit from player start!
    const rad = WORLD_CONSTANTS.PIT_RIM_RADIUS + 2.4;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = getTerrainHeight(x, z);

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), this.woodMat);
    postL.position.set(-2.1, 1.7, 0);
    grp.add(postL);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), this.woodMat);
    postR.position.set(2.1, 1.7, 0);
    grp.add(postR);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 0.24), this.brassMat);
    backing.position.y = 3.1;
    backing.castShadow = true;
    grp.add(backing);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 2.75),
      new THREE.MeshBasicMaterial({ map: this.pitBoardTex })
    );
    screen.position.set(0, 3.1, 0.13);
    grp.add(screen);

    grp.position.set(x, y, z);
    grp.lookAt(0, y + 1.5, 12);
    this.scene.add(grp);

    this.updatePitStatsBoard('Sunlit Meadow', 0, 1800, 1.0, 0);
  }

  public updatePitStatsBoard(
    biomeName: string,
    depth: number,
    target: number,
    coreMult: number,
    totalDropped: number
  ): void {
    const key = `${biomeName}|${Math.floor(depth)}|${target}|${coreMult.toFixed(1)}|${totalDropped}`;
    if (key === this.lastBoardSummary) return;
    this.lastBoardSummary = key;

    const ctx = this.pitBoardCtx;
    ctx.fillStyle = '#182232';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#ffbe2e';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 308);

    ctx.fillStyle = '#ffd04d';
    ctx.font = '900 28px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARVEST PIT MONITOR', 256, 50);

    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.fillText(biomeName.toUpperCase(), 256, 100);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText(`DEPTH: ${formatMoney(depth)} / ${formatMoney(target)}`, 256, 158);

    // Mini neon progress bar on 3D board
    ctx.fillStyle = '#2d3b52';
    ctx.fillRect(56, 178, 400, 22);
    const frac = Math.min(1, depth / Math.max(1, target));
    ctx.fillStyle = '#34d966';
    ctx.fillRect(56, 178, 400 * frac, 22);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px "Trebuchet MS", sans-serif';
    ctx.fillText(`CORE: ${coreMult.toFixed(2)}x   •   DROPPED: ${formatMoney(totalDropped)}`, 256, 258);

    this.pitBoardTex.needsUpdate = true;
  }

  /**
   * Permanent Golden-Capped Stone Monument Pillars raised for each Deep Excavation!
   */
  private buildExcavationMonuments(): void {
    const rad = WORLD_CONSTANTS.PIT_RIM_RADIUS + 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.35;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      const y = getTerrainHeight(x, z);

      const grp = new THREE.Group();
      grp.position.set(x, y, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), this.stoneMat);
      base.position.y = 0.22;
      grp.add(base);

      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.2 + (i % 3) * 0.35, 0.56), this.stoneMat);
      shaft.position.y = 1.4;
      shaft.castShadow = true;
      grp.add(shaft);

      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), this.brassMat);
      crown.position.y = 2.95 + (i % 3) * 0.35;
      crown.userData = { baseY: crown.position.y, phase: i * 0.8 };
      grp.add(crown);
      this.monumentCrowns.push(crown);

      grp.visible = false;
      this.scene.add(grp);
      this.monumentPillars.push(grp);
    }
  }

  private buildAmbientPollen(): void {
    const count = 130;
    const positions = new Float32Array(count * 3);
    this.pollenBasePos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const isPitMote = i < 45;
      const a = Math.random() * Math.PI * 2;
      const r = isPitMote ? Math.random() * 6.5 : 8 + Math.random() * 26;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = isPitMote
        ? WORLD_CONSTANTS.PIT_BOTTOM_Y + 2 + Math.random() * 18
        : getTerrainHeight(x, z) + 1.2 + Math.random() * 6.5;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.pollenBasePos[i * 3] = x;
      this.pollenBasePos[i * 3 + 1] = y;
      this.pollenBasePos[i * 3 + 2] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: this.textures.softGlow,
      size: 0.45,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe8a3,
    });

    this.pollenPoints = new THREE.Points(geo, mat);
    this.scene.add(this.pollenPoints);
  }

  public applyBiome(biomeIndex: number): void {
    this.currentBiomeIndex = biomeIndex % BIOMES.length;
    const biome = BIOMES[this.currentBiomeIndex];

    this.skyMat.uniforms.topColor.value.setHex(biome.skyTop);
    this.skyMat.uniforms.bottomColor.value.setHex(biome.skyHorizon);
    this.skyMat.uniforms.midColor.value
      .setHex(biome.skyTop)
      .lerp(new THREE.Color(biome.skyHorizon), 0.52);

    if (this.scene.fog instanceof THREE.Fog || this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(biome.fogColor);
    }

    this.sunLight.color.setHex(biome.sunColor);
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
    this.pitPointLight.color.setHex(biome.pitGlow);

    this.foliageMatA.color.setHex(biome.foliageA);
    this.foliageMatB.color.setHex(biome.foliageB);
    this.foliageMatC.color.setHex(biome.foliageB).offsetHSL(0.01, 0.04, 0.08);
    this.trunkMat.color.setHex(biome.trunkColor);
    this.stoneMat.color.setHex(biome.stoneRim);
    this.setPitRimSkin(this.activePitSkin);

    for (const ring of this.pitDepthRings) {
      const mat = ring.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(biome.pitGlow);
      mat.color.setHex(biome.pitGlow).offsetHSL(0, 0, 0.16);
    }

    this.recolorTerrain(biome);
  }

  public setPitRimSkin(skin: PitSkinId): void {
    this.activePitSkin = skin;
    const biome = BIOMES[this.currentBiomeIndex % BIOMES.length];
    switch (skin) {
      case 'marble':
        this.stoneMat.color.setHex(0xf1f5f9);
        this.stoneMat.roughness = 0.28;
        this.stoneMat.metalness = 0.14;
        break;
      case 'quartz':
        this.stoneMat.color.setHex(0xffe0b5);
        this.stoneMat.roughness = 0.22;
        this.stoneMat.metalness = 0.24;
        break;
      case 'obsidianBrass':
        this.stoneMat.color.setHex(0x3a324d);
        this.stoneMat.roughness = 0.34;
        this.stoneMat.metalness = 0.45;
        break;
      case 'sandstone':
      default:
        this.stoneMat.color.setHex(biome.stoneRim);
        this.stoneMat.roughness = 0.72;
        this.stoneMat.metalness = 0.08;
        break;
    }
  }

  public syncUpgrades(params: {
    unlockedRings: number;
    pegCount: number;
    bladeCount: number;
    chuteCount: number;
    launchpadCount: number;
    mortarActive: boolean;
    refineryActive: boolean;
    windmillCount: number;
    railcartCount: number;
    excavations: number;
    hoopScaleFactor: number;
    excavationReady: boolean;
    pitLayout: PitLayoutId;
    spireStage: number;
  }): void {
    this.hoopScaleFactor = params.hoopScaleFactor;
    this.hoopRadius = this.baseHoopRadius * this.hoopScaleFactor;

    this.ringFences.forEach((fence, idx) => {
      fence.visible = idx + 1 >= params.unlockedRings;
    });

    for (const b of this.bushes) {
      b.group.visible = b.ring < params.unlockedRings;
    }

    for (let i = 0; i < this.pegs.length; i++) {
      const on = i < params.pegCount;
      if (on && !this.pegs[i].active) this.pegs[i].popProgress = 0.01;
      this.pegs[i].active = on;
      this.pegs[i].mesh.visible = on;
      this.pegs[i].haloMesh.visible = on;
    }

    for (let i = 0; i < this.pitBlades.length; i++) {
      const on = i < params.bladeCount;
      this.pitBlades[i].active = on;
      this.pitBlades[i].group.visible = on;
    }

    // Show giant clockwork pit gears once player has pit blades, refinery, or >=1 excavation!
    const showClockwork = params.excavations >= 1 || params.bladeCount >= 1 || params.refineryActive;
    for (const gear of this.clockworkGears) {
      gear.visible = showClockwork;
    }

    for (let i = 0; i < this.chutes.length; i++) {
      const on = i < params.chuteCount;
      if (on && !this.chutes[i].active) this.chutes[i].popProgress = 0.01;
      this.chutes[i].active = on;
      this.chutes[i].group.visible = on;
    }

    for (let i = 0; i < this.launchpads.length; i++) {
      const on = i < params.launchpadCount;
      if (on && !this.launchpads[i].active) this.launchpads[i].popProgress = 0.01;
      this.launchpads[i].active = on;
      this.launchpads[i].group.visible = on;
    }

    this.refinery.active = params.refineryActive;
    this.refinery.group.visible = params.refineryActive;

    for (let i = 0; i < this.windmills.length; i++) {
      const on = i < params.windmillCount;
      if (on && !this.windmills[i].active) this.windmills[i].popProgress = 0.01;
      this.windmills[i].active = on;
      this.windmills[i].group.visible = on;
    }

    this.railTrackGroup.visible = params.railcartCount > 0;
    for (let i = 0; i < this.railcarts.length; i++) {
      const on = i < params.railcartCount;
      if (on && !this.railcarts[i].active) this.railcarts[i].popProgress = 0.01;
      this.railcarts[i].active = on;
      this.railcarts[i].group.visible = on;
    }

    for (let i = 0; i < this.monumentPillars.length; i++) {
      this.monumentPillars[i].visible = i < params.excavations;
    }

    for (const lift of this.windLifts) {
      const on = params.unlockedRings > lift.ringRequired;
      lift.active = on;
      lift.group.visible = on;
    }

    // V4: Modular Pit Layout visuals
    this.spiralTrackGroup.visible = params.pitLayout === 'spiral';
    this.bounceRingMesh.visible = params.pitLayout === 'bounce';

    // V4: Brass Fruit Mortar turret
    if (params.mortarActive && !this.mortar.active) {
      this.mortar.popProgress = 0.01;
    }
    this.mortar.active = params.mortarActive;
    this.mortar.group.visible = params.mortarActive;

    // V4: Grand Clockwork Spire 7-Stage Monument
    for (let i = 0; i < this.spireStageGroups.length; i++) {
      this.spireStageGroups[i].visible = i < params.spireStage;
    }
  }

  public pulsePitCore(amount = 1): void {
    this.pitCorePulse = Math.min(1.8, this.pitCorePulse + amount * 0.38);
  }

  public triggerPegFlash(peg: MultiplierPeg): void {
    peg.flashTimer = 0.3;
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.sunLight.castShadow = enabled;
  }

  public update(
    dt: number,
    elapsed: number,
    unlockedRings: number,
    regrowthRate: number,
    maxBerryTier: number,
    mutationChance: number,
    railcartSpeedMult: number,
    feverIntensity: number,
    windStrength = 1.0,
    weatherId = 'sunburst',
    depthFraction = 0
  ): void {
    // 0. Gentle Day-to-Golden-Hour Sunlight Arc Cycle (6-minute cozy ambient shift)
    const sunArc = Math.sin(elapsed * 0.017) * 0.45;
    this.sunLight.position.set(Math.cos(sunArc) * 34, 42 + Math.cos(sunArc) * 8, Math.sin(sunArc) * 28 + 18);
    this.skyMat.uniforms.sunDir.value.copy(this.sunLight.position).normalize();

    // 1. Drifting Roblox clouds (faster during Tailwind Breeze!)
    for (const c of this.clouds) {
      c.userData.angle += c.userData.speed * windStrength * dt;
      c.position.x = Math.cos(c.userData.angle) * c.userData.rad;
      c.position.z = Math.sin(c.userData.angle) * c.userData.rad;
    }

    // 1b. Gently floating & spinning rim lanterns, monument crystal crowns, & Clockwork Pit Gears!
    for (let i = 0; i < this.rimLanterns.length; i++) {
      this.rimLanterns[i].rotation.y = elapsed * 1.1 + i;
    }
    for (const crown of this.monumentCrowns) {
      crown.rotation.y = elapsed * 1.35 + crown.userData.phase;
      crown.position.y = crown.userData.baseY + Math.sin(elapsed * 2.4 + crown.userData.phase) * 0.14;
    }
    for (let g = 0; g < this.clockworkGears.length; g++) {
      if (!this.clockworkGears[g].visible) continue;
      const dir = g % 2 === 0 ? 1 : -1;
      this.clockworkGears[g].rotation.z += dir * dt * (0.65 + feverIntensity * 2.2);
    }

    // 1c. True 3D Weather Particles (Dew Rain, Breeze Leaves, Crystal Shower, Autumn Leaves)
    const wMat = this.weatherPoints.material as THREE.PointsMaterial;
    const isAutumn = this.currentBiomeIndex === 1;
    const activeWeatherVFX = weatherId !== 'sunburst' || isAutumn;
    wMat.opacity = activeWeatherVFX ? 0.72 : 0;
    if (activeWeatherVFX) {
      if (weatherId === 'dew') {
        wMat.color.setHex(0xbae6fd);
        wMat.size = 0.34;
      } else if (weatherId === 'breeze') {
        wMat.color.setHex(0xbbf7d0);
        wMat.size = 0.46;
      } else if (weatherId === 'crystalRain') {
        wMat.color.setHex(0xf0abfc);
        wMat.size = 0.56;
      } else {
        wMat.color.setHex(0xfdba74);
        wMat.size = 0.52;
      }

      const wAttr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < wAttr.count; i++) {
        let wx = this.weatherPos[i * 3];
        let wy = this.weatherPos[i * 3 + 1];
        let wz = this.weatherPos[i * 3 + 2];

        if (weatherId === 'breeze') {
          // Sweep inward toward central pit!
          const r = Math.hypot(wx, wz) || 1;
          wx -= (wx / r) * 9.5 * dt;
          wz -= (wz / r) * 9.5 * dt;
          wy += Math.sin(elapsed * 3 + this.weatherSeed[i]) * 1.1 * dt;
          if (r < 4) {
            const a = Math.random() * Math.PI * 2;
            wx = Math.cos(a) * 32;
            wz = Math.sin(a) * 32;
            wy = 2 + Math.random() * 14;
          }
        } else {
          const fallSpd = weatherId === 'dew' ? 12.0 : weatherId === 'crystalRain' ? 6.5 : 3.2;
          wy -= fallSpd * dt;
          wx += Math.sin(elapsed * 1.4 + this.weatherSeed[i]) * 1.2 * dt;
          if (wy < 0.5) {
            wy = 18 + Math.random() * 8;
            wx = (Math.random() - 0.5) * 60;
            wz = (Math.random() - 0.5) * 60;
          }
        }

        this.weatherPos[i * 3] = wx;
        this.weatherPos[i * 3 + 1] = wy;
        this.weatherPos[i * 3 + 2] = wz;
      }
      wAttr.needsUpdate = true;
    }

    // 1d. Spring Launchpad bounce animation, Refinery Press stamp, & Colossal Mega-Fruit animation
    for (const pad of this.launchpads) {
      if (!pad.active) continue;
      if (pad.popProgress > 0 && pad.popProgress < 1) {
        pad.popProgress = Math.min(1, pad.popProgress + dt * 2.5);
        pad.group.scale.setScalar(easeOutBack(pad.popProgress));
      }
      if (pad.springTimer > 0) {
        pad.springTimer = Math.max(0, pad.springTimer - dt);
        const s = pad.springTimer / 0.3;
        pad.plateMesh.position.y = 0.62 + Math.sin(s * Math.PI) * 0.42;
      } else {
        pad.plateMesh.position.y = 0.62;
      }
    }

    if (this.refinery.active) {
      if (this.refinery.stampTimer > 0) {
        this.refinery.stampTimer = Math.max(0, this.refinery.stampTimer - dt);
        const s = this.refinery.stampTimer / 0.35;
        this.refinery.pistonMesh.position.y = 2.35 - Math.sin(s * Math.PI) * 1.1;
      } else {
        this.refinery.pistonMesh.position.y = 2.35;
      }
    }

    if (this.megaFruit.active) {
      let sc = 1;
      if (this.megaFruit.popProgress < 1) {
        this.megaFruit.popProgress = Math.min(1, this.megaFruit.popProgress + dt * 1.8);
        sc = easeOutBack(this.megaFruit.popProgress);
      }
      if (this.megaFruit.hitShakeTimer > 0) {
        this.megaFruit.hitShakeTimer = Math.max(0, this.megaFruit.hitShakeTimer - dt);
        const f = this.megaFruit.hitShakeTimer / 0.25;
        sc *= 1 + Math.sin(f * Math.PI * 3) * 0.16 * f;
      }
      this.megaFruit.coreMesh.scale.setScalar(sc);
      this.megaFruit.coreMesh.rotation.y += dt * 0.85;
      this.megaFruit.coreMesh.position.y = 1.65 + Math.sin(elapsed * 2.6) * 0.16;
      const ringPulse = 1 + Math.sin(elapsed * 4.2) * 0.08;
      this.megaFruit.beaconMesh.scale.set(ringPulse, ringPulse, 1);
    }

    // 2. Ambient pollen & rising pit motes
    const pAttr = this.pollenPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pAttr.count; i++) {
      const bx = this.pollenBasePos[i * 3];
      const by = this.pollenBasePos[i * 3 + 1];
      const bz = this.pollenBasePos[i * 3 + 2];
      if (i < 45) {
        const rise = ((elapsed * (1.4 + feverIntensity * 1.2) + i * 0.7) % 18) - 15;
        pAttr.setXYZ(i, bx + Math.sin(elapsed * 0.9 + i) * 0.55, rise, bz + Math.cos(elapsed * 0.8 + i) * 0.55);
      } else {
        pAttr.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.45 + i * 0.8) * 1.1,
          by + Math.sin(elapsed * 0.7 + i * 1.3) * 0.45,
          bz + Math.cos(elapsed * 0.4 + i * 0.6) * 1.1
        );
      }
    }
    pAttr.needsUpdate = true;

    // 3. Floating Dual-Ring Neon Multiplier Hoop orbiting smoothly over pit rim!
    const hoopA = elapsed * 0.52;
    this.hoopPosition.set(
      Math.cos(hoopA) * 3.1,
      2.1 + Math.sin(elapsed * 2.1) * 0.45,
      Math.sin(hoopA) * 3.1
    );
    this.hoopGroup.position.copy(this.hoopPosition);
    this.hoopMesh.rotation.z = elapsed * 1.1;
    this.hoopInnerRing.rotation.z = -elapsed * 2.2;
    this.hoopInnerRing.position.y = Math.sin(elapsed * 3.8) * 0.14;
    if (this.hoopFlashTimer > 0) {
      this.hoopFlashTimer = Math.max(0, this.hoopFlashTimer - dt);
      const f = this.hoopFlashTimer / 0.35;
      const sc = this.hoopScaleFactor * (1 + f * 0.28);
      this.hoopGroup.scale.set(sc, sc, sc);
      (this.hoopMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.5 + f * 3.4;
      (this.hoopInnerRing.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.35 + f * 3.0;
    } else {
      this.hoopGroup.scale.setScalar(this.hoopScaleFactor);
      (this.hoopMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.5;
      (this.hoopInnerRing.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.35;
    }

    // V4: Second Stacked Neon Hoop (Double Hoop Frenzy Event)
    if (this.secondHoopActive) {
      this.secondHoopPosition.set(
        this.hoopPosition.x * 0.85,
        this.hoopPosition.y + 2.65 + Math.cos(elapsed * 2.4) * 0.3,
        this.hoopPosition.z * 0.85
      );
      this.secondHoopGroup.position.copy(this.secondHoopPosition);
      this.secondHoopMesh.rotation.z = -elapsed * 1.4;
      this.secondHoopInnerRing.rotation.z = elapsed * 2.5;
      if (this.secondHoopFlashTimer > 0) {
        this.secondHoopFlashTimer = Math.max(0, this.secondHoopFlashTimer - dt);
        const f = this.secondHoopFlashTimer / 0.35;
        const sc = this.hoopScaleFactor * (1 + f * 0.32);
        this.secondHoopGroup.scale.setScalar(sc);
        (this.secondHoopMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.65 + f * 3.5;
      } else {
        this.secondHoopGroup.scale.setScalar(this.hoopScaleFactor);
        (this.secondHoopMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.65;
      }
    }

    // V4: Dual Bounce Ring pulse animation
    if (this.bounceRingMesh.visible) {
      if (this.bounceRingPulse > 0) {
        this.bounceRingPulse = Math.max(0, this.bounceRingPulse - dt);
        const f = this.bounceRingPulse / 0.32;
        const sc = 1 + Math.sin(f * Math.PI) * 0.14;
        this.bounceRingMesh.scale.set(sc, sc, 1);
        (this.bounceRingMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.35 + f * 2.6;
      } else {
        this.bounceRingMesh.scale.set(1, 1, 1);
        (this.bounceRingMesh.material as THREE.MeshStandardMaterial).emissiveIntensity =
          1.25 + Math.sin(elapsed * 3.2) * 0.2;
      }
    }

    // V4: Brass Fruit Mortar pop-in & barrel recoil
    if (this.mortar.active) {
      if (this.mortar.popProgress > 0 && this.mortar.popProgress < 1) {
        this.mortar.popProgress = Math.min(1, this.mortar.popProgress + dt * 2.5);
        this.mortar.group.scale.setScalar(easeOutBack(this.mortar.popProgress));
      }
      if (this.mortar.recoilTimer > 0) {
        this.mortar.recoilTimer = Math.max(0, this.mortar.recoilTimer - dt);
        const f = this.mortar.recoilTimer / 0.32;
        this.mortar.barrelPivot.position.z = 0.1 - Math.sin(f * Math.PI) * 0.45;
      } else {
        this.mortar.barrelPivot.position.z = 0.1;
      }
    }

    // V4: Grand Clockwork Spire animations (gears, turbine, pendulum, prism crown)
    for (let i = 0; i < this.spireGears.length; i++) {
      this.spireGears[i].rotation.z += (i % 2 === 0 ? 1 : -1) * dt * 1.1;
    }
    if (this.spireTurbine) {
      this.spireTurbine.rotation.y += dt * (1.4 * windStrength);
    }
    if (this.spirePendulum) {
      this.spirePendulum.rotation.z = Math.sin(elapsed * 2.2) * 0.42;
    }
    if (this.spireCrown) {
      this.spireCrown.rotation.y += dt * 1.25;
      this.spireCrown.position.y = 16.8 + Math.sin(elapsed * 2.6) * 0.28;
    }

    // 4. Pit Core vortex + Fever glow
    this.pitCoreDisc.rotation.z -= dt * (0.72 + this.pitCorePulse * 1.5 + feverIntensity * 1.4);
    this.pitCorePulse = Math.max(0, this.pitCorePulse - dt * 2.4);
    const coreScale = 1 + this.pitCorePulse * 0.16 + feverIntensity * 0.08;
    this.pitCoreDisc.scale.set(coreScale, coreScale, 1);
    this.pitPointLight.intensity = 15 + this.pitCorePulse * 12 + feverIntensity * 14 + Math.sin(elapsed * 2.6) * 1.6;

    for (let i = 0; i < this.pitDepthRings.length; i++) {
      const m = this.pitDepthRings[i].material as THREE.MeshStandardMaterial;
      // Real-time Pit Depth Layer transition: deeper rings illuminate brighter as pit excavates!
      const layerLit = depthFraction >= (i + 1) * 0.25 ? 0.65 : 0;
      m.emissiveIntensity =
        0.72 + layerLit + feverIntensity * 1.1 + Math.sin(elapsed * 2.8 - i * 0.9) * 0.25 + this.pitCorePulse * 0.45;
    }

    // Wind-Lift rising neon rings + Curing Barrel ready pulse + Target Ring subtle spin
    for (const lift of this.windLifts) {
      if (!lift.active) continue;
      lift.ringMesh.position.y = 0.35 + ((elapsed * 1.4) % 1.4);
      (lift.ringMesh.material as THREE.MeshBasicMaterial).opacity = 1 - ((elapsed * 1.4) % 1.4) / 1.4;
    }
    if (this.curingBarrelHalo.visible) {
      this.curingBarrelHalo.position.y = 1.65 + Math.sin(elapsed * 4.5) * 0.16;
      const bs = 1 + Math.sin(elapsed * 5) * 0.1;
      this.curingBarrelHalo.scale.set(bs, bs, 1);
    }
    if (this.targetRingMesh.visible) {
      this.targetRingMesh.rotation.y += dt * 1.8;
    }

    // 5. Spinning Pit Deflector Blades
    for (const blade of this.pitBlades) {
      if (!blade.active) continue;
      blade.angle += blade.speed * dt;
      blade.group.rotation.y = blade.angle;
    }

    // 6. Brass Pegs flash + spring pop-in construction tween
    for (const peg of this.pegs) {
      if (!peg.active) continue;
      let basePop = 1;
      if (peg.popProgress > 0 && peg.popProgress < 1) {
        peg.popProgress = Math.min(1, peg.popProgress + dt * 2.8);
        basePop = easeOutBack(peg.popProgress);
      }
      if (peg.flashTimer > 0) {
        peg.flashTimer = Math.max(0, peg.flashTimer - dt);
        const f = peg.flashTimer / 0.3;
        const sc = basePop * (1 + f * 0.38);
        peg.mesh.scale.set(sc, sc, sc);
        peg.haloMesh.scale.set(1 + f * 0.75, 1 + f * 0.75, 1);
        (peg.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.28 + f * 2.5;
      } else {
        peg.mesh.scale.setScalar(basePop);
        peg.haloMesh.scale.setScalar(basePop);
        (peg.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.28;
      }
    }

    // 7. Conveyor belts + spring pop-in
    for (const ch of this.chutes) {
      if (!ch.active) continue;
      ch.beltMaterial.map!.offset.y += dt * 2.8;
      if (ch.popProgress > 0 && ch.popProgress < 1) {
        ch.popProgress = Math.min(1, ch.popProgress + dt * 2.4);
        ch.group.scale.setScalar(easeOutBack(ch.popProgress));
      }
    }

    // 8. Windmills + spring pop-in
    for (const wm of this.windmills) {
      if (!wm.active) continue;
      wm.blades.rotation.z -= dt * 2.1;
      wm.thumperArm.rotation.x = Math.sin(elapsed * 4.5 + wm.angle) * 0.25;
      if (wm.popProgress > 0 && wm.popProgress < 1) {
        wm.popProgress = Math.min(1, wm.popProgress + dt * 2.3);
        wm.group.scale.setScalar(easeOutBack(wm.popProgress));
      }
    }

    // 9. Collector Railcarts cruising with subtle track bounce & suspension rock!
    for (const cart of this.railcarts) {
      if (!cart.active) continue;
      cart.angle += dt * 0.55 * railcartSpeedMult;
      const cx = Math.cos(cart.angle) * cart.orbitRadius;
      const cz = Math.sin(cart.angle) * cart.orbitRadius;
      const cy = getTerrainHeight(cx, cz) + 0.18 + Math.abs(Math.sin(elapsed * 12 + cart.angle)) * 0.04;
      cart.position.set(cx, cy, cz);
      cart.group.position.copy(cart.position);
      cart.group.rotation.y = -cart.angle;
      cart.group.rotation.z = Math.sin(elapsed * 9 + cart.angle) * 0.045;
      if (cart.popProgress > 0 && cart.popProgress < 1) {
        cart.popProgress = Math.min(1, cart.popProgress + dt * 2.5);
        cart.group.scale.setScalar(easeOutBack(cart.popProgress));
      }
    }

    // 10. Traveling organic wind wave + elastic squash-bounce on bush shake!
    const tierCounts = [0, 0, 0, 0, 0, 0];

    for (const bush of this.bushes) {
      if (bush.ring >= unlockedRings) continue;

      let wobbleX = 0;
      let wobbleZ = 0;
      if (bush.shakeTimer > 0) {
        bush.shakeTimer = Math.max(0, bush.shakeTimer - dt);
        const decay = Math.min(1, bush.shakeTimer * 2.6);
        wobbleX = Math.sin(elapsed * 44 + bush.id) * 0.13 * bush.shakeIntensity * decay;
        wobbleZ = Math.cos(elapsed * 39 + bush.id) * 0.13 * bush.shakeIntensity * decay;
        bush.canopyMesh.rotation.set(wobbleX, 0, wobbleZ);
        // Elastic foliage squash-and-rebound on harvest shake!
        const bounce = 1 + Math.sin(bush.shakeTimer * 26) * 0.1 * decay;
        bush.canopyMesh.scale.set(bounce, 2 - bounce, bounce);
      } else {
        // Synchronized traveling wind wave across hillside terraces
        const wavePhase = elapsed * (1.55 * windStrength) + bush.position.x * 0.11 + bush.position.z * 0.09;
        const swayAmp = 0.026 * windStrength;
        bush.canopyMesh.rotation.set(Math.sin(wavePhase) * swayAmp, 0, Math.cos(wavePhase * 0.85) * swayAmp);
        bush.canopyMesh.scale.set(1, 1, 1);
      }

      for (const slot of bush.slots) {
        if (slot.growth < 1) {
          const prev = slot.growth;
          slot.growth = Math.min(1, slot.growth + dt * regrowthRate);
          if (prev <= 0.001) {
            slot.tier = this.rollBerryTier(bush.ring, maxBerryTier, mutationChance);
          }
        }

        if (slot.growth > 0.08) {
          const t = Math.min(5, Math.max(0, slot.tier));
          const im = this.bushBerryMeshes[t];
          const idx = tierCounts[t]++;
          const g = Math.min(1, slot.growth);
          const elastic = g > 0.85 ? 1 + Math.sin(((g - 0.85) / 0.15) * Math.PI) * 0.14 : g / 0.85;
          const visualScale = elastic * (0.96 + Math.sin(elapsed * 3.2 + bush.id) * 0.04);
          this.tempPos.set(
            slot.worldPos.x + wobbleX * 0.85,
            slot.worldPos.y,
            slot.worldPos.z + wobbleZ * 0.85
          );
          this.tempScale.setScalar(visualScale);
          this.tempMatrix.compose(this.tempPos, this.tempQuat, this.tempScale);
          im.setMatrixAt(idx, this.tempMatrix);
        }
      }
    }

    for (let t = 0; t < this.bushBerryMeshes.length; t++) {
      const im = this.bushBerryMeshes[t];
      im.count = tierCounts[t];
      im.instanceMatrix.needsUpdate = true;
    }
  }

  public rollBerryTier(ring: number, maxUnlockedTier: number, mutationChance: number): number {
    const ringBonus = Math.min(maxUnlockedTier, ring + 1);
    let tier = Math.min(maxUnlockedTier, Math.floor(Math.random() * (ringBonus + 0.85)));
    if (Math.random() < mutationChance && tier < maxUnlockedTier) {
      tier = Math.min(maxUnlockedTier, tier + 1);
    }
    return Math.max(0, Math.min(5, tier));
  }

  public refreshSomeBushesForNewTier(maxUnlockedTier: number): void {
    for (const b of this.bushes) {
      for (let i = 0; i < b.slots.length; i++) {
        if (i % 2 === 0 && b.slots[i].growth > 0.5) {
          b.slots[i].tier = Math.min(5, maxUnlockedTier);
        }
      }
    }
  }
}
