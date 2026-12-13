import * as THREE from 'three';
import { ProceduralTextureSet } from './ProceduralTextures';
import { ToolSkinId } from './GameState';

/**
 * Upgraded First-Person Mechanical Tool ViewModel with PBR textures & crisp ergonomic pose.
 * Strictly inanimate timber, brass, copper, and steel machinery evolving across 4 tiers:
 *   0: Harvest Scoop
 *   1: Air Blower
 *   2: Vortex Vacuum
 *   3: Seismic Harvester
 */
export class ToolViewModel {
  public readonly root = new THREE.Group();
  private readonly tierGroups: THREE.Group[] = [];
  private activeTier = -1;

  // Animated mechanical subparts
  private blowerFan!: THREE.Group;
  private blowerCone!: THREE.Mesh;
  private gaugeNeedle!: THREE.Mesh;
  private vortexRing!: THREE.Group;
  private seismicCore!: THREE.Mesh;

  // Skin-customizable PBR materials
  private woodMat!: THREE.MeshStandardMaterial;
  private brassMat!: THREE.MeshStandardMaterial;
  private copperMat!: THREE.MeshStandardMaterial;
  private darkSteelMat!: THREE.MeshStandardMaterial;
  private glowMat!: THREE.MeshStandardMaterial;

  private recoil = 0;
  private skillAnim = 0;
  private bobPhase = 0;
  private swayX = 0;
  private swayY = 0;
  private lastYaw = 0;
  private lastPitch = 0;

