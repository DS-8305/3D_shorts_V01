import * as T from 'three';
import { disposeTree } from '../../engine/context.js';
import { rigidMotion } from '../../engine/shutter.js';
import { productOptions, validDimensions } from '../catalog.js';
import { printLabel } from './label.js';
import { coating } from './material.js';
import { beverage, creamJar } from './shapes.js';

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
    parts.cream.defines.CREAM=1;
  }
  const { lid, detail } = (jar ? creamJar : beverage)(root,r,h,parts);
  const initialY = lid.position.y;
  const support = new T.Box3(new T.Vector3(-r,0,-depth/2), new T.Vector3(r,h,depth/2));
  const bounds = support.clone();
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
    root, bounds, support,
    look: { roundBase:true },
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
