// DEAD ZONE · WEBGPU FX PACK (only loaded on the WebGPU renderer). three r160 node system.
export function init(T,N,R,S,cam,G){
const {SpriteNodeMaterial,MeshBasicNodeMaterial,MeshLambertNodeMaterial,instancedBufferAttribute,attribute,uniform,float,vec2,vec3,vec4,exp,step,mix,uv,smoothstep,length,storage,instanceIndex,tslFn,If,mod,hash,sin,cos,min,max,fract,texture,varying,positionLocal,positionWorld,cameraPosition,cameraProjectionMatrix,cameraViewMatrix,reflect,normalize,viewportSharedTexture,pass,gaussianBlur,dot,abs,clamp,timerLocal}=N;
const X={G,tier:0,post:false,wx:{rain:0,snow:0,dust:0},ok:{},err:[]};
const TIERS={LOW:0,MEDIUM:1,HIGH:2,ULTRA:3};
const uT=uniform(0);X.uT=uT;
// ---------------- GPU particles (sim runs on the GPU : each particle = spawn data , the shader moves + fades it) ----------------
const PMAX=32768;
function mkSys(add){const aP=new T.InstancedBufferAttribute(new Float32Array(PMAX*4),4),aV=new T.InstancedBufferAttribute(new Float32Array(PMAX*4),4),aC=new T.InstancedBufferAttribute(new Float32Array(PMAX*4),4),aS=new T.InstancedBufferAttribute(new Float32Array(PMAX*4),4);
 for(let i=0;i<PMAX;i++)aP.array[i*4+3]=-1e4;[aP,aV,aC,aS].forEach(a=>a.setUsage(T.DynamicDrawUsage));
 const P=instancedBufferAttribute(aP),V=instancedBufferAttribute(aV),C=instancedBufferAttribute(aC),Sz=instancedBufferAttribute(aS);
 const age=uT.sub(P.w),life=C.w,k=Sz.z.add(.001);
 const pos=P.xyz.add(V.xyz.mul(float(1).sub(exp(age.mul(k).negate())).div(k))).add(vec3(0,V.w.mul(age).mul(age).mul(.5),0));
 const alive=step(0,age).mul(step(age,life));const fr=clamp(age.div(life),0,1);
 const m=new SpriteNodeMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});m.fog=true;
 m.positionNode=pos;m.scaleNode=alive.mul(mix(Sz.x,Sz.y,fr));
 const d=length(uv().sub(.5)),soft=float(1).sub(smoothstep(add?.05:.15,.5,d));
 if(add)m.colorNode=vec4(C.xyz.mul(float(1).sub(fr).mul(Sz.w)),soft);
 else m.colorNode=vec4(C.xyz,soft.mul(float(1).sub(fr)).mul(Sz.w));
 const me=new T.Mesh(new T.PlaneGeometry(1,1),m);me.isInstancedMesh=true;me.count=PMAX;me.frustumCulled=false;me.renderOrder=add?6:5;
 const g=me.geometry;g.setAttribute('aP',aP);g.setAttribute('aV',aV);g.setAttribute('aC',aC);g.setAttribute('aS',aS);S.add(me);
 return {me,aP,aV,aC,aS,head:0,lo:1e9,hi:-1,n:PMAX}}
const SA=mkSys(true),SN=mkSys(false);X.SA=SA;X.SN=SN;
function emit(sy,x,y,z,vx,vy,vz,g,r,gr,b,life,s0,s1,drag,a){const j=sy.head;sy.head=(sy.head+1)%sy.n;const t=uT.value;
 sy.aP.array[j*4]=x;sy.aP.array[j*4+1]=y;sy.aP.array[j*4+2]=z;sy.aP.array[j*4+3]=t;
 sy.aV.array[j*4]=vx;sy.aV.array[j*4+1]=vy;sy.aV.array[j*4+2]=vz;sy.aV.array[j*4+3]=g;
 sy.aC.array[j*4]=r;sy.aC.array[j*4+1]=gr;sy.aC.array[j*4+2]=b;sy.aC.array[j*4+3]=life;
 sy.aS.array[j*4]=s0;sy.aS.array[j*4+1]=s1;sy.aS.array[j*4+2]=drag;sy.aS.array[j*4+3]=a;
 if(j<sy.lo)sy.lo=j;if(j>sy.hi)sy.hi=j;sy.dirty=1}
