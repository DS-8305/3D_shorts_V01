const alternatives = {
  feature: ['detail','surface'], surface: ['detail','feature'],
  brand: ['surface','feature'], detail: ['feature','surface'],
};

export function resolveAnchor(product, { anchor = 'full', action = 'still' }) {
  if (!product.anchors?.full) throw new TypeError('제품 등록 오류 · anchors.full 누락');
  if (!['still','orbit'].includes(action) && !Object.hasOwn(product.actions || {}, action)) {
    const label = action==='explode' ? '부품 분리' : action;
    return { anchor: 'full', action: 'orbit', reason: label + ' 동작을 지원하지 않아 상품 전체를 도는 컷으로 바꿨습니다.' };
  }
  const choices = [anchor, ...(alternatives[anchor] || []), 'full'];
  const found = choices.find(id => Object.hasOwn(product.anchors,id) && product.anchors[id]);
  return { anchor: found, action, reason: found === anchor ? '' : anchor + ' 지점을 ' + found + ' 지점으로 대체했습니다.' };
}
