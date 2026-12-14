// Public option metadata is usable without a WebGL context.
export const catalog = {
  can: { name: '스파클링 캔', widthMm: 66, depthMm: 66, heightMm: 145, color: '#ef9734' },
  cosmetic: { name: '크림 용기', widthMm: 84, depthMm: 84, heightMm: 67, color: '#c9adcf' },
  macbook: { name: '노트북', widthMm: 320, depthMm: 222, heightMm: 17.25, color: '#444852' },
};

export function productOptions(id) {
  const { name, ...options } = catalog[id];
  return options;
}

export function validDimensions(o) {
  return [o.widthMm, o.depthMm, o.heightMm].every(n => Number.isFinite(n) && n > 0) &&
    typeof o.color === 'string' && /^#[a-f0-9]{6}$/i.test(o.color);
}
