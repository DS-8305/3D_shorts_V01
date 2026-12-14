export function renderSize(profile, quality, width = profile.width, height = profile.height) {
  if (quality === 'output') return { width: profile.width, height: profile.height };
  if (quality !== 'preview' || ![width, height].every(x => Number.isFinite(x) && x > 0)) {
    throw new RangeError('미리보기 크기 또는 품질을 확인하세요.');
  }
  const scale = Math.min(1, width / profile.width, height / profile.height, 1920 / Math.max(profile.width, profile.height));
  return {
    width: Math.max(1, Math.round(profile.width * scale)),
    height: Math.max(1, Math.round(profile.height * scale)),
  };
}
