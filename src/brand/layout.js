const styles = [
  { field: 'name', scale: 1, weight: 500 },
  { field: 'productName', scale: 2.25, weight: 700 },
  { field: 'wordmark', scale: 1.2, weight: 600 },
  { field: 'tagline', scale: 1, weight: 400 },
];

const graphemes = new Intl.Segmenter('ko', { granularity: 'grapheme' });

// Preserve whitespace and explicit breaks. Split long tokens only between graphemes.
function* wrap(text, width, measure, breakWords) {
  for (const paragraph of text.split(/\r\n?|\n/)) {
    if (measure(paragraph) <= width) {
      yield paragraph;
      continue;
    }
    let row = '';
    for (const [word] of paragraph.matchAll(/^\s+|\S+\s*/gu)) {
      if (row && measure(row + word) > width) {
        yield row;
        row = '';
      }
      if (!breakWords || measure(word) <= width) {
        row += word;
        continue;
      }
      for (const { segment } of graphemes.segment(word)) {
        if (row && measure(row + segment) > width) {
          yield row;
          row = '';
        }
        row += segment;
      }
    }
    yield row;
  }
}

export function layoutBrand(brand, { x = 0, y = 0, width, height }, metrics, maxBase = 96) {
  const minimum = 12;
  const maximum = Math.min(maxBase, Math.floor(height / 7));
  let overflow = 'productName';
  // Prefer whole words even if that means reducing the font a little.
  function* candidates() {
    for (const breakWords of [false, true]) {
      for (let base = maximum; base >= minimum; base--) yield { base, breakWords };
    }
  }
  for (const { base, breakWords } of candidates()) {
    const lines = [];
    let used = 0;
    // Reserve a line for each later label so the warning identifies the long field.
    let reserved = styles.reduce((sum, s) => sum + Math.round(base * s.scale) * 1.35, 0)
      + (styles.length - 1) * base * 0.35;
    let fits = true;
    for (const { field, scale, weight } of styles) {
      const size = Math.round(base * scale);
      const measure = text => metrics(text, size, weight);
      const lineHeight = size * 1.35;
      reserved -= lineHeight;
      const available = width - size / 2;
      let rows = 0;
      for (const text of wrap(brand[field], available, measure, breakWords)) {
        const measured = measure(text);
        if (++rows > 3 || measured > available || used + lineHeight + reserved > height) {
          overflow = field;
          fits = false;
          break;
        }
        lines.push({
          field, text, size, weight, width: measured,
          color: field === 'wordmark' ? brand.color : '#f7f8fc',
          x: x + width / 2, y: y + used + lineHeight / 2,
        });
        used += lineHeight;
      }
      if (!fits) break;
      if (field !== 'tagline') {
        used += 0.35 * base;
        reserved -= 0.35 * base;
      }
    }
    if (fits) {
      for (const line of lines) line.y += (height - used) / 2;
      return { lines, issues: [] };
    }
  }
  return { lines: [], issues: [{
    path: 'brand.' + overflow, reason: '문구가 표시 영역을 넘습니다.',
    hint: '항목별로 세 줄 이내에 들어오도록 문구를 줄이거나 화면비를 바꿔 주세요.',
  }] };
}
