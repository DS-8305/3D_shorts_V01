import { safeFrame } from '../engine/framing.js';

export function zones(profile) {
  const { width:w, height:h }=profile;
  const wide = w/h > 1.35, tall = w/h < .7;
  const safe = wide ? { left:.487, right:.056, top:.115, bottom:.12 } : safeFrame(profile,true);
  const top = tall ? .081 : .052;
  const box = wide ? { x:w*.046, y:h*.13, width:w*.40, height:h*.72 }
    : { x:w*(tall ? .093 : .075), y:h*top, width:w*(tall ? .814 : .85), height:h*(safe.top-top-.025) };
  const reserved = {
    x:w*(safe.left ?? safe.side), y:h*safe.top,
    width:w*(1-(safe.left ?? safe.side)-(safe.right ?? safe.side)), height:h*(1-safe.top-safe.bottom),
  };
  return { box, safe, reserved };
}

export function endBox({width,height}) {
  return { x:width*.105, y:height*.14, width:width*.79, height:height*.72 };
}

export function planTitles(brand, cuts, profile, bounds = zones(profile).reserved) {
  const cut=cuts.at(-1);
  const { box }=zones(profile);
  const dedicated=box.x<bounds.x+bounds.width && box.x+box.width>bounds.x
    && box.y<bounds.y+bounds.height && box.y+box.height>bounds.y;
  const readFrame=Math.min(cut.startFrame+Math.ceil(profile.fps*.21),cut.endFrame-profile.fps);
  return [{ startFrame:cut.startFrame, readFrame, endFrame:cut.endFrame,
    brand:{...brand}, box:dedicated ? endBox(profile) : box, dedicated }];
}
