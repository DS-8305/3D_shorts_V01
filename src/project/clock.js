export function timeAt(frame, { fps, frameCount }) {
  if (!Number.isSafeInteger(fps) || fps <= 0 || !Number.isSafeInteger(frameCount) || frameCount <= 0) {
    throw new RangeError('재생 규격을 확인하세요.');
  }
  if (!Number.isSafeInteger(frame) || frame < 0 || frame >= frameCount) {
    throw new RangeError('프레임 번호는 0부터 ' + (frameCount - 1) + '까지입니다.');
  }
  return frame / fps;
}
