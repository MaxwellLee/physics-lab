// Angular speeds for emf are relative to the four-second reference revolution.
export const REFERENCE_OMEGA = Math.PI / 2;
export const IDLE_MS = 130;

export function dragSpeed(deltaRadians, elapsedMs) {
  if (!Number.isFinite(deltaRadians) || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return (deltaRadians * 1000) / elapsedMs / REFERENCE_OMEGA;
}

export class VoltageRecord {
  constructor() {
    this.samples = [];
  }
  clear() {
    this.samples.length = 0;
  }
  add(time, value) {
    const samples = this.samples;
    while (samples.length && samples[0].time < time - 6000) samples.shift();
    const last = samples[samples.length - 1];
    // The first zero of an idle interval and its final zero delimit the flat segment.
    if (
      last &&
      last.value === 0 &&
      value === 0 &&
      samples.length > 1 &&
      samples[samples.length - 2].value === 0
    ) {
      last.time = time;
    } else samples.push({ time, value });
  }
  points() {
    if (!this.samples.length)
      return {
        scale: 2,
        coordinates: [
          [0, 48],
          [600, 48],
        ],
      };
    const end = this.samples[this.samples.length - 1].time;
    let scale = 2;
    for (const { value } of this.samples) while (Math.abs(value) > scale) scale *= 2;
    return {
      scale,
      coordinates: this.samples.map(({ time, value }) => [
        600 + (time - end) / 10,
        48 - (value * 39) / scale,
      ]),
    };
  }
}
