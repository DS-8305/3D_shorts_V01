export function shutterRange({ t }, { start, end }, { fps }) {
  if (!(start <= t && t < end && Number.isFinite(fps) && fps > 0)) throw new RangeError('셔터 범위를 확인하세요.');
  const dt = 0.5 / fps;
  if (t - dt >= start) return { other: t - dt, sign: 1 };
  if (t + dt < end) return { other: t + dt, sign: -1 };
  return { other: t, sign: 0 };
}

// Current world point -> current local point -> second shutter pose.
export function rigidMotion(current, other) {
  return other.clone().multiply(current.clone().invert());
}
