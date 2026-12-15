export const styles = {
  minimal: { name:'미니멀', speed:1, temperature:5500, key:-.42, tint:[1,.98,.95], defaultBackground:'gradient' },
  luxury: { name:'럭셔리', speed:.77, temperature:3650, key:.65, tint:[1.15,.95,.74], defaultBackground:'black' },
  future: { name:'미래형', speed:1.32, temperature:8100, key:-.86, tint:[.72,1.02,1.25], defaultBackground:'gradient' },
};
export const backgrounds = { gradient:'그라데이션', black:'검정', white:'흰색' };

export function resolveLook(style, background) {
  if (!Object.keys(styles).includes(style)) throw new RangeError('연출 스타일을 확인하세요.');
  const preset=styles[style];
  background ??= preset.defaultBackground;
  if (!Object.keys(backgrounds).includes(background)) throw new RangeError('배경을 확인하세요.');
  return { ...preset, style, background, tint:[...preset.tint] };
}
