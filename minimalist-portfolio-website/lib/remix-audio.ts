/**
 * Tiny Web Audio groove engine for the remix station teaser.
 * Everything is synthesized: kick, hi-hat, clap, bass. No audio files.
 *
 * Signal chain:
 *   voices -> drumBus/bassBus -> low / mid / high bands (Isolate kills)
 *          -> lowpass -> highpass (Scene FX) -> sceneGain -> master -> analyser -> out
 *   riser noise -> riserGain -> highpass (so it follows the Build Up sweep)
 */

export const BPM = 124;
const STEPS = 16; // 16th notes per bar
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12; // seconds

export type Band = "low" | "mid" | "high";
export type RollRate = 2 | 4 | 8; // 1/2, 1/4, 1/8 beat

// Patterns (16 steps)
const KICK = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const HAT = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1];
const CLAP = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
// Bass: semitone offsets from A1 (55 Hz), null = rest
const BASS: (number | null)[] = [null, null, 0, null, null, null, 0, 12, null, null, 3, null, null, null, 5, null];

export class RemixEngine {
  readonly ctx: AudioContext;
  readonly analyser: AnalyserNode;
  private master: GainNode;
  private sceneGain: GainNode;
  private lowpass: BiquadFilterNode;
  private highpass: BiquadFilterNode;
  private bands: Record<Band, GainNode>;
  private drumBus: GainNode;
  private bassBus: GainNode;
  private riserGain: GainNode;
  private riserSrc: AudioBufferSourceNode | null = null;
  private noise: AudioBuffer;

  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private scene = 0; // -1 (Break Down) .. 0 .. +1 (Build Up)
  private roll: RollRate | null = null;
  private rollNext = 0;
  private snareRollNext = 0;

  /** Called (roughly) when each step plays, for the visualizer. */
  onStep: ((step: number) => void) | null = null;

  constructor() {
    const Ctx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.75;
    this.master.connect(this.analyser).connect(ctx.destination);

    this.sceneGain = ctx.createGain();
    this.sceneGain.connect(this.master);

    this.highpass = ctx.createBiquadFilter();
    this.highpass.type = "highpass";
    this.highpass.frequency.value = 20;
    this.highpass.Q.value = 0.9;
    this.highpass.connect(this.sceneGain);

    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = "lowpass";
    this.lowpass.frequency.value = 20000;
    this.lowpass.Q.value = 0.9;
    this.lowpass.connect(this.highpass);

    // 3-band split for Isolate: low < 250 Hz, mid 250..3k, high > 3k
    const input = ctx.createGain();
    const mk = (type: BiquadFilterType, f: number, q = 0.7) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    };
    const lowF = mk("lowpass", 250);
    const midF1 = mk("highpass", 250);
    const midF2 = mk("lowpass", 3000);
    const highF = mk("highpass", 3000);
    this.bands = { low: ctx.createGain(), mid: ctx.createGain(), high: ctx.createGain() };
    input.connect(lowF).connect(this.bands.low).connect(this.lowpass);
    input.connect(midF1).connect(midF2).connect(this.bands.mid).connect(this.lowpass);
    input.connect(highF).connect(this.bands.high).connect(this.lowpass);

    this.drumBus = ctx.createGain();
    this.drumBus.connect(input);
    this.bassBus = ctx.createGain();
    this.bassBus.gain.value = 0.55;
    this.bassBus.connect(input);

    this.riserGain = ctx.createGain();
    this.riserGain.gain.value = 0;
    this.riserGain.connect(this.highpass);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  get playing() {
    return this.timer !== null;
  }

  private get stepDur() {
    return 60 / BPM / 4;
  }

  async start() {
    if (this.timer) return;
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    this.startRiser();
    this.timer = setInterval(() => this.schedule(), LOOKAHEAD_MS);
    this.schedule();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stopRiser();
  }

  async dispose() {
    this.stop();
    this.onStep = null;
    try {
      await this.ctx.close();
    } catch {
      /* already closed */
    }
  }

