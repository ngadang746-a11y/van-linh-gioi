export class Sound {
  constructor(data) { this.data = data; this.ctx = null; }
  play(freq, length = 0.25) {
    if (!this.data().sound) return;
    try {
      this.ctx ??= new AudioContext();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + length);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + length);
      o.connect(g).connect(this.ctx.destination);
      o.start(t); o.stop(t + length);
    } catch {}
  }
}
