import { registerProduct } from './registry.js';
import { macbook } from './macbook/index.js';
import { phone } from './phone/index.js';
import { perfume } from './perfume/index.js';
import { cosmetic } from './cosmetic/index.js';
import { can } from './can/index.js';

import { smartwatch } from './smartwatch/index.js';
import { earbuds } from './earbuds/index.js';
import { watch } from './watch/index.js';

for (const product of [macbook,phone,perfume,cosmetic,can,smartwatch,earbuds,watch]) registerProduct(product);
export { createProduct, registerProduct } from './registry.js';
