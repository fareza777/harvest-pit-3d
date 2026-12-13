import * as THREE from 'three';
import { POPUP_PEG_SVG, POPUP_SPARKLE_SVG } from '../ui/Icons';

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  color: THREE.Color;
  gravity: number;
}

interface ShockRing {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  life: number;
  maxScale: number;
}

interface FloatingPopup {
  active: boolean;
  el: HTMLDivElement;
  worldPos: THREE.Vector3;
  driftX: number;
  driftZ: number;
  arcHeight: number;
  age: number;
  life: number;
  baseScale: number;
}

const MAX_PARTICLES = 280;
const MAX_RINGS = 12;
const MAX_POPUPS = 38;

function easeOutBack(t: number): number {
  const c1 = 1.85;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export class VFXSystem {
  private readonly scene: THREE.Scene;
  private readonly particles: Particle[] = [];
  private readonly particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;

  private readonly rings: ShockRing[] = [];
  private ringCursor = 0;

  private readonly popups: FloatingPopup[] = [];
  private popupCursor = 0;
  private readonly floatingLayer: HTMLElement;

  private readonly tempMatrix = new THREE.Matrix4();
  private readonly tempQuat = new THREE.Quaternion();
  private readonly tempScale = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();

  constructor(scene: THREE.Scene, floatingLayer: HTMLElement) {
    this.scene = scene;
    this.floatingLayer = floatingLayer;

    // 1. Pooled 3D Instanced Particles (leaves, golden sparks, berry pop bursts)
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.5,
        size: 1,
        color: new THREE.Color(0xffffff),
        gravity: 9.8,
      });
    }

    // 2. Expanding Air / Seismic Shockwave Rings
    const ringGeo = new THREE.RingGeometry(0.65, 0.92, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_RINGS; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffe4a0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, rMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ active: false, mesh, age: 0, life: 0.45, maxScale: 6 });
    }

    // 3. Pooled DOM Floating Value Popups with elastic spring tweens
    for (let i = 0; i < MAX_POPUPS; i++) {
      const el = document.createElement('div');
      el.className = 'float-pop hidden';
      this.floatingLayer.appendChild(el);
      this.popups.push({
        active: false,
        el,
        worldPos: new THREE.Vector3(),
        driftX: 0,
        driftZ: 0,
        arcHeight: 2.2,
        age: 0,
        life: 1.05,
        baseScale: 1,
      });
    }
  }

  public spawnBurst(
    origin: THREE.Vector3,
    count: number,
    colorHex: number,
    speed = 4.2,
    size = 1.0,
    gravity = 9.0
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      p.active = true;
      p.pos.copy(origin);
      const a = Math.random() * Math.PI * 2;
      const elev = 0.25 + Math.random() * 0.9;
      const sp = speed * (0.45 + Math.random() * 0.75);
      p.vel.set(Math.cos(a) * sp, elev * sp, Math.sin(a) * sp);
      p.age = 0;
      p.life = 0.34 + Math.random() * 0.36;
      p.size = size * (0.65 + Math.random() * 0.7);
      p.color.setHex(colorHex);
      p.gravity = gravity;
    }
  }

  public spawnShockwave(origin: THREE.Vector3, maxScale: number, colorHex = 0xffe094): void {
    const r = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % MAX_RINGS;

    r.active = true;
    r.age = 0;
    r.life = 0.46;
    r.maxScale = maxScale;
    r.mesh.visible = true;
    r.mesh.position.set(origin.x, origin.y + 0.35, origin.z);
    r.mesh.scale.setScalar(0.5);
    const mat = r.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.78;
  }

  public spawnPopup(
    worldPos: THREE.Vector3,
    text: string,
    variant: 'cash' | 'peg' | 'jackpot' | 'crystal' = 'cash'
  ): void {
    const pop = this.popups[this.popupCursor];
    this.popupCursor = (this.popupCursor + 1) % MAX_POPUPS;

    pop.active = true;
    pop.age = 0;
    pop.life = variant === 'peg' ? 0.78 : variant === 'cash' ? 1.0 : 1.25;
    pop.worldPos.copy(worldPos);
    pop.worldPos.x += (Math.random() - 0.5) * 0.65;
    pop.worldPos.z += (Math.random() - 0.5) * 0.65;
    pop.driftX = (Math.random() - 0.5) * 1.45;
    pop.driftZ = (Math.random() - 0.5) * 1.45;
    pop.arcHeight = variant === 'jackpot' || variant === 'crystal' ? 3.2 : 2.3;
    pop.baseScale = variant === 'jackpot' || variant === 'crystal' ? 1.15 : 1.0;

    const iconHtml =
      variant === 'peg'
        ? `<span class="pop-icon">${POPUP_PEG_SVG}</span>`
        : variant === 'jackpot' || variant === 'crystal'
          ? `<span class="pop-icon">${POPUP_SPARKLE_SVG}</span>`
          : '';

    pop.el.innerHTML = `${iconHtml}<span>${text}</span>`;
    pop.el.className = `float-pop ${variant === 'cash' ? '' : variant}`;
  }

  public update(dt: number, camera: THREE.Camera, width: number, height: number): void {
    // 1. Particles
    let visibleCount = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = 1 - p.age / p.life;
      this.tempScale.setScalar(p.size * t);
      this.tempMatrix.compose(p.pos, this.tempQuat, this.tempScale);
      this.particleMesh.setMatrixAt(visibleCount, this.tempMatrix);
      this.particleMesh.setColorAt(visibleCount, p.color);
      visibleCount++;
    }
    this.particleMesh.count = visibleCount;
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }

    // 2. Shockwave rings
    for (const r of this.rings) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      const eased = easeOutCubic(t);
      r.mesh.scale.setScalar(0.5 + eased * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7;
    }

    // 3. Projected 2D floating numbers with juicy spring pop-in + parabolic arc + ease-out fade
    for (const pop of this.popups) {
      if (!pop.active) continue;
      pop.age += dt;
      if (pop.age >= pop.life) {
        pop.active = false;
        pop.el.classList.add('hidden');
        continue;
      }

      const normT = pop.age / pop.life;
      const riseEase = easeOutCubic(normT);
      const worldX = pop.worldPos.x + pop.driftX * riseEase;
      const worldY = pop.worldPos.y + pop.arcHeight * riseEase;
      const worldZ = pop.worldPos.z + pop.driftZ * riseEase;

      this.projVec.set(worldX, worldY, worldZ).project(camera);
      if (this.projVec.z > 1) {
        pop.el.classList.add('hidden');
        continue;
      }

      const sx = (this.projVec.x * 0.5 + 0.5) * width;
      const sy = (-this.projVec.y * 0.5 + 0.5) * height;

      // Multi-stage spring scale tween: elastic pop-in -> hold -> gentle shrink fade
      let scale: number;
      if (normT < 0.24) {
        scale = 0.25 + 0.85 * easeOutBack(normT / 0.24);
      } else if (normT < 0.72) {
        scale = 1.1 - ((normT - 0.24) / 0.48) * 0.08;
      } else {
        scale = 1.02 - ((normT - 0.72) / 0.28) * 0.24;
      }
      scale *= pop.baseScale;

      const alpha =
        normT < 0.1 ? normT / 0.1 : normT > 0.68 ? Math.max(0, 1 - easeOutCubic((normT - 0.68) / 0.32)) : 1;

      // Slight jaunty horizontal wobble during early spring pop
      const tiltDeg = normT < 0.28 ? Math.sin(normT * Math.PI * 3.5) * 4.5 : 0;

      pop.el.classList.remove('hidden');
      pop.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(1)}deg)`;
      pop.el.style.opacity = alpha.toFixed(3);
    }
  }
}
