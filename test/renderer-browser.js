import * as T from 'three';
import { createStudio } from '../src/engine/studio.js';
import { referenceSample, cuts } from '../src/products/macbook/reference.js';
import { createContext, disposeTree } from '../src/engine/context.js';
import { lightStudio } from '../src/engine/lighting.js';

function check(condition, name) {
  if (!condition) throw new Error(name);
}

function make(project, quality = 'preview') {
  const c = document.createElement('canvas');
  const studio = createStudio(c, project, quality);
  if (quality === 'preview') studio.resize(640, 640);
  return studio;
}

function capture(studio, seconds) {
  studio.drawAt(seconds);
  return studio.context.renderer.domElement.toDataURL('image/jpeg', 0.972);
}

export function verify({ reference, standard, can, cosmetic }) {
  const report = {};
  const a = make(reference);
  const other = structuredClone(reference);
  other.product.options.color = '#9a4f39';
  const b = make(other);
  const original = capture(a, .88), before = capture(b, .88);
  check(original !== before, 'finish has no effect');
  a.resize(448, 252);
  a.drawAt(6.61);
  check(a.context.uniforms.t.value === 6.61 && b.context.uniforms.t.value === .88, 'shared time');
  check(a.context.uniforms.viewport.value.x === 448 && b.context.uniforms.viewport.value.x === 640, 'shared viewport');
  check(a.context.uniforms.keyMirror.value !== b.context.uniforms.keyMirror.value, 'shared mirror');
  a.dispose();
  a.dispose();
  check(before === capture(b, .88), 'disposing one studio changed another');
  report.independent = true;
  report.cutEdges = 0;
  for (const edge of cuts.slice(1,-1)) {
    const before = (Math.ceil(edge*120)-1)/120, after = Math.ceil(edge*120)/120;
    const left = capture(b,before), right = capture(b,after);
    check(left !== right && left === capture(b,before) && right === capture(b,after), 'cut history at ' + edge);
    report.cutEdges += 2;
  }
  const { anchors, actions } = b.product;
  const world = node => node.getWorldPosition(new T.Vector3());
  const port = world(anchors.ports), key = world(anchors.keys);
  const pivot = world(anchors.screen.parent);
  const screen = [];
  report.lids = [];
  for (const fraction of [0, .5, 1, .5, 0]) {
    actions.open(fraction);
    const s = world(anchors.screen);
    check(pivot.distanceTo(world(anchors.screen.parent)) < 1e-7, 'hinge drift');
    check(Math.abs(s.distanceTo(pivot) - Math.hypot(10.82,.0645)) < 1e-6, 'screen detached');
    check(world(anchors.ports).equals(port) && world(anchors.keys).equals(key), 'fixed anchor drift');
    report.lids.push(Math.round(-anchors.screen.parent.rotation.x * 180 / Math.PI));
    screen.push(s);
  }
  check(screen[0].equals(screen[4]) && screen[1].equals(screen[3]) && screen[2].y > 10, 'reverse hinge');
  check(port.x < -15.9 && key.y > 1.2, 'wrong surface');
  report.anchorsFollow = true;
  b.dispose();

  const at = (studio,id,phase=.5) => {
    const c=studio.film.cuts.find(c=>c.id===id);
    return (c.startFrame+phase*(c.endFrame-c.startFrame-1))/studio.profile.fps;
  };
  const samples = {};
  const product = make(can);
  const withReflection = capture(product, 4.25);
  product.lights.enabled = false;
  const without = capture(product, 4.25);
  check(withReflection !== without && product.product.root.visible, 'reflection toggle');
  product.lights.enabled = true;
  check(withReflection === capture(product, 4.25), 'reflection not restored');
  report.reflectionToggle = true;
  check(!product.product.displayPass && !product.context.uniforms.keyMirror.value, 'unexpected screen');
  report.genericScreenPasses = 0;
  for (const [name, t] of [['can',4.25],['can-tab',.5],['can-spin',at(product,'action',.34)]]) samples[name] = capture(product,t);
  product.dispose();
  const jar = make(cosmetic);
  samples.cream = capture(jar,4.25);
  const y = jar.product.anchors.lid.position.y;
  samples.open = capture(jar,at(jar,'action'));
  check(jar.product.anchors.lid.position.y > y && !jar.product.displayPass, 'jar opening');
  check(capture(jar,4.25) === samples.cream, 'jar scrub changed result');
  jar.dispose();

  const preview = make(standard), output = make(standard, 'output');
  preview.resize(720,450);
  output.resize(300,250);
  check(output.context.renderer.domElement.width === 1920 && output.context.renderer.domElement.height === 1080, 'output resized');
  for (const i of [0,120,346,577,720,899]) {
    const p = preview.drawFrame(i), q = output.drawFrame(i);
    check(JSON.stringify(p) === JSON.stringify(q), 'quality altered camera or title');
    check(preview.camera.projectionMatrix.equals(output.camera.projectionMatrix), 'quality changed projection');
  }
  report.qualityParity = true;
  const fallback = capture(preview, 3.52);
  preview.drawFrame(650);
  check(fallback === capture(preview,3.52), 'out-of-order rendering');
  preview.dispose();
  output.dispose();
  output.dispose();
  check(output.context.scene.children.length === 0, 'objects retained');
  let rejected = false;
  try { output.drawFrame(0); } catch { rejected = true; }
  check(rejected, 'disposed studio still usable');
  report.disposed = true;
  const memory = output.context.renderer.info.memory;
  check(memory.geometries === 0 && memory.textures === 0, 'resources retained ' + JSON.stringify(memory));
  report.resourcesReleased = true;
  report.contact = measureContact();

  for (const aspect of ['16:9','9:16','1:1','4:5']) {
    const config = structuredClone(standard);
    config.output.aspect = aspect;
    const item = make(config);
    const ratio = item.profile.width / item.profile.height;
    check(!item.issues.length && item.camera.aspect === ratio, 'incorrect framing ' + aspect);
    for (const c of item.film.cuts.filter(c=>!c.detail)) for (const phase of [0,.5,1]) {
      item.drawAt(at(item,c.id,phase));
      const { min, max } = item.product.bounds;
      for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
        const p = new T.Vector3(x,y,z).project(item.camera);
        check(Math.abs(p.x) < .9 && Math.abs(p.y) < .9 && Math.abs(p.z) < 1, 'cropping ' + aspect);
      }
    }
    samples['frame-' + aspect.replace(':','x')] = capture(item,item.heroFrame/60);
    item.dispose();
  }
  for (const [id, draft] of [['can',can],['cream',cosmetic],['mac',standard]]) {
    const cfg = structuredClone(draft);
    cfg.output.aspect = '1:1';
    const card = make(cfg);
    card.resize(280,280);
    samples['icon-' + id] = capture(card,at(card,id==='mac'?'orbit':'action',id==='mac'?.29:1));
    card.dispose();
  }
  return { report, samples };
}

