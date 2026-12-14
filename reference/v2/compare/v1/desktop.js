import {paper,rr,line,oval,type,mark,texture} from './drawing.js';

const w='#fff',ink='#122135';
function poly(c,pts,col){
 c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(...pts.slice(0,2));
 c.closePath();c.fillStyle=col;c.fill();
}
function wash(c,colors,y0=0,y1=64){
 let g=c.createLinearGradient(0,y0,0,y1);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
// Icons in 64 x 64 units. The dock, menu and window are separate layers.
function icon(c,i){
 const tile=(a,b=a)=>{rr(c,0,0,64,64,15,wash(c,[a,b]),'#ffffff93',1.2)};
 c.save();
 switch(i){
 case 0:
   tile('#62beff','#0a79ed');c.clip();
   poly(c,[39,-1,66,-1,66,66,34,66,31,34,23,34,30,12],'#eaf6ff');
   for(let x of [16,46])line(c,[x,16,x,23],ink,3);
   c.beginPath();c.moveTo(10,40);c.quadraticCurveTo(31,59,54,39);c.stroke();break;
 case 1:
   tile('#f2f5ff','#a4b3c2');
   for(let j=0;j<9;j++)rr(c,8+17*(j%3),8+17*Math.floor(j/3),14,14,4,['#08beff','#fc513b','#33d357','#faa545','#3261c6','#a459f8','#39c964','#ff616e','#526dbc'][j]);
   break;
 case 2:
   tile(w,'#d7eeff');oval(c,32,32,29,wash(c,['#4dc3f6','#0949cf']));
   c.translate(32,32);
   for(let k=0;k<32;k++){line(c,[0,26,0,k%2?24:21],w,1.25);c.rotate(Math.PI/16)}
   c.rotate(.72);poly(c,[0,-30,5,0,-5,0],'#ff352c');poly(c,[-5,0,5,0,0,30],w);break;
 case 3:case 7:
   tile('#83fb71','#0ec630');
   if(i===3){oval(c,32,31,25,w,null,0,20);poly(c,[14,55,18,42,28,48],w)}
   else{rr(c,6,16,35,32,8,w);poly(c,[44,26,57,17,57,47,44,38],w)}break;
 case 4:tile('#1a73fa','#73d8ff');rr(c,7,15,50,35,4,w);
   line(c,[8,16,32,35,56,16],'#3385d3',2);break;
 case 5:tile('#b6e483','#ffe3aa');c.clip();
   line(c,[3,10,64,37],w,14);line(c,[33,-5,17,65],'#ffb736',7);line(c,[66,0,14,69],w,12);
   oval(c,33,37,21,'#1671fe',w,3);poly(c,[33,22,44,50,33,45,22,50],w);break;
 case 6:tile(w);c.translate(32,32);
   for(let k=0;k<8;k++){oval(c,0,-14,8,'hsla('+k*45+',91%,52%,.8)',null,0,14);c.rotate(.785398)}break;
 case 8:tile(w,'#ededf2');type(c,'MON',32,11,14,'#e32632',700);type(c,'8',32,40,43,'#07101b');break;
 case 9:tile(w,'#e3e6eb');c.clip();c.fillStyle='#ffd735';c.fillRect(0,0,64,18);
   for(let k=30;k<64;k+=10)line(c,[0,k,64,k],'#b7b7ba',1);break;
 case 10:tile('#ff677c','#ef073c');line(c,[25,45,25,17,48,12,48,41],w,4);
   line(c,[27,21,46,17],w,6);oval(c,18,46,9,w,null,1,7);oval(c,41,41,9,w,null,1,7);break;
 case 11:tile('#40caff','#0068f1');line(c,[14,51,37,11],w,6);line(c,[51,51,27,11],w,6);line(c,[9,41,54,41],w,6);break;
 case 12:tile('#c0c7d4','#767c88');oval(c,32,32,26,'#252833','#edeef1',3);c.translate(32,32);
   for(let k=0;k<20;k++){line(c,[0,14,0,22],'#a9b2bd',2.7);c.rotate(Math.PI/10)}
   oval(c,0,0,13,'#25262b','#d0d1d3',4);oval(c,0,0,7,'#858a99');break;
 case 13:tile('#354a68','#0c1830');oval(c,31,30,20,'#090e17',wash(c,['#8af6ff','#0681d1','#06215e']),11);
   poly(c,[30,32,42,32,60,56,45,56],'#258aca');break;
 case 14:tile('#222332','#060b14');line(c,[32,11,56,51,8,51],w,4,true);
   line(c,[32,24,43,43,21,43],'#70baff',2,true);break;
 case 15:rr(c,0,9,29,29,5,'#a4dfff');rr(c,-1,16,66,42,6,wash(c,['#ccf5ff','#3696e6']),'#5cb8ff',1);
   line(c,[32,24,32,46,24,38,32,46,40,38],'#225f9a',3);break;
 case 16:poly(c,[8,9,56,9,50,60,14,60],wash(c,[w,'#bac0c8']));
   for(let k=0;k<6;k++)line(c,[13+7*k,10,18+5*k,57],'#899bab',2);
   oval(c,32,9,24,'#8c96a6',w,3,6);
 }
 c.restore()
}
export function dock(){
 const c=paper(1440,124);
 rr(c,2,3,1436,117,35,wash(c,['#aabbcf82','#576d94a6'],0,125),'#eef7ffac',3);
 for(let i=0;i<17;i++){
    const x=23+80*i+(i>=13?21:0)+(i>=15?31:0);
    c.save();c.translate(x,20);c.scale(1.1,1.1);
    c.shadowColor='#040c3699';c.shadowBlur=5;c.shadowOffsetY=3;
    rr(c,4,5,56,56,15,'#0002');c.shadowColor='transparent';
    icon(c,i);c.restore();
    if(i===0||i===2||i===4||i===13)oval(c,x+35,105,3.4,'#fff9');
    if(i===13||i===15)line(c,[x-18,18,x-18,103],'#20293486',2);
 }
 return texture(c)
}
export function chromeUI(){
 const c=paper(2400,384);
 // Menu and app title strip
 for(let mode of [0,1]){
   c.save();c.translate(0,mode*56);
   rr(c,0,0,2400,54,0,'#09132c55');
   mark(c,34,26,24,w);
   let x=70;
   for(let s of [mode?'QuickTime Player':'Finder','File','Edit','View','Go','Window','Help']){
     type(c,s,x,28,22,w,x===70?700:500,'left');x+=c.measureText(s).width+29;
   }
   type(c,'Mon Jun 8    9:41 AM',2369,28,22,w,500,'right');
   rr(c,2107,18,24,8,6,w);rr(c,2107,31,24,8,6,w);oval(c,2112,22,2.8,ink);oval(c,2126,35,2.8,ink);
   oval(c,2066,25,8,null,w,2.5);line(c,[2071,31,2079,39],w,2.6);
   for(let r of [4,10,16]){c.beginPath();c.arc(2016,36,r,-2.36,-.78);c.strokeStyle=w;c.lineWidth=3;c.stroke()}
   rr(c,1941,20,34,15,4,null,w,1.6);rr(c,1943,22,27,11,2,w);rr(c,1977,25,2,5,1,w);
   c.beginPath();c.arc(1896,27,10,.22,-1.67);c.quadraticCurveTo(1893,30,1906,29);c.fillStyle=w;c.fill();c.restore();
 }
 rr(c,0,112,2400,83,0,'#191b21');
 for(const [i,col] of ['#fd5c55','#ffbe32','#23cb46'].entries())oval(c,37+34*i,152,12,col);
 type(c,'Prism.mov',1200,154,28,w,600);
 // Playback HUD
 c.save();c.translate(0,204);rr(c,3,2,890,167,35,'#111524b5','#f2f7ff70',3);
 for(let sign of [-1,1]){
    rr(c,441+sign*10,36,8,29,2,w);
    for(let d of [85,104])poly(c,[445+sign*d,39,445+sign*(d+18),51,445+sign*d,63],w)
 }
 line(c,[86,54,186,54],'#ffffff77',5);line(c,[86,54,153,54],w,5);oval(c,153,54,7,w);
 poly(c,[27,46,35,46,46,37,46,66,35,58,27,58],w);
 for(let k of [8,15]){c.beginPath();c.arc(45,52,k,-1,1);c.strokeStyle=w;c.lineWidth=2;c.stroke()}
 type(c,'0:01',48,119,22);type(c,'−0:15',835,119,22);
 line(c,[98,119,772,119],'#ffffff77',5);line(c,[98,119,158,119],w,5);oval(c,158,119,7,w);
 rr(c,710,40,33,22,3,null,w,2);rr(c,728,51,20,14,2,w);
 for(let j of [-1,1])line(c,[808+16*j,47+9*j,808+16*j,52+13*j,808+4*j,52+13*j],w,3);c.restore();
 // Arrow cursor
 const p=[965,218,967,309,990,288,1009,329,1026,321,1006,280,1036,279];
 poly(c,p,'#13151a');line(c,p,w,4,true);
 mark(c,1300,291,174,w);
 return texture(c)
}
