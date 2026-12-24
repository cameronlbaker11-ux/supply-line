// node test/war.js seed country minutes : a whole war played by the computer.
const SL=require('../js/sim.js');const [seed,land,min]=process.argv.slice(2).map(Number);
const S=SL.newGame(seed,'normal',land);SL.settle(S,0);SL.enemyHQ(S);S.teams[0].ai=true;S.over=false;
const t0=Date.now();let worst=0;
for(let i=0;i<min*60*20;i++){const a=process.hrtime.bigint();SL.step(S,1/20);const d=Number(process.hrtime.bigint()-a)/1e6;if(d>worst)worst=d;S._.ev.length=0;
 if(i%(600*20)===0&&i){const c={};for(const u of S.u)c[u.type]=(c[u.type]||0)+1;const b={};for(const q of S.b)if(q.team!==99){const k=SL.kindOf(q);b[k]=(b[k]||0)+1}console.log('min',i/1200,'ms/step',((Date.now()-t0)/i).toFixed(2),'worst',worst.toFixed(0),JSON.stringify(c),JSON.stringify(b));worst=0;}
 if(S.over)break;}
console.log('over',S.over,S.t|0);S.teams.forEach((A,t)=>console.log(t,SL.NAMES[A.land],SL.hq(S,t)?'alive':'dead','tech',Object.keys(A.tech).length,'landed',A.landed||0,'voy',A.voyages||0,'miss',A.missiles||0,'pop',A.pop|0,'stock',SL.hq(S,t)&&SL.hq(S,t).stock|0));