function flush(sy){if(!sy.dirty)return;sy.dirty=0;for(const a of [sy.aP,sy.aV,sy.aC,sy.aS]){a.clearUpdateRanges&&a.clearUpdateRanges();if(a.addUpdateRange&&sy.hi>=sy.lo)a.addUpdateRange(sy.lo*4,(sy.hi-sy.lo+1)*4);a.needsUpdate=true}sy.lo=1e9;sy.hi=-1}
const mul=()=>[1,1.5,1.5,2.5][X.tier];
const rnd=()=>Math.random()*2-1;
function sph(s){let x,y,z,l;do{x=rnd();y=rnd();z=rnd();l=x*x+y*y+z*z}while(l>1||l<.01);l=Math.sqrt(l);return [x/l*s,y/l*s,z/l*s]}
X.burst=(p,c,n,o={})=>{try{const col=new T.Color(c);const k=Math.min(400,Math.round(n*mul()));for(let i=0;i<k;i++){const v=sph(2+Math.random()*(o.sp||5));emit(SN,p.x,p.y,p.z,v[0],Math.abs(v[1])*.8+1,v[2],-9.8,col.r,col.g,col.b,.35+Math.random()*.5,.05,.02,1.5,1)}
 const ks=Math.min(120,Math.round(n*.5*mul()));for(let i=0;i<ks;i++){const v=sph(1+Math.random()*1.5);emit(SN,p.x,p.y,p.z,v[0],Math.abs(v[1])+.5,v[2],.4,col.r*.8+.15,col.g*.8+.15,col.b*.8+.15,.6+Math.random()*.9,.12,.55+Math.random()*.4,2.2,.5)}}catch(e){}};
X.sparks=(p,d,n)=>{try{const k=Math.round(n*mul());for(let i=0;i<k;i++){const v=sph(1);const s=6+Math.random()*10;emit(SA,p.x,p.y,p.z,(d.x+v[0]*.45)*s,(d.y+v[1]*.45)*s,(d.z+v[2]*.45)*s,-9.8,1,.62+Math.random()*.3,.25,.08+Math.random()*.16,.03,.01,3,1)}}catch(e){}};
X.muzzle=(p,d)=>{try{X.sparks(p,d,4);const k=[0,1,2,4][X.tier];for(let i=0;i<k;i++)emit(SN,p.x+d.x*.15,p.y+d.y*.15,p.z+d.z*.15,d.x*1.2+rnd()*.3,d.y*1.2+rnd()*.3+.3,d.z*1.2+rnd()*.3,.3,.75,.75,.75,.5+Math.random()*.4,.05,.3,3,.28)}catch(e){}};
X.boom=(p,Rr)=>{try{const m=mul(),R_=Rr||3;
 for(let i=0,k=Math.min(500,Math.round(60*m*Math.min(2,R_/3)));i<k;i++){const v=sph(R_*(1.5+Math.random()*2.5));emit(SA,p.x,p.y+.3,p.z,v[0],v[1]*.7+R_,v[2],-3,1,.45+Math.random()*.35,.12,.25+Math.random()*.55,.2+Math.random()*R_*.2,.05,3.5,.5)}
 for(let i=0,k=Math.min(300,Math.round(25*m));i<k;i++){const v=sph(R_*(.8+Math.random()));emit(SN,p.x+rnd()*.5,p.y+.4,p.z+rnd()*.5,v[0]*.8,Math.abs(v[1])*.6+1.2,v[2]*.8,.35,.22+Math.random()*.1,.21+Math.random()*.1,.2+Math.random()*.1,2.5+Math.random()*3.5,R_*.35,R_*(.9+Math.random()*.7),1.6,.75)}
 for(let i=0,k=Math.min(300,Math.round(40*m));i<k;i++){const v=sph(8+Math.random()*12);emit(SA,p.x,p.y+.2,p.z,v[0],Math.abs(v[1])+3,v[2],-12,1,.7,.3,.6+Math.random()*.9,.05,.02,.6,.9)}}catch(e){}};
