// Mode zero preserves the original studio sweep in the archived reference.
export function configureBackdrop(context,film,base={}) {
  if (!film) return base;
  const { look, product }=film;
  context.uniforms.keyLight.value=look.key;
  context.uniforms.lightTint.value.fromArray(look.tint);
  return { ...base, crystal:product.tint, backdrop: product.color, mode:{ gradient:1,black:2,white:3 }[look.background] };
}

export const backdropShader=`
 if(mode>0.5) {
   vec2 p=vec2(a.x,uv.y-.48);
   float halo=bulb((p-vec2(keyLight*.26*(.55-light),.07))*vec2(2.26,1.87));
   float lower=bulb(vec2((p.x+.04)*1.6,(p.y+.317)*6.3));
   vec3 fill=.7*lightTint+.3;
   vec3 edgeColor=lightTint*lightTint;
   float strip=bulb(vec2((p.x+keyLight*.58+.22*p.y)*6.4,p.y*1.65));
   float edge=abs(lightTint.b-lightTint.r);
   if(mode<1.5) {
     c=vec3(.024,.03,.041)+fill*backdrop*(.20+.60*halo+.225*lower);
     c+=fill*(.113*halo+.067*lower)+edgeColor*edge*(.085*halo+.18*strip);
   } else if(mode<2.5) {
     c=vec3(.009,.012,.016)+fill*(.125*halo+.055*lower)+edgeColor*edge*.096*strip;
   } else {
     c=vec3(.90,.91,.93)+.078*halo+.026*lower+.06*(fill-1.);
   }
 }`;
