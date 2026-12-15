import * as T from 'three';
import { fitCamera, safeFrame } from '../engine/framing.js';
import { zones } from './titles.js';

export function boxFor(bounds) {
  return new T.Box3(new T.Vector3(...bounds.min),new T.Vector3(...bounds.max));
}

export function makeMove(kind, anchor, cut, bounds) {
  const { startFrame, endFrame, id, profile, speed, variation, heroAngle }=cut;
  const hero=id==='hero';
  const box=boxFor(bounds);
  const focus=cut.detail ? anchor.focus : box.getCenter(new T.Vector3()).toArray();
  const lens=hero ? 27 : 30;
  const span=anchor.span ?? 0;
  // A macro aims along the outward surface normal. Keep enough distance for
  // the full target width on tall formats, even at the end of the push.
  const macroDist=span/(2*Math.tan(lens*Math.PI/360)*Math.min(1,profile.width/profile.height));
  const dist = cut.detail ? Math.max(5.4,macroDist) : cut.minDistance;
  const orbit = {
    action:cut.action==='lift' ? [-40,8,13,25] : [-39,6,20,heroAngle+3],
    parts:cut.action==='explode' ? [34,-24,25,18] : [66,-5,66,38],
    orbit:[42,-29,heroAngle+2,heroAngle],
  }[id] || [-32,30,17,10];
  function key(end) {
    let yaw=anchor.yaw ?? 0, el=anchor.el ?? heroAngle, fov=lens, distance=dist, roll=0;
    if (kind==='orbit') {
      yaw=orbit[end]+variation*(end ? .5 : 1);
      el=orbit[2+end];
    } else if (kind==='macro') {
      yaw+=end ? 5 : -6*speed;
      el+=end ? -2 : 4;
      distance*=end ? 1 : 1+.27*speed;
      roll=end ? 0 : -.046*speed;
    } else if (kind==='zoom') {
      fov+=end ? 0 : (hero ? 2.1 : 7)*speed;
    } else throw new RangeError('지원하지 않는 카메라 이동');
    return { frame:end ? endFrame-1 : startFrame, yaw, el, fov, focus:[...focus], dist:distance,
      focusOffset:cut.detail ? (end ? .12 : -.32) : 0, roll, aperture:cut.detail ? 1.14 : .085 };
  }
  return [key(0),key(1)];
}

export function frameMove(pose, cut, profile) {
  if (cut.detail) return pose;
  // Fit the tightest focal length once for a zoom. Do not dolly while zooming.
  const fov = cut.move==='zoom' ? Math.min(...cut.keys.map(k=>k.fov)) : pose.fov;
  const safe = cut.id==='hero' ? zones(profile).safe : safeFrame(profile,false);
  const fit = fitCamera(boxFor(cut.bounds),{...pose,fov},profile,safe);
  return { ...fit, fov:pose.fov };
}
