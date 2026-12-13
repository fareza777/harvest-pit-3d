/**
 * Procedural Web Audio ASMR Foley Engine for Harvest Pit 3D
 * STRICT COMPLIANCE: ZERO music, ZERO musical instruments, ZERO melodies.
 * 100% tactile nature & mechanical Foley (wooden pluks, bounce thuds,
 * leafy bush rustles, pressurized air-blower whoosh, brass peg clicks,
 * wooden windmill clicks, and calm outdoor wind ambient).
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  // Ambient wind nodes
  private windStarted = false;
  private windGain: GainNode | null = null;

  // Continuous tool airflow nodes
  private blowerGain: GainNode | null = null;
  private blowerFilter: BiquadFilterNode | null = null;

  private userMuted = false;
  private systemMuted = false; // Ad / Pause mute
  private volume = 0.8;

  // Rate limiters to prevent audio clipping during 100-berry avalanches
  private lastPlukTime = 0;
  private lastBounceTime = 0;
  private lastPegTime = 0;
  private lastDepositTime = 0;
  private lastRustleTime = 0;
  private lastMechTime = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getTargetGain();

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.createNoiseBuffers();
      this.startAmbientWind();
      this.initBlowerLoop();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncGain();
  }

  private createNoiseBuffers(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 2;

    // White noise buffer
    const white = this.ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = white;

    // Pink noise buffer (Paul Kellet's filter) for soft natural wind & foliage
    const pink = this.ctx.createBuffer(1, len, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuffer = pink;
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.pinkNoiseBuffer || !this.compressor || this.windStarted) return;
    this.windStarted = true;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.85;

    // Gentle breeze swell LFO (0.11 Hz)
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 155;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.085;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.compressor);

    src.start();
    lfo.start();
  }

  private initBlowerLoop(): void {
    if (!this.ctx || !this.pinkNoiseBuffer || !this.compressor) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    this.blowerFilter = this.ctx.createBiquadFilter();
    this.blowerFilter.type = 'bandpass';
    this.blowerFilter.frequency.value = 720;
    this.blowerFilter.Q.value = 1.4;

    this.blowerGain = this.ctx.createGain();
    this.blowerGain.gain.value = 0;

    src.connect(this.blowerFilter);
    this.blowerFilter.connect(this.blowerGain);
    this.blowerGain.connect(this.compressor);
    src.start();
  }

  private getTargetGain(): number {
    if (this.userMuted || this.systemMuted) return 0;
    return this.volume;
  }

  private syncGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.getTargetGain(), now, 0.025);
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.syncGain();
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncGain();
  }

  public isMuted(): boolean {
    return this.userMuted;
  }

  public setSystemMuted(muted: boolean): void {
    this.systemMuted = muted;
    if (muted) {
      this.setToolAirflow(0, 0);
    } else if (this.ctx && this.ctx.state === 'suspended') {
      // iOS Safari auto-recovery after rewarded/midgame ads or tab switch
      this.ctx.resume().catch(() => {});
    }
    this.syncGain();
  }

  /**
   * Smooth pressurized airflow / vortex whoosh while player holds tool trigger.
   */
  public setToolAirflow(intensity: number, toolTier: number): void {
    if (!this.ctx || !this.blowerGain || !this.blowerFilter) return;
    const now = this.ctx.currentTime;
    const clamped = this.userMuted || this.systemMuted ? 0 : Math.max(0, Math.min(1, intensity));
    const targetVol = toolTier === 0 ? clamped * 0.05 : clamped * (0.14 + toolTier * 0.035);
    const freq = toolTier === 0 ? 520 : toolTier === 1 ? 820 : toolTier === 2 ? 1150 : 420;
    this.blowerGain.gain.setTargetAtTime(targetVol, now, 0.045);
    this.blowerFilter.frequency.setTargetAtTime(freq, now, 0.06);
  }

  /**
   * Crisp hollow wooden/botanical *pluk* when berries pop off bushes or tumble.
   * Strictly percussive non-musical randomized pitch burst.
   */
  public playPluk(tierIndex = 0, intensity = 1): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPlukTime < 0.026) return;
    this.lastPlukTime = now;

    // Rapid downward pitch transient (bubble/wooden pop impulse, 38ms)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const baseFreq = 260 + Math.random() * 210 + tierIndex * 35;
    osc.frequency.setValueAtTime(baseFreq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.038);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = baseFreq * 1.3;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    const peak = Math.min(0.24, 0.13 * intensity);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.046);
  }

  /**
   * Soft tactile thud as berries bounce on grass, stone walls, or wood chutes.
   */
  public playBounce(speed: number, isHeavy = false): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBounceTime < 0.032) return;
    this.lastBounceTime = now;

    const vol = Math.min(0.2, Math.max(0.025, speed * 0.024));
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const f0 = isHeavy ? 115 + Math.random() * 35 : 175 + Math.random() * 85;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.42, now + 0.045);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /**
   * Mechanical brass bumper peg ricochet click/tink (inharmonic, non-musical).
   */
  public playPegHit(multCount = 1): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPegTime < 0.028) return;
    this.lastPegTime = now;

    // Crisp metallic click transient
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850 + Math.min(multCount, 6) * 190 + (Math.random() - 0.5) * 260;
    bp.Q.value = 7.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.compressor);
    noise.start(now);
    noise.stop(now + 0.065);
  }

  /**
   * Deep satisfying hollow chute *thwump* + crisp tactile pebble drop when berry hits pit core.
   */
  public playDeposit(tierIndex = 0, isJackpot = false): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastDepositTime < 0.024) return;
    this.lastDepositTime = now;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const startF = isJackpot ? 310 : 210 + Math.random() * 60 + tierIndex * 18;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.075);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isJackpot ? 0.28 : 0.17, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.088);

    // Crisp dry wooden click overlay
    if (this.noiseBuffer) {
      const click = this.ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1250 + Math.random() * 650;
      filt.Q.value = 3.2;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.11, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      click.connect(filt);
      filt.connect(cg);
      cg.connect(this.compressor);
      click.start(now);
      click.stop(now + 0.032);
    }
  }

  /**
   * Gentle leafy bush rustle when shaking foliage.
   */
  public playRustle(intensity = 1): void {
    if (!this.ctx || !this.compressor || !this.pinkNoiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastRustleTime < 0.085) return;
    this.lastRustleTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1600 + Math.random() * 500, now);
    filt.frequency.exponentialRampToValueAtTime(750, now + 0.15);
    filt.Q.value = 1.2;

    const gain = this.ctx.createGain();
    const peak = Math.min(0.22, 0.15 * intensity);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.compressor);
    src.start(now, Math.random() * 0.8, 0.18);
  }

  /**
   * Seismic harvester kinetic thump / pressurized blast burst.
   */
  public playSeismicPulse(): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /**
   * Subtle wooden gear / windmill cam clack.
   */
  public playMechanicalClick(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastMechTime < 0.28) return;
    this.lastMechTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 680 + Math.random() * 140;
    filt.Q.value = 4.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.compressor);
    src.start(now);
    src.stop(now + 0.038);
  }

  /**
   * Clean tactile wooden button tap for UI & upgrade purchases.
   */
  public playUiClick(isPurchase = false): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isPurchase ? 540 : 410, now);
    osc.frequency.exponentialRampToValueAtTime(isPurchase ? 290 : 220, now + 0.032);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isPurchase ? 0.16 : 0.1, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /**
   * Natural whoosh + deep earth rumble for Overdrive or Deep Excavation.
   */
  public playEarthRumble(): void {
    if (!this.ctx || !this.compressor || !this.pinkNoiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(95, now + 0.55);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.compressor);
    src.start(now, 0, 0.62);
  }

  /**
   * Mechanical brass spring-pad *boing-clack* (strictly mechanical spring foley, zero melody).
   */
  public playSpringLaunch(): void {
    if (!this.ctx || !this.compressor || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.085);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Heavy pneumatic press *clunk-hiss* when Refinery compresses 5 fruits into 1 Giant fruit.
   */
  public playRefineryStamp(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.24, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thud.connect(tg);
    tg.connect(this.compressor);
    thud.start(now);
    thud.stop(now + 0.13);

    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.08, now + 0.03);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    hiss.connect(hp);
    hp.connect(hg);
    hg.connect(this.compressor);
    hiss.start(now + 0.02, 0, 0.16);
  }

  /**
   * Tactile hollow crack/shatter when striking or breaking a Colossal Mega-Fruit!
   */
  public playMegaCrack(isShatter = false): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer || this.userMuted || this.systemMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isShatter ? 240 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(isShatter ? 48 : 74, now + (isShatter ? 0.24 : 0.11));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isShatter ? 0.34 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isShatter ? 0.26 : 0.12));
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + (isShatter ? 0.28 : 0.13));

    const snap = this.ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isShatter ? 1100 : 880;
    bp.Q.value = 2.0;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(isShatter ? 0.26 : 0.14, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + (isShatter ? 0.18 : 0.07));
    snap.connect(bp);
    bp.connect(sg);
    sg.connect(this.compressor);
    snap.start(now, 0, 0.2);
  }
}
