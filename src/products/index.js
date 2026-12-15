import { registerProduct } from './registry.js';
import { macbook } from './macbook/index.js';
import { phone } from './phone/index.js';
import { perfume } from './perfume/index.js';
import { cosmetic } from './cosmetic/index.js';
import { can } from './can/index.js';

for (const product of [macbook,phone,perfume,cosmetic,can]) registerProduct(product);
export { createProduct, registerProduct } from './registry.js';
