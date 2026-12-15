import * as T from 'three';

// Broad soft boxes and narrow strip lights reflected by the curved wall.
export function coating(context, color, polish, label, height = 1) {
  const { light, grainMap, keyLight, lightTint } = context.uniforms;
  return new T.ShaderMaterial({
    defines: label ? { PRINT: 1 } : {},
    uniforms: {
      light, grainMap, keyLight, lightTint, label: { value: label ?? null }, height: { value: height },
      paint: { value: new T.Color(color).convertLinearToSRGB() }, polish: { value: polish },
    },
    vertexShader: `
      varying vec3 P,N; varying vec2 st;
      uniform float height;
      void main() {
        vec4 world=modelMatrix*vec4(position,1.);
        P=world.xyz;
        N=vec3(vec4(normalMatrix*normal,0.)*viewMatrix);
        #if defined(PLANAR) || defined(SHELL)
          st=uv;
        #else
          st=vec2(uv.x,position.y/height);
        #endif
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 P,N; varying vec2 st;
      uniform vec3 paint,lightTint;
      uniform float keyLight;
      uniform float light,polish;
      uniform sampler2D label,grainMap;
      float gauss(float x,float w){float r=x/w;return exp(-r*r);}
      void main() {
        vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
        float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
        float a=atan(r.x,r.z);
        float key=gauss(a+.98-.55*light-keyLight*.44,.46)*(.82+.18*r.y);
        float thin=gauss(a-1.69+.28*light,.12);
        float glint=gauss(a+2.34,.16)+gauss(a-2.58,.33);
        float sky=gauss(r.y-.74,.21)+.24*gauss(r.y+.25,.13);
        vec3 base=paint;
        #ifdef PRINT
          base=texture2D(label,clamp(st,0.,1.)).rgb;
        #endif
        float diffuse=.50+.42*max(0.,dot(n,normalize(vec3(keyLight,.62,.89))))+.1*n.y;
        vec3 c=base*diffuse;
        c+=lightTint*key*(.20+.47*polish);
        c+=vec3(.82,.90,1.)*(thin*(.24+.48*polish)+.19*gauss(a-1.22,.66));
        c+=vec3(.94,.90,1.)*(edge*.20+glint*.53+sky*(.08+.53*polish));
        c+=lightTint*.12*edge;
        c+=.075*polish*sin(5.*a+1.7*r.y);
        c=mix(c,base*(.86+.1*r.x)+.065*sky+.1*edge,smoothstep(.94,1.,n.y));
        #ifdef SHELL
          float sweep=gauss(st.y-.46*st.x-.24-light*.3,.41);
          c=mix(c,base*(.64+.21*st.y)+.11*sweep*lightTint,.78);
        #endif
        #ifdef SATIN
          c=mix(c,base*(diffuse+.07)+.075*key+.053*edge,.79);
        #endif
        #ifdef CREAM
          vec3 soft=normalize(vec3(keyLight,.92,-.45));
          float sheen=pow(max(dot(r,soft),0.),14.);
          c=base*(.5+.49*max(dot(n,soft),0.))+.045*edge;
          c+=lightTint*(sheen*.25+.055*key);
        #endif
        vec3 bright=max(c-.82,vec3(0.));
        c=min(c,vec3(.82))+.18*(1.-exp(-bright*5.55));
        c+=(texture2D(grainMap,st*vec2(6.,3.)).rgb-.5)*.029;
        c*=.68+.32*smoothstep(0.,.43,P.y);
        #ifdef DECAL
          gl_FragColor=vec4(c,texture2D(label,st).a);
        #else
          gl_FragColor=vec4(c,1.);
        #endif
      }`,
  });
}
