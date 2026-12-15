import * as T from 'three';
import { disposeTree } from '../../engine/context.js';
import { rigidMotion } from '../../engine/shutter.js';

// Shared transform and shutter path for upright products. All moving parts
// are evaluated at an absolute pose, including the second shutter sample.
export function upright(context,options,{root,anchors,pose,animate,textures=[],roundBase=true,back}) {
  const w=options.widthMm/10, h=options.heightMm/10, d=options.depthMm/10;
  const support=new T.Box3(new T.Vector3(-w/2,0,-d/2),new T.Vector3(w/2,h,d/2));
  const bounds=support.clone();
  if (back) bounds.min.z=-back;
  const initial=pose?.(0);
  context.scene.add(root);
  function turn(angle) { root.rotation.y=angle; }
  function lift(amount) {
    const p=pose(amount);
    anchors.lid.position.y=p.y;
    anchors.lid.rotation.y=p.rotation;
    bounds.max.y=h+p.y-initial.y;
    animate?.(p,amount);
  }
  function apply(sample) {
    turn(sample.angle ?? 0);
    if (pose) lift(sample.lift ?? 0);
    else animate?.(sample);
    root.updateMatrixWorld(true);
  }
  apply({});
  const base=s=>new T.Matrix4().makeRotationY(s.angle).scale(root.scale);
  function joint(s) {
    const p=pose(s.lift);
    return base(s).multiply(new T.Matrix4().makeTranslation(0,p.y,0))
      .multiply(new T.Matrix4().makeRotationY(p.rotation));
  }
  return {
    root,support,bounds,look:{roundBase},anchors:{full:root,...anchors},actions:pose ? {lift} : {turn},apply,
    motion(current,other) {
      const world=rigidMotion(base(current),base(other));
      if (!pose) return {world};
      return {world,plane:new T.Vector4(0,1,0,-anchors.lid.position.y),joint:rigidMotion(joint(current),joint(other))};
    },
    dispose() { for (const tex of textures) tex.dispose(); disposeTree(root); },
  };
}
