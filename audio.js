// Each cue has a pitch contour, articulation and optional noise layer.
const cues = {
  click: [[760], 0.05],
  start: [[392, 494, 587, 784], 0.15],
  catch: [[523, 659], 0.09],
  perfect: [[784, 988, 1175], 0.12],
  combo: [[659, 784, 988, 1319], 0.11],
  miss: [[330, 247, 165], 0.15],
  spill: [[196, 147, 98], 0.11, "triangle", 0.06],
  pickup: [[587, 880, 1175], 0.12],
  use: [[440, 660, 880], 0.13, "triangle"],
  charge: [[880, 988], 0.1],
  fever: [[523, 659, 784, 1047, 1319, 1568], 0.18],
  heal: [[659, 831, 988, 1319], 0.16],
  shield: [[330, 990, 1320], 0.18, "sine", 0.02],
  record: [[523, 659, 784, 1047, 784, 1047], 0.21, "triangle"],
  end: [[494, 392, 330, 262], 0.24, "triangle"],
  bag: [[910, 620, 1080, 730], 0.049, "triangle", 0.19],
  fruit: [[380, 540], 0.064, "sine", 0.018],
  box: [[175, 128], 0.078, "triangle", 0.09],
  heavy: [[120, 68], 0.15, "triangle", 0.08],
  tap: [[270], 0.08, "triangle", 0.03],
};
class AudioManager {
  constructor() {
    this.settings = { music: 0.35, effects: 0.8, ui: 0.65, muted: false };
    try {
      const data = JSON.parse(localStorage.getItem("ddang-audio-v1"));
      for (const k in this.settings)
        if (
          typeof data?.[k] === typeof this.settings[k] &&
          (k === "muted" || (data[k] >= 0 && data[k] <= 1))
        )
          this.settings[k] = data[k];
    } catch {}
    this.scene = "home";
    this.voices = new Set();
    this.last = {};
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.ctx?.suspend().catch(() => {});
      else this.unlock(false);
    });
  }
  unlock(create = true) {
    try {
      if (!this.ctx && create) {
        const c = (this.ctx = new AudioContext());
        this.master = c.createGain();
        const limiter = c.createDynamicsCompressor();
        this.master.connect(limiter).connect(c.destination);
        for (const k of ["music", "effects", "ui"]) {
          this[k] = c.createGain();
          this[k].connect(this.master);
        }
        this.noise = c.createBuffer(
          1,
          Math.floor(c.sampleRate * 0.32),
          c.sampleRate,
        );
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.mix();
        this.timer = setInterval(() => this.schedule(), 50);
      }
      if (this.ctx && this.ctx.state !== "running" && !document.hidden)
        this.ctx.resume().catch(() => {});
    } catch {}
  }
  mix() {
    if (!this.master) return;
    const t = this.ctx.currentTime;
    for (const k of ["music", "effects", "ui"])
      this[k].gain.setTargetAtTime(this.settings[k], t, 0.012);
    this.master.gain.setTargetAtTime(this.settings.muted ? 0 : 0.8, t, 0.01);
  }
  set(k, value) {
    this.settings[k] = value;
    this.mix();
    try {
      localStorage.setItem("ddang-audio-v1", JSON.stringify(this.settings));
    } catch {}
  }
  change(scene) {
    if (this.scene === scene) return;
    this.scene = scene;
    this.step = 0;
    this.next = 0;
  }
  note(bus, hz, t, duration, level, wave = "sine", bend = 1) {
    if (this.voices.size >= 36) return;
    const c = this.ctx,
      env = c.createGain(),
      src = hz ? c.createOscillator() : c.createBufferSource();
    if (hz) {
      src.type = wave;
      src.frequency.setValueAtTime(hz, t);
      src.frequency.exponentialRampToValueAtTime(hz * bend, t + duration);
    } else src.buffer = this.noise;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(env).connect(this[bus]);
    this.voices.add(src);
    src.onended = () => {
      this.voices.delete(src);
      env.disconnect();
      src.disconnect();
    };
    src.start(t);
    src.stop(t + duration + 0.01);
  }
  play(name, delay = 0) {
    if (!this.master || this.settings.muted || document.hidden) return;
    const now = this.ctx.currentTime;
    if (now - this.last[name] < 0.075) return;
    this.last[name] = now;
    const [notes, len, wave, noise] = cues[name],
      bus = name === "click" ? "ui" : "effects";
    const variation = 0.975 + Math.random() * 0.05;
    notes.forEach((hz, i) => {
      const t = now + delay + i * len * 0.63;
      this.note(
        bus,
        hz * variation,
        t,
        len,
        name === "bag" ? 0.024 : 0.16,
        wave,
        noise ? 0.68 : 1,
      );
      if (noise) this.note(bus, 0, t, len, noise);
    });
  }
  impact(kind) {
    this.play(
      [20, 21, 24, 29].includes(kind)
        ? "bag"
        : [25, 27, 37].includes(kind)
          ? "box"
          : [6, 12, 35, 36, 38].includes(kind)
            ? "heavy"
            : kind < 20
              ? "fruit"
              : "tap",
    );
  }
  schedule() {
    if (
      this.ctx.state !== "running" ||
      this.settings.muted ||
      document.hidden ||
      this.scene === "end"
    )
      return;
    const now = this.ctx.currentTime,
      home = this.scene === "home";
    if (!this.next || this.next < now) this.next = now + 0.01;
    const melody = home
      ? [76, 0, 79, 81, 79, 0, 72, 0, 74, 76, 0, 72, 69, 0, 67, 0]
      : [72, 76, 79, 0, 81, 79, 76, 74, 69, 72, 76, 79, 74, 0, 71, 74];
    const beat = home ? 0.335 : 0.25,
      hz = (n) => 440 * 2 ** ((n - 69) / 12);
    while (this.next < now + 0.12) {
      const i = this.step || 0,
        n = melody[i],
        t = this.next;
      if (n) this.note("music", hz(n), t, beat * 1.7, 0.16, "triangle");
      if (i % 2 === 0)
        this.note(
          "music",
          hz([48, 45, 41, 43][i >> 2] + (i % 4 ? 7 : 0)),
          t,
          beat * 2,
          0.17,
        );
      if (!home && i % 2) this.note("music", 0, t, 0.065, 0.035);
      this.next += beat;
      this.step = (i + 1) % 16;
    }
  }
}
const sound = new AudioManager();
Object.assign(cues, {
  level: [[523, 659, 784, 988, 1319], 0.17],
  choose: [[1047, 1568], 0.12],
  recipe: [[660, 880, 1320], 0.13],
  notice: [[540, 680], 0.1],
  finish: [[550, 440], 0.16],
  warning: [[260, 230], 0.1, "triangle"],
  save: [[523, 784, 1047, 1319, 1568], 0.15],
  rare: [[740, 988, 740], 0.12],
  gold: [[988, 1319, 1568], 0.17],
  skill0: [[130, 262, 523], 0.2, "triangle", 0.035],
  skill1: [[1568, 1175, 880, 440], 0.17],
  skill2: [[780, 980, 1170, 1560], 0.16],
  badge: [[660, 830, 988, 1320], 0.19],
});
for (let i = 0; i < 12; i++)
  cues["market" + i] = [[392 + i * 22, 523 + i * 25, 659 + i * 30], 0.12];
