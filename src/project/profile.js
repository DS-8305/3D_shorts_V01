const dimensions = {
  '16:9': { fhd: [1920, 1080], '4k': [3840, 2160] },
  '9:16': { fhd: [1080, 1920], '4k': [2160, 3840] },
  '1:1':  { fhd: [1080, 1080], '4k': [2160, 2160] },
  '4:5':  { fhd: [1080, 1350], '4k': [2160, 2700] },
};

export const aspects = Object.freeze(Object.keys(dimensions));
export const sizes = Object.freeze(['fhd', '4k']);
export const rates = Object.freeze([24, 30, 60, 120]);
export const durations = Object.freeze([5, 10, 15, 20, 30]);

export function profileIssues(output, duration) {
  const issues = [];
  const reference = duration === 'v2';
  function check(path, value, choices) {
    if (!choices.includes(value)) {
      issues.push({ path, reason: '지원하지 않는 규격입니다.', hint: choices.join(' / ') + ' 중 하나를 선택하세요.' });
    }
  }
  check('output.aspect', output?.aspect, reference ? ['16:9'] : aspects);
  check('output.size', output?.size, sizes);
  check('output.fps', output?.fps, reference ? [120] : rates);
  if (!reference) check('direction.duration', duration, durations);
  return issues;
}

export function resolveProfile(output, duration) {
  const issues = profileIssues(output, duration);
  if (issues.length) throw new RangeError(issues.map(i => i.path + ' ' + i.hint).join('\n'));
  const { aspect, size, fps } = output;
  const [width, height] = dimensions[aspect][size];
  const frameCount = duration === 'v2' ? 2492 : duration * fps;
  return { width, height, fps, frameCount, duration: frameCount / fps };
}
