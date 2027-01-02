export class Sound {
  constructor(data) { this.data = data; this.ctx = null; this.bed = null; }
  context() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }
  play(freq, length = 0.25) {
    const d = this.data();
    if (!d.sound || !d.volume) return;
    try {
      const ctx = this.context(), o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + length);
      g.gain.setValueAtTime(0.16 * d.volume / 100, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + length);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + length);
    } catch {}
  }
  // Nhạc nền: hợp âm trầm ngân dài. Chỉ mở được sau khi người chơi chạm màn hình.
  refresh() {
    const d = this.data(), level = d.sound ? d.music / 100 * 0.06 : 0;
    try {
      if (!this.bed) {
        if (!level) return;
        const ctx = this.context(), gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ctx.destination);
        for (const [i, freq] of [110, 164.8, 220.6].entries()) {
          const o = ctx.createOscillator(), part = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
          o.frequency.value = freq;
          part.gain.value = 0.34;
          lfo.frequency.value = 0.05 + i * 0.03;
          depth.gain.value = 0.25;
          lfo.connect(depth).connect(part.gain);
          o.connect(part).connect(gain);
          o.start(); lfo.start();
        }
        this.bed = gain;
      }
      this.context();
      this.bed.gain.setTargetAtTime(level, this.ctx.currentTime, 0.3);
    } catch {}
  }
}
