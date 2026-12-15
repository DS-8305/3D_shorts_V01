export function caseSize(o) {
  const w=o.widthMm/10,d=o.depthMm/10,h=o.heightMm/10,seam=h*.63;
  return {w,d,h,seam,seatY:h*.43,budHeight:h*.175,slot:w*.224,openingDeg:o.openingDeg};
}

export function poseCase(size,phase) {
  return {pivot:[0,size.seam,-size.d/2],angle:-phase*size.openingDeg*Math.PI/180};
}

export function budPose(size,side,t) {
  const {w,h,d,seatY,slot}=size;
  // Clear the well vertically before moving laterally or rotating the tip.
  const v=Math.max(0,(t-.58)/.42),u=v*v*(3-2*v);
  return {x:side*(slot+u*w*.047),y:seatY+t*h*1.39,z:d*(.021+.17*u),
    roll:-side*u*.293,yaw:side*u*.31};
}
