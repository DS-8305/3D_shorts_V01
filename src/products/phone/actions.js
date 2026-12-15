export function samplePhone(turn,brightness) {
  // Rear camera to front display. Both values are absolute, so scrubbing
  // never relies on the last frame rendered.
  return {angle:Math.PI*(1-turn),screen:brightness};
}
