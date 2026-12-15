import * as T from 'three';
import {mesh,batch} from '../../engine/geometry.js';
import {print,lightPaint} from '../packaging/label.js';
import {mapMaterial} from '../shared/hardware.js';

export function dialMarks(radius) {
  return Array.from({length:60},(_,i)=>{
    const angle=i*Math.PI/30;
    return {x:radius*Math.sin(angle),y:radius*Math.cos(angle),angle,hour:i%5===0};
  });
}

export function makeDial(parent,r,context,color,metal,lume) {
  const {brand}=context.project;
  const ink=lightPaint(color)?'#1b2632':'#fff6dc';
  const texture=print(1536,1536,(g,text,w,h)=>{
    g.fillStyle=color;g.fillRect(0,0,w,h);
    const light=g.createConicGradient(0,768,768);
    for (let i=0;i<=8;i++) light.addColorStop(i/8,i%2?'#eaffef25':'#0207147a');
    g.fillStyle=light;g.fillRect(0,0,w,h);
    for (let i=0;i<800;i++) {
      const a=i*Math.PI/400;
      g.strokeStyle=i%3?'#ffffff09':'#00000012';
      g.beginPath();g.moveTo(768,768);g.lineTo(768+776*Math.cos(a),768+776*Math.sin(a));g.stroke();
    }
    for (const radius of [523,527,675,731]) {
      g.strokeStyle=ink+'80';g.lineWidth=1.5;
      g.beginPath();g.arc(768,768,radius,0,Math.PI*2);g.stroke();
    }
    text(brand.name,490,119,581,ink,400,'Georgia');
    text(brand.wordmark,1082,44,527,ink,500);
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      g.save();g.translate(465*Math.sin(a),-465*Math.cos(a));
      text(String(i||12),791,66,105,ink,400,'Georgia');g.restore();
    }
  });
  const dial=mesh(parent,new T.CircleGeometry(r,160),mapMaterial(context,texture,.03));
  const ticks=new T.Group();
  parent.add(ticks);
  for (const {x,y,angle,hour} of dialMarks(r*.917)) {
    const marker=mesh(ticks,new T.BoxGeometry(r*(hour?.034:.010),r*(hour?.084:.045),.014),lume,x,y,.009);
    marker.rotation.z=-angle;
    if (hour) {
      const baton=mesh(ticks,new T.BoxGeometry(r*.059,r*.138,.028),metal,x*.852,y*.852,.02);
      baton.rotation.z=-angle;
      const insert=mesh(ticks,new T.BoxGeometry(r*.025,r*.095,.005),lume,x*.852,y*.852,.037);
      insert.rotation.z=-angle;
    }
  }
  batch(ticks);
  return {dial,texture,ticks};
}