X.dust=(p,c,n)=>{try{const col=new T.Color(c||0x8a7a62);const k=Math.round((n||6)*mul());for(let i=0;i<k;i++){const v=sph(.6+Math.random());emit(SN,p.x,p.y+.05,p.z,v[0],Math.abs(v[1])*1.2+.3,v[2],.2,col.r,col.g,col.b,.8+Math.random()*1.2,.08,.5+Math.random()*.5,2,.55)}}catch(e){}};
X.smoke=(p,n,c)=>{try{const k=Math.round((n||4)*mul());for(let i=0;i<k;i++)emit(SN,p.x+rnd()*.3,p.y,p.z+rnd()*.3,rnd()*.3,.8+Math.random()*.6,rnd()*.3,.15,c||.5,c||.5,c||.52,3+Math.random()*3,.4,2.2+Math.random(),1,.45)}catch(e){}};
X.ok.particles=1;
// ---------------- weather on GPU compute (rain / snow / dust motes) ----------------
const WMAX=60000,WBOX=56,WH=22;
const wbuf=storage(new T.InstancedBufferAttribute(new Float32Array(WMAX*4),4),'vec4',WMAX);
const uDt=uniform(0),uCam=uniform(new T.Vector3()),uFall=uniform(9),uSway=uniform(0);
const cInit=tslFn(()=>{const p=wbuf.element(instanceIndex);p.assign(vec4(hash(instanceIndex).mul(WBOX).sub(WBOX/2),hash(instanceIndex.add(7)).mul(WH),hash(instanceIndex.add(13)).mul(WBOX).sub(WBOX/2),hash(instanceIndex.add(3)).mul(.6).add(.7)))})().compute(WMAX);
const cUpd=tslFn(()=>{const p=wbuf.element(instanceIndex);const y=p.y.sub(uDt.mul(uFall).mul(p.w));
 const sx=sin(uT.mul(.9).add(p.w.mul(37.)).add(p.z.mul(.3))).mul(uSway).mul(uDt);
 p.x.assign(mod(p.x.add(sx).sub(uCam.x).add(WBOX/2),WBOX).add(uCam.x).sub(WBOX/2));
 p.z.assign(mod(p.z.sub(uCam.z).add(WBOX/2),WBOX).add(uCam.z).sub(WBOX/2));
 p.y.assign(y);If(y.lessThan(uCam.y.sub(6)),()=>{p.y.assign(y.add(WH))});If(y.greaterThan(uCam.y.add(WH)),()=>{p.y.assign(y.sub(WH))})})().compute(WMAX);
let wInit=false;
const uWS=uniform(new T.Vector2(.012,.5)),uWC=uniform(new T.Color(.62,.7,.8)),uWA=uniform(.32),uRound=uniform(0);
const wm=new SpriteNodeMaterial({transparent:true,depthWrite:false});wm.fog=true;wm.positionNode=wbuf.toAttribute().xyz;wm.scaleNode=uWS;
{const d=length(uv().sub(.5));wm.colorNode=vec4(uWC,uWA.mul(mix(float(1),float(1).sub(smoothstep(.15,.5,d)),uRound)))}
const wme=new T.Mesh(new T.PlaneGeometry(1,1),wm);wme.isInstancedMesh=true;wme.count=0;wme.frustumCulled=false;wme.visible=false;wme.renderOrder=4;S.add(wme);
X.weather=(rain,snow,dust)=>{X.wx={rain:+!!rain.visible,snow:+!!snow.visible,dust:+!!dust.visible};X._old={rain,snow,dust};wxApply()};
function wxApply(){const w=X.wx,o=X._old;if(!o)return;const on=X.tier>=1&&!X.dead;
 o.rain.visible=!on&&!!w.rain;o.snow.visible=!on&&!!w.snow;o.dust.visible=!on&&!!w.dust;
 const cnt=[0,6000,8000,15000][X.tier];
 if(on&&w.rain){wme.visible=true;wme.count=cnt;uFall.value=26;uSway.value=0;uWS.value.set(.012,.55);uWC.value.setRGB(.6,.68,.8);uWA.value=.3;uRound.value=0}
 else if(on&&w.snow){wme.visible=true;wme.count=cnt;uFall.value=1.5;uSway.value=1.2;uWS.value.set(.09,.09);uWC.value.setRGB(1,1,1);uWA.value=.95;uRound.value=1}
 else if(on&&w.dust){wme.visible=true;wme.count=Math.round(cnt*.12);uFall.value=.12;uSway.value=.6;uWS.value.set(.035,.035);uWC.value.setRGB(.85,.82,.75);uWA.value=.3;uRound.value=1}
 else{wme.visible=false;wme.count=0}}
