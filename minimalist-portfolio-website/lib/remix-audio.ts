/**
 * Web Audio groove engine for the remix station teaser: a 4-bar deep house loop at 124 BPM,
 * fully synthesized (no audio files).
 *
 * Signal chain:
 *   kick / hats / clap / perc  -> drumBus ┐
 *   bass (2 detuned saws + sub) -> bassBus ├-> input -> Isolate (3 Linkwitz-Riley bands)
 *   chord stabs + pad           -> musicBus┘        -> lowpass -> highpass (Scene FX)
 *   sends: reverb (convolver) + ping-pong delay ────┘        -> sceneGain -> glue comp
 *                                                             -> limiter -> master -> out
 *   bassBus and musicBus are ducked by every kick (sidechain), which gives the pump.
 *   Build Up adds a noise riser, a snare roll and more reverb.
 */

export const BPM = 124;
const STEPS = 16; // 16th notes per bar
const BARS = 4;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12; // seconds
const SWING = 0.12; // share of a 16th that off-beat 16ths are pushed late

export type Band = "low" | "mid" | "high";
export type RollRate = 2 | 4 | 8; // 1/2, 1/4, 1/8 beat

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// Drums (16 steps)
const KICK = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const OPEN_HAT = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0];
const CLOSED_HAT = [0.5, 0.25, 0, 0.35, 0.5, 0.25, 0, 0.35, 0.5, 0.25, 0, 0.35, 0.5, 0.3, 0, 0.45];
const CLAP = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const RIM = [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// Harmony: Am9 | Am9 | Fmaj9 | G6/9  (MIDI notes for the stab voicing, bass root)
const CHORDS: { notes: number[]; root: number }[] = [
  { notes: [60, 64, 67, 71], root: 33 }, // A: C E G B
  { notes: [60, 64, 67, 71], root: 33 },
  { notes: [60, 64, 67, 69], root: 29 }, // F: C E G A
  { notes: [62, 64, 67, 71], root: 31 }, // G: D E G B
];
// Stabs on the off-beats, with a push into the next bar.
const STAB = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// Bass: offset from the bar's root (semitones), length in 16ths; null = rest.
const BASS: ([number, number] | null)[] = [
  null, null, [0, 2], null, null, null, [0, 1], [12, 1],
  null, null, [0, 2], null, null, [7, 1], [10, 1], null,
];

export class RemixEngine {
  readonly ctx: BaseAudioContext;
  readonly analyser: AnalyserNode;
  private master: GainNode;
  private sceneGain: GainNode;
  private lowpass: BiquadFilterNode;
  private highpass: BiquadFilterNode;
  private bands: Record<Band, GainNode>;
  private input: GainNode;
  private drumBus: GainNode;
  private bassBus: GainNode;
  private musicBus: GainNode;
  private bassDuck: GainNode;
  private musicDuck: GainNode;
  private reverbSend: GainNode;
  private reverbReturn: GainNode;
  private delaySend: GainNode;
  private riserGain: GainNode;
  private riserFilter: BiquadFilterNode;
  private riserSrc: AudioBufferSourceNode | null = null;
  private noise: AudioBuffer;
  private kickShaper: WaveShaperNode;

  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private bar = 0;
  private scene = 0; // -1 (Break Down) .. 0 .. +1 (Build Up)
  private roll: RollRate | null = null;
  private rollNext = 0;
  private snareRollNext = 0;

  /** Called (roughly) when each step plays, for the visualizer. */
  onStep: ((step: number) => void) | null = null;

  constructor(context?: BaseAudioContext) {
    const Ctx =
      typeof window !== "undefined"
        ? (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)
        : undefined;
    this.ctx = context ?? new Ctx!();
    const ctx = this.ctx;

    // ----- master: glue compressor -> limiter -> analyser -> out -----
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -16;
    glue.knee.value = 8;
    glue.ratio.value = 2.5;
    glue.attack.value = 0.015;
    glue.release.value = 0.18;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;
    glue.connect(limiter).connect(this.master).connect(this.analyser).connect(ctx.destination);

    this.sceneGain = ctx.createGain();
    this.sceneGain.connect(glue);

    this.highpass = ctx.createBiquadFilter();
    this.highpass.type = "highpass";
    this.highpass.frequency.value = 20;
    this.highpass.Q.value = 0.7;
    this.highpass.connect(this.sceneGain);

    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = "lowpass";
    this.lowpass.frequency.value = 20000;
    this.lowpass.Q.value = 0.7;
    this.lowpass.connect(this.highpass);

    // ----- Isolate: 3 bands with Linkwitz-Riley (2 x Butterworth) crossovers at 220 Hz / 2.8 kHz,
    // which sum back flat, so the groove sounds the same when nothing is killed. -----
    this.input = ctx.createGain();
    const bw = (type: BiquadFilterType, f: number) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = Math.SQRT1_2;
      return b;
    };
    const lr = (type: BiquadFilterType, f: number): [AudioNode, AudioNode] => {
      const a = bw(type, f);
      const b = bw(type, f);
      a.connect(b);
      return [a, b];
    };
    this.bands = { low: ctx.createGain(), mid: ctx.createGain(), high: ctx.createGain() };
    const [lowIn, lowOut] = lr("lowpass", 220);
    const [midHpIn, midHpOut] = lr("highpass", 220);
    const [midLpIn, midLpOut] = lr("lowpass", 2800);
    const [highIn, highOut] = lr("highpass", 2800);
    this.input.connect(lowIn);
    lowOut.connect(this.bands.low).connect(this.lowpass);
    this.input.connect(midHpIn);
    midHpOut.connect(midLpIn);
    midLpOut.connect(this.bands.mid).connect(this.lowpass);
    this.input.connect(highIn);
    highOut.connect(this.bands.high).connect(this.lowpass);

    // ----- buses -----
    this.drumBus = ctx.createGain();
    this.drumBus.gain.value = 0.9;
    this.drumBus.connect(this.input);

    this.bassDuck = ctx.createGain();
    this.bassBus = ctx.createGain();
    this.bassBus.gain.value = 0.4;
    this.bassBus.connect(this.bassDuck).connect(this.input);

    this.musicDuck = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 1;
    this.musicBus.connect(this.musicDuck).connect(this.input);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // ----- reverb: a generated stereo plate-ish impulse, returned into the isolate/scene chain -----
    const convolver = ctx.createConvolver();
    convolver.buffer = this.impulse(2.2, 3.2);
    const revPre = bw("highpass", 350);
    const revTone = bw("lowpass", 6500);
    this.reverbSend = ctx.createGain();
    this.reverbReturn = ctx.createGain();
    this.reverbReturn.gain.value = 0.32;
    this.reverbSend.connect(revPre).connect(convolver).connect(revTone).connect(this.reverbReturn).connect(this.input);

    // ----- ping-pong delay, dotted 1/8, darker on every repeat -----
    const beat = 60 / BPM;
    this.delaySend = ctx.createGain();
    const dl = ctx.createDelay(2);
    const dr = ctx.createDelay(2);
    dl.delayTime.value = beat * 0.75;
    dr.delayTime.value = beat * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const fbTone = bw("lowpass", 3200);
    const fbLow = bw("highpass", 300);
    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.7;
    panR.pan.value = 0.7;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.45;
    this.delaySend.connect(fbLow).connect(dl);
    dl.connect(panL).connect(delayOut);
    dl.connect(fbTone).connect(dr);
    dr.connect(panR).connect(delayOut);
    dr.connect(fb).connect(dl);
    delayOut.connect(this.input);

    // ----- kick saturation: gentle tanh for weight on small speakers -----
    this.kickShaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
    }
    this.kickShaper.curve = curve;
    this.kickShaper.oversample = "2x";
    this.kickShaper.connect(this.drumBus);

    // ----- riser: band-passed noise that opens up with Build Up -----
    this.riserFilter = ctx.createBiquadFilter();
    this.riserFilter.type = "bandpass";
    this.riserFilter.frequency.value = 600;
    this.riserFilter.Q.value = 1.4;
    this.riserGain = ctx.createGain();
    this.riserGain.gain.value = 0;
    this.riserFilter.connect(this.riserGain);
    this.riserGain.connect(this.sceneGain);
    this.riserGain.connect(this.reverbSend);
  }

  get playing() {
    return this.timer !== null;
  }

  private get stepDur() {
    return 60 / BPM / 4;
  }

  async start() {
    if (this.timer) return;
    const live = this.ctx as AudioContext;
    if (live.state === "suspended" && "resume" in live) await live.resume();
    this.step = 0;
    this.bar = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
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
      await (this.ctx as AudioContext).close?.();
    } catch {
      /* already closed */
    }
  }

  /** Schedules `bars` bars from time 0 into an OfflineAudioContext (used to test the mix). */
  renderOffline(bars: number) {
    this.startRiser();
    this.nextTime = 0.02;
    this.scheduleUntil(bars * STEPS * this.stepDur);
  }

  /** -1 = full Break Down, 0 = neutral, +1 = full Build Up */
  setScene(v: number) {
    this.scene = Math.max(-1, Math.min(1, v));
    const t = this.ctx.currentTime;
    const ramp = 0.06;
    const down = Math.max(0, -this.scene);
    const up = Math.max(0, this.scene);
    // Break Down: lowpass 20 kHz -> 280 Hz with a little resonance, volume dips slightly.
    this.lowpass.frequency.setTargetAtTime(20000 * Math.pow(280 / 20000, down), t, ramp);
    this.lowpass.Q.setTargetAtTime(0.7 + down * 3.5, t, ramp);
    // Build Up: highpass 20 Hz -> 1.4 kHz, more reverb, riser and snare roll (in playStep).
    this.highpass.frequency.setTargetAtTime(20 * Math.pow(1400 / 20, up), t, ramp);
    this.highpass.Q.setTargetAtTime(0.7 + up * 2.5, t, ramp);
    this.sceneGain.gain.setTargetAtTime(1 - down * 0.25 - up * 0.1, t, ramp);
    this.reverbReturn.gain.setTargetAtTime(0.32 + up * 0.45, t, ramp);
    this.riserGain.gain.setTargetAtTime(up * up * 0.22, t, ramp);
    this.riserFilter.frequency.setTargetAtTime(500 * Math.pow(16, up), t, 0.15);
  }

  setBandKilled(band: Band, killed: boolean) {
    this.bands[band].gain.setTargetAtTime(killed ? 0 : 1, this.ctx.currentTime, 0.012);
  }

  setRoll(rate: RollRate | null) {
    this.roll = rate;
    this.rollNext = 0;
  }

  // ----- scheduling -----

  private schedule() {
    this.scheduleUntil(this.ctx.currentTime + SCHEDULE_AHEAD);
  }

  private scheduleUntil(horizon: number) {
    while (this.nextTime < horizon) {
      const swing = this.step % 2 === 1 ? this.stepDur * SWING : 0;
      this.playStep(this.step, this.nextTime + swing);
      const s = this.step;
      const delay = Math.max(0, (this.nextTime - this.ctx.currentTime) * 1000);
      if (this.onStep) setTimeout(() => this.onStep?.(s), delay);
      this.nextTime += this.stepDur;
      this.step = (this.step + 1) % STEPS;
      if (this.step === 0) this.bar = (this.bar + 1) % BARS;
    }
  }

  private playStep(step: number, t: number) {
    const beat = 60 / BPM;
    const chord = CHORDS[this.bar];
    const lastBar = this.bar === BARS - 1;

    // Music always runs (rolls only affect drums).
    const b = BASS[step];
    if (b) this.bass(t, midi(chord.root + b[0]), b[1] * this.stepDur);
    if (STAB[step]) this.stab(t, chord.notes, step === 15 ? 0.7 : 1);
    if (step === 0) this.pad(t, chord.notes, STEPS * this.stepDur);

    if (this.roll) {
      // X-Pad roll: retrigger kick + clap at the chosen division, replacing the pattern.
      const interval = beat / this.roll;
      if (this.rollNext < t - this.stepDur) this.rollNext = t;
      while (this.rollNext < t + this.stepDur) {
        this.kick(this.rollNext, 0.75);
        this.clap(this.rollNext, 0.45);
        this.rollNext += interval;
      }
      if (CLOSED_HAT[step]) this.hat(t, CLOSED_HAT[step] * 0.34, false);
      return;
    }

    if (KICK[step]) this.kick(t);
    if (OPEN_HAT[step]) this.hat(t, 0.38, true);
    if (CLOSED_HAT[step]) this.hat(t, CLOSED_HAT[step] * 0.34, false);
    if (CLAP[step]) this.clap(t);
    if (RIM[step] || (lastBar && step === 13)) this.rim(t, 0.35);

    // Build Up: snare roll that speeds up as the knob goes right.
    const up = Math.max(0, this.scene);
    if (up > 0.15) {
      const div = up > 0.8 ? 8 : up > 0.5 ? 4 : 2; // per beat
      const interval = beat / div;
      if (this.snareRollNext < t - this.stepDur) this.snareRollNext = t;
      while (this.snareRollNext < t + this.stepDur) {
        this.snare(this.snareRollNext, 0.12 + up * 0.3);
        this.snareRollNext += interval;
      }
    }
  }

  // ----- voices -----

  private env(g: AudioParam, t: number, peak: number, attack: number, decay: number) {
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(peak, t + attack);
    g.setTargetAtTime(0, t + attack, decay / 4);
  }

  private duck(t: number) {
    // Sidechain: pull bass and music down on the kick, then let them breathe back.
    for (const [g, depth] of [
      [this.bassDuck.gain, 0.25],
      [this.musicDuck.gain, 0.45],
    ] as const) {
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(depth, t + 0.006);
      g.setTargetAtTime(1, t + 0.03, 0.07);
    }
  }

  private kick(t: number, vel = 0.85) {
    const { ctx } = this;
    this.duck(t);
    // Body: sine with a fast pitch drop.
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.075);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.002);
    g.gain.setValueAtTime(vel, t + 0.03);
    g.gain.setTargetAtTime(0, t + 0.03, 0.09);
    osc.connect(g).connect(this.kickShaper);
    osc.start(t);
    osc.stop(t + 0.6);
    // Click: a few ms of filtered noise so it cuts through on laptop speakers.
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 3500;
    hp.Q.value = 0.8;
    const ng = ctx.createGain();
    this.env(ng.gain, t, 0.35 * vel, 0.0008, 0.012);
    n.connect(hp).connect(ng).connect(this.drumBus);
    n.start(t, Math.random());
    n.stop(t + 0.03);
  }

  /** 808-style metallic hat: six square oscillators at inharmonic ratios, band-passed. */
  private hat(t: number, vel: number, open: boolean) {
    const { ctx } = this;
    const out = ctx.createGain();
    this.env(out.gain, t, vel, 0.001, open ? 0.22 : 0.045);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 10500;
    bp.Q.value = 0.6;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const pan = ctx.createStereoPanner();
    pan.pan.value = open ? 0.18 : -0.12;
    const mix = ctx.createGain();
    mix.gain.value = 0.45;
    mix.connect(bp).connect(hp).connect(out).connect(pan).connect(this.drumBus);
    if (open) pan.connect(this.reverbSend);
    const stopAt = t + (open ? 0.45 : 0.12);
    for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) {
      const o = ctx.createOscillator();
      o.type = "square";
      o.frequency.value = 40 * r;
      o.connect(mix);
      o.start(t);
      o.stop(stopAt);
    }
  }

  private clap(t: number, vel = 0.75) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1150;
    bp.Q.value = 0.9;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 500;
    const g = ctx.createGain();
    // Three quick hand hits, then the tail.
    g.gain.setValueAtTime(0, t);
    for (const [dt, a] of [
      [0, 1],
      [0.011, 0.85],
      [0.023, 0.95],
    ]) {
      g.gain.linearRampToValueAtTime(vel * a, t + dt + 0.001);
      g.gain.setTargetAtTime(vel * 0.15, t + dt + 0.001, 0.004);
    }
    g.gain.linearRampToValueAtTime(vel * 0.7, t + 0.034);
    g.gain.setTargetAtTime(0, t + 0.035, 0.05);
    src.connect(bp).connect(hp).connect(g);
    g.connect(this.drumBus);
    const send = ctx.createGain();
    send.gain.value = 0.5;
    g.connect(send).connect(this.reverbSend);
    src.start(t, Math.random());
    src.stop(t + 0.35);
  }

  private rim(t: number, vel: number) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = 1700;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1700;
    bp.Q.value = 4;
    const g = ctx.createGain();
    this.env(g.gain, t, vel * 0.5, 0.0005, 0.03);
    const pan = ctx.createStereoPanner();
    pan.pan.value = 0.35;
    o.connect(bp).connect(g).connect(pan).connect(this.drumBus);
    pan.connect(this.delaySend);
    o.start(t);
    o.stop(t + 0.08);
  }

  private snare(t: number, vel: number) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2200;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    this.env(g.gain, t, vel, 0.001, 0.09);
    src.connect(bp).connect(g).connect(this.drumBus);
    g.connect(this.reverbSend);
    src.start(t, Math.random());
    src.stop(t + 0.15);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(170, t + 0.05);
    const og = ctx.createGain();
    this.env(og.gain, t, vel * 0.5, 0.001, 0.06);
    o.connect(og).connect(this.drumBus);
    o.start(t);
    o.stop(t + 0.1);
  }

  /** Warm bass: two slightly detuned saws plus a sine sub, through a 24 dB lowpass with an envelope. */
  private bass(t: number, freq: number, len: number) {
    const { ctx } = this;
    const dur = Math.max(len * 0.92, 0.08);
    const lp1 = ctx.createBiquadFilter();
    const lp2 = ctx.createBiquadFilter();
    lp1.type = lp2.type = "lowpass";
    lp1.Q.value = 1.6;
    lp2.Q.value = 0.7;
    lp1.frequency.setValueAtTime(1100, t);
    lp1.frequency.setTargetAtTime(240, t + 0.005, 0.07);
    lp2.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.006);
    g.gain.setTargetAtTime(0.38, t + 0.006, 0.08);
    g.gain.setTargetAtTime(0, t + dur, 0.02);
    lp1.connect(lp2).connect(g).connect(this.bassBus);
    for (const cents of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = cents;
      const og = ctx.createGain();
      og.gain.value = 0.32;
      o.connect(og).connect(lp1);
      o.start(t);
      o.stop(t + dur + 0.15);
    }
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = freq;
    const sg = ctx.createGain();
    sg.gain.value = 0.4;
    sub.connect(sg).connect(g);
    sub.start(t);
    sub.stop(t + dur + 0.15);
  }

  /** Deep house chord stab: detuned saws per note, filter pluck, into delay and reverb. */
  private stab(t: number, notes: number[], vel: number) {
    const { ctx } = this;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.setTargetAtTime(700, t + 0.004, 0.06);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 180;
    const g = ctx.createGain();
    this.env(g.gain, t, 0.2 * vel, 0.003, 0.32);
    lp.connect(hp).connect(g).connect(this.musicBus);
    const fx = ctx.createGain();
    fx.gain.value = 0.55;
    g.connect(fx);
    fx.connect(this.delaySend);
    fx.connect(this.reverbSend);
    for (const n of notes) {
      for (const cents of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midi(n);
        o.detune.value = cents;
        const og = ctx.createGain();
        og.gain.value = 0.22;
        o.connect(og).connect(lp);
        o.start(t);
        o.stop(t + 0.5);
      }
    }
  }

  /** Soft pad under the stabs: triangle waves, dark, with slow attack and release. */
  private pad(t: number, notes: number[], len: number) {
    const { ctx } = this;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1300;
    lp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + len * 0.35);
    g.gain.setValueAtTime(0.05, t + len * 0.8);
    g.gain.linearRampToValueAtTime(0, t + len + 0.05);
    lp.connect(g).connect(this.musicBus);
    g.connect(this.reverbSend);
    notes.forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = midi(n - 12);
      o.detune.value = (i % 2 ? 1 : -1) * 5;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i / (notes.length - 1)) * 1.2 - 0.6;
      o.connect(pan).connect(lp);
      o.start(t);
      o.stop(t + len + 0.1);
    });
  }

  /** A stereo impulse response: decaying noise, a little denser at the start. */
  private impulse(seconds: number, decay: number) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const k = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, decay) * (i < rate * 0.01 ? i / (rate * 0.01) : 1);
      }
    }
    return buf;
  }

  private startRiser() {
    this.stopRiser();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.connect(this.riserFilter);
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
