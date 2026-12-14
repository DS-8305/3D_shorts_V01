import { registerProduct } from './registry.js';
import { macbook } from './macbook/index.js';
import { can, cosmetic } from './packaging/index.js';

for (const product of [macbook, can, cosmetic]) registerProduct(product);
export { createProduct, registerProduct } from './registry.js';