X.ok.weather=1;
// ---------------- grass (GPU instanced , node version of the WebGL grass shader) ----------------
X.grassMat=(u,color)=>{try{try{if(X.grassM)X.grassM.dispose()}catch(_){}const g={};for(const k of ['uT','uR','uA','uW','uBW','uHS','uHA','uHon'])g[k]=uniform(u[k].value);g.uCam=uniform(new T.Vector2());g.uP0=uniform(new T.Vector3());g.uP1=uniform(new T.Vector3());
 const tM=texture(u.uMask.value),tH=texture(u.uHt.value);
 const aOff=attribute('aOff','vec4'),aCol=attribute('aCol','float');
 const R2=g.uR.mul(2),wp=vec2(g.uCam.x.add(mod(aOff.x.sub(g.uCam.x).add(g.uR),R2)).sub(g.uR),g.uCam.y.add(mod(aOff.y.sub(g.uCam.y).add(g.uR),R2)).sub(g.uR));
 const mu=wp.add(g.uA).div(g.uA.mul(2));const ins=step(0,mu.x).mul(step(mu.x,1)).mul(step(0,mu.y)).mul(step(mu.y,1));
 const msk=tM.uv(clamp(mu,0,1)).r.mul(ins);const dc=length(wp.sub(g.uCam));
 const hh=aOff.w.mul(g.uHS).mul(msk).mul(float(1).sub(smoothstep(g.uR.mul(.7),g.uR.mul(.98),dc)));const yy=positionLocal.y;
 let bend=vec2(sin(g.uT.mul(1.6).add(wp.x.mul(.31)).add(wp.y.mul(.17))),cos(g.uT.mul(1.2).add(wp.y.mul(.27)).sub(wp.x.mul(.11)))).mul(g.uW.mul(.2)).add(vec2(g.uW.mul(.1),0));
 let fl=float(0);for(const P of [g.uP0,g.uP1]){const d=wp.sub(P.xy),Ld=length(d),s_=float(1).sub(smoothstep(0,max(P.z,.001),Ld)).mul(step(.001,P.z));bend=bend.add(d.div(Ld.add(.05)).mul(s_).mul(1.1));fl=max(fl,s_)}
 const ca=cos(aOff.z),sa=sin(aOff.z),bw=g.uBW.mul(aCol.mul(.6).add(.7));const lx=vec2(ca,sa).mul(positionLocal.x).mul(bw).mul(2);
 const bh=hh.mul(float(1).sub(fl.mul(.6)));bend=bend.add(vec2(cos(aOff.z.add(1.3)),sin(aOff.z.add(1.3))).mul(aCol.mul(.5).add(.25)));
 const hu=wp.add(g.uHA).div(g.uHA.mul(2));const ht=tH.uv(clamp(hu,0,1)).r.mul(255/8).sub(16).mul(g.uHon);
 const yyy=yy.mul(yy).mul(bh);
 const pos=vec3(wp.x.add(lx.x).add(bend.x.mul(yyy)),yy.mul(bh).mul(float(1).sub(min(1,length(bend)).mul(.25))).add(ht),wp.y.add(lx.y).add(bend.y.mul(yyy)));
 const m=new MeshLambertNodeMaterial({color,side:T.DoubleSide});m.positionNode=pos;m.normalNode=normalize(cameraViewMatrix.mul(vec4(0,1,0,0)).xyz);
 const vGY=varying(yy),vGC=varying(aCol);
 let tipC=mix(vec3(1.1,1.2,.8),vec3(1.45,1.25,.62),smoothstep(.62,.95,vGC));tipC=mix(tipC,vec3(1.2,.95,.6),step(vGC,.07));
 m.colorNode=vec3(new T.Color(color)).mul(mix(vec3(.3,.38,.22),tipC,smoothstep(0,1,vGY))).mul(fract(vGC.mul(7.3)).mul(.24).add(.88));
 m.userData.wg={u,g,tM,tH};X.grassM=m;X.ok.grass=1;return m}catch(e){X.err.push('grass '+e.message);console.warn('wg grass',e);return null}};
