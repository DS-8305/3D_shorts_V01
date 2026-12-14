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
 // The sliding pan follows the light, then hands off to a mechanical cue.
 function pass(peak,span,strength,reverse=false){
   const begin=peak-span*.62;
   let low=0,smooth=0;
   for(let j=Math.max(0,Math.round(begin*rate));j<Math.min(len,Math.round((begin+span)*rate));j++){
     let u=(j/rate-begin)/span,env=Math.exp(-((u-.62)**2)*22)*Math.sin(u*Math.PI);
     low+=(noise()-low)*(.009+.073*env);smooth+=(low-smooth)*.014;
     const v=strength*env*(low-smooth+.05*Math.sin(tau*(105+88*u)*u*span));
     const pan=.19+.62*(reverse?1.-u:u);
     samples[2*j]+=v*Math.cos(pan*Math.PI/2);samples[2*j+1]+=v*Math.sin(pan*Math.PI/2);
   }
 }
 function resonator(at,strength,pan,tones){
   event(at,.36,pan,t=>{
     const a=Math.exp(-t*20),b=Math.exp(-t*46);
     return strength*(.51*Math.sin(tau*tones[0]*t)*a+.33*Math.sin(tau*tones[1]*t)*b
        +.18*Math.sin(tau*tones[2]*t)*b*b+.22*noise()*Math.exp(-t*135))*(1-Math.exp(-t*2300));
   })
 }
 bed(0,4.74,[38,57,61,64,69],.093);
 bed(3.73,6.54,[35,54,57,62,66],.074);
 bed(5.78,9.96,[31,50,59,62,69],.102);
 bed(9.19,13.13,[33,52,57,59,64],.084);
 bed(12.37,16.03,[35,54,57,62,66],.092);
 bed(14.95,20.69,[38,50,57,61,66,76],.097);
 // Felt keys: a three-note phrase is answered by a wider stereo part.
 const phrase=[
   [.17,66,.56],[.54,73,.37],[1.16,76,.36],[1.94,81,.22],[2.04,62,.61],
   [2.41,69,.32],[2.73,73,.36],[3.12,81,.29],[3.96,59,.56],[4.31,66,.28],
   [4.69,69,.36],[5.01,74,.3],[5.31,78,.24],[7.69,71,.42],[8.06,74,.34],
   [8.43,78,.29],[8.79,81,.35],[9.24,64,.47],[10.23,76,.31],
   [10.52,71,.24],[10.97,69,.43],[11.33,76,.36],[11.69,81,.31],
   [12.06,83,.24],[12.56,66,.52],[12.89,74,.27],[13.21,81,.31],
   [13.65,78,.35],[14.03,74,.29],[14.525,73,.51],[14.83,81,.32],
   [16.42,81,.24],[16.96,76,.27],[17.82,73,.25],[18.39,69,.39],[19.26,62,.22]
 ];
 phrase.forEach(([at,key,level],i)=>pluck(at,key,.147*level,Math.sin(i*1.57)*.57,.71,.009));
 [43,55,62,66,71,74,81].forEach((n,i)=>pluck(5.813+i*.009,n,.154-i*.009,(i-3)*.14,1.19,.032));
 [69,76,83].forEach((n,i)=>pluck(9.54+i*.083,n,.068,.13*i,.84));
 [50,57,62,66,73,81].forEach((n,i)=>pluck(15.08+i*.034,n,.109-i*.008,(i-3)*.137,1.39,.019));
 for(const [at,span,vol,back] of [
   [1.08,1.45,.095,1],[2.025,.55,.135,0],[2.725,.48,.099,1],
   [4.95,1.67,.138,0],[7.69,.56,.095,1],[8.79,.89,.122,0],
   [9.76,1.46,.087,0],[11.18,.54,.067,1],[12.56,.86,.131,0],
   [13.65,1.43,.172,1],[14.525,1.14,.088,0],[15.42,.87,.07,0],
   [18.39,1.02,.126,1],[19.73,1.21,.121,0]
 ])pass(at,span,vol,back);
 air(2.48,.46,.024,-.39,.195);air(13.48,1.58,.036,.4,.082);
 for(const at of [2.025,3.96,5.81,9.48,12.56,13.65,15.06,19.83]){
   event(at,1.2,0,t=>.105*Math.sin(tau*(46*t+1.1*(1-Math.exp(-t*27))))*Math.exp(-5.2*t));
 }
 resonator(2.726,.065,-.38,[739,1912,3104]);
 latch(4.063,.113);resonator(4.066,.062,-.29,[464,1245,3070]);
 resonator(8.361,.037,.44,[942,1788,3320]);
 latch(10.972,.104);resonator(10.98,.053,.32,[625,1365,3357]);
 latch(12.29,.064);resonator(12.3,.045,.23,[682,1397,3328]);
 latch(19.802,.263);latch(19.834,.093);
 resonator(19.817,.132,-.06,[223,512,1704]);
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
