export const rad = degrees => degrees * Math.PI / 180;
export const deg = radians => radians * 180 / Math.PI;
export const sin = a => Math.sin(rad(a));
export const cos = a => Math.cos(rad(a));
export const tan = a => Math.tan(rad(a));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const length = a => Math.hypot(a.x, a.y);
export const colors = {
  weight: '#a4470b', support: '#006b59', pull: '#075f9d', other: '#6b4599',
  opposing: '#a42e51', sum: '#795815', guide: '#587387'
};
export const format = (value, digits = 1) => Number(value.toFixed(digits)).toString().replace('-', '−');