function grassSync(){const m=X.grassM;if(!m)return;const {u,g,tM,tH}=m.userData.wg;for(const k of ['uT','uR','uA','uW','uBW','uHS','uHA','uHon'])g[k].value=u[k].value;g.uCam.value.copy(u.uCam.value);const P=u.uP.value;g.uP0.value.copy(P[0]);g.uP1.value.copy(P[1]);if(tM.value!==u.uMask.value)tM.value=u.uMask.value;if(tH.value!==u.uHt.value)tH.value=u.uHt.value}
X.grassMul=()=>X.dead?1:[1,1,1,1.5][X.tier];X.grassR=()=>X.dead?1:[1,1,1,1.15][X.tier];
// ---------------- water : screen-space reflections (HIGH + ULTRA) ----------------
X.waterMat=(c)=>{try{if(X.tier<2)return null;const base=new T.Color(c);const m=new MeshBasicNodeMaterial({color:c,transparent:true});m.fog=true;
 const vd=normalize(positionWorld.sub(cameraPosition));const rip=vec3(sin(positionWorld.x.mul(1.7).add(uT.mul(1.3))).add(sin(positionWorld.z.mul(.9).sub(uT.mul(.8)))).mul(.018),0,cos(positionWorld.z.mul(1.3).add(uT.mul(1.1))).add(cos(positionWorld.x.mul(.7).add(uT.mul(.6)))).mul(.018));
 const rd=normalize(reflect(vd,normalize(vec3(0,1,0).add(rip))));const VP=cameraProjectionMatrix.mul(cameraViewMatrix);
 const prj=wp=>{const cl=VP.mul(vec4(wp,1));return cl.xy.div(cl.w).mul(vec2(.5,-.5)).add(.5)};
 const inS=u_=>smoothstep(0,.04,u_.x).mul(float(1).sub(smoothstep(.96,1,u_.x))).mul(smoothstep(0,.04,u_.y)).mul(float(1).sub(smoothstep(.96,1,u_.y)));
 let col=vec3(0),wsum=float(0);const ds=X.tier>=3?[.8,1.8]:[1.1];const D_=length(positionWorld.sub(cameraPosition));
 for(const d of ds){const u_=prj(positionWorld.add(rd.mul(D_.mul(d))));const w_=inS(u_);col=col.add(viewportSharedTexture(clamp(u_,0,1)).rgb.mul(w_));wsum=wsum.add(w_)}
 const refl=col.div(wsum.max(.001)),cov=clamp(wsum.div(ds.length),0,1);
 const fres=float(1).sub(abs(vd.y)).pow(3).mul(.65).add(.22);
 m.colorNode=vec4(mix(vec3(base.r,base.g,base.b),refl,fres.mul(cov)),1);X.ok.ssr=1;return m}catch(e){X.err.push('ssr '+e.message);console.warn('ssr',e);return null}};
