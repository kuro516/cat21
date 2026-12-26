import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'card'
  | 'hit'
  | 'block'
  | 'upgrade'
  | 'victory'
  | 'click'
  | 'hurt'
  | 'coin'
  | 'discard'
  | 'discard_combo'
  | 'blood_cost';

export type BgmMode = 'cave' | 'boss' | 'climax';

// D minor urgent arpeggio & driving bass frequencies (Hz) for standard Boss Phase 2 layer / synth fallback
const D_MINOR_BASS = [73.42, 73.42, 87.31, 82.41, 73.42, 73.42, 110.0, 98.0];
const D_MINOR_ARP = [
  587.33, 698.46, 880.0, 1174.66, 880.0, 698.46, 659.25, 880.0,
  587.33, 698.46, 932.33, 1174.66, 1046.5, 880.0, 698.46, 659.25,
];

// F# Phrygian Dominant high-tension bass & razor-sharp arpeggio for Elite / Chapter Boss / Final Boss climax BGM
const CLIMAX_BASS = [92.5, 92.5, 98.0, 92.5, 110.0, 98.0, 123.47, 116.54];
const CLIMAX_ARP = [
  739.99, 783.99, 932.33, 1108.73, 1174.66, 1108.73, 932.33, 783.99,
  739.99, 932.33, 1108.73, 1479.98, 1174.66, 1108.73, 932.33, 783.99,
];

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private initPromise: Promise<void> | null = null;
  private bgmStarted = false;
  private currentBgmMode: BgmMode = 'cave';
  private bossAccelerated = false;
  private bossPlaybackRate = 1.0;

  // Dedicated Boss / Climax BGM playback nodes (routed into manager.bgmGain so mute/volume always apply)
  private bossBuffer: AudioBuffer | null = null;
  private bossBufferPromise: Promise<AudioBuffer | null> | null = null;
  private climaxBuffer: AudioBuffer | null = null;
  private climaxBufferPromise: Promise<AudioBuffer | null> | null = null;
  private bossSource: AudioBufferSourceNode | null = null;
  private bossGainNode: GainNode | null = null;
  private bossLayerGain: GainNode | null = null;
  private bossSynthTimer: number | null = null;
  private bossSynthStep = 0;
  private bossStopToken = 0;
  private lastStarlightGainAt = 0;
  private lastStarlightBurstAt = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.65,
      muteStorageKey: 'abyss_card_smith_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      if (!this.initPromise) {
        this.initPromise = this.manager
          .load({
            bgm_cave: 'assets/audio/bgm_cave.mp3',
            card: 'assets/audio/sfx_card.wav',
            hit: 'assets/audio/sfx_hit.wav',
            block: 'assets/audio/sfx_block.wav',
            upgrade: 'assets/audio/sfx_upgrade.wav',
            victory: 'assets/audio/sfx_victory.wav',
            click: 'assets/audio/sfx_click.wav',
            hurt: 'assets/audio/sfx_hurt.wav',
            coin: 'assets/audio/sfx_coin.wav',
            discard: 'assets/audio/sfx_discard.wav',
            discard_combo: 'assets/audio/sfx_discard_combo.wav',
            blood_cost: 'assets/audio/sfx_blood_cost.wav',
          })
          .then(() => {
            this.loaded = true;
          });
      }
      await this.initPromise;
    }

    // Preload & decode the dedicated boss & climax BGM buffers in the background
    void this.ensureBossBufferLoaded();
    void this.ensureClimaxBufferLoaded();

    if (this.currentBgmMode === 'boss' || this.currentBgmMode === 'climax') {
      if (!this.bossSource && this.bossSynthTimer === null) {
        void this.activateSpecialBgmPlayback(this.currentBgmMode);
      }
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_cave', { loop: true, volume: 0.38, fadeMs: 400 });
    }
  }

  private ensureBossBufferLoaded(): Promise<AudioBuffer | null> {
    if (this.bossBuffer) return Promise.resolve(this.bossBuffer);
    if (this.bossBufferPromise) return this.bossBufferPromise;

    const ctx = this.manager.context;
    if (!ctx) return Promise.resolve(null);

    this.bossBufferPromise = fetch('assets/audio/bgm_boss.mp3')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bossBuffer = decoded;
        return decoded;
      })
      .catch(() => {
        this.bossBufferPromise = null;
        return null;
      });

    return this.bossBufferPromise;
  }

  private ensureClimaxBufferLoaded(): Promise<AudioBuffer | null> {
    if (this.climaxBuffer) return Promise.resolve(this.climaxBuffer);
    if (this.climaxBufferPromise) return this.climaxBufferPromise;

    const ctx = this.manager.context;
    if (!ctx) return Promise.resolve(null);

    this.climaxBufferPromise = fetch('assets/audio/bgm_climax.mp3')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.climaxBuffer = decoded;
        return decoded;
      })
      .catch(() => {
        this.climaxBufferPromise = null;
        return null;
      });

    return this.climaxBufferPromise;
  }

  public getBgmMode(): BgmMode {
    return this.currentBgmMode;
  }

  public isBossPhase2(): boolean {
    return this.bossAccelerated;
  }

  public getBossPlaybackRate(): number {
    return this.bossPlaybackRate;
  }

  playSfx(key: SfxKey, rate = 1.0, volume?: number): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, {
      rate,
      jitter: 0.04,
      ...(volume !== undefined ? { volume } : {}),
    });
  }

  playDiscardBurst(count: number, opts?: { soft?: boolean }): void {
    if (!this.loaded || this.manager.isMuted() || count <= 0) return;
    const soft = Boolean(opts?.soft);
    const hits = Math.min(count, soft ? 3 : 5);
    const stepMs = soft ? 50 : 60;
    const baseRate = soft ? 0.9 : 0.98;
    const baseVol = soft ? 0.58 : 0.92;

    for (let i = 0; i < hits; i++) {
      const rate = baseRate + i * 0.055;
      const vol = Math.max(0.35, baseVol - i * 0.09);
      const fire = () => {
        if (!this.loaded || this.manager.isMuted()) return;
        this.manager.playSfx('discard', {
          rate,
          volume: vol,
          jitter: 0.03,
          minGapMs: 25,
        });
      };
      if (i === 0) {
        fire();
      } else {
        window.setTimeout(fire, i * stepMs);
      }
    }
  }

  playDiscardCombo(triggerCount = 1, delayMs = 0, baseRate = 1.02): void {
    if (!this.loaded || this.manager.isMuted() || triggerCount <= 0) return;
    const hits = Math.min(triggerCount, 3);
    for (let i = 0; i < hits; i++) {
      const rate = baseRate + i * 0.075;
      const vol = Math.max(0.5, 0.92 - i * 0.12);
      const wait = delayMs + i * 85;
      const fire = () => {
        if (!this.loaded || this.manager.isMuted()) return;
        this.manager.playSfx('discard_combo', {
          rate,
          volume: vol,
          jitter: 0.025,
          minGapMs: 30,
        });
      };
      if (wait <= 0) {
        fire();
      } else {
        window.setTimeout(fire, wait);
      }
    }
  }

  playBloodCost(hpCost: number): void {
    if (!this.loaded || this.manager.isMuted()) return;
    const rate = Math.max(0.86, Math.min(1.08, 1.04 - (hpCost - 3) * 0.045));
    this.manager.playSfx('blood_cost', {
      rate,
      volume: 0.95,
      jitter: 0.025,
      minGapMs: 35,
    });
  }

  /** Pitch-escalating snappy card-play sound as combo count rises within a turn. */
  playComboCardPlay(comboCount: number, isPhantom = false): void {
    if (!this.loaded || this.manager.isMuted()) return;
    const clamped = Math.max(0, Math.min(comboCount, 12));
    const rate = (isPhantom ? 1.16 : 1.0) + clamped * 0.038;
    this.manager.playSfx('card', {
      rate,
      volume: isPhantom ? 0.78 : 0.92,
      jitter: 0.02,
      minGapMs: 25,
    });
  }

  /** Pitch-escalating hit SFX + ascending crystalline combo chime for snappy multi-card chains. */
  playComboHit(comboCount: number, isPhantom = false, hits = 1): void {
    if (!this.loaded || this.manager.isMuted()) return;
    const clamped = Math.max(0, Math.min(comboCount, 12));
    const baseRate = (isPhantom ? 1.15 : 1.0) + clamped * 0.045;
    const playHits = Math.min(Math.max(1, hits), 4);
    for (let i = 0; i < playHits; i++) {
      const fire = () => {
        if (!this.loaded || this.manager.isMuted()) return;
        this.manager.playSfx('hit', {
          rate: baseRate + i * 0.06,
          volume: isPhantom ? 0.82 : 0.95,
          jitter: 0.02,
          minGapMs: 25,
        });
      };
      if (i === 0) fire();
      else window.setTimeout(fire, i * 65);
    }

    // Crisp ascending pentatonic shimmer on WebAudio sfxGain when combo >= 2 or phantom slash
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || (!isPhantom && comboCount < 2)) return;

    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const freq = pentatonic[clamped % pentatonic.length] * (clamped >= pentatonic.length ? 1.25 : 1.0);
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = isPhantom ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.09);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isPhantom ? 0.16 : 0.12, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Airy crystalline shimmer when phantom cards materialize in hand. */
  playPhantomSpawn(count = 1): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    const burst = Math.min(Math.max(1, count), 3);
    for (let i = 0; i < burst; i++) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i % notes.length], t);
      osc.frequency.exponentialRampToValueAtTime(notes[i % notes.length] * 1.25, t + 0.11);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  /** Heavy, weighty shield-brace SFX when raising/gaining Block (ブロックを構える時). */
  playBlockRaise(blockAmount = 5, comboCount = 0): void {
    if (this.manager.isMuted()) return;
    const weight = Math.max(0, Math.min(1, (blockAmount - 4) / 16));
    const comboLift = Math.min(comboCount, 6) * 0.015;

    if (this.loaded) {
      this.manager.playSfx('block', {
        rate: 0.94 - weight * 0.12 + comboLift,
        volume: 0.94 + weight * 0.06,
        jitter: 0.02,
        minGapMs: 30,
      });
    }

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const now = ctx.currentTime;

    // 1) Heavy low-end shield-plant thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(118 - weight * 16, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.32 + weight * 0.1, now + 0.01);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(thudGain);
    thudGain.connect(sfxBus);
    thud.start(now);
    thud.stop(now + 0.19);

    // 2) Short filtered iron/stone impact transient
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.07));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
    }
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = noiseBuf;
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(420 - weight * 80, now);
    nFilt.Q.setValueAtTime(1.6, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2 + weight * 0.08, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(sfxBus);
    nSrc.start(now);
    nSrc.stop(now + 0.07);

    // 3) Solid metallic guard resonance clank
    const clankFreqs = [246.94, 369.99];
    clankFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * (1 - weight * 0.08), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.16);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1750, now);
      filt.frequency.exponentialRampToValueAtTime(460, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.1, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(filt);
      filt.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  /** Crisp, crystalline/metallic barrier chime when Reflect (反射) shield is gained/activated. */
  playReflectShield(delayMs = 0): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const baseTime = ctx.currentTime + Math.max(0, delayMs) / 1000;

    // 1) Sparkling crystalline-metallic ascending chime arpeggio
    const chimeNotes = [1046.5, 1318.51, 1567.98, 2093.0];
    chimeNotes.forEach((freq, idx) => {
      const t = baseTime + idx * 0.032;

      // Pure crystal fundamental
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.22);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === 3 ? 0.14 : 0.11, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.3);

      // Metallic bell overtone partial
      const overtone = ctx.createOscillator();
      const og = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.01, t);
      og.gain.setValueAtTime(0.001, t);
      og.gain.linearRampToValueAtTime(0.045, t + 0.006);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      overtone.connect(og);
      og.connect(sfxBus);
      overtone.start(t);
      overtone.stop(t + 0.16);
    });

    // 2) Luminous metallic barrier lock harmonic swell
    const barrierFreqs = [523.25, 783.99];
    barrierFreqs.forEach((freq, idx) => {
      const t = baseTime + 0.02;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.07, t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** Sharp, weighty metallic parry/ricochet counter SFX when Reflect bounces damage back. */
  playReflectCounter(hits = 1): void {
    if (this.manager.isMuted()) return;
    const playHits = Math.min(Math.max(1, hits), 3);

    for (let i = 0; i < playHits; i++) {
      const delayMs = i * 95;
      const fireSample = () => {
        if (!this.loaded || this.manager.isMuted()) return;
        // Weighty parry block impact
        this.manager.playSfx('block', {
          rate: 1.06 + i * 0.06,
          volume: 0.94,
          jitter: 0.02,
          minGapMs: 20,
        });
        // Punchy counter hit landing on enemy (~110ms after parry)
        window.setTimeout(() => {
          if (!this.loaded || this.manager.isMuted()) return;
          this.manager.playSfx('hit', {
            rate: 0.94 + i * 0.06,
            volume: 0.96,
            jitter: 0.02,
            minGapMs: 20,
          });
        }, 110);
      };
      if (delayMs === 0) fireSample();
      else window.setTimeout(fireSample, delayMs);
    }

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const now = ctx.currentTime;
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
    }

    for (let i = 0; i < playHits; i++) {
      const t = now + i * 0.095;
      const pitchMult = 1 + i * 0.07;

      // 1) Weighty sub-punch on parry deflection
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(155, t);
      sub.frequency.exponentialRampToValueAtTime(44, t + 0.17);
      subGain.gain.setValueAtTime(0.001, t);
      subGain.gain.linearRampToValueAtTime(0.38, t + 0.008);
      subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      sub.connect(subGain);
      subGain.connect(sfxBus);
      sub.start(t);
      sub.stop(t + 0.2);

      // 2) Sharp metallic spark/clash noise transient
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuf;
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.setValueAtTime(2500 * pitchMult, t);
      nFilt.frequency.exponentialRampToValueAtTime(4000 * pitchMult, t + 0.05);
      nFilt.Q.setValueAtTime(2.0, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(sfxBus);
      nSrc.start(t);
      nSrc.stop(t + 0.075);

      // 3) Metallic parry/ricochet "shing!" sweep
      const shing = ctx.createOscillator();
      const shingFilt = ctx.createBiquadFilter();
      const shingGain = ctx.createGain();
      shing.type = 'sawtooth';
      shing.frequency.setValueAtTime(1080 * pitchMult, t + 0.01);
      shing.frequency.exponentialRampToValueAtTime(2320 * pitchMult, t + 0.065);
      shing.frequency.exponentialRampToValueAtTime(1640 * pitchMult, t + 0.18);
      shingFilt.type = 'highpass';
      shingFilt.frequency.setValueAtTime(950, t + 0.01);
      shingGain.gain.setValueAtTime(0.001, t + 0.01);
      shingGain.gain.linearRampToValueAtTime(0.14, t + 0.022);
      shingGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      shing.connect(shingFilt);
      shingFilt.connect(shingGain);
      shingGain.connect(sfxBus);
      shing.start(t + 0.01);
      shing.stop(t + 0.21);

      // 4) Bright ringing steel bell harmonics
      const ringFreqs = [1760 * pitchMult, 2637 * pitchMult];
      ringFreqs.forEach((rf, rIdx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(rf, t + 0.015);
        g.gain.setValueAtTime(0.001, t + 0.015);
        g.gain.linearRampToValueAtTime(rIdx === 0 ? 0.12 : 0.08, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(t + 0.015);
        osc.stop(t + 0.23);
      });

      // 5) Impactful counter-land thump synced with projectile hitting enemy (+0.11s)
      const landT = t + 0.11;
      const landOsc = ctx.createOscillator();
      const landGain = ctx.createGain();
      landOsc.type = 'sine';
      landOsc.frequency.setValueAtTime(210, landT);
      landOsc.frequency.exponentialRampToValueAtTime(52, landT + 0.14);
      landGain.gain.setValueAtTime(0.001, landT);
      landGain.gain.linearRampToValueAtTime(0.32, landT + 0.008);
      landGain.gain.exponentialRampToValueAtTime(0.001, landT + 0.16);
      landOsc.connect(landGain);
      landGain.connect(sfxBus);
      landOsc.start(landT);
      landOsc.stop(landT + 0.17);
    }
  }

  /** Heavy, metallic/stone-like fortification SFX with deep resonant clang + solid lock-in feel. */
  playFortifyBoost(opts?: { permanent?: boolean; retainPulse?: boolean }): void {
    if (this.manager.isMuted()) return;
    const permanent = Boolean(opts?.permanent);
    const retainPulse = Boolean(opts?.retainPulse);

    if (this.loaded) {
      this.manager.playSfx('block', {
        rate: retainPulse ? 0.82 : permanent ? 0.66 : 0.72,
        volume: retainPulse ? 0.78 : 1.0,
        jitter: 0.015,
        minGapMs: 30,
      });
    }

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const now = ctx.currentTime;

    // 1) Deep stone/fortress foundation sub-thud
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(retainPulse ? 115 : 138, now);
    sub.frequency.exponentialRampToValueAtTime(retainPulse ? 46 : 38, now + (retainPulse ? 0.18 : 0.28));
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(retainPulse ? 0.28 : 0.44, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (retainPulse ? 0.2 : 0.32));
    sub.connect(subGain);
    subGain.connect(sfxBus);
    sub.start(now);
    sub.stop(now + 0.34);

    // 2) Heavy stone/iron slab impact noise burst
    if (!retainPulse) {
      const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.14));
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseLen, 1.3);
      }
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuf;
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.setValueAtTime(480, now);
      nFilt.frequency.exponentialRampToValueAtTime(190, now + 0.13);
      nFilt.Q.setValueAtTime(1.3, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.26, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(sfxBus);
      nSrc.start(now);
      nSrc.stop(now + 0.14);
    }

    // 3) Deep resonant metallic clang partials
    const clangPartials = retainPulse ? [196.0, 293.66] : [146.83, 220.0, 329.63, 440.0];
    clangPartials.forEach((freq, idx) => {
      const t = now + idx * 0.012;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.97, t + 0.32);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(retainPulse ? 1400 : 2100, t);
      filt.frequency.exponentialRampToValueAtTime(460, t + 0.32);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.18 : 0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + (retainPulse ? 0.22 : 0.36));
      osc.connect(filt);
      filt.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });

    // 4) Solid mechanical "lock-in" iron bolt latch (+95ms)
    const lockT = now + (retainPulse ? 0.065 : 0.095);
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(760, lockT);
    latch.frequency.exponentialRampToValueAtTime(410, lockT + 0.07);
    latchGain.gain.setValueAtTime(0.001, lockT);
    latchGain.gain.linearRampToValueAtTime(retainPulse ? 0.12 : 0.18, lockT + 0.006);
    latchGain.gain.exponentialRampToValueAtTime(0.001, lockT + 0.09);
    latch.connect(latchGain);
    latchGain.connect(sfxBus);
    latch.start(lockT);
    latch.stop(lockT + 0.1);

    const bolt = ctx.createOscillator();
    const boltGain = ctx.createGain();
    bolt.type = 'sine';
    bolt.frequency.setValueAtTime(160, lockT + 0.03);
    bolt.frequency.exponentialRampToValueAtTime(56, lockT + 0.16);
    boltGain.gain.setValueAtTime(0.001, lockT + 0.03);
    boltGain.gain.linearRampToValueAtTime(retainPulse ? 0.2 : 0.32, lockT + 0.038);
    boltGain.gain.exponentialRampToValueAtTime(0.001, lockT + 0.18);
    bolt.connect(boltGain);
    boltGain.connect(sfxBus);
    bolt.start(lockT + 0.03);
    bolt.stop(lockT + 0.19);

    // 5) Extra grand golden-steel resonance when permanent Fortress (不落の要塞) activates
    if (permanent) {
      const grandNotes = [440.0, 587.33, 880.0];
      grandNotes.forEach((freq, idx) => {
        const t = now + 0.13 + idx * 0.03;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }
  }

  /**
   * Mystical, sparkling rising chime/arpeggio synth SE when accumulating 星力チャージ (Starlight).
   * Pitch and harmonic richness subtly scale with both gained amount and current starlight charge.
   */
  playStarlightGain(amount = 1, currentStarlight = 1, maxStarlight = 10): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const nowMs = performance.now();
    if (nowMs - this.lastStarlightGainAt < 85) return;
    this.lastStarlightGainAt = nowMs;

    const safeAmt = Math.max(1, Math.min(12, Math.floor(amount)));
    const safeMax = Math.max(1, maxStarlight);
    const chargeRatio = Math.max(0, Math.min(1, currentStarlight / safeMax));
    const amtRatio = Math.max(0, Math.min(1, (safeAmt - 1) / 5));
    const isMaxed = currentStarlight >= safeMax;

    // Gentle upward transposition as current Starlight fills up (1.0x -> 1.22x)
    const pitchScale = 1.0 + chargeRatio * 0.2 + amtRatio * 0.04;
    const now = ctx.currentTime;

    // Dedicated master envelope node so multi-note shimmer never clips
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.72 + amtRatio * 0.14, now + 0.015);
    master.gain.setValueAtTime(0.72 + amtRatio * 0.14, now + 0.34);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    master.connect(sfxBus);

    // 1) Celestial D-Lydian sparkling arpeggio chimes
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
    const count = Math.min(6, Math.max(3, safeAmt + 2));
    const stepSec = Math.max(0.028, 0.042 - amtRatio * 0.008);

    for (let i = 0; i < count; i++) {
      const t = now + i * stepSec;
      const freq = notes[i % notes.length] * pitchScale;

      // Pure crystal fundamental
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.025, t + 0.22);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.115 - i * 0.008, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26 + chargeRatio * 0.08);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.36);

      // Glass-harp octave overtone partial
      const sparkle = ctx.createOscillator();
      const sg = ctx.createGain();
      sparkle.type = 'triangle';
      sparkle.frequency.setValueAtTime(freq * 2.0, t);
      sparkle.frequency.exponentialRampToValueAtTime(freq * 2.04, t + 0.14);
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.linearRampToValueAtTime(0.036 + chargeRatio * 0.014, t + 0.008);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      sparkle.connect(sg);
      sg.connect(master);
      sparkle.start(t);
      sparkle.stop(t + 0.18);
    }

    // 2) Warm mystical shimmer pad swell when gaining >= 2 or charge is building (>= 3)
    if (safeAmt >= 2 || currentStarlight >= 3) {
      const padFreqs = [293.66 * pitchScale, 440.0 * pitchScale];
      const padLevel = 0.045 + chargeRatio * 0.035 + amtRatio * 0.02;
      padFreqs.forEach((pf, idx) => {
        const pad = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const pg = ctx.createGain();
        pad.type = idx === 0 ? 'triangle' : 'sine';
        pad.frequency.setValueAtTime(pf, now);
        pad.frequency.exponentialRampToValueAtTime(pf * 1.018, now + 0.36);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(1200 + chargeRatio * 900, now);
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(padLevel * (idx === 0 ? 1 : 0.72), now + 0.055);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        pad.connect(filt);
        filt.connect(pg);
        pg.connect(master);
        pad.start(now);
        pad.stop(now + 0.44);
      });
    }

    // 3) Delicate high stardust glitter tail (extra radiant bell when MAX charged)
    const glitterCount = isMaxed ? 3 : 2;
    const glitterBase = isMaxed ? 2349.32 : 1975.53;
    for (let j = 0; j < glitterCount; j++) {
      const gt = now + 0.12 + j * 0.055;
      const gFreq = glitterBase * (1 + j * 0.25) * (0.96 + chargeRatio * 0.14);
      const glit = ctx.createOscillator();
      const gg = ctx.createGain();
      glit.type = 'sine';
      glit.frequency.setValueAtTime(gFreq, gt);
      gg.gain.setValueAtTime(0.001, gt);
      gg.gain.linearRampToValueAtTime(isMaxed ? 0.042 : 0.026, gt + 0.008);
      gg.gain.exponentialRampToValueAtTime(0.001, gt + (isMaxed ? 0.28 : 0.19));
      glit.connect(gg);
      gg.connect(master);
      glit.start(gt);
      glit.stop(gt + 0.3);
    }
  }

  /**
   * Heavy + radiant cosmic starburst synth SE when releasing/consuming 星力チャージ.
   * Combines deep low-end impact, astral beam surge, and sparkling starlight reverb tail,
   * scaling dramatically in punch and grandeur with consumed Starlight.
   */
  playStarlightBurst(
    consumed = 1,
    opts?: { isHeavy?: boolean; hits?: number; maxStarlight?: number; isFollowup?: boolean },
  ): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const nowMs = performance.now();
    const isFollowup = Boolean(opts?.isFollowup);
    const elapsedMs = nowMs - this.lastStarlightBurstAt;

    // Cooldown protection: if a relic follow-up fires right after a main burst, play a crisp secondary comet chime instead of double-booming
    if (elapsedMs < 140) {
      if (!isFollowup) return;
      const now = ctx.currentTime + 0.05;
      const chimeFreqs = [1174.66, 1760.0, 2349.32];
      chimeFreqs.forEach((freq, idx) => {
        const t = now + idx * 0.032;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.24);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.065, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.3);
      });
      return;
    }
    this.lastStarlightBurstAt = nowMs;

    const safeConsumed = Math.max(1, Math.floor(consumed));
    const baseIntensity = Math.max(0, Math.min(1, (safeConsumed - 1) / 7));
    const intensity = Math.min(1, baseIntensity + (opts?.isHeavy ? 0.16 : 0));

    if (this.loaded && !isFollowup) {
      this.manager.playSfx('hit', {
        rate: 0.9 - intensity * 0.14,
        volume: 0.78 + intensity * 0.18,
        jitter: 0.02,
        minGapMs: 30,
      });
    }

    const now = ctx.currentTime;

    // Soft-limiting compressor + master gain so even 10+ Starlight supernova bursts stay massive yet clean
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-10, now);
    limiter.knee.setValueAtTime(12, now);
    limiter.ratio.setValueAtTime(6, now);
    limiter.attack.setValueAtTime(0.003, now);
    limiter.release.setValueAtTime(0.14, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(isFollowup ? 0.62 : 0.86 + intensity * 0.12, now);
    limiter.connect(master);
    master.connect(sfxBus);

    // 1) Deep cosmic sub-bass impact boom
    const subDur = 0.36 + intensity * 0.22;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160 + intensity * 42, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + subDur);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.44 + intensity * 0.14, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + subDur + 0.05);
    sub.connect(subGain);
    subGain.connect(limiter);
    sub.start(now);
    sub.stop(now + subDur + 0.07);

    // Warm mid-bass punch body (reads clearly on phone & laptop speakers)
    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(240 + intensity * 45, now);
    punch.frequency.exponentialRampToValueAtTime(62, now + 0.22 + intensity * 0.08);
    punchGain.gain.setValueAtTime(0.001, now);
    punchGain.gain.linearRampToValueAtTime(0.22 + intensity * 0.08, now + 0.008);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24 + intensity * 0.08);
    punch.connect(punchGain);
    punchGain.connect(limiter);
    punch.start(now);
    punch.stop(now + 0.34);

    // 2) Shaped explosive starlight burst crackle transient
    const noiseDur = 0.18 + intensity * 0.12;
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * noiseDur));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseLen, 1.5);
    }
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = noiseBuf;
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(2800 + intensity * 1200, now);
    nFilt.frequency.exponentialRampToValueAtTime(680, now + noiseDur);
    nFilt.Q.setValueAtTime(1.1, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18 + intensity * 0.1, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDur);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(limiter);
    nSrc.start(now);
    nSrc.stop(now + noiseDur + 0.02);

    // 3) Radiant astral beam surge (detuned harmonic pair)
    const beamDetunes = [1.0, 1.007];
    beamDetunes.forEach((detune, idx) => {
      const beam = ctx.createOscillator();
      const beamFilt = ctx.createBiquadFilter();
      const beamGain = ctx.createGain();
      beam.type = idx === 0 ? 'sawtooth' : 'triangle';
      beam.frequency.setValueAtTime(360 * detune, now);
      beam.frequency.exponentialRampToValueAtTime((1180 + intensity * 560) * detune, now + 0.075);
      beam.frequency.exponentialRampToValueAtTime(220 * detune, now + 0.34 + intensity * 0.14);
      beamFilt.type = 'lowpass';
      beamFilt.frequency.setValueAtTime(3400 + intensity * 1400, now);
      beamFilt.frequency.exponentialRampToValueAtTime(520, now + 0.36 + intensity * 0.14);
      beamFilt.Q.setValueAtTime(2.0, now);
      beamGain.gain.setValueAtTime(0.001, now);
      beamGain.gain.linearRampToValueAtTime((idx === 0 ? 0.14 : 0.1) + intensity * 0.05, now + 0.016);
      beamGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36 + intensity * 0.15);
      beam.connect(beamFilt);
      beamFilt.connect(beamGain);
      beamGain.connect(limiter);
      beam.start(now);
      beam.stop(now + 0.54);
    });

    // 4) Sparkling starlight reverb chord cascade (glittering aftermath tail)
    const chord =
      safeConsumed >= 5
        ? [587.33, 739.99, 880.0, 1108.73, 1174.66, 1479.98, 1760.0, 2349.32]
        : [587.33, 880.0, 1174.66, 1479.98, 1760.0];
    chord.forEach((freq, idx) => {
      const t = now + 0.025 + idx * 0.026;
      const tailDur = 0.42 + intensity * 0.36 + idx * 0.03;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + tailDur * 0.8);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085 + intensity * 0.025, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + tailDur);
      osc.connect(g);
      g.connect(limiter);
      osc.start(t);
      osc.stop(t + tailDur + 0.03);

      // Subtle detuned shimmer echo for spacious starlight reverb feel
      if (idx >= 2) {
        const echoT = t + 0.065;
        const echo = ctx.createOscillator();
        const eg = ctx.createGain();
        echo.type = 'sine';
        echo.frequency.setValueAtTime(freq * 1.004, echoT);
        eg.gain.setValueAtTime(0.001, echoT);
        eg.gain.linearRampToValueAtTime(0.034 + intensity * 0.016, echoT + 0.018);
        eg.gain.exponentialRampToValueAtTime(0.001, echoT + tailDur * 0.85);
        echo.connect(eg);
        eg.connect(limiter);
        echo.start(echoT);
        echo.stop(echoT + tailDur * 0.9);
      }
    });
  }

  /**
   * Starts the dedicated intense Boss BGM when entering a standard boss wave.
   * Cleanly crossfades out the cave BGM and respects mute/volume buses.
   */
  startBossBgm(): void {
    this.currentBgmMode = 'boss';
    this.bossAccelerated = false;
    this.bossPlaybackRate = 1.0;
    this.bossStopToken += 1;

    if (!this.manager.context || !this.manager.bgmGain) {
      void this.initAndUnlock();
      return;
    }

    this.playBossIntroStinger();
    void this.activateSpecialBgmPlayback('boss');
  }

  /**
   * Starts the darker, faster, high-stakes Climax BGM for Elite encounters,
   * Chapter Bosses (Stages 5/10/15/20/25), and the Final Boss (Stage 30).
   */
  startClimaxBgm(kind: 'elite' | 'chapter_boss' = 'elite'): void {
    this.currentBgmMode = 'climax';
    this.bossAccelerated = false;
    this.bossPlaybackRate = 1.0;
    this.bossStopToken += 1;

    if (!this.manager.context || !this.manager.bgmGain) {
      void this.initAndUnlock();
      return;
    }

    this.playClimaxIntroStinger(kind);
    void this.activateSpecialBgmPlayback('climax');
  }

  private async activateSpecialBgmPlayback(mode: 'boss' | 'climax'): Promise<void> {
    const token = this.bossStopToken;
    const ctx = this.manager.context;
    const bgmBus = this.manager.bgmGain;
    if (!ctx || !bgmBus || this.currentBgmMode !== mode) return;

    // Fade out normal cave BGM
    this.manager.stopBgm(320);
    this.bgmStarted = false;

    // Clean up any existing special BGM nodes before starting fresh
    this.teardownBossNodesImmediate();

    const buffer =
      mode === 'climax'
        ? await this.ensureClimaxBufferLoaded()
        : await this.ensureBossBufferLoaded();
    if (token !== this.bossStopToken || this.currentBgmMode !== mode) return;

    const now = ctx.currentTime;
    const targetRate = this.bossAccelerated ? 1.18 : 1.0;
    this.bossPlaybackRate = targetRate;

    if (buffer) {
      const baseVol = mode === 'climax' ? 1.16 : 1.12;
      const enragedVol = mode === 'climax' ? 1.32 : 1.28;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.bossAccelerated ? enragedVol : baseVol, now + 0.42);
      gain.connect(bgmBus);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.playbackRate.setValueAtTime(targetRate, now);
      src.connect(gain);
      src.start(now);

      this.bossGainNode = gain;
      this.bossSource = src;

      if (this.bossAccelerated) {
        this.startBossSynthLayer(true, mode);
      }
    } else {
      // Fallback procedural loop if MP3 decode is unavailable
      this.startBossSynthLayer(this.bossAccelerated, mode);
    }
  }

  /**
   * Triggers or resets Boss Phase 2 musical acceleration (<= 50% Boss HP).
   * Works seamlessly for both standard Boss BGM and Chapter/Final Boss Climax BGM:
   * smoothly ramps BPM/playbackRate and fades in an urgent driving synth & percussion layer.
   */
  setBossPhase2(active: boolean): void {
    if (this.bossAccelerated === active) return;
    this.bossAccelerated = active;
    this.bossPlaybackRate = active ? 1.18 : 1.0;

    const ctx = this.manager.context;
    const mode = this.currentBgmMode;
    if (active) {
      this.playBossPhase2Stinger();
      if (ctx && (mode === 'boss' || mode === 'climax')) {
        const now = ctx.currentTime;
        if (this.bossSource) {
          this.bossSource.playbackRate.cancelScheduledValues(now);
          this.bossSource.playbackRate.setValueAtTime(this.bossSource.playbackRate.value, now);
          this.bossSource.playbackRate.linearRampToValueAtTime(1.18, now + 0.9);
        }
        if (this.bossGainNode) {
          this.bossGainNode.gain.cancelScheduledValues(now);
          this.bossGainNode.gain.setValueAtTime(this.bossGainNode.gain.value, now);
          this.bossGainNode.gain.linearRampToValueAtTime(mode === 'climax' ? 1.32 : 1.28, now + 0.7);
        }
        this.startBossSynthLayer(true, mode);
      }
    } else {
      if (ctx && this.bossSource) {
        const now = ctx.currentTime;
        this.bossSource.playbackRate.cancelScheduledValues(now);
        this.bossSource.playbackRate.setValueAtTime(this.bossSource.playbackRate.value, now);
        this.bossSource.playbackRate.linearRampToValueAtTime(1.0, now + 0.4);
      }
      this.stopBossSynthLayer();
    }
  }

  /**
   * Cleanly fades out and stops Boss / Climax BGM & Phase 2 acceleration layer.
   * Optionally resumes the normal cave BGM.
   */
  stopBossBgm(resumeCave = true): void {
    const wasSpecial =
      this.currentBgmMode !== 'cave' || this.bossSource !== null || this.bossSynthTimer !== null;
    this.currentBgmMode = 'cave';
    this.bossAccelerated = false;
    this.bossPlaybackRate = 1.0;
    this.bossStopToken += 1;

    this.stopBossSynthLayer();

    const ctx = this.manager.context;
    const oldSource = this.bossSource;
    const oldGain = this.bossGainNode;
    this.bossSource = null;
    this.bossGainNode = null;

    if (oldSource && oldGain && ctx) {
      const now = ctx.currentTime;
      try {
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(Math.max(0.001, oldGain.gain.value), now);
        oldGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        oldSource.stop(now + 0.4);
      } catch {
        // Ignore already-stopped source errors
      }
      window.setTimeout(() => {
        try {
          oldSource.disconnect();
          oldGain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 450);
    }

    if (resumeCave && this.loaded && (wasSpecial || !this.bgmStarted)) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_cave', { loop: true, volume: 0.38, fadeMs: 500 });
    }
  }

  private teardownBossNodesImmediate(): void {
    this.stopBossSynthLayer();
    if (this.bossSource) {
      try {
        this.bossSource.stop();
        this.bossSource.disconnect();
      } catch {
        // Ignore
      }
      this.bossSource = null;
    }
    if (this.bossGainNode) {
      try {
        this.bossGainNode.disconnect();
      } catch {
        // Ignore
      }
      this.bossGainNode = null;
    }
  }

  private startBossSynthLayer(enraged: boolean, mode: 'boss' | 'climax' = 'boss'): void {
    const ctx = this.manager.context;
    const bgmBus = this.manager.bgmGain;
    if (!ctx || !bgmBus) return;

    this.stopBossSynthLayer();

    const now = ctx.currentTime;
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.001, now);
    // Subtle urgent overlay when MP3 is playing; fuller volume if MP3 fallback
    const targetGain = this.bossSource
      ? enraged
        ? mode === 'climax'
          ? 0.38
          : 0.34
        : 0.16
      : enraged
        ? 0.68
        : 0.52;
    layerGain.gain.linearRampToValueAtTime(targetGain, now + 0.65);
    layerGain.connect(bgmBus);
    this.bossLayerGain = layerGain;
    this.bossSynthStep = 0;

    // Climax runs faster (176 BPM ~85ms in Phase 2, 160 BPM ~94ms fallback) than standard Boss (165 / 138 BPM)
    const stepMs =
      mode === 'climax' ? (enraged ? 85 : 94) : enraged ? 91 : 108;
    const stepSec = stepMs / 1000;

    this.bossSynthTimer = window.setInterval(() => {
      if (this.currentBgmMode !== mode || !this.bossLayerGain || !this.manager.context) {
        this.stopBossSynthLayer();
        return;
      }
      if (this.manager.isMuted() || this.manager.context.state !== 'running') return;
      if (mode === 'climax') {
        this.triggerClimaxSynthStep(
          this.manager.context,
          this.bossLayerGain,
          this.bossSynthStep,
          enraged,
          stepSec,
        );
      } else {
        this.triggerBossSynthStep(
          this.manager.context,
          this.bossLayerGain,
          this.bossSynthStep,
          enraged,
          stepSec,
        );
      }
      this.bossSynthStep = (this.bossSynthStep + 1) % 16;
    }, stepMs);
  }

  private stopBossSynthLayer(): void {
    if (this.bossSynthTimer !== null) {
      window.clearInterval(this.bossSynthTimer);
      this.bossSynthTimer = null;
    }
    const oldLayer = this.bossLayerGain;
    this.bossLayerGain = null;
    if (oldLayer && this.manager.context) {
      const now = this.manager.context.currentTime;
      try {
        oldLayer.gain.cancelScheduledValues(now);
        oldLayer.gain.setValueAtTime(Math.max(0.001, oldLayer.gain.value), now);
        oldLayer.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore
      }
      window.setTimeout(() => {
        try {
          oldLayer.disconnect();
        } catch {
          // Ignore
        }
      }, 300);
    }
  }

  private triggerBossSynthStep(
    ctx: AudioContext,
    dest: GainNode,
    step: number,
    enraged: boolean,
    stepSec: number,
  ): void {
    const now = ctx.currentTime;

    // 1) Driving sub-kick on beats 0, 4, 8, 12 (and syncopated 14 in Phase 2)
    if (step % 4 === 0 || (enraged && step === 14)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(enraged ? 145 : 120, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // 2) Urgent driving sawtooth bass on 8th notes
    if (step % 2 === 0) {
      const bassFreq = D_MINOR_BASS[Math.floor(step / 2) % D_MINOR_BASS.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(enraged ? 620 : 380, now);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.6);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + stepSec * 1.7);
    }

    // 3) High-pitched urgent crystalline arpeggio in Phase 2 (every 16th note)
    if (enraged || step % 2 === 1) {
      const arpFreq = D_MINOR_ARP[step % D_MINOR_ARP.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(arpFreq, now);
      g.gain.setValueAtTime(enraged ? 0.16 : 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.85);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + stepSec * 0.9);
    }

    // 4) Crisp offbeat percussion tick in Phase 2
    if (enraged && step % 2 === 1) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(3400 + (step % 4) * 420, now);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2800, now);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.035);
    }
  }

  /**
   * Relentless F# Phrygian Dominant synth & double-kick war percussion pattern
   * for Climax BGM Phase 2 acceleration layer (and MP3 fallback).
   */
  private triggerClimaxSynthStep(
    ctx: AudioContext,
    dest: GainNode,
    step: number,
    enraged: boolean,
    stepSec: number,
  ): void {
    const now = ctx.currentTime;

    // 1) Relentless double-kick pattern (0, 2, 4, 8, 10, 12, 14 in Phase 2)
    const isKick =
      step % 4 === 0 || (enraged && (step === 2 || step === 10 || step === 14));
    if (isKick) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(enraged ? 165 : 138, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.085);
      g.gain.setValueAtTime(step % 4 === 0 ? 0.5 : 0.34, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // 2) Heavy detuned sawtooth bass ostinato on 8th notes (and galloping 16ths in Phase 2)
    if (step % 2 === 0 || (enraged && step % 4 === 3)) {
      const bassFreq = CLIMAX_BASS[Math.floor(step / 2) % CLIMAX_BASS.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(enraged ? 780 : 480, now);
      filter.Q.setValueAtTime(2.2, now);
      g.gain.setValueAtTime(step % 2 === 0 ? 0.26 : 0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.4);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + stepSec * 1.5);
    }

    // 3) Razor-sharp F# Phrygian Dominant 16th-note arpeggio
    const arpFreq = CLIMAX_ARP[step % CLIMAX_ARP.length];
    const arpOsc = ctx.createOscillator();
    const arpFilt = ctx.createBiquadFilter();
    const arpG = ctx.createGain();
    arpOsc.type = enraged ? 'sawtooth' : 'triangle';
    arpOsc.frequency.setValueAtTime(arpFreq, now);
    arpFilt.type = 'lowpass';
    arpFilt.frequency.setValueAtTime(enraged ? 3200 : 2100, now);
    arpG.gain.setValueAtTime(enraged ? 0.13 : 0.08, now);
    arpG.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.8);
    arpOsc.connect(arpFilt);
    arpFilt.connect(arpG);
    arpG.connect(dest);
    arpOsc.start(now);
    arpOsc.stop(now + stepSec * 0.85);

    // 4) Metallic snare/clash accent on beats 4 & 12 and urgent hi-hat on offbeats
    if (step === 4 || step === 12) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.055);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(1.2, now);
      g.gain.setValueAtTime(enraged ? 0.14 : 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (enraged && step % 2 === 1) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(4200 + (step % 4) * 480, now);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3400, now);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.03);
    }
  }

  /** Dramatic low brass/crystal warning chime when entering a boss fight. */
  private playBossIntroStinger(): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const freqs = [146.83, 220.0, 293.66]; // D3, A3, D4 power chord
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.75);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(filter);
      filter.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.9);
    }
  }

  /**
   * High-tension F# Phrygian brass & sub-impact warning stinger when entering
   * an Elite encounter or Chapter/Final Boss climax fight.
   */
  private playClimaxIntroStinger(kind: 'elite' | 'chapter_boss'): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const isChapter = kind === 'chapter_boss';

    // 1) Deep ominous sub-impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isChapter ? 148 : 128, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + (isChapter ? 0.52 : 0.36));
    subGain.gain.setValueAtTime(isChapter ? 0.48 : 0.34, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isChapter ? 0.58 : 0.4));
    sub.connect(subGain);
    subGain.connect(sfxBus);
    sub.start(now);
    sub.stop(now + 0.62);

    // 2) Dark F# Phrygian brass power stab (F#2, C#3, G3 tension, F#3)
    const brassFreqs = isChapter ? [92.5, 138.59, 196.0, 277.18] : [185.0, 277.18, 392.0];
    for (const freq of brassFreqs) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isChapter ? 1800 : 1450, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + (isChapter ? 0.92 : 0.65));
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(isChapter ? 0.14 : 0.11, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isChapter ? 0.98 : 0.72));
      osc.connect(filter);
      filter.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 1.02);
    }

    // 3) Sharp descending metallic warning chime
    const chimeNotes = isChapter ? [1479.98, 1174.66, 932.33, 739.99] : [1108.73, 783.99, 739.99];
    chimeNotes.forEach((freq, idx) => {
      const t = now + 0.04 + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /**
   * Heavy, dramatic Web Audio entrance sequence for Infinite Abyss Bosses (every 5 floors):
   * 1) Tectonic sub-bass drop + impact slam
   * 2) Jagged lightning / thunderclap noise crack
   * 3) Formant-swept abyssal beast roar (growling detuned saws + resonant filter + LFO)
   * 4) Ominous dark brass / metallic gong title-call chord
   */
  playEndlessBossEntranceSfx(floor: number, isMajorBoss: boolean): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const depthBoost = Math.min(1, Math.max(0, (floor - 5) / 15));
    const intensity = isMajorBoss ? 1.18 : 1.0;

    // Shared noise buffer for thunderclap + roar breath
    const noiseLen = Math.floor(ctx.sampleRate * 1.15);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nData[i] = Math.random() * 2 - 1;
    }

    // 1) Tectonic sub-bass drop (0.0s)
    {
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(165 + depthBoost * 15, now);
      sub.frequency.exponentialRampToValueAtTime(isMajorBoss ? 24 : 30, now + 0.68);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(Math.min(0.75, 0.56 * intensity), now + 0.015);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      sub.connect(subG);
      subG.connect(sfxBus);
      sub.start(now);
      sub.stop(now + 0.86);

      // Secondary punchy impact slam at +0.22s (synced with boss portrait slam)
      const slamT = now + 0.22;
      const slam = ctx.createOscillator();
      const slamG = ctx.createGain();
      slam.type = 'triangle';
      slam.frequency.setValueAtTime(125, slamT);
      slam.frequency.exponentialRampToValueAtTime(32, slamT + 0.28);
      slamG.gain.setValueAtTime(0.001, slamT);
      slamG.gain.linearRampToValueAtTime(0.42 * intensity, slamT + 0.01);
      slamG.gain.exponentialRampToValueAtTime(0.001, slamT + 0.34);
      slam.connect(slamG);
      slamG.connect(sfxBus);
      slam.start(slamT);
      slam.stop(slamT + 0.36);
    }

    // 2) Lightning crack & thunderclap burst (0.02s & 0.19s)
    const crackTimes = isMajorBoss ? [0.02, 0.19, 0.38] : [0.02, 0.2];
    crackTimes.forEach((offset, idx) => {
      const t = now + offset;
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2800 - idx * 420, t);
      bp.frequency.exponentialRampToValueAtTime(360, t + 0.26);
      bp.Q.setValueAtTime(1.1, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime((idx === 0 ? 0.34 : 0.26) * intensity, t + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(sfxBus);
      nSrc.start(t);
      nSrc.stop(t + 0.3);
    });

    // 3) Abyssal beast roar (0.14s - 1.15s): detuned growling saws through resonant formant filter + LFO
    {
      const roarT = now + 0.14;
      const roarDur = isMajorBoss ? 1.05 : 0.88;
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(isMajorBoss ? 640 : 720, roarT);
      formant.frequency.exponentialRampToValueAtTime(210, roarT + roarDur);
      formant.Q.setValueAtTime(3.2, roarT);

      const roarBus = ctx.createGain();
      roarBus.gain.setValueAtTime(0.001, roarT);
      roarBus.gain.linearRampToValueAtTime(0.28 * intensity, roarT + 0.09);
      roarBus.gain.setValueAtTime(0.24 * intensity, roarT + roarDur * 0.52);
      roarBus.gain.exponentialRampToValueAtTime(0.001, roarT + roarDur);
      formant.connect(roarBus);
      roarBus.connect(sfxBus);

      // Growl LFO modulating pitch slightly
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(26 + depthBoost * 8, roarT);
      lfoGain.gain.setValueAtTime(14, roarT);
      lfo.connect(lfoGain);
      lfo.start(roarT);
      lfo.stop(roarT + roarDur + 0.04);

      const baseRoarFreq = isMajorBoss ? 86 : 98;
      [baseRoarFreq, baseRoarFreq * 1.498, baseRoarFreq * 0.503].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 1.15, roarT);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, roarT + roarDur);
        lfoGain.connect(osc.frequency);
        osc.connect(formant);
        osc.start(roarT);
        osc.stop(roarT + roarDur + 0.04);
      });

      // Breathy roar grit noise layer
      const nRoar = ctx.createBufferSource();
      nRoar.buffer = noiseBuf;
      const nG = ctx.createGain();
      nG.gain.setValueAtTime(0.001, roarT);
      nG.gain.linearRampToValueAtTime(0.22 * intensity, roarT + 0.12);
      nG.gain.exponentialRampToValueAtTime(0.001, roarT + roarDur);
      nRoar.connect(formant);
      nG.connect(sfxBus);
      nRoar.start(roarT);
      nRoar.stop(roarT + roarDur + 0.04);
    }

    // 4) Dramatic dark brass & metallic gong title-call resonance (0.24s)
    {
      const gongT = now + 0.24;
      const chord = isMajorBoss
        ? [110.0, 164.81, 233.08, 329.63] // A2, E3, Bb3 (Phrygian tension), E4
        : [130.81, 196.0, 277.18]; // C3, G3, C#4
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, gongT);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(isMajorBoss ? 2200 : 1650, gongT);
        filt.frequency.exponentialRampToValueAtTime(340, gongT + 0.95);
        g.gain.setValueAtTime(0.001, gongT);
        g.gain.linearRampToValueAtTime(0.11 * intensity, gongT + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, gongT + 1.05);
        osc.connect(filt);
        filt.connect(g);
        g.connect(sfxBus);
        osc.start(gongT);
        osc.stop(gongT + 1.08);
      });
    }
  }

  /** Subtle deep-abyss resonant pulse when descending into deeper zones or starting a deep-floor turn. */
  playAbyssDepthPulseSfx(depthLevel: number, isZoneShift = false): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted() || depthLevel <= 0) return;

    const now = ctx.currentTime;
    const baseFreq = Math.max(46, 82 - depthLevel * 7);
    const dur = isZoneShift ? 0.65 : 0.28;

    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(baseFreq * (isZoneShift ? 1.35 : 1.12), now);
    sub.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isZoneShift ? 0.24 : 0.1, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(g);
    g.connect(sfxBus);
    sub.start(now);
    sub.stop(now + dur + 0.03);

    if (isZoneShift) {
      const shimmerFreqs = [440, 659.25, 880];
      shimmerFreqs.forEach((f, idx) => {
        const t = now + 0.04 + idx * 0.05;
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * (1 - depthLevel * 0.04), t);
        og.gain.setValueAtTime(0.001, t);
        og.gain.linearRampToValueAtTime(0.08, t + 0.025);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(og);
        og.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
  }

  /** Intense transformation roar + rising power surge when Boss enters Phase 2. */
  private playBossPhase2Stinger(): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;

    // 1) Deep sub-bass impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(sfxBus);
    sub.start(now);
    sub.stop(now + 0.6);

    // 2) Rising dissonant-to-power crystal surge
    const notes = [293.66, 349.23, 440.0, 587.33, 880.0];
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.28);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Multi-stage Boss Defeat SFX:
   * 1) Fatal hit-stop impact crack
   * 2) Escalating chain mini-explosions
   * 3) Deep sub-bass cataclysmic boom + filtered noise blast + crystalline shatter
   * 4) Triumphant heroic fanfare chord progression
   */
  playBossDefeatSequence(): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (this.loaded && !this.manager.isMuted()) {
      this.manager.playSfx('hit', { rate: 0.78, volume: 1.0, jitter: 0, minGapMs: 0 });
    }
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;

    // Shared white-noise buffer for explosive blasts & crystalline cracks
    const noiseLen = Math.floor(ctx.sampleRate * 1.1);
    const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    // 1) Fatal impact hit-stop crack (0.0s)
    {
      const crack = ctx.createOscillator();
      const crackGain = ctx.createGain();
      crack.type = 'sawtooth';
      crack.frequency.setValueAtTime(220, now);
      crack.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      crackGain.gain.setValueAtTime(0.42, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      crack.connect(crackGain);
      crackGain.connect(sfxBus);
      crack.start(now);
      crack.stop(now + 0.28);
    }

    // 2) Chain mini-detonations (0.18s, 0.31s, 0.44s, 0.56s)
    const miniTimes = [0.18, 0.31, 0.44, 0.56];
    miniTimes.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135 + idx * 24, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.16);
      g.gain.setValueAtTime(0.32 + idx * 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.2);

      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(650 + idx * 280, t);
      filt.Q.setValueAtTime(1.4, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      nSrc.connect(filt);
      filt.connect(ng);
      ng.connect(sfxBus);
      nSrc.start(t);
      nSrc.stop(t + 0.16);
    });

    // 3) Cataclysmic final boom + shockwave roar (0.68s)
    const boomTime = now + 0.68;
    {
      // Sub-bass shockwave boom
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, boomTime);
      sub.frequency.exponentialRampToValueAtTime(26, boomTime + 0.78);
      subG.gain.setValueAtTime(0.72, boomTime);
      subG.gain.exponentialRampToValueAtTime(0.001, boomTime + 0.92);
      sub.connect(subG);
      subG.connect(sfxBus);
      sub.start(boomTime);
      sub.stop(boomTime + 0.95);

      // Mid-punch sawtooth blast
      const body = ctx.createOscillator();
      const bodyFilt = ctx.createBiquadFilter();
      const bodyG = ctx.createGain();
      body.type = 'sawtooth';
      body.frequency.setValueAtTime(98, boomTime);
      body.frequency.exponentialRampToValueAtTime(28, boomTime + 0.55);
      bodyFilt.type = 'lowpass';
      bodyFilt.frequency.setValueAtTime(920, boomTime);
      bodyFilt.frequency.exponentialRampToValueAtTime(120, boomTime + 0.62);
      bodyG.gain.setValueAtTime(0.38, boomTime);
      bodyG.gain.exponentialRampToValueAtTime(0.001, boomTime + 0.68);
      body.connect(bodyFilt);
      bodyFilt.connect(bodyG);
      bodyG.connect(sfxBus);
      body.start(boomTime);
      body.stop(boomTime + 0.7);

      // Filtered noise explosion roar
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer;
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'lowpass';
      nFilt.frequency.setValueAtTime(2400, boomTime);
      nFilt.frequency.exponentialRampToValueAtTime(160, boomTime + 0.88);
      const nG = ctx.createGain();
      nG.gain.setValueAtTime(0.55, boomTime);
      nG.gain.exponentialRampToValueAtTime(0.001, boomTime + 0.95);
      nSrc.connect(nFilt);
      nFilt.connect(nG);
      nG.connect(sfxBus);
      nSrc.start(boomTime);
      nSrc.stop(boomTime + 0.98);
    }

    // 4) Crystalline aura shatter (0.72s - 1.25s)
    const shatterFreqs = [3520, 2960, 2637, 2349, 2093, 1760, 3136, 2489, 1976, 1568];
    shatterFreqs.forEach((freq, idx) => {
      const t = boomTime + 0.04 + idx * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, t + 0.24);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    // 5) Triumphant heroic fanfare (1.12s - 2.35s)
    const fanfareStart = now + 1.12;
    const fanfareMelody: Array<{ freq: number; offset: number; dur: number; vol: number }> = [
      { freq: 587.33, offset: 0.0, dur: 0.14, vol: 0.18 }, // D5
      { freq: 739.99, offset: 0.12, dur: 0.14, vol: 0.19 }, // F#5
      { freq: 880.0, offset: 0.24, dur: 0.16, vol: 0.21 }, // A5
      { freq: 1174.66, offset: 0.38, dur: 0.78, vol: 0.24 }, // D6 (heroic peak)
    ];
    for (const note of fanfareMelody) {
      const t = fanfareStart + note.offset;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note.freq, t);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2800, t);
      filt.frequency.exponentialRampToValueAtTime(1100, t + note.dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(note.vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + note.dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + note.dur + 0.04);
    }

    // Warm triumphant chord pad beneath the peak D6 note
    const chordTime = fanfareStart + 0.38;
    const chordFreqs = [293.66, 369.99, 440.0, 587.33]; // D major triad + octave
    for (const freq of chordFreqs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, chordTime);
      g.gain.setValueAtTime(0.001, chordTime);
      g.gain.linearRampToValueAtTime(0.13, chordTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, chordTime + 0.92);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(chordTime);
      osc.stop(chordTime + 0.96);
    }
  }

  /** Sparkly celebratory chime for rare/epic reward & treasure reveal moments. */
  playRewardRevealChime(kind: 'rare' | 'epic' | 'treasure'): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'treasure'
        ? [880.0, 1174.66, 1479.98, 1760.0]
        : kind === 'epic'
          ? [783.99, 1046.5, 1318.51, 1567.98]
          : [659.25, 880.0, 1174.66];

    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(kind === 'treasure' ? 0.16 : 0.12, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Mystical shimmering chord & crystalline arpeggio when choosing an Abyssal Blessing. */
  playAbyssBlessingSelect(): void {
    if (this.manager.isMuted()) return;
    if (this.loaded) {
      this.manager.playSfx('upgrade', {
        rate: 1.08,
        volume: 0.72,
        jitter: 0.015,
        minGapMs: 25,
      });
    }

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    const now = ctx.currentTime;

    // 1) Ethereal harmonic swell pad (E minor 9 / mystical Lydian shimmer)
    const padFreqs = [329.63, 493.88, 659.25, 739.99];
    padFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 0.75);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.09, now + 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.88);
    });

    // 2) Ascending starlight crystal arpeggio
    const arpNotes = [659.25, 880.0, 987.77, 1318.51, 1479.98, 1975.53];
    arpNotes.forEach((freq, idx) => {
      const t = now + idx * 0.052;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.36);

      // Soft bell overtone
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(freq * 2, t);
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(0.04, t + 0.008);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      bell.connect(bg);
      bg.connect(sfxBus);
      bell.start(t);
      bell.stop(t + 0.2);
    });
  }

  /** Dramatic fiery resurgence chime when Indomitable Soul prevents lethal damage. */
  playIndomitableRevive(): void {
    if (this.manager.isMuted()) return;
    if (this.loaded) {
      this.manager.playSfx('upgrade', { rate: 0.92, volume: 0.9, jitter: 0.01 });
    }
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const notes = [440.0, 554.37, 659.25, 880.0, 1108.73];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  /** Smoothly resumes the cave exploration BGM after a boss defeat celebration. */
  resumeCaveBgmSoft(): void {
    if (!this.loaded || this.currentBgmMode !== 'cave') return;
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_cave', { loop: true, volume: 0.38, fadeMs: 700 });
    }
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && this.loaded) {
      if (this.currentBgmMode === 'boss' || this.currentBgmMode === 'climax') {
        if (!this.bossSource && this.bossSynthTimer === null) {
          void this.activateSpecialBgmPlayback(this.currentBgmMode);
        }
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm_cave', { loop: true, volume: 0.38 });
      }
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
