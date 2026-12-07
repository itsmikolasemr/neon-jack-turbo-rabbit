/**
 * Synthesized Retro-Modern Web Audio Engine.
 * Generates punchy arcade SFX and an energetic 138-BPM Crystal Jungle chiptune-synth groove
 * with zero external audio asset dependencies and safe iOS Safari AudioContext unlocking.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicEnabled = true;
  private bgmPlaying = false;
  private bgmStep = 0;
  private bgmTimer: number | null = null;
  private nextNoteTime = 0;
  private gemCombo = 0;
  private lastGemTime = 0;

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.75;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.musicEnabled ? 0.34 : 0;
      this.bgmGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.34 : 0, this.ctx.currentTime, 0.04);
    }
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  startMusic(): void {
    this.unlock();
    if (!this.ctx || this.bgmPlaying) return;
    this.bgmPlaying = true;
    this.bgmStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.bgmTimer = window.setInterval(() => this.scheduleMusic(), 28);
  }

  stopMusic(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // ==================== PROCEDURAL SFX ====================

  playJump(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.11);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playHelicopterStart(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  /** Soft rhythmic air-flutter pulse played periodically while Helicopter Ears are spinning */
  playHelicopterWhir(phaseIndex: number): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    // Soft low-passed noise swoosh + warm airy sine puff
    if (this.noiseBuffer) {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(phaseIndex % 2 === 0 ? 520 : 640, t);
      filter.Q.value = 2.6;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(filter).connect(g).connect(this.sfxGain!);
      src.start(t);
      src.stop(t + 0.065);
    }

    const osc = this.ctx!.createOscillator();
    const og = this.ctx!.createGain();
    osc.type = 'triangle';
    const base = phaseIndex % 2 === 0 ? 210 : 245;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, t + 0.045);
    og.gain.setValueAtTime(0.065, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(og).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  playCrateHit(isCrystal = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.playTone(isCrystal ? 1120 : 210, isCrystal ? 'triangle' : 'square', t, 0.06, 0.16);
  }

  playCrateBreak(isCrystal = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    if (isCrystal) {
      this.playTone(880, 'triangle', t, 0.08, 0.18);
      this.playTone(1320, 'sine', t + 0.03, 0.12, 0.18);
      this.playTone(1760, 'sine', t + 0.06, 0.14, 0.14);
      this.playNoiseBurst(0.14, 3400, 0.15);
    } else {
      this.playTone(190, 'sawtooth', t, 0.11, 0.22);
      this.playTone(115, 'square', t + 0.03, 0.12, 0.18);
      this.playNoiseBurst(0.16, 980, 0.22);
    }
  }

  /** Shimmering ascending harp & bell sparkle chime for Magic Top Hat warps */
  playMagicWarp(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const harp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    harp.forEach((f, i) => {
      this.playTone(f, 'sine', t + i * 0.038, 0.22, 0.16);
      this.playTone(f * 0.5, 'triangle', t + i * 0.038, 0.16, 0.09);
    });
  }

  playVineGrab(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.playTone(320, 'triangle', t, 0.06, 0.12);
    this.playNoiseBurst(0.07, 1600, 0.1);
  }

  playSpeedTube(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(1480, t + 0.24);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  playMushroomBounce(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.24);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  playSpring(diagonal = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const osc2 = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    const base = diagonal ? 220 : 180;
    const peak = diagonal ? 1120 : 940;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(peak, t + 0.22);
    osc2.frequency.setValueAtTime(base * 1.5, t);
    osc2.frequency.exponentialRampToValueAtTime(peak * 1.25, t + 0.26);

    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    osc2.connect(g);
    g.connect(this.sfxGain!);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.29);
    osc2.stop(t + 0.29);
  }

  playBoost(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(1240, t + 0.18);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  playBlaster(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1180, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.085);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  playBouncerShoot(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.11);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.125);
  }

  playBouncerRicochet(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(860, t + 0.06);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  playToasterFlame(): void {
    if (!this.ready() || !this.noiseBuffer) return;
    const t = this.ctx!.currentTime;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650 + Math.random() * 450, t);
    filter.Q.value = 1.6;
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(filter).connect(g).connect(this.sfxGain!);
    src.start(t);
    src.stop(t + 0.12);
  }

  playMissileLaunch(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.14);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.17);
    this.playNoiseBurst(0.13, 1400, 0.16);
  }

  playBirdShot(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  playEnemyHit(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.055);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  playExplosion(big = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(big ? 150 : 190, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + (big ? 0.3 : 0.2));
    g.gain.setValueAtTime(big ? 0.34 : 0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.32 : 0.22));
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + (big ? 0.34 : 0.23));
    this.playNoiseBurst(big ? 0.28 : 0.18, big ? 480 : 720, big ? 0.28 : 0.2);
  }

  playGem(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    if (t - this.lastGemTime < 0.75) {
      this.gemCombo = Math.min(8, this.gemCombo + 1);
    } else {
      this.gemCombo = 0;
    }
    this.lastGemTime = t;
    const semitone = [0, 2, 4, 7, 9, 12, 14, 16, 19][this.gemCombo] ?? 0;
    const freq = 660 * Math.pow(2, semitone / 12);
    this.playTone(freq, 'triangle', t, 0.08, 0.19);
    this.playTone(freq * 1.5, 'sine', t + 0.045, 0.09, 0.14);
  }

  playHeal(golden = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const notes = golden ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 'triangle', t + idx * 0.055, 0.14, 0.2);
    });
  }

  playPowerup(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this.playTone(n, 'square', t + idx * 0.048, 0.12, 0.14);
    });
  }

  playWeaponSwitch(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.playTone(540, 'square', t, 0.04, 0.12);
    this.playTone(810, 'square', t + 0.035, 0.05, 0.12);
  }

  playHurt(shieldAbsorbed = false): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    if (shieldAbsorbed) {
      this.playTone(920, 'sine', t, 0.12, 0.24);
      this.playTone(460, 'triangle', t + 0.05, 0.18, 0.22);
      this.playNoiseBurst(0.14, 2400, 0.14);
      return;
    }
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.linearRampToValueAtTime(110, t + 0.24);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  playCheckpoint(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 'square', t + i * 0.075, 0.18, 0.16);
      this.playTone(n * 0.5, 'triangle', t + i * 0.075, 0.18, 0.16);
    });
  }

  playVictory(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const melody = [
      { f: 523.25, d: 0.11 },
      { f: 659.25, d: 0.11 },
      { f: 783.99, d: 0.11 },
      { f: 1046.5, d: 0.22 },
      { f: 880.0, d: 0.12 },
      { f: 1046.5, d: 0.36 },
    ];
    let offset = 0;
    for (const note of melody) {
      this.playTone(note.f, 'square', t + offset, note.d * 0.95, 0.17);
      this.playTone(note.f * 0.5, 'triangle', t + offset, note.d * 0.95, 0.18);
      offset += note.d;
    }
  }

  // ==================== CHIPTUNE-MODERN SEQUENCER ====================
  // 138 BPM energetic Jazz Jackrabbit inspired funk-action loop (32 16th-note steps)
  private scheduleMusic(): void {
    if (!this.ctx || !this.bgmPlaying || !this.bgmGain) return;
    const stepDur = 60 / 138 / 4; // 16th note
    while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
      this.triggerBgmStep(this.bgmStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 64;
    }
  }

  private triggerBgmStep(step: number, time: number, dur: number): void {
    if (!this.ctx || !this.bgmGain || !this.musicEnabled) return;
    const s = step % 32;
    const barShift = step >= 32 ? 1 : 0;

    // Funky slap-synth bassline in E minor / D / C / B progression
    const bassA = [
      40, 0, 40, 52, 0, 40, 43, 45,
      47, 0, 47, 59, 0, 45, 43, 40,
      36, 0, 36, 48, 0, 36, 38, 40,
      38, 0, 38, 50, 47, 0, 45, 43,
    ];
    const bassB = [
      40, 0, 40, 52, 47, 0, 43, 45,
      43, 0, 43, 55, 0, 45, 47, 50,
      45, 0, 45, 57, 0, 43, 40, 38,
      38, 40, 43, 45, 47, 0, 50, 47,
    ];
    const bassMidi = (barShift === 0 ? bassA : bassB)[s];
    if (bassMidi > 0) {
      this.playBgmBass(midiToHz(bassMidi), time, dur * 0.9);
    }

    // Energetic chiptune lead melody
    const leadA = [
      76, 0, 79, 0, 83, 0, 79, 76,
      74, 0, 76, 79, 0, 0, 74, 0,
      72, 0, 76, 0, 79, 0, 76, 72,
      74, 0, 79, 0, 81, 79, 76, 0,
    ];
    const leadB = [
      83, 0, 86, 0, 88, 0, 86, 83,
      79, 0, 83, 86, 0, 83, 79, 0,
      81, 0, 83, 0, 86, 0, 83, 81,
      79, 76, 74, 76, 79, 0, 83, 0,
    ];
    const leadMidi = (barShift === 0 ? leadA : leadB)[s];
    if (leadMidi > 0) {
      this.playBgmLead(midiToHz(leadMidi), time, dur * 1.45);
    }

    // Shimmering crystal arpeggio pulse on offbeats
    const arpChords = [
      [64, 67, 71, 76],
      [62, 66, 69, 74],
      [60, 64, 67, 72],
      [62, 67, 71, 74],
    ];
    const chord = arpChords[Math.floor(s / 8)];
    if (s % 2 === 1) {
      const note = chord[(s >> 1) % chord.length];
      this.playBgmArp(midiToHz(note), time, dur * 0.8);
    }

    // Driving retro-modern drums
    const beat = s % 8;
    if (beat === 0 || beat === 3 || (s === 22)) {
      this.playDrumKick(time);
    }
    if (beat === 4) {
      this.playDrumSnare(time);
    }
    if (s % 2 === 0) {
      this.playDrumHat(time, beat === 2 || beat === 6 ? 0.08 : 0.045);
    }
  }

  private playBgmBass(freq: number, time: number, dur: number): void {
    const osc = this.ctx!.createOscillator();
    const filter = this.ctx!.createBiquadFilter();
    const g = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, time);
    filter.frequency.exponentialRampToValueAtTime(280, time + dur);
    g.gain.setValueAtTime(0.32, time);
    g.gain.exponentialRampToValueAtTime(0.01, time + dur);
    osc.connect(filter).connect(g).connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playBgmLead(freq: number, time: number, dur: number): void {
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.11, time);
    g.gain.exponentialRampToValueAtTime(0.008, time + dur);
    osc.connect(g).connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playBgmArp(freq: number, time: number, dur: number): void {
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.085, time);
    g.gain.exponentialRampToValueAtTime(0.005, time + dur);
    osc.connect(g).connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playDrumKick(time: number): void {
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    g.gain.setValueAtTime(0.42, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    osc.connect(g).connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  private playDrumSnare(time: number): void {
    if (!this.noiseBuffer) return;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.2, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    src.connect(filter).connect(g).connect(this.bgmGain!);
    src.start(time);
    src.stop(time + 0.1);
  }

  private playDrumHat(time: number, vol: number): void {
    if (!this.noiseBuffer) return;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
    src.connect(filter).connect(g).connect(this.bgmGain!);
    src.start(time);
    src.stop(time + 0.04);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    time: number,
    dur: number,
    volume: number
  ): void {
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g).connect(this.sfxGain!);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playNoiseBurst(dur: number, filterFreq: number, volume: number): void {
    if (!this.noiseBuffer || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private ready(): boolean {
    return Boolean(this.ctx && this.sfxGain && !this.muted && this.ctx.state === 'running');
  }
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
