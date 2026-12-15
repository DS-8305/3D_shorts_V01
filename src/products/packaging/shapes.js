import * as T from 'three';
import { mesh } from '../../engine/geometry.js';

export function lathe(parent, points, material) {
  const profile = points.map(([x,y]) => new T.Vector2(x,y));
  return mesh(parent, new T.LatheGeometry(profile, 160, -Math.PI), material);
}
export function ring(parent, radius, y, thickness, material) {
  const item = mesh(parent, new T.TorusGeometry(radius, thickness, 14, 160), material, 0, y, 0);
  item.rotation.x = Math.PI / 2;
}
export function disc(parent, radius, y, height, mat) {
  return mesh(parent, new T.CylinderGeometry(radius, radius, height, 144), mat, 0,y,0);
}

// A piped spiral with a soft peak. Each ring shares its seam vertices so the
// key light can travel across the folds without a break in the normals.
export function creamSurface(radius, shoulder) {
  const segments=144, rings=70;
  const vertices=[0,shoulder+.78,0], indices=[];
  for (let j=1;j<=rings;j++) {
    const u=j/rings, r=radius*u;
    const base=1+(j-1)*segments;
    for (let i=0;i<segments;i++) {
      const a=2*Math.PI*i/segments;
      const ridge=(1+Math.cos(a+u*14.5))*.5;
      const y=.13+.65*(1-u)**3+.23*ridge**2*Math.sin(Math.PI*u);
      vertices.push(r*Math.cos(a),shoulder+y,r*Math.sin(a));
      const k=base+i, next=base+(i+1)%segments;
      if (j===1) indices.push(0,next,k);
      else indices.push(k-segments,next-segments,k,k,next-segments,next);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
