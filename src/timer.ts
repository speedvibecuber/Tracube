export class Timer {
  held?: number;
  start?: number;
  press(now: number) {
    if (this.start !== undefined) {
      const elapsed = now - this.start;
      this.start = undefined;
      return elapsed;
    }
    this.held ??= now;
  }
  release(now: number, delay: number) {
    if (this.held !== undefined && now - this.held >= delay) this.start = now;
    this.held = undefined;
  }
}
export function format(ms: number) {
  if (!Number.isFinite(ms)) return "DNF";
  const cs = Math.floor(ms / 10),
    min = Math.floor(cs / 6000);
  const seconds = ((cs % 6000) / 100).toFixed(2);
  return min ? min + ":" + seconds.padStart(5, "0") : seconds;
}

export function inspectionPenalty(ms: number) {
  return ms >= 17000 ? "DNF" : ms >= 15000 ? "+2" : "ok";
}
