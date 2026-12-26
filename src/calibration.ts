import { faces, normals, inverse, simplify, type Vec } from "./cube";

// Each frame gives the sensor names of the physical U R F D L B faces.
// Up × front fixes right, so a mirrored or impossible frame is never offered.
const face = (v: Vec) =>
  faces[normals.findIndex((n) => n.every((x, i) => x === v[i]))];
const opposite = ([x, y, z]: Vec) => face([-x, -y, -z]);
export const frames: string[] = [];
for (const up of normals) {
  for (const front of normals) {
    const [x, y, z] = up,
      [a, b, c] = front;
    const right: Vec = [y * c - z * b, z * a - x * c, x * b - y * a];
    if (!right.some(Boolean)) continue;
    const axes = [up, right, front];
    frames.push(axes.map(face).join("") + axes.map(opposite).join(""));
  }
}

export const calibrationSteps = [..."UFRDLB"].flatMap((f) => [f, f + "'"]);
export class Calibration {
  private candidates = frames;
  step = 0;
  correction: string[] = [];
  get undo() {
    return this.correction[0];
  }
  get next() {
    return calibrationSteps[this.step];
  }
  get complete() {
    return this.step === calibrationSteps.length;
  }
  get frame() {
    return this.complete ? this.candidates[0] : undefined;
  }

  accept(move: string) {
    if (this.complete) return false;
    const index = faces.indexOf(this.next[0]);
    const remaining = this.candidates.filter(
      (frame) => frame[index] + this.next.slice(1) === move,
    );
    if (this.undo || !remaining.length) {
      this.correction = simplify([...inverse([move]), ...this.correction]);
      return false;
    }
    this.candidates = remaining;
    this.step++;
    return true;
  }
}
