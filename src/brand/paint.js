const font = (size, weight) => weight + ' ' + size + 'px "Segoe UI", "Malgun Gothic", sans-serif';

export function canvasMetrics(ctx) {
  return (text, size, weight) => {
    ctx.save();
    ctx.font = font(size, weight);
    const width = ctx.measureText(text).width;
    ctx.restore();
    return width;
  };
}

export function paintBrand(ctx, layout) {
  if (layout.issues.length) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of layout.lines) {
    ctx.font = font(line.size, line.weight);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, line.x, line.y);
  }
  ctx.restore();
}
