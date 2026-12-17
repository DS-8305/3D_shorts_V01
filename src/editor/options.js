import { describeOptions, productOptions } from '../products/catalog.js';
export { describeOptions };

// Project-wide copy, output and audio survive. A camera key belongs to a
// particular model and cannot safely be converted to another model's axes.
export function switchProduct(project,id) {
  const next=structuredClone(project);
  if (id===project.product.id && !project.story?.relief && project.direction.duration!=='v2') return next;
  delete next.photo;
  delete next.story;
  next.product={id,options:productOptions(id)};
  if (next.direction.duration==='v2') next.direction.duration=5;
  next.direction.overrides=[];
  return next;
}