  /** -1 = full Break Down, 0 = neutral, +1 = full Build Up */
  setScene(v: number) {
    this.scene = Math.max(-1, Math.min(1, v));
    const t = this.ctx.currentTime;
    const ramp = 0.05;
    const down = Math.max(0, -this.scene);
    const up = Math.max(0, this.scene);
    // Break Down: lowpass 20 kHz -> 250 Hz (exponential), volume dips to 55%
    this.lowpass.frequency.setTargetAtTime(20000 * Math.pow(250 / 20000, down), t, ramp);
    this.lowpass.Q.setTargetAtTime(0.9 + down * 6, t, ramp);
    // Build Up: highpass 20 Hz -> 1.8 kHz
    this.highpass.frequency.setTargetAtTime(20 * Math.pow(1800 / 20, up), t, ramp);
    this.highpass.Q.setTargetAtTime(0.9 + up * 5, t, ramp);
    this.sceneGain.gain.setTargetAtTime(1 - down * 0.45, t, ramp);
    this.riserGain.gain.setTargetAtTime(up * up * 0.35, t, ramp);
  }

  setBandKilled(band: Band, killed: boolean) {
    this.bands[band].gain.setTargetAtTime(killed ? 0 : 1, this.ctx.currentTime, 0.015);
  }

  setRoll(rate: RollRate | null) {
    this.roll = rate;
    this.rollNext = 0;
  }

  // ----- scheduling -----

  private schedule() {
    const horizon = this.ctx.currentTime + SCHEDULE_AHEAD;
    while (this.nextTime < horizon) {
      this.playStep(this.step, this.nextTime);
      const s = this.step;
      const when = this.nextTime;
      const delay = Math.max(0, (when - this.ctx.currentTime) * 1000);
      setTimeout(() => this.onStep?.(s), delay);
      this.nextTime += this.stepDur;
      this.step = (this.step + 1) % STEPS;
    }
  }

  private playStep(step: number, t: number) {
    const beat = 60 / BPM;

    // Bass always runs (rolls only affect drums).
    const semi = BASS[step];
    if (semi !== null) this.bass(t, 55 * Math.pow(2, semi / 12));

    if (this.roll) {
      // X-Pad roll: retrigger kick + clap at the chosen division, replacing the pattern.
      const interval = beat / this.roll;
      if (this.rollNext < t - this.stepDur) this.rollNext = t;
      while (this.rollNext < t + this.stepDur) {
        this.kick(this.rollNext, 0.8);
        this.clap(this.rollNext, 0.5);
        this.rollNext += interval;
      }
      if (HAT[step]) this.hat(t);
      return;
    }

    if (KICK[step]) this.kick(t);
    if (HAT[step]) this.hat(t, step % 4 === 2 ? 0.28 : 0.16);
    if (CLAP[step]) this.clap(t);

    // Build Up: snare roll that speeds up as the knob goes right.
    const up = Math.max(0, this.scene);
    if (up > 0.15) {
      const div = up > 0.8 ? 8 : up > 0.5 ? 4 : 2; // per beat
      const interval = beat / div;
      if (this.snareRollNext < t - this.stepDur) this.snareRollNext = t;
      while (this.snareRollNext < t + this.stepDur) {
        this.clap(this.snareRollNext, 0.15 + up * 0.35, true);
        this.snareRollNext += interval;
      }
    }
  }

  // ----- voices -----

  private kick(t: number, vel = 1) {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(g).connect(this.drumBus);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  private hat(t: number, vel = 0.2) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp).connect(g).connect(this.drumBus);
    src.start(t, Math.random());
    src.stop(t + 0.06);
  }

  private clap(t: number, vel = 0.6, snare = false) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = snare ? 1800 : 1200;
    bp.Q.value = snare ? 0.8 : 1.2;
    const g = ctx.createGain();
    const len = snare ? 0.09 : 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.003);
    if (!snare) {
      // little flam for a clap feel
      g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.012);
      g.gain.exponentialRampToValueAtTime(vel * 0.9, t + 0.016);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp).connect(g).connect(this.drumBus);
    src.start(t, Math.random());
    src.stop(t + len + 0.02);
  }

  private bass(t: number, freq: number) {
    const { ctx } = this;
    const dur = this.stepDur * 1.6;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 6;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp).connect(g).connect(this.bassBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private startRiser() {
    this.stopRiser();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.connect(this.riserGain);
    src.start();
    this.riserSrc = src;
  }

  private stopRiser() {
    try {
      this.riserSrc?.stop();
    } catch {
      /* not started */
    }
    this.riserSrc?.disconnect();
    this.riserSrc = null;
  }
}
