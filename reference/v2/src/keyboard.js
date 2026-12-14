import * as T from 'three';
import {plate,mesh,cylinder} from './geometry.js';
import {metal,U} from './surface.js';
import {paper,type,line,oval,rr,texture} from './drawing.js';
const white='#e8ebef';
function glyph(c,id){
 c.save();c.scale(.9,.9);
 if(id===1||id===2){
  const r=id===1?5:8;oval(c,0,0,r,null,white,1.7);
  for(let j=0;j<8;j++){line(c,[r+2.8,0,r+6.5,0],white,1.65);c.rotate(Math.PI/4)}
 }else if(id===3){
  for(const [x,y,w,h]of [[-13,-10,11,10],[1,-10,12,7],[-13,3,11,7],[1,0,12,10]])rr(c,x,y,w,h,1.5,null,white,1.6)
 }else if(id===4){oval(c,-2,-2,9,null,white,2.4);line(c,[5,5,13,13],white,2.7)}
 else if(id===5){rr(c,-4,-14,8,17,4,null,white,1.7);c.beginPath();c.arc(0,-1,8,0,Math.PI);c.stroke();line(c,[0,7,0,13,-4,13,4,13],white,1.8)}
 else if(id===6){c.beginPath();c.arc(0,0,12,-1.2,1.2,true);c.bezierCurveTo(-4,7,-4,-7,4.36,-11.2);c.strokeStyle=white;c.lineWidth=1.9;c.stroke()}
 else if(id>=7&&id<=9){
    c.fillStyle=white;if(id===7)c.scale(-1,1);
    for(const j of [-1,1]){
      c.beginPath();
      if(id===8&&j>0){c.fillRect(4,-9,3.5,18);c.fillRect(11,-9,3.5,18)}
      else{const x=(j-1)*6;c.moveTo(x,-9);c.lineTo(x+12,0);c.lineTo(x,9);c.fill()}
    }
 }else{
    line(c,[-14,-4,-9,-4,-2,-11,-2,11,-9,4,-14,4],white,1.6,true);
    for(let j=0;j<id-9;j++){c.beginPath();c.arc(0,0,5+j*4,-.83,.83);c.lineWidth=1.9;c.strokeStyle=white;c.stroke()}
    if(id===10){line(c,[4,-4,11,4],white,1.9);line(c,[11,-4,4,4],white,1.9)}
 }
 c.restore();
}
function legends(c,text,w){
 const edge=w/2-13;
 if(/^F\d+$/.test(text)){c.save();c.translate(0,-7);glyph(c,+text.substring(1));c.restore();type(c,text,0,20,11.5,white);return}
 if(text==='esc'){type(c,text,-edge,18,16,white,500,'left');return}
 if(text==='delete'){
  line(c,[edge-25,0,edge-18,-8,edge,-8,edge,8,edge-18,8],white,1.5,true);
  line(c,[edge-14,-4,edge-6,4],white,1.5);line(c,[edge-14,4,edge-6,-4],white,1.5);return
 }
 if(text==='ID'||text==='')return;
 if(text.includes('|')&&text!=='||'){let [a,b]=text.split('|');type(c,a,0,-13,19,white);type(c,b,0,13,18,white);return}
 if(text==='slash'){type(c,'|',0,-13,19,white);type(c,'\\',0,13,18,white);return}
 if(text.length===1){type(c,text,0,0,21,white);return}
 const symbols={command:'⌘',option:'⌥',control:'⌃',fn:'◎',return:'↵',shift:'⇧',tab:'⇥',caps:'⇪',left:'◀',right:'▶',up:'▲',down:'▼'};
 const token=text.replace('r-','');const R=text.startsWith('r-')||text==='return';
 c.font=(['left','right','up','down'].includes(token)?13:20)+'px "Segoe UI Symbol",Arial,sans-serif';c.fillStyle=white;c.textAlign='center';c.textBaseline='middle';
 if(['left','right','up','down'].includes(token)){c.fillText(symbols[token],0,0);return}
 c.fillText(symbols[token],R?-edge+6:edge-6,-16);
 type(c,token==='caps'?'caps lock':token,R?edge:-edge,18,13,white,500,R?'right':'left');
}
export function keyboard(frame){
 const shell=metal(0x292b30,.16,.42,'CAP'),well=metal(0x0c0d12,.079,.1,'WELL');
 const ring=metal(0x858995,.26,.88,'RING'),sensor=metal(0x25272d,.13,.54,'SENSOR');
 plate(frame,well,0,1.026,-3.90,27.44,11.58,.208,.435,.034,.015,14);
 const labels=paper(4096,1728);
 labels.setTransform(440/3,0,0,440/3,2048,864);
 const rows=[
  [['esc',1.8],...Array.from({length:12},(_,i)=>'F'+(i+1)),['ID',1.2]],
  ['~|¶','!|1','@|2','#|3','$|4','%|5','^|6','&|7','*|8','(|9',')|0','_|-','+|=',['delete',2]],
  [['tab',1.5],...'QWERTYUIOP','{|[','}|]', ['slash',1.5]],
  [['caps',1.8],...'ASDFGHJKL',':|;',"\"|'",['return',2.2]],
  [['shift',2.3],...'ZXCVBNM','<|,','>|.','?|/',['r-shift',2.7]],
  ['fn','control','option',['command',1.28],['',5.44],['r-command',1.28],'r-option','left','upDown','right']
 ];
 rows[1][0]='~|'+String.fromCharCode(96);
 let touch;
 for(let row=0;row<6;row++){
   const z=-8.61+row*1.884;let start=-13.5;
   for(let item of rows[row]){
     let [symbol,n]=Array.isArray(item)?item:[item,1],w=1.8*n-.166;
     const x=start+.9*n; start+=1.8*n;
     const parts=symbol==='upDown'?['up','down']:[symbol];
     for(let letter of parts){
       let isArrow=['up','down','left','right'].includes(letter);
       let keyZ=z+(isArrow?(letter==='up'?-.456:.456):0);
       let d=isArrow?.774:1.705;
       plate(frame,shell,x,1.205,keyZ,w,d,.182,.184,.079,.032,7,false,letter==="ID"?0:.037);
       labels.save();labels.translate(x,keyZ+3.90);labels.scale(.019,.019);
       legends(labels,letter,w/.019);labels.restore();
       if(letter==='ID')touch=[x,1.299,keyZ];
       if(letter==='F'||letter==='J'){
         plate(frame,sensor,x,1.293,keyZ+.537,.405,.041,.029,.019,.011,.011);
       }
     }
   }
 }
 const [x,y,z]=touch;
 cylinder(frame,well,x,y,z,.644,.018);
 cylinder(frame,ring,x,y+.011,z,.59,.021);
 cylinder(frame,sensor,x,y+.021,z,.559,.021);
 const glint=mesh(frame,new T.TorusGeometry(.574,.011,12,112),ring,x,y+.024,z);glint.rotation.x=Math.PI/2;
 U.legends.value=texture(labels);U.legends.value.anisotropy=8;
 return touch
}
