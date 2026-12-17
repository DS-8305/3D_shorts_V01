import { validPhoto } from './photo.js';

// Decode before constructing a studio. Only decoded rasters are cached, never
// external URLs, and the render loop stays synchronous for frame-accurate seeks.
const images=new Map();
export function photoImage(photo) {
  if (!photo) return;
  const image=images.get(photo.src);
  if (!image) throw Error('상품 사진을 다시 불러오세요.');
  return image;
}
export function isReady(photo) {
  return !photo || (photo.items ? photo.items.every(isReady) : images.has(photo.src));
}
export async function preparePhoto(photo,large=false) {
  if (photo?.items) return Promise.all(photo.items.map(item=>preparePhoto(item,!!photo.relief)));
  if (isReady(photo)) {
    const image=photoImage(photo);
    if (image) { images.delete(photo.src); images.set(photo.src,image); }
    return image;
  }
  if (!validPhoto(photo.src,large)) throw Error('상품 사진 형식을 확인하세요.');
  const image=new Image();
  image.src=photo.src;
  try {await image.decode();}
  catch {throw Error('저장한 상품 사진을 읽지 못했습니다. 원본을 다시 선택하세요.');}
  images.set(photo.src,image);
  if (images.size>18) images.delete(images.keys().next().value);
  return image;
}