// ---------------- post : bloom , tone/grade , ambient occlusion (ULTRA) ----------------
let PP=null,PQ=-1;
function mkPost(){
 try{const sp=pass(S,cam);const col=sp.getTextureNode();let out=vec4(col.rgb,1);
  if(X.tier>=3){try{const dt=sp.getTextureDepthNode();const vz=u_=>N.perspectiveDepthToViewZ(dt.uv(u_).r,N.cameraNear,N.cameraFar);const U=uv();const z0=vz(U);
   const rs=float(.9).div(z0.negate().max(.5));let occ=float(0);const O=[[1,0],[-1,0],[0,1],[0,-1]];
   for(const [a,b] of O){const zi=vz(U.add(vec2(a*.06,b*.1).mul(rs)));const dz=zi.sub(z0);occ=occ.add(smoothstep(.06,.25,dz).mul(float(1).sub(smoothstep(.8,2.2,dz))))}
   const ao=float(1).sub(occ.div(4).mul(.5));out=vec4(out.rgb.mul(ao),1);X.ok.ao=1}catch(e){X.err.push('ao '+e.message)}}
  const bl=gaussianBlur(col,2.5);try{bl.resolution.set(.5,.5)}catch(e){}
  const bloom=max(bl.rgb.sub(.62),0).mul(X.tier>=3?1.6:1.2);out=vec4(out.rgb.add(bloom),1);
  const lu=dot(out.rgb,vec3(.299,.587,.114));out=vec4(mix(vec3(lu),out.rgb,1.08).mul(1.03),1);
  const vg=float(1).sub(length(uv().sub(.5)).pow(2).mul(.45));out=vec4(out.rgb.mul(vg),1);
  PP=new G.PostProcessing(R);PP.outputNode=out;X.passRT=()=>sp.renderTarget;X.ok.bloom=1;return true}catch(e){X.err.push('post '+e.message);console.warn('wg post',e);PP=null;return false}}
X.render=()=>{PP.render()};
X.dead=false;X.kill=(why)=>{if(X.dead)return;X.dead=true;X.why=why||'';X.post=false;PP=null;PQ=-1;try{SA.me.visible=SN.me.visible=false;wme.visible=false;wme.count=0;const o=X._old,w=X.wx;if(o){o.rain.visible=!!w.rain;o.snow.visible=!!w.snow;o.dust.visible=!!w.dust}}catch(e){}};
// the post pass renders into its own target , and in this three version the water's screen copy only works on the real screen : so on a map with reflective water (EMBER) the post pass steps aside
X.usePost=()=>!X.dead&&!!X.post&&!(X.waterMesh&&X.waterMesh.parent);
// ---------------- quality tiers ----------------
X.setQ=(qn)=>{const t=TIERS[qn]??1;X.tier=t;SA.n=SN.n=[1024,4096,6144,12288][t];SA.me.count=SN.me.count=SA.n;SA.head%=SA.n;SN.head%=SN.n;
 if(X.dead){X.post=false;PP=null}else if(t>=3&&PQ!==t){PQ=t;X.post=mkPost()}else if(t<3){X.post=false;PQ=-1;PP=null}
 wxApply()};
X.onMap=()=>{try{const an=[1,1,4,8][X.tier];if(an>1)S.traverse(o=>{if(!o.material)return;for(const m of [].concat(o.material))for(const k of ['map','normalMap','roughnessMap','aoMap']){const t=m[k];const im=t&&t.image;if(t&&t.isTexture&&!t.isRenderTargetTexture&&!t.isDataTexture&&im&&(im.complete!==false)&&(im.width||im.videoWidth)&&t.version>0&&t.anisotropy!==an){t.anisotropy=an;t.needsUpdate=true}}});X.ok.aniso=an>1?an:0}catch(e){X.err.push('aniso '+e.message)}};
X.mapT=0;let anT=0;
X.soft=(L)=>{try{if(X.tier<2||!L||!L.shadow||!L.shadow.map)return;const d=L.shadow.map.depthTexture;if(d&&d.minFilter!==T.LinearFilter){d.minFilter=d.magFilter=T.LinearFilter;d.needsUpdate=true;X.ok.soft=1}}catch(e){X.err.push('soft '+e.message)}};
X.maxDt=1;X.tick=(dt)=>{if(X.dead)return;uT.value+=Math.min(dt,X.maxDt);const nw=performance.now();if(X.mapT&&nw-X.mapT<30000&&nw-anT>3000){anT=nw;X.onMap()}if(G.light&&!X.ok.soft)X.soft(G.light);uDt.value=Math.min(dt,.1);uCam.value.copy(cam.position);
 if(wme.visible){if(!wInit){wInit=true;R.compute(cInit)}R.compute(cUpd)}
 flush(SA);flush(SN);grassSync()};
return X}
