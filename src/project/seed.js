export function isUint32(value) {
  return Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}

// FNV-1a over the UTF-8 key. No mutable generator is shared between channels.
export function seedFor(seed, key) {
  if (!isUint32(seed)) throw new RangeError('시드는 32비트 부호 없는 정수여야 합니다.');
  if (typeof key !== 'string' || !key.trim()) throw new TypeError('시드 이름이 비어 있습니다.');
  let hash = 0x811c9dc5 ^ seed;
  for (const byte of new TextEncoder().encode(key)) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return hash >>> 0;
}
