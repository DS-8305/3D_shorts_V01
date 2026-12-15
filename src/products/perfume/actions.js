export const capPose=({neckTop,h},lift)=>({y:neckTop+h*(.001+.306*lift),rotation:-.46*lift});

export function samplePerfume(label,pose,amount) {
  label.material.uniforms.sweep.value=amount;
  return pose;
}
