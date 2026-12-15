export function estimateExport(profile,samples,tools) {
  const valid=samples?.filter(s=>s.width===profile.width && s.height===profile.height && s.fps===profile.fps
    && s.frames>0 && s.elapsedMs>0 && s.bytes>0) ?? [];
  if (!tools?.mp4 || valid.length<2) return {measured:false};
  const rates=valid.map(s=>s.frames*1000/s.elapsedMs);
  const bytesPerFrame=Math.max(...valid.map(s=>s.bytes/s.frames));
  const length=profile.frameCount;
  // Account for startup, the input PCM and a temporary and final movie.
  return {
    measured:true,
    minSeconds:Math.ceil(length/Math.max(...rates)*.85),
    maxSeconds:Math.ceil(length/Math.min(...rates)*1.3+3),
    freeBytes:Math.ceil(2*length*bytesPerFrame*1.3+length/profile.fps*48000*8+32*1024**2),
    minRate:Math.min(...rates),maxRate:Math.max(...rates),
  };
}
