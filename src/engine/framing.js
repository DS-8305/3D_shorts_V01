import * as T from 'three';

const rad = Math.PI / 180;
export function positionCamera(cam, pose) {
  const [x, y, z] = pose.focus;
  const a = rad * pose.yaw, b = rad * pose.el, h = pose.dist * Math.cos(b);
  cam.position.set(x + h * Math.sin(a), y + pose.dist * Math.sin(b), z + h * Math.cos(a));
  cam.fov = pose.fov;
  cam.updateProjectionMatrix();
  cam.lookAt(x, y, z);
  cam.rotateZ(pose.roll);
  cam.updateMatrixWorld();
}

export function safeFrame(profile, title) {
  const aspect = profile.width / profile.height;
  const top = !title ? 0.06 : aspect > 1.1 ? 0.255 : aspect < 0.7 ? 0.38 : 0.30;
  return { side: 0.055, top, bottom: 0.065 };
}

// Project the eight corners onto the rotated camera axes. Move back only as far
// as the most restrictive corner requires, allowing for its individual depth.
export function fitCamera(bounds, anchor, profile, safeArea = safeFrame(profile, false)) {
  if (anchor.detail) return anchor;
  const { side, top, bottom, left=side, right=side } = safeArea;
  const aspect = profile.width / profile.height;
  const ty = Math.tan(anchor.fov * rad / 2), tx = ty * aspect;
  const camera = new T.PerspectiveCamera();
  positionCamera(camera, anchor);
  const center = bounds.getCenter(new T.Vector3());
  const inv = camera.quaternion.clone().invert();
  const shift = top - bottom;
  let dist = anchor.dist;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const q = new T.Vector3(x, y, z).sub(center).applyQuaternion(inv);
        dist = Math.max(dist, q.z + 4,
          (q.x / tx + q.z * (1 - 2*right)) / (1 - left - right),
          (-q.x / tx + q.z * (1 - 2*left)) / (1 - left - right),
          (q.y / ty + q.z * (1 - 2*top)) / (1 - top - bottom),
          (-q.y / ty + q.z * (1 - 2*bottom)) / (1 - top - bottom));
      }
    }
  }
  const offset = new T.Vector3((right-left) * tx * dist, shift * ty * dist, 0).applyQuaternion(camera.quaternion);
  return { ...anchor, dist, focus: center.add(offset).toArray() };
}

// Reflection about an arbitrary plane. Mirror images are flipped horizontally
// by the material consuming the projection.
export function reflectCamera(src,dst,point,n){
 const forward=src.getWorldDirection(new T.Vector3()).reflect(n);
 dst.up.set(0,1,0).applyQuaternion(src.quaternion).reflect(n);
 dst.position.copy(src.position).sub(point).reflect(n).add(point);
 dst.aspect=src.aspect;dst.fov=src.fov;dst.updateProjectionMatrix();dst.lookAt(forward.add(dst.position));
}
