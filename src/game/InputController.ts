/**
 * Upgraded Effortless Controls (Desktop & Mobile/Tablet)
 * - Desktop:
 *   - Immediately aims just by moving the mouse (no need to hold mouse button!).
 *   - Automatically engages crisp 1:1 Pointer Lock on PLAY / canvas click, AND even
 *     before/without Pointer Lock, hovering & moving the mouse over the canvas smoothly
 *     turns the camera (with smooth edge turn + direct delta response).
 *   - Left-Click (or Hold), Right-Click, Space, or E triggers Harvest/Blast.
 *   - WASD / Arrows to walk + Shift to sprint.
 * - Mobile / Tablet:
 *   - Left virtual thumbstick + right-side drag-to-look + large Harvest button.
 */
export class InputController {
  public moveForward = 0; // -1..1
  public moveRight = 0; // -1..1
  public isSprinting = false;
  public jumpRequested = false;
  public skillRequested = false;
  public yaw = 0;
  public pitch = -0.18;
  public isHarvesting = false;
  public isPointerLocked = false;
  public sensitivity = 1.0;

  private targetYaw = 0;
  private targetPitch = -0.18;

  private readonly canvas: HTMLCanvasElement;
  private readonly keys = new Set<string>();
  private enabled = false;

  // Desktop mouse state
  private mouseDown = false;
  private hasHoverRef = false;
  private lastHoverX = 0;
  private lastHoverY = 0;
  private hoverNormX = 0; // -1..1 for gentle edge panning if unlocked

  // Mobile virtual joystick & look touch tracking
  private joyTouchId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyX = 0;
  private joyY = 0;
  private lookTouchId: number | null = null;
  private lastTouchLookX = 0;
  private lastTouchLookY = 0;
  private mobileHarvestHeld = false;

  private readonly joyZone: HTMLElement;
  private readonly joyKnob: HTMLElement;
  private readonly mobileHarvestBtn: HTMLElement;

  private readonly onFirstInteract: () => void;
  private readonly onShortcut: (key: string) => void;
  private readonly onPointerLockChange: (locked: boolean) => void;

  constructor(
    canvas: HTMLCanvasElement,
    joyZone: HTMLElement,
    joyKnob: HTMLElement,
    mobileHarvestBtn: HTMLElement,
    onFirstInteract: () => void,
    onShortcut: (key: string) => void,
    onPointerLockChange: (locked: boolean) => void
  ) {
    this.canvas = canvas;
    this.joyZone = joyZone;
    this.joyKnob = joyKnob;
    this.mobileHarvestBtn = mobileHarvestBtn;
    this.onFirstInteract = onFirstInteract;
    this.onShortcut = onShortcut;
    this.onPointerLockChange = onPointerLockChange;

    this.bindEvents();
  }

