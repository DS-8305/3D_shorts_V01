// Pure PCM synthesizer. It also runs in a Blob worker in the standalone player.
// Interleaved stereo output is identical in the Web Audio and FFmpeg versions.
export function compose(rate,duration){
 const len=Math.round(duration*rate);
 const samples=new Float32Array(len*2);
 let seed=946401;
 const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1};
 const tau=Math.PI*2;
 const hz=key=>440*Math.pow(2,(key-69)/12);
 function event(time,seconds,pan,fn){
   const first=Math.round(rate*time),end=Math.min(len,first+Math.round(rate*seconds));
   const l=Math.cos((1+pan)*Math.PI/4),r=Math.sin((1+pan)*Math.PI/4);
   for(let j=first;j<end;j++){
     const t=(j-first)/rate;
     const value=fn(t)*Math.min(1,(end-j)/(rate*.013));
     samples[j*2]+=l*value;samples[j*2+1]+=r*value;
   }
 }
 function pluck(at,midi,vol,pan=0,tail=.66,attack=.006){
    let f=hz(midi)*tau;
    event(at,tail*5,pan,t=>{
      let u=f*t,k=t/tail;
      let partials=.36*Math.sin(2.002*u)*Math.exp(-3*k)+.22*Math.sin(3.994*u)*Math.exp(-5*k)+.091*Math.sin(6.05*u)*Math.exp(-11*k);
      return (Math.sin(u+.064*Math.sin(3*u)*Math.exp(-k))+partials)*vol*Math.exp(-k)*(1-Math.exp(-t/attack));
    });
 }
 function bed(at,stop,notes,level){
   notes.forEach((key,i)=>{
     const f=hz(key)*tau,n=stop-at;
     const pan=i===0?0:(i%2===0?.42:-.42);
     event(at,n,pan,t=>{
       const attack=1-Math.exp(-t/(i===0?.22:.53));
       const release=Math.min(1,(n-t)*.9);
       return level*attack*release*(i===0?1.4:.58)*(Math.sin(f*t)+.48*Math.sin(1.003*f*t+.6*i)+.14*Math.sin(2.001*f*t));
     })
   });
 }
 function air(end,length,vol,pan,sharp){
   let wind=0,low=0;
   event(end-length*.67,length,pan,t=>{
     const u=t/length,e=Math.exp(-Math.pow((u-.67)*4.2,2));
     wind+=(noise()-wind)*(.026+sharp*e);
     low+=(wind-low)*.012;
     return (wind-low)*vol*e*Math.sin(u*Math.PI);
   })
 }
 function latch(at,amount){
   let s=0;
   event(at,.18,.01,t=>{
     s+=(noise()-s)*.64;
     return amount*(.42*s*Math.exp(-t*204)+.55*Math.sin(t*5430)*Math.exp(-t*108)+Math.sin(681*t+2.3*(1-Math.exp(-t*165)))*Math.exp(-t*31));
   })
 }
 bed(0,4.68,[38,57,61,64,69],.087);
 bed(3.75,6.57,[35,54,57,62,66],.078);
 bed(5.82,10.2,[31,50,59,62,69],.098);
 bed(9.23,13.16,[33,52,57,59,64],.085);
 bed(12.23,15.92,[35,54,57,62,66],.095);
 bed(14.99,20.62,[38,50,57,61,66,76],.098);
 const beat=60/93/2;
 const melody=[74,81,78,85,81,76,78,81,74,78,76,69,71,78,81,86];
 for(let k=0;k<57;k++){
   if(k>=17&&k<=21)continue;
   const key=melody[k%16]+(k>=22&&k<29?-7:0);
   const vol=(k%4===0?.086:k%2===0?.052:.035)*(k>48?.54:1);
   pluck(.16+beat*k,key,vol,.46*Math.sin(k*1.17),.49+.095*(k%3));
 }
 // A short, original start-up chord, followed by the app and title accents.
 [43,55,62,66,71,74,81].forEach((n,i)=>pluck(5.813+i*.009,n,.17-i*.009,(i-3)*.14,1.27,.033));
 [69,76,83].forEach((n,i)=>pluck(9.58+i*.073,n,.073,.13*i,.87));
 [50,57,62,66,73,81].forEach((n,i)=>pluck(15.06+i*.047,n,.12-i*.008,(i-3)*.12,1.32,.023));
 for(const [at,len,vol,q] of [
   [2.72,1.2,.056,.096],[4.92,1.83,.05,.08],[7.71,.57,.038,.17],[8.82,.86,.049,.097],
   [9.82,1.25,.043,.11],[11.4,.63,.035,.14],[13.17,2.1,.096,.104],
   [15.28,1.01,.042,.09],[18.42,.88,.051,.12],[19.71,1.25,.055,.078]
 ])air(at,len,vol,.38*Math.cos(at),q);
 for(const at of [2.72,5.82,9.49,13.1,15.05,19.80]){
   event(at,.8,0,t=>.089*Math.sin(tau*(48*t+1.2*(1-Math.exp(-t*29))))*Math.exp(-6*t));
 }
 latch(4.085,.113);latch(10.99,.107);latch(12.47,.084);latch(19.8,.247);latch(19.834,.083);
 // A pair of cross-fed tape delays. Roll off transients on each repeat.
 const delayA=Math.round(.317*rate)*2,delayB=Math.round(.477*rate)*2;
 let left=0,right=0;
 for(let j=0;j<len*2;j+=2){
   left+=((j>=delayA?samples[j+1-delayA]:0)-left)*.29;
   right+=((j>=delayB?samples[j-delayB]:0)-right)*.26;
   const env=Math.min(1,j/(rate*.26),(2*len-2-j)/(rate*1.22));
   samples[j]=.91*Math.tanh((samples[j]+left*.25)*1.83)*env;
   samples[j+1]=.91*Math.tanh((samples[j+1]+right*.24)*1.83)*env;
 }
 return samples;
}
