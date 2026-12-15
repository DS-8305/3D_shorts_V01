export function sampleSneaker(o,phase) {
  const u=phase*phase*(3-2*phase);
  if (o.pairs==='single') return [{x:0,z:0,yaw:-.31-1.22*(1-u)}];
  const spread=o.widthMm/10*(.755-.041*u);
  return [-1,1].map(side=>({x:side*spread,z:0,yaw:-Math.PI/2+side*(.033+.102*u)}));
}
