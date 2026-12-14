export function validateDefinition(definition) {
  const { id, create, defaults, validate } = definition;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) throw new TypeError('잘못된 제품 ID');
  if (typeof create !== 'function' || typeof validate !== 'function' || !defaults || !validate(defaults)) {
    throw new TypeError(id + ' 제품 정의와 기본 옵션을 확인하세요.');
  }
}

export function validateInstance(id, instance) {
  if (!instance?.root?.isObject3D || !instance.bounds?.isBox3 || instance.bounds.isEmpty()) {
    throw new TypeError(id + ' root 또는 bounds 누락');
  }
  if (!instance.anchors?.full?.isObject3D) throw new TypeError(id + ' anchors.full 누락');
  if (typeof instance.apply !== 'function' || typeof instance.dispose !== 'function' || !instance.actions) {
    throw new TypeError(id + ' apply, actions 또는 dispose 누락');
  }
}
