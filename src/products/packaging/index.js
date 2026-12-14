import * as T from 'three';
import { disposeTree } from '../../engine/context.js';
import { rigidMotion } from '../../engine/shutter.js';
import { productOptions, validDimensions } from '../catalog.js';
import { printLabel } from './label.js';
import { coating } from './material.js';
import { beverage, creamJar } from './shapes.js';

const smooth = (a,b,t) => T.MathUtils.smootherstep(t,a,b);
function sequenceFor(jar, h, r) {
  const cuts = [0, 0.25, 0.62, 1];
  function sample(t) {
    const part = t < cuts[1] ? 0 : t < cuts[2] ? 1 : 2;
    const intro = smooth(0,.29,t), spin = smooth(.20,.64,t);
    const lift = jar ? smooth(.26,.47,t) - smooth(.49,.66,t) : 0;
    const angle = jar ? -.55 * (1 - spin) : 2.18 * (1 - intro) + 2*Math.PI * spin;
    const first = part === 0;
    const focus = first && !jar ? [0,h*.955,0] : [0,h*.51,0];
    return {
      t, name: first ? (jar ? 'satin' : 'pull-tab') : part === 1 ? (jar ? 'lift' : 'turn') : 'hero',
      part, lift, angle, focus, light: .5-.5*Math.cos(t*Math.PI*3),
      title: smooth(.635,.735,t), roll: first ? -.125*(1-intro) : 0,
      yaw: first ? 28*intro : part === 1 ? 18*(1-spin) : 0,
      el: first ? (jar ? 24 : 57-11*intro) : (jar ? 11+12*lift : 4),
      dist: first ? r*(jar ? 5.3+intro : 4.9+intro) : 1.95*Math.max(h,r*2),
      fov: first ? 24 : 28, aperture: first ? 0.8 : .25, focusOffset: -r*.5,
      detail: first,
    };
  }
  return { duration: 1, sample, cuts, hero: 0.85, markers: [.12,.44,.85] };
}

function createPackaging(context, options, jar) {
  const root = new T.Group();
  context.scene.add(root);
  const width = options.widthMm / 10, depth = options.depthMm / 10;
  const h = options.heightMm / 10, r = width / 2;
  const tex = printLabel(context.project.brand, options.color, jar);
  const label = coating(context,options.color,.07,tex,jar ? h*.598 : h);
  const silver = coating(context,jar ? '#ae8054' : '#9ba1aa',.89);
  const dark = coating(context,'#141923',.02);
  const parts = { label, silver, dark };
  if (jar) {
    parts.paint = coating(context,'#ded0de',.21);
    parts.cream = coating(context,'#fff0d4',.13);
  }
  const { lid, detail } = (jar ? creamJar : beverage)(root,r,h,parts);
  const initialY = lid.position.y;
  const support = new T.Box3(new T.Vector3(-r,0,-depth/2), new T.Vector3(r,h,depth/2));
  const bounds = support.clone();
  const sequence = sequenceFor(jar,h,r);
  const turn = angle => { root.rotation.y = angle; };
  const lift = amount => {
    lid.position.y = initialY + amount*h*.64;
    lid.rotation.y = amount*-2.3;
    bounds.max.y = h + amount*h*.64;
  };
  root.scale.z = depth / width;
  const transform = sample => new T.Matrix4().makeRotationY(sample.angle);
  const top = sample => transform(sample).multiply(
    new T.Matrix4().makeTranslation(0, initialY + sample.lift*h*.64, 0)
  ).multiply(new T.Matrix4().makeRotationY(sample.lift*-2.3));
  return {
    root, bounds, support, sequence,
    look: { roundBase: true, backdrop: jar ? [.33,.23,.38] : [.39,.19,.09] },
    anchors: { full: root, detail, lid },
    actions: jar ? { turn, lift } : { turn },
    apply(sample) {
      turn(sample.angle);
      if (jar) lift(sample.lift);
      root.updateMatrixWorld(true);
    },
    motion(current, other) {
      const world = rigidMotion(transform(current), transform(other));
      if (!jar) return { world };
      return {
        world, plane: new T.Vector4(0,1,0,-lid.position.y),
        joint: rigidMotion(top(current),top(other)),
      };
    },
    dispose() { tex.dispose(); disposeTree(root); },
  };
}

function definition(id) {
  return { id, defaults: productOptions(id), validate: validDimensions,
    create: (context, options) => createPackaging(context, options, id === 'cosmetic') };
}

export const can = definition('can');
export const cosmetic = definition('cosmetic');
