import * as T from 'three';
import { billet, mesh } from '../../engine/geometry.js';

function lathe(parent, points, material) {
  const profile = points.map(([x,y]) => new T.Vector2(x,y));
  return mesh(parent, new T.LatheGeometry(profile, 160, -Math.PI), material);
}
function ring(parent, radius, y, thickness, material) {
  const item = mesh(parent, new T.TorusGeometry(radius, thickness, 14, 160), material, 0, y, 0);
  item.rotation.x = Math.PI / 2;
}
function disc(parent, radius, y, height, mat) {
  return mesh(parent, new T.CylinderGeometry(radius, radius, height, 144), mat, 0,y,0);
}

export function beverage(root, r, h, { label, silver, dark }) {
  const wall = [[0,.02],[r*.78,0],[r*.82,.015],[r*.87,.12],[r*.88,.27],
    [r*.97,.49],[r,.72],[r,h-.98],[r*.99,h-.81],[r*.965,h-.66],[r*.89,h-.39],[r*.885,h-.21]];
  lathe(root, wall, label);
  ring(root,r*.825,.07,.065,silver);
  const lid = new T.Group();
  root.add(lid);
  lid.position.y = h-.18;
  disc(lid,r*.901,-.032,.15,silver);
  ring(lid,r*.895,.071,.109,silver);
  ring(lid,r*.814,.052,.035,dark);
  ring(lid,r*.701,.044,.018,silver);
  const opening = disc(lid,r*.31,.048,.015,dark);
  opening.scale.z = .73;
  opening.position.z = r*.368;
  const score = disc(lid,r*.292,.06,.012,silver);
  score.position.z = opening.position.z;
  score.scale.z = .71;
  const tab = mesh(lid, billet(r*.37,r*.73,.063,r*.17,.018,.018),silver,0,.094,-r*.171);
  mesh(lid, billet(r*.226,r*.287,.014,r*.106,.005,.005),dark,0,.127,-r*.287);
  disc(lid,r*.074,.123,.061,silver);
  return { lid, detail: tab };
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

export function creamJar(root, r, h, { label, silver, paint, dark, cream }) {
  const shoulder = h*.598;
  lathe(root, [[0,.01],[r*.82,0],[r*.93,.04],[r*.98,.16],[r,.40],[r,shoulder-.2],
    [r*.991,shoulder-.058],[r*.97,shoulder],[r*.88,shoulder+.045],[r*.84,shoulder+.18],
    [r*.84,shoulder+.42],[r*.78,shoulder+.42],[r*.78,shoulder-.2]],label);
  ring(root,r*.84,shoulder+.3,.052,silver);
  const swirl = mesh(root,creamSurface(r*.785,shoulder),cream);
  const lid = new T.Group();
  root.add(lid);
  lid.position.y = shoulder+.08;
  const cap = h-lid.position.y;
  lathe(lid, [[r*.88,.48],[r*.88,0],[r*.976,0],[r,.09],[r,cap-.26],
    [r*.99,cap-.105],[r*.957,cap-.02],[r*.91,cap],[0,cap]],paint);
  ring(lid,r*.988,.14,.064,silver);
  ring(lid,r*.984,.012,.024,dark);
  disc(lid,r*.90,cap-.25,.42,paint);
  return { lid, detail: swirl };
}