  public setOrientation(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.targetYaw = yaw;
    this.targetPitch = pitch;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.hasHoverRef = false;
    this.hoverNormX = 0;
    if (!enabled) {
      this.keys.clear();
      this.mouseDown = false;
      this.mobileHarvestHeld = false;
      this.isHarvesting = false;
      this.isSprinting = false;
      this.joyTouchId = null;
      this.lookTouchId = null;
      this.joyX = 0;
      this.joyY = 0;
      this.joyKnob.style.transform = 'translate(0px, 0px)';
      this.mobileHarvestBtn.classList.remove('pressed');
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock?.();
      }
    }
  }

  public requestPointerLock(): void {
    if (!this.enabled) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    try {
      const res = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Fallback hover-aim handles non-locked mode smoothly
    }
  }

  public togglePointerLock(): void {
    if (!this.enabled) return;
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    } else {
      this.requestPointerLock();
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (
        code === 'KeyU' ||
        code === 'KeyQ' ||
        code === 'KeyM' ||
        code === 'KeyL' ||
        code === 'KeyH' ||
        code === 'KeyJ' ||
        code === 'KeyB' ||
        code === 'KeyC' ||
        code === 'Tab' ||
        code === 'Escape'
      ) {
        if (code === 'Tab') e.preventDefault();
        this.onShortcut(code);
        return;
      }

      if (!this.enabled) return;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (code === 'Space') {
        this.jumpRequested = true;
      }
      if (code === 'KeyR') {
        this.skillRequested = true;
      }
      this.keys.add(code);
      this.onFirstInteract();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.mobileHarvestHeld = false;
      this.hasHoverRef = false;
      this.hoverNormX = 0;
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.canvas;
      this.hasHoverRef = false;
      this.hoverNormX = 0;
      this.onPointerLockChange(this.isPointerLocked);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Left-click harvests & locks pointer; Right-click triggers Active Tool Skill!
    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      this.onFirstInteract();
      if (e.button === 0) {
        this.mouseDown = true;
      } else if (e.button === 2) {
        this.skillRequested = true;
      }
      if (!this.isPointerLocked) {
        this.requestPointerLock();
      }
    });

    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });

    // Direct mouse-look WITHOUT needing to hold any mouse button!
    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      const sens = 0.0024 * this.sensitivity;

      if (this.isPointerLocked) {
        // Clamp huge browser spikes on pointer lock transition
        const mx = Math.max(-140, Math.min(140, e.movementX));
        const my = Math.max(-140, Math.min(140, e.movementY));
        this.targetYaw -= mx * sens;
        this.targetPitch = Math.max(-1.25, Math.min(0.78, this.targetPitch - my * sens));
      } else if (e.target === this.canvas) {
        // Free hover-look directly on canvas without holding mouse button!
        const rect = this.canvas.getBoundingClientRect();
        this.hoverNormX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;

        if (!this.hasHoverRef) {
          this.hasHoverRef = true;
          this.lastHoverX = e.clientX;
          this.lastHoverY = e.clientY;
          return;
        }
        const dx = Math.max(-90, Math.min(90, e.clientX - this.lastHoverX));
        const dy = Math.max(-90, Math.min(90, e.clientY - this.lastHoverY));
        this.lastHoverX = e.clientX;
        this.lastHoverY = e.clientY;

        this.targetYaw -= dx * sens * 1.45;
        this.targetPitch = Math.max(-1.25, Math.min(0.78, this.targetPitch - dy * sens * 1.3));
      } else {
        this.hasHoverRef = false;
        this.hoverNormX = 0;
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hasHoverRef = false;
      this.hoverNormX = 0;
    });

    // Mobile Virtual Joystick
    const maxJoyDist = 42;
    this.joyZone.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        this.onFirstInteract();
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        const rect = this.joyZone.getBoundingClientRect();
        this.joyOriginX = rect.left + rect.width * 0.5;
        this.joyOriginY = rect.top + rect.height * 0.5;
        this.updateJoy(t.clientX, t.clientY, maxJoyDist);
      },
      { passive: false }
    );

    this.joyZone.addEventListener(
      'touchmove',
      (e) => {
        if (!this.enabled || this.joyTouchId === null) return;
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joyTouchId) {
            this.updateJoy(t.clientX, t.clientY, maxJoyDist);
          }
        }
      },
      { passive: false }
    );

    const endJoy = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          this.joyTouchId = null;
          this.joyX = 0;
          this.joyY = 0;
          this.joyKnob.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    this.joyZone.addEventListener('touchend', endJoy);
    this.joyZone.addEventListener('touchcancel', endJoy);

    // Mobile Harvest Button
    this.mobileHarvestBtn.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        this.onFirstInteract();
        this.mobileHarvestHeld = true;
        this.mobileHarvestBtn.classList.add('pressed');
      },
      { passive: false }
    );
    const endHarvest = (e: TouchEvent) => {
      e.preventDefault();
      this.mobileHarvestHeld = false;
      this.mobileHarvestBtn.classList.remove('pressed');
    };
    this.mobileHarvestBtn.addEventListener('touchend', endHarvest, { passive: false });
    this.mobileHarvestBtn.addEventListener('touchcancel', endHarvest, { passive: false });

    // Mobile Right-Side / Canvas Drag-to-Look
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        this.onFirstInteract();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (this.lookTouchId === null && t.identifier !== this.joyTouchId) {
            this.lookTouchId = t.identifier;
            this.lastTouchLookX = t.clientX;
            this.lastTouchLookY = t.clientY;
          }
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (!this.enabled || this.lookTouchId === null) return;
        const sens = 0.0046 * this.sensitivity;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lastTouchLookX;
            const dy = t.clientY - this.lastTouchLookY;
            this.lastTouchLookX = t.clientX;
            this.lastTouchLookY = t.clientY;
            this.targetYaw -= dx * sens;
            this.targetPitch = Math.max(-1.25, Math.min(0.78, this.targetPitch - dy * sens));
          }
        }
      },
      { passive: true }
    );

    const endLook = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    this.canvas.addEventListener('touchend', endLook);
    this.canvas.addEventListener('touchcancel', endLook);
  }

  private updateJoy(x: number, y: number, maxDist: number): void {
    const dx = x - this.joyOriginX;
    const dy = y - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxDist);
    const ang = Math.atan2(dy, dx);
    const ox = Math.cos(ang) * clamped;
    const oy = Math.sin(ang) * clamped;
    this.joyKnob.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
    this.joyX = ox / maxDist;
    this.joyY = oy / maxDist;
  }

  public poll(dt: number): void {
    if (!this.enabled) {
      this.moveForward = 0;
      this.moveRight = 0;
      this.isHarvesting = false;
      this.isSprinting = false;
      return;
    }

    // Gentle edge-panning when unlocked and cursor sits near far left/right of viewport
    if (!this.isPointerLocked && this.hasHoverRef && Math.abs(this.hoverNormX) > 0.78) {
      const edge = (Math.abs(this.hoverNormX) - 0.78) / 0.22;
      this.targetYaw -= Math.sign(this.hoverNormX) * edge * edge * 1.85 * this.sensitivity * dt;
    }

    // Silky-smooth low-latency exponential smoothing on look angles
    const lookSmooth = 1 - Math.exp(-28 * dt);
    this.yaw += (this.targetYaw - this.yaw) * lookSmooth;
    this.pitch += (this.targetPitch - this.pitch) * lookSmooth;

    let fwd = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    fwd -= this.joyY;
    right += this.joyX;

    const len = Math.hypot(fwd, right);
    if (len > 1) {
      fwd /= len;
      right /= len;
    }

    this.moveForward = fwd;
    this.moveRight = right;
    this.isSprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.isHarvesting =
      this.mouseDown ||
      this.mobileHarvestHeld ||
      this.keys.has('KeyE') ||
      this.keys.has('KeyF');
  }
}