  constructor(textures: ProceduralTextureSet) {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xb07542,
      map: textures.woodGrain,
      bumpMap: textures.woodBump,
      bumpScale: 0.03,
      roughness: 0.62,
      metalness: 0.06,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x5c361e,
      roughness: 0.82,
      metalness: 0.05,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xf2c65a,
      map: textures.brassMetal,
      roughness: 0.2,
      metalness: 0.88,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97d4a,
      roughness: 0.24,
      metalness: 0.82,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.36,
      metalness: 0.74,
    });
    const dialMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      roughness: 0.3,
      metalness: 0.1,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xffe48c,
      emissive: 0xffa824,
      emissiveIntensity: 1.5,
      roughness: 0.18,
    });

    this.woodMat = woodMat;
    this.brassMat = brassMat;
    this.copperMat = copperMat;
    this.darkSteelMat = darkSteelMat;
    this.glowMat = glowMat;

    // Clean, level, balanced first-person lower-right pose (zero awkward roll tilt!)
    this.root.position.set(0.46, -0.38, -0.82);
    this.root.rotation.set(0.04, -0.1, 0);

    // --- TIER 0: ROBLOX BLOCKY HARVEST SCOOP (Chunky timber shaft + brass collar + blocky tines) ---
    const t0 = new THREE.Group();
    const handle0 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.72), woodMat);
    handle0.position.set(0, 0, 0.08);
    t0.add(handle0);

    const gripWrap = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.078, 0.24), leatherMat);
    gripWrap.position.set(0, 0, 0.22);
    t0.add(gripWrap);

    const collar0 = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.1), brassMat);
    collar0.position.set(0, 0, -0.26);
    t0.add(collar0);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.068), brassMat);
    crossBar.position.set(0, -0.008, -0.33);
    t0.add(crossBar);

    for (let i = -2; i <= 2; i++) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.26), brassMat);
      prong.rotation.x = 0.22;
      prong.position.set(i * 0.07, 0.022, -0.45);
      t0.add(prong);

      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.032), copperMat);
      tip.position.set(i * 0.07, 0.052, -0.57);
      t0.add(tip);
    }
    this.tierGroups.push(t0);
    this.root.add(t0);

    // --- TIER 1: AIR BLOWER (Brass turbine barrel + pressure gauge + spinning fan + air cone) ---
    const t1 = new THREE.Group();
    const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.62, 18), brassMat);
    barrel1.rotation.x = Math.PI / 2;
    barrel1.position.set(0, 0, -0.06);
    t1.add(barrel1);

    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 22), copperMat);
    band1.position.set(0, 0, -0.18);
    t1.add(band1);

    const grip1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.14), woodMat);
    grip1.position.set(0, -0.14, 0.12);
    grip1.rotation.x = 0.2;
    t1.add(grip1);

    // Mechanical Pressure Gauge Dial on top-left of barrel
    const dialHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.03, 16), brassMat);
    dialHousing.rotation.x = Math.PI / 2 - 0.3;
    dialHousing.position.set(-0.07, 0.095, -0.08);
    t1.add(dialHousing);

    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), dialMat);
    dialFace.position.set(-0.07, 0.098, -0.062);
    dialFace.rotation.x = -0.3;
    t1.add(dialFace);

    this.gaugeNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.004), darkSteelMat);
    this.gaugeNeedle.position.set(-0.07, 0.1, -0.06);
    this.gaugeNeedle.rotation.x = -0.3;
    t1.add(this.gaugeNeedle);

    const nozzle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.092, 0.16, 18, 1, true), copperMat);
    nozzle1.rotation.x = Math.PI / 2;
    nozzle1.position.set(0, 0, -0.43);
    t1.add(nozzle1);

    this.blowerFan = new THREE.Group();
    this.blowerFan.position.set(0, 0, -0.39);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.015), darkSteelMat);
      blade.rotation.z = (b * Math.PI) / 4;
      this.blowerFan.add(blade);
    }
    t1.add(this.blowerFan);

    this.blowerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.75, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xe6f8ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.blowerCone.rotation.x = -Math.PI / 2;
    this.blowerCone.position.set(0, 0, -0.82);
    t1.add(this.blowerCone);

    this.tierGroups.push(t1);
    this.root.add(t1);

    // --- TIER 2: VORTEX VACUUM (Twin copper induction coils + glowing spinning brass impeller) ---
    const t2 = new THREE.Group();
    const core2 = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.128, 0.7, 18), darkSteelMat);
    core2.rotation.x = Math.PI / 2;
    core2.position.set(0, 0, -0.08);
    t2.add(core2);

    for (let c = 0; c < 3; c++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.022, 10, 24), copperMat);
      coil.position.set(0, 0, -0.12 - c * 0.12);
      t2.add(coil);
    }

    const flare2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.11, 0.2, 18, 1, true), brassMat);
    flare2.rotation.x = Math.PI / 2;
    flare2.position.set(0, 0, -0.5);
    t2.add(flare2);

    this.vortexRing = new THREE.Group();
    this.vortexRing.position.set(0, 0, -0.56);
    const vTorus = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.017, 10, 24), glowMat);
    this.vortexRing.add(vTorus);
    for (let f = 0; f < 3; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.025), brassMat);
      const a = (f / 3) * Math.PI * 2;
      fin.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0);
      fin.rotation.z = a;
      this.vortexRing.add(fin);
    }
    t2.add(this.vortexRing);

    this.tierGroups.push(t2);
    this.root.add(t2);

    // --- TIER 3: SEISMIC HARVESTER (Heavy dual-piston brass resonant thumper cannon) ---
    const t3 = new THREE.Group();
    const chassis3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.21, 0.66), darkSteelMat);
    chassis3.position.set(0, 0, -0.1);
    t3.add(chassis3);

    const plateL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 14), brassMat);
    plateL.rotation.x = Math.PI / 2;
    plateL.position.set(-0.13, 0.02, -0.2);
    t3.add(plateL);

    const plateR = plateL.clone();
    plateR.position.x = 0.13;
    t3.add(plateR);

    const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 24), brassMat);
    emitterRing.position.set(0, 0, -0.5);
    t3.add(emitterRing);

    this.seismicCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), glowMat);
    this.seismicCore.position.set(0, 0, -0.5);
    t3.add(this.seismicCore);

    this.tierGroups.push(t3);
    this.root.add(t3);

    this.setTier(0);
  }

  public setTier(tierIndex: number): void {
    const clamped = Math.max(0, Math.min(this.tierGroups.length - 1, tierIndex));
    if (clamped === this.activeTier) return;
    this.activeTier = clamped;
    this.tierGroups.forEach((g, idx) => {
      g.visible = idx === clamped;
    });
  }

  public setSkin(skin: ToolSkinId): void {
    switch (skin) {
      case 'gilded':
        this.woodMat.color.setHex(0x8a5216);
        this.brassMat.color.setHex(0xffe156);
        this.copperMat.color.setHex(0xf59e0b);
        this.darkSteelMat.color.setHex(0xc49428);
        this.glowMat.color.setHex(0xfff6b3);
        this.glowMat.emissive.setHex(0xffc400);
        break;
      case 'frost':
        this.woodMat.color.setHex(0x5b7f9c);
        this.brassMat.color.setHex(0x9ceaff);
        this.copperMat.color.setHex(0x38bdf8);
        this.darkSteelMat.color.setHex(0x28435b);
        this.glowMat.color.setHex(0xd8faff);
        this.glowMat.emissive.setHex(0x0ea5e9);
        break;
      case 'amethyst':
        this.woodMat.color.setHex(0x5b3472);
        this.brassMat.color.setHex(0xd896ff);
        this.copperMat.color.setHex(0xa855f7);
        this.darkSteelMat.color.setHex(0x2e1f47);
        this.glowMat.color.setHex(0xf5d0fe);
        this.glowMat.emissive.setHex(0xc026d3);
        break;
      case 'obsidian':
        this.woodMat.color.setHex(0x27202b);
        this.brassMat.color.setHex(0xff7a2f);
        this.copperMat.color.setHex(0xe11d48);
        this.darkSteelMat.color.setHex(0x16121b);
        this.glowMat.color.setHex(0xffcc5c);
        this.glowMat.emissive.setHex(0xff5500);
        break;
      case 'classic':
      default:
        this.woodMat.color.setHex(0xb07542);
        this.brassMat.color.setHex(0xf2c65a);
        this.copperMat.color.setHex(0xd97d4a);
        this.darkSteelMat.color.setHex(0x3b424c);
        this.glowMat.color.setHex(0xffe48c);
        this.glowMat.emissive.setHex(0xffa824);
        break;
    }
  }

  public triggerKick(strength = 1.0): void {
    this.recoil = Math.min(1.15, this.recoil + 0.42 * strength);
  }

  public triggerSkillSlam(): void {
    this.skillAnim = 1.0;
  }

  public update(
    dt: number,
    isFiring: boolean,
    moveSpeed: number,
    elapsed: number,
    camYaw = 0,
    camPitch = 0,
    verticalVel = 0
  ): void {
    if (moveSpeed > 0.2) {
      this.bobPhase += dt * (7.2 + moveSpeed * 0.4);
    } else {
      this.bobPhase += dt * 1.4;
    }

    this.recoil = Math.max(0, this.recoil - dt * 5.0);
    this.skillAnim = Math.max(0, this.skillAnim - dt * 2.8);

    // Smooth camera-turn inertia lag sway + jump/fall vertical inertia!
    const dYaw = Math.max(-0.25, Math.min(0.25, camYaw - this.lastYaw));
    const dPitch = Math.max(-0.25, Math.min(0.25, camPitch - this.lastPitch));
    this.lastYaw = camYaw;
    this.lastPitch = camPitch;

    const damp = 1 - Math.exp(-12 * dt);
    this.swayX += (-dYaw * 0.22 - this.swayX) * damp;
    this.swayY += (-dPitch * 0.16 - Math.max(-0.04, Math.min(0.04, verticalVel * 0.004)) - this.swayY) * damp;

    const bobAmp = moveSpeed > 0.2 ? 0.018 : 0.004;
    const bobX = Math.cos(this.bobPhase) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * bobAmp * 1.1;

    const fireShake = isFiring ? Math.sin(elapsed * 42) * 0.008 : 0;
    const scoopSwing = this.activeTier === 0 && isFiring ? Math.sin(elapsed * 16) * 0.2 : 0;
    const slamCurve = Math.sin(this.skillAnim * Math.PI);

    this.root.position.set(
      0.46 + bobX + fireShake + this.swayX,
      -0.38 - bobY + this.recoil * 0.025 + this.swayY - slamCurve * 0.12,
      -0.82 + this.recoil * 0.1 - slamCurve * 0.18
    );
    this.root.rotation.set(
      0.04 + this.recoil * 0.14 - scoopSwing - slamCurve * 0.55,
      -0.1 - scoopSwing * 0.25 + this.swayX * 1.4,
      0
    );

    if (this.activeTier === 1) {
      this.blowerFan.rotation.z += dt * (isFiring ? 30 : 4);
      const targetNeedle = isFiring ? -0.95 + Math.sin(elapsed * 30) * 0.15 : 0.75;
      this.gaugeNeedle.rotation.z += (targetNeedle - this.gaugeNeedle.rotation.z) * Math.min(1, 14 * dt);
      const cMat = this.blowerCone.material as THREE.MeshBasicMaterial;
      cMat.opacity = isFiring ? 0.22 + Math.sin(elapsed * 32) * 0.06 : 0;
      const sc = isFiring ? 0.95 + Math.sin(elapsed * 26) * 0.08 : 0.6;
      this.blowerCone.scale.set(sc, 1, sc);
    } else if (this.activeTier === 2) {
      this.vortexRing.rotation.z -= dt * (isFiring ? 20 : 3.2);
    } else if (this.activeTier === 3) {
      this.seismicCore.rotation.y += dt * (isFiring ? 10 : 2.2);
      this.seismicCore.rotation.x += dt * (isFiring ? 7 : 1.4);
      const pulse = isFiring ? 1.22 + Math.sin(elapsed * 28) * 0.18 : 1.0;
      this.seismicCore.scale.setScalar(pulse);
    }
  }
}