let active;
export function begin(project, quality) {
  active = make(project, quality);
  if (quality === 'preview') active.resize(480,270);
}
export function stop() {
  active.dispose();
  active = null;
}

export function play(start, end) {
  const cuts = new Set();
  for (let i = start; i < end; i++) {
    const pose = active.drawFrame(i);
    check(pose.name === referenceSample(i/120).name, 'frame ' + i);
    cuts.add(pose.name);
  }
  const gl = active.context.renderer.getContext();
  gl.finish();
  check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, 'WebGL playback');
  return [...cuts];
}

export async function compare(seconds, reference) {
  const jpeg = capture(active, seconds);
  const name = referenceSample(seconds).name;
  const decode = async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    check(img.width === 1920 && img.height === 1080, 'wrong output size');
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return ctx.getImageData(0,0,img.width,img.height).data;
  };
  const a = await decode(reference), b = await decode(jpeg);
  let maxDelta = 0, changedPixels = 0, sum = 0;
  for (let i = 0; i < a.length; i += 4) {
    const r = Math.abs(a[i] - b[i]), g = Math.abs(a[i+1] - b[i+1]), blue = Math.abs(a[i+2] - b[i+2]);
    maxDelta = Math.max(maxDelta, r, g, blue);
    changedPixels += Number(r + g + blue > 0);
    sum += r + g + blue;
  }
  return { name, jpeg, changedPixels, maxDelta, mae: sum / (1920*1080*3) };
}

// Move the camera, cylinder and receiver together. The penumbra should not drift.
function measureContact() {
  const context = createContext(document.createElement('canvas'));
  const { renderer, scene } = context;
  const camera = new T.PerspectiveCamera(45,1,0.1,50);
  renderer.setSize(256,256,false);
  const cylinder = new T.Mesh(new T.CylinderGeometry(1,1,2,64),new T.MeshBasicMaterial({color: 0xaabbcc}));
  scene.add(cylinder);
  const gl = renderer.getContext();
  const result = [];
  for (const height of [0,3]) {
    cylinder.position.y = height + 1;
    const lights = lightStudio(context,{roundBase:true, backdrop:[.45,.4,.44]},new T.Box3().setFromObject(cylinder));
    camera.position.set(0,height+3.5,6);
    camera.lookAt(0,height+1,0);
    camera.updateMatrixWorld();
    lights.resize(256,256);
    lights.renderReflection(camera,false);
    renderer.setRenderTarget(null);
    renderer.clear();
    lights.draw(camera);
    renderer.render(scene,camera);
    function value(x) {
      const p = new T.Vector3(x,height,1.04).project(camera);
      const data = new Uint8Array(4);
      gl.readPixels(Math.floor(128*(1+p.x)),Math.floor(128*(1+p.y)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return data[0];
    }
    const near = value(0), outside = value(1.6);
    check(near < outside, 'missing contact shadow at ' + height);
    result.push({height,near,outside});
    lights.dispose();
  }
  disposeTree(cylinder);
  context.dispose();
  return result;
}
