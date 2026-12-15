import * as T from 'three';
import {productDefinition} from '../catalog.js';
import {batch} from '../../engine/geometry.js';
import {assemble,mapMaterial} from '../shared/hardware.js';
import {print} from '../packaging/label.js';
import {shoeSize,buildSole} from './sole.js';
import {fabric} from './fabric.js';
import {buildUpper} from './upper.js';
import {addLining} from './lining.js';
import {addSneakerDetail} from './laces.js';
import {sampleSneaker} from './actions.js';

export const sneaker=productDefinition('sneaker',(ctx,o)=>{
  const root=new T.Group(),m=fabric(ctx,o),textures=[];
  const sides=o.pairs==='pair'?[-1,1]:[1];
  const shoes=sides.map(side=>{
    const shoe=new T.Group(),p=shoeSize(o,side);
    root.add(shoe);
    const label=print(512,256,(g,text,w,h)=>{
      g.fillStyle='#202c3a';g.fillRect(0,0,w,h);
      text(ctx.project.brand.name,124,107,442,'#fff4df',800);
      text(side<0?'L':'R',231,84,350,o.accentColor,800);
    });
    textures.push(label);
    buildSole(shoe,p,m);
    buildUpper(shoe,p,m);
    addLining(shoe,p,m,mapMaterial(ctx,label));
    addSneakerDetail(shoe,p,m);
    batch(shoe);
    return shoe;
  });
  const start=sampleSneaker(o,0);
  function stride({shoes:poses=start}) {
    poses.forEach(({x,z,yaw},i)=>{
      shoes[i].position.set(x,0,z);
      shoes[i].rotation.y=yaw;
    });
  }
  const instance=assemble(ctx,root,{shoes},{stride},stride,textures);
  instance.look.contacts=()=>shoes.map(b=>[b.position.x,b.position.z,o.lengthMm*.047,o.widthMm*.048,b.rotation.y]);
  return instance;
});
