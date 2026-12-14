import { validateDefinition, validateInstance } from './contract.js';

const products = new Map();

export function registerProduct(definition) {
  validateDefinition(definition);
  if (products.has(definition.id)) throw new Error('이미 등록된 제품 ' + definition.id);
  products.set(definition.id, { ...definition, defaults: structuredClone(definition.defaults) });
}

export function createProduct(id, context, options = {}) {
  const def = products.get(id);
  if (!def) throw new RangeError('등록되지 않은 제품 ' + id);
  const normalized = structuredClone({ ...def.defaults, ...options });
  if (!def.validate(normalized)) throw new RangeError(id + ' 옵션을 확인하세요.');
  const instance = def.create(context, normalized);
  try {
    validateInstance(id, instance);
    return instance;
  } catch (error) {
    instance?.dispose?.();
    throw error;
  }
}
