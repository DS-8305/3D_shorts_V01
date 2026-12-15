import * as T from 'three';
import { billet,mesh,batch } from '../../engine/geometry.js';
import { coating } from '../packaging/material.js';
import { disposeTree } from '../../engine/context.js';

export function facePlate(parent,mat,x,y,z,w,h,d,r,b=.012) {
  const piece=mesh(parent,billet(w,h,d,r,b,b,14),mat,x,y,z);
  piece.rotation.x=Math.PI/2;
  return piece;
}
export function disc(parent,mat,r,depth,x=0,y=0,z=0,n=96) {
  const piece=mesh(parent,new T.CylinderGeometry(r,r,depth,n),mat,x,y,z);
  piece.rotation.x=Math.PI/2;
  return piece;
}
export function rim(parent,mat,r,t,z) {
  return mesh(parent,new T.TorusGeometry(r,t,12,128),mat,0,0,z);
}
export function mapMaterial(ctx,tex,polish=.05) {
  const material=coating(ctx,'#ffffff',polish,tex);
  material.defines.PLANAR=1;
  return material;
}

export function crownAt(parent,path,metal,shadow,dy) {
  const crown=new T.Group();
  const size=Math.min(.325,path.d*.30);
  parent.add(crown);
  crown.position.set(path.w/2+.114,path.center+dy,path.z);
  const wheel=new T.Group();
  crown.add(wheel);
  wheel.rotation.y=Math.PI/2;
  disc(wheel,shadow,size*.83,.19,0,0,-.10);
  disc(wheel,metal,size,.225,0,0,.057);
  rim(wheel,shadow,size*.75,.019,.17);
  disc(wheel,metal,size*.61,.02,0,0,.171);
  for (let i=0;i<36;i++) {
    const a=i*Math.PI/18;
    const part=mesh(wheel,new T.BoxGeometry(.026,.027,.174),metal,
      Math.sin(a)*size,Math.cos(a)*size,.064);
    part.rotation.z=-a;
  }
  // A recessed index makes the rotation visible even on a symmetric wheel.
  mesh(wheel,new T.BoxGeometry(.034,size*.55,.009),shadow,0,size*.28,.185);
  batch(wheel);
  return crown;
}

// A low-opacity dielectric layer keeps the dial legible as the key crosses it.
export function crystal(context) {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{light:context.uniforms.light},
    vertexShader:`
      varying vec3 v,n;
      varying vec2 st;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        st=uv;
        v=-q.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      varying vec3 v,n;
      varying vec2 st;
      uniform float light;
      void main(){
        float edge=pow(1.-clamp(dot(normalize(v),normalize(n)),0.,1.),3.);
        float d=(st.x+.52*st.y-.17-.98*light);
        float strip=exp(-d*d*36.)+.6*exp(-d*d*430.);
        gl_FragColor=vec4(.72,.88,1.,.023+.102*strip+.52*edge);
      }`,
  });
}

export function assemble(context,root,anchors,actions,apply,textures,support) {
  context.scene.add(root);
  const bounds=new T.Box3();
  const update=sample=>{
    apply(sample);
    root.updateMatrixWorld(true);
    bounds.setFromObject(root);
  };
  update({t:0});
  return {root,bounds,support,look:{roundBase:true},anchors:{full:root,...anchors},actions,apply:update,
    dispose(){for (const t of textures) t.dispose(); disposeTree(root);},
  };
}

export function bandSupport(p,root) {
  // Seat the assembled band on its lowest vertex, including hardware,
  // link corners and raised stitches. Re-evaluate only after a model change.
  const limit=new T.Box3().setFromObject(root,true);
  root.position.y-=limit.min.y;
  const d=Math.max(.42,p.radius*.38);
  return new T.Box3(new T.Vector3(-p.width/2,0,-d),new T.Vector3(p.width/2,p.center*2,d));
}
