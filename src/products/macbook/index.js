import * as T from 'three';
import { createParts } from './parts.js';
import { productOptions, validDimensions } from '../catalog.js';
import { disposeTree } from '../../engine/context.js';
import { buildBody } from './body.js';
import { createReflection, updateDisplay } from './reflection.js';
import { DURATION, cuts, referenceSample } from './reference.js';
import { endcard } from './drawing.js';

const radians = Math.PI / 180;
export const hingePose = fraction => -106 * radians * T.MathUtils.clamp(fraction, 0, 1);

function anchor(parent, x, y, z) {
  const node = new T.Object3D();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function create(context, options) {
  const u = context.uniforms;
  const root = new T.Group();
  context.scene.add(root);
  const model = buildBody(root, u);
  const { chassis, hinge, panel } = model;
  const reflection = createReflection(context, model);
  const scale = u.modelScale.value.set(options.widthMm/320, options.heightMm/17.25, options.depthMm/222);
  chassis.scale.copy(scale);
  hinge.scale.copy(scale);
  hinge.position.multiply(scale);
  const parts = createParts(hinge,options.depthMm/10);
  const tint = parseInt(options.color.slice(1), 16);
  u.finish.value.set(((tint >> 16)+40)/108, (((tint >> 8)&255)+40)/112, ((tint&255)+40)/122);
  const anchors = {
    full: root, ports: anchor(chassis, -15.976, 0.812, -8.13),
    keys: anchor(chassis, ...model.touch), screen: anchor(hinge, 0, -0.0645, 10.82),
  };
  const base = new T.Box3(new T.Vector3(-16, 0, -11.1), new T.Vector3(16, 1.35, 11.1));
  base.min.multiply(scale);
  base.max.multiply(scale);
  const lid = new T.Box3(new T.Vector3(-16, -0.065, -0.28), new T.Vector3(16, 0.36, 21.92));
  const bounds = base.clone(), moving = lid.clone();
  let display, closed = false;
  const sequence = {
    duration: DURATION, cuts, hero: 16.25, sample: referenceSample,
    markers: [0.88, 2.38, 3.25, 5.06, 6.61, 8.42, 11.75, 13.23, 14, 16.25, 19.14],
  };
  function open(fraction) {
    hinge.rotation.x = hingePose(fraction);
    u.open.value = -hinge.rotation.x;
    root.updateMatrixWorld(true);
    bounds.copy(base).union(moving.copy(lid).applyMatrix4(hinge.matrixWorld));
  }
  open(0);
  return {
    root, bounds, anchors, actions: { open, explode:parts.separate }, sequence, support: base,
    displayPass: reflection, referenceTitle: endcard,
    apply(sample) {
      parts.separate(sample.separation ?? 0);
      open(sample.lid / 106);
      u.desk.value = sample.desktop * sample.power;
      display = updateDisplay(model, sample);
    },
    prepare(camera) { reflection.draw(camera, display); },
    reflect(sample, live) {
      return !['inlay', 'keys', 'spill'].includes(sample.name) && !(live && sample.name === 'desktop');
    },
    motion(current, other) {
      if (current.separation !== other.separation) {
        const delta=(other.separation-current.separation)*parts.travel;
        return { joint:new T.Matrix4().makeTranslation(0,delta,0),
          plane:new T.Vector4(0,1,0,-(hinge.position.y-.066*scale.y)) };
      }
      return {
        pivot: hinge.position, plane: new T.Vector4(0, 1, 0, -1.35 * scale.y),
        angle: -(other.lid - current.lid) * radians,
      };
    },
    dispose() {
      if (closed) return;
      closed = true;
      reflection.dispose();
      panel.uniforms.ui.value.dispose();
      panel.uniforms.icons.value.dispose();
      u.legends.value.dispose();
      u.legends.value = null;
      disposeTree(root);
    },
  };
}

export const macbook = { id: 'macbook', defaults: productOptions('macbook'), validate: validDimensions, create };
