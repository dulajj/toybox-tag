import {boxes,hitBox,makePlayer,step,ROOM} from '../public/sim.js'; import {drive} from '../public/bots.js'; import fs from 'fs';
const n=[],own=[];const pp=makePlayer(0,0,0);
boxes.forEach((b,bi)=>{ if(b.y1>19||b.y1<-.5)return; if(b.y1>ROOM.h-3)return;
 const fl=bi===0,sp=fl?2:1.7;const axis=(a,c)=>{const l=c-a;if(l<1.5)return[(a+c)/2];const k=Math.max(1,Math.round((l-.9)/sp));return Array.from({length:k+1},(_,i)=>a+.45+(l-.9)*i/k)};
 for(const x of axis(b.x0,b.x1))for(const z of axis(b.z0,b.z1)){if(Math.abs(x)>ROOM.x-.4||Math.abs(z)>ROOM.z-.4)continue;if(hitBox(pp,x,b.y1+.01,z))continue;if(n.some(q=>Math.hypot(q[0]-x,q[2]-z)<.7&&Math.abs(q[1]-b.y1)<.3))continue;n.push([+x.toFixed(2),+b.y1.toFixed(2),+z.toFixed(2)]);own.push(bi)}});
const e=n.map(()=>[]);
const run=(a,b,k,max)=>{const p=makePlayer(...n[a]);step(p,{x:0,z:0});const st={t:0},B=n[b];for(let i=1;i<=max;i++){step(p,drive(p,k,B[0],B[1],B[2],st));if(p.ground&&Math.abs(p.y-B[1])<.5&&Math.hypot(p.x-B[0],p.z-B[2])<.6)return i;if(p.ground&&k&&i>25&&p.y<Math.min(n[a][1],B[1])-1.5)return 0}return 0};
const t0=Date.now();const kinds=[0,0,0,0,0];
n.forEach((A,a)=>{const by=new Map();n.forEach((B,b)=>{if(a===b)return;const h=Math.hypot(A[0]-B[0],A[2]-B[2]),dy=B[1]-A[1];
  if(Math.abs(dy)<.46&&h<3.1){const t=run(a,b,0,60);if(t){e[a].push(b,0,t);kinds[0]++;return}}
  if(own[a]===own[b]&&h>3.1)return; if(h>7.5||dy>16.5)return;if(!by.has(own[b]))by.set(own[b],[]);by.get(own[b]).push([h,b])});
 for(const l of by.values()){l.sort((x,y)=>x[0]-y[0]);for(const [h,b] of l.slice(0,3)){const dy=n[b][1]-A[1];let best=0,bk=0;const go=(k,m)=>{const t=run(a,b,k,m);if(t&&(!best||t<best-4)){best=t;bk=k}};
  if(dy<.3)go(0,150);if(dy<2.8&&h<6.5){go(1,100);go(2,130)}if(!best&&dy>1&&dy<5.5&&h<4)go(3,170);if(!best&&dy>2.5&&h<5)go(4,320);
  if(best){e[a].push(b,bk,best);kinds[bk]++}}}});
fs.writeFileSync(new URL('../public/nav.json',import.meta.url),JSON.stringify({n,e}));
const seen=new Set([0]),q=[0];while(q.length){const a=q.pop();for(let i=0;i<e[a].length;i+=3)if(!seen.has(e[a][i])){seen.add(e[a][i]);q.push(e[a][i])}}
const miss={};n.forEach((p,i)=>{if(!seen.has(i)){const k=own[i]+'@'+p[1];(miss[k]??=[]).push(p[0]+','+p[2])}});
console.log('nodes',n.length,'kinds',kinds,'reach',seen.size,'KB',fs.statSync(new URL('../public/nav.json',import.meta.url)).size>>10,(Date.now()-t0)/1000+'s');console.log(Object.entries(miss).map(([k,v])=>k+' ['+v.length+'] '+v[0]).join('\n'));
