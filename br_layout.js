// DROP ZONE : EMBER ISLE layout , shared by the game client and the server (same numbers on both sides)
(function(G){
function rng(s){s=(s>>>0)%2147483647||1;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function brLayout(){const R=rng(424242),A=260,P=[],L=[],T=[];
 const POI=[{n:'AIRFIELD',x:-160,z:-150,r:55},{n:'RADIO PEAK',x:15,z:-175,r:35},{n:'PORT',x:170,z:-140,r:50},{n:'VILLAGE',x:0,z:5,r:55},{n:'QUARRY',x:-170,z:125,r:45},{n:'RUINS',x:-25,z:180,r:40},{n:'RESORT',x:165,z:150,r:50}];
 const box=(x,z,w,d,h,c,y)=>{P.push({k:'box',x:+x.toFixed(2),z:+z.toFixed(2),w,d,h,y:y||0,c})};
 const loot=(x,z,y)=>L.push([+x.toFixed(1),+z.toFixed(1),y||0]);
 // hollow shed : 4 walls (door gap on +z side or -z side) + flat roof , loot inside
 const shed=(x,z,w,d,h,c,door)=>{const t=.3;box(x,z-d/2,w,t,h,c);if(door){const g=2.2,s=(w-g)/2;box(x-w/2+s/2,z+d/2,s,t,h,c);box(x+w/2-s/2,z+d/2,s,t,h,c);box(x,z+d/2,g,t,h-2.4,c,2.4)}else box(x,z+d/2,w,t,h,c);box(x-w/2,z,t,d,h,c);box(x+w/2,z,t,d,h,c);box(x,z,w+.4,d+.4,.3,'roof',h);for(let i=0;i<Math.max(1,Math.round(w*d/40));i++)loot(x+(R()-.5)*(w-2),z+(R()-.5)*(d-2))};
 const house=(x,z,ci)=>{const sx=R()<.5?1:-1,sz=R()<.5?1:-1;P.push({k:'house',x,z,sx,sz,ci});loot(x+2,z+2);loot(x-2,z-1.5);loot(x+1,z-2,3.2);loot(x-2,z+2,3.2)};
 const cont=(x,z,rot,c)=>{box(x,z,rot?2.5:6,rot?6:2.5,2.6,c||'cont');if(R()<.5)loot(x+(rot?2.2:0),z+(rot?0:2.2))};
 const tree=(x,z,s)=>T.push([+x.toFixed(1),+z.toFixed(1),+(s||1).toFixed(2)]);
 // AIRFIELD : runway , 2 hangars , control tower , containers
 {const p=POI[0];P.push({k:'strip',x:p.x+5,z:p.z,w:120,d:16});shed(p.x-25,p.z+25,22,16,7,'hang',1);shed(p.x+18,p.z+26,22,16,7,'hang',1);shed(p.x-30,p.z-26,8,8,4,'conc',1);box(p.x-30,p.z-26,4,4,9,'conc',4.3);for(let i=0;i<5;i++)cont(p.x+30+i*3.2,p.z-26,1,i%2?'cont':'cont2')}
 // RADIO PEAK : stepped rock mesa with a radio tower on top
 {const p=POI[1];for(let i=0;i<4;i++){const s=34-i*7;box(p.x,p.z,s,s,1.2*(i+1),'rock')}for(let i=0;i<6;i++){const a=i/6*Math.PI*2;box(p.x+Math.cos(a)*19,p.z+Math.sin(a)*19,3,3,.4,'rock')}P.push({k:'tower',x:p.x,z:p.z,y:4.8,h:26});loot(p.x+4,p.z+4,4.8);loot(p.x-5,p.z+3,4.8);loot(p.x+10,p.z-10,3.6);loot(p.x-12,p.z+11,2.4)}
 // PORT : docks over water , warehouse , container stacks , crane
 {const p=POI[2];P.push({k:'dock',x:p.x+40,z:p.z,w:30,d:60});shed(p.x-5,p.z,24,18,8,'ware',1);for(let i=0;i<4;i++)for(let j=0;j<3;j++){cont(p.x+18+j*7,p.z-24+i*3,0,(i+j)%2?'cont':'cont2');if(R()<.4)box(p.x+18+j*7,p.z-24+i*3,6,2.5,2.6,(i+j)%2?'cont2':'cont',2.6)}P.push({k:'crane',x:p.x+30,z:p.z+20});loot(p.x+40,p.z+15);loot(p.x+45,p.z-20)}
 // VILLAGE : houses around a square , fountain , cars
 {const p=POI[3];const S=[[-16,-16],[16,-16],[-16,16],[16,16],[-34,0],[34,0],[0,-34],[0,34]];S.forEach((s,i)=>house(p.x+s[0],p.z+s[1],i%5));box(p.x,p.z,3,3,1,'conc');for(let i=0;i<4;i++)loot(p.x+(R()-.5)*20,p.z+(R()-.5)*20)}
 // QUARRY : rock walls , crusher shed , gravel piles
 {const p=POI[4];for(let i=0;i<10;i++){const a=i/10*Math.PI*1.5+.6;box(p.x+Math.cos(a)*30,p.z+Math.sin(a)*30,9,9,3+R()*4,'rock')}shed(p.x,p.z,14,10,6,'ware',1);for(let i=0;i<4;i++){box(p.x+(R()-.5)*36,p.z+(R()-.5)*36,4,4,1.2,'grav');loot(p.x+(R()-.5)*30,p.z+(R()-.5)*30)}}
 // RUINS : broken stone walls and pillars
 {const p=POI[5];for(let i=0;i<14;i++){const x=p.x+(R()-.5)*60,z=p.z+(R()-.5)*50;if(R()<.5)box(x,z,6+R()*6,.8,1.5+R()*2.5,'ruin');else box(x,z,1.4,1.4,2+R()*4,'ruin')}for(let i=0;i<6;i++)loot(p.x+(R()-.5)*50,p.z+(R()-.5)*40)}
 // RESORT : 2 villas , pool deck , cabanas
 {const p=POI[6];house(p.x-14,p.z-10,1);house(p.x+14,p.z-10,3);P.push({k:'pool',x:p.x,z:p.z+12,w:18,d:9});for(let i=0;i<4;i++){shed(p.x-24+i*16,p.z+30,6,5,3,'cab',1)}}
 // filler cover across the island : small huts , rock clusters , trees
 for(let i=0;i<14;i++){const x=(R()-.5)*A*1.7,z=(R()-.5)*A*1.7;if(POI.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+10))continue;if(R()<.4)shed(x,z,6,6,3.2,'hut',1);else{box(x,z,3+R()*3,3+R()*3,1.2+R()*1.6,'rock');loot(x+3,z+3)}}
 for(let i=0;i<220;i++){const x=(R()-.5)*A*1.9,z=(R()-.5)*A*1.9;if(POI.some(p=>Math.hypot(x-p.x,z-p.z)<p.r-8))continue;if(Math.abs(x)>A-6||Math.abs(z)>A-6)continue;tree(x,z,.8+R()*.8)}
 return {A,POI,P,L,T}}
function brAABB(lay){const B=[];for(const p of lay.P){if(p.k==='box')B.push([p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.y,p.y+p.h]);else if(p.k==='house')B.push([p.x-4.3,p.x+4.3,p.z-4.3,p.z+4.3,0,6])}for(const t of lay.T)B.push([t[0]-.4,t[0]+.4,t[1]-.4,t[1]+.4,0,6]);return B}
const api={brLayout,brAABB};if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(G,api)})(typeof globalThis!=='undefined'?globalThis:this);
