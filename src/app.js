(() => {
'use strict';
const $=x=>document.getElementById(x),ui=document.body,can=$('view'),music=$('music'),T=THREE;
const filming=location.hash==='#film',touch=matchMedia('(pointer:coarse)').matches;
const {lerp,clamp,smoothstep}=T.MathUtils;
const V=(...p)=>new T.Vector3(...p),keys=new Set(),K=D1Tools(T);
const stops=[0,15.12,28.88,41.2],places=['千叶峡','山寺闻钟','云上天阙','天外有天'],duration=48;
let renderer,world,rig,cam,eye,ride,garden,temples,isles,guide,fx,route;
let q=touch?0:1,step=0,last=0,lastDraw=0,clock=0,paused=false,auto=false,mark=0,finished=false,progress=0,moved=false;
let manual,turn=0,pitch=0,speed=0,speedY=0,forward=0,dragX=0,dragY=0,startX=0,startY=0,dragId=null,joyId=null,sx=0,sy=0,warn=0,lastCost=0,toastTimer;
const obstacles=[],trees=new Map(),hit={point:V(),distance:0,faceIndex:0},pointLocal=V();
let audioOn=false,manualNearest=0;
function fail(msg){$('start').hidden=true;$('fail').hidden=false;$('fail').textContent=msg;}
function notice(s,ms=1800){
 $('tips').style.opacity=0;$('toast').textContent=s;$('toast').style.opacity=1;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,ms)
}
function resize(w,h,level){
 let shape=w/h;
 cam.aspect=eye.aspect=shape;cam.fov=eye.fov=shape<1.38?Math.min(83,2*Math.atan(Math.tan(53*Math.PI/360)*1.38/shape)*180/Math.PI):53;
 cam.updateProjectionMatrix();eye.updateProjectionMatrix();fx.resize(w,h,level);
}
function adapt(){
 if(filming)return;
 const area=[790000,1680000,3350000][q],s=Math.min(Math.sqrt(area/(innerWidth*innerHeight)),Math.max(devicePixelRatio,q===2?1.35:1),[1,1.48,2][q]);
 resize(Math.round(innerWidth*s),Math.round(innerHeight*s),q);
 $('q').textContent=['流畅','均衡','精细'][q]
}
function collect(o){
 if(!o.isMesh||o.isInstancedMesh||!o.geometry||o.material.transparent||o.isReflector||o.material.isShaderMaterial)return;
 const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
 const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(1.8);
 const inv=o.matrixWorld.clone().invert(),scale=o.matrixWorld.getMaxScaleOnAxis();
 obstacles.push({box,inv,scale,g,mat:o.matrixWorld})
}
function collide(p){
 let bumped=false;
 // Preserve the open surface of the lake and ease safely up the base of the mountain.
 const floor=1.33+59*smoothstep(-p.z,70,179)+110*smoothstep(-p.z,178,273);
 if(p.y<floor){p.y=floor;if(speedY<0)speedY=0;}
 for(const {box,inv,scale,g,mat} of obstacles){
  if(!box.containsPoint(p))continue;
  let tree=trees.get(g);
  if(!tree){tree=new MeshBVHLib.MeshBVH(g,{indirect:true,maxLeafTris:12});trees.set(g,tree)}
  pointLocal.copy(p).applyMatrix4(inv);
  const res=tree.closestPointToPoint(pointLocal,hit,0,1.14/scale);
  if(!res||res.distance*scale>=1.14)continue;
  const normal=pointLocal.sub(res.point).normalize();
  p.copy(res.point).addScaledVector(normal,1.18/scale).applyMatrix4(mat);bumped=true;
 }
 const x=p.x,y=p.y,z=p.z;
 p.x=clamp(x,-302,302);p.z=clamp(z,-963,127);p.y=clamp(y,1.33,544);
 if(bumped){speed*=.56;speedY*=.58}
 if((bumped||x!==p.x||z!==p.z||p.y!==y)&&clock>warn){
  warn=clock+3;notice(bumped?'临近景物 · 升高或绕行':'已至飞行边界',1150)
 }
}
function sound(on){
 audioOn=on;
 $('sound').setAttribute('aria-pressed',String(on));
 $('muted').setAttribute('visibility',on?'hidden':'visible');$('loud').setAttribute('visibility',on?'visible':'hidden');
 if(!on){music.pause();return}
 if(auto)music.currentTime=progress%48;
 if(!paused)music.play().catch(()=>{sound(false);notice('请点击音乐按钮播放')})
}
function togglePause(){
 paused=!paused;
 $('paused').style.display=paused?'block':'none';
 if(paused)music.pause();else if(audioOn)sound(true);
 last=0;lastDraw=0;
}
function meters(alt,velocity){
 $('alt').textContent=Math.round(Math.max(alt,0));$('velocity').textContent=Math.round(Math.abs(velocity));
 $('progress').style.width=auto?progress/duration*100+'%':'0';
 const active=alt>268?3:alt>141?2:alt>42?1:0;
 for(const b of document.querySelectorAll('#dest button'))b.classList.toggle('active',+b.dataset.site===active)
}
function paint(a,time,vel,gtime){
 cam.position.copy(a.p);cam.rotation.set(a.pitch,a.yaw,a.bank,'YXZ');
 garden.update(time);temples.update(time);
 guide(time,can.height,gtime);
 cam.updateMatrixWorld();ride.lighting(cam,fx.sun,temples.gates);
 ride.update(time,a.bank,a.pitch,vel);
 fx.draw(time);
 if(!filming)meters(a.p.y,vel);
}
function status(){
 $('cruise').querySelector('span').textContent=auto?'自由接管':'自动巡游';
 $('playicon').setAttribute('d',auto?'M4 4h10v10H4z':'M4 3L15 9 4 15Z');
}
function site(n,quiet=false){
 let keep=auto;mark=n;progress=stops[n];manual=route(progress);turn=manual.yaw;pitch=manual.pitch;
 speed=speedY=forward=0;moved=false;finished=false;
 if(paused)togglePause();
 if(keep&&audioOn)music.currentTime=progress;dirty=true;
 manualNearest=progress;
 if(!quiet)notice(places[n]);
}
function handoff(){
 if(auto){manual=route(progress);turn=manual.yaw;pitch=manual.pitch;manualNearest=progress;
  auto=false;speed=forward=speedY=0;moved=true;status()}
 if(paused)togglePause();
 $('tips').style.opacity=0;
}
function cruise(){
 if(auto){handoff();notice('自由飞行');return}
 if(finished)site(0,true);else if(moved){if(manual.p.distanceTo(route(progress).p)>1.6)site(mark,true);else moved=false;}
 if(paused)togglePause();
 clock=progress;auto=true;status();if(audioOn)music.currentTime=progress;notice('巡游中 · 移动即可接管');
}
function advance(dt){
 if(auto){
  progress=Math.min(duration,progress+dt);clock=progress;
  let a=route(progress),b=route(Math.max(0,progress-.05));
  paint(a,clock,a.p.distanceTo(b.p)/.05,progress);
  if(progress>=duration){handoff();finished=true;notice('已抵达天外 · 可继续自由飞行',2600)}
  return;
 }
 clock+=dt;
 const kd=(...xs)=>+xs.some(k=>keys.has(k));
 const yawStick=kd('KeyA','ArrowLeft')-kd('KeyD','ArrowRight')-sx;
 const up=kd('ArrowUp')-kd('ArrowDown');
 let boost=kd('ShiftLeft','ShiftRight')?2.4:1;
 let drive=clamp(kd('KeyW')-kd('KeyS')-sy,-1,1);
 const rise=kd('KeyE','KeyX','Rise')-kd('KeyQ','KeyZ','Drop');
 if(drive||rise||yawStick||up||forward||Math.abs(speed)>.08||Math.abs(speedY)>.08){
  moved=true;finished=false;
  turn+=yawStick*dt*1.15;
  pitch=clamp(pitch+up*dt*.85,-1.19,1.18)
 }
 const ease=1-Math.exp(-7*dt),ramp=1-Math.exp(-4.5*dt);
 manual.bank=lerp(manual.bank,clamp((turn-manual.yaw)*.98,-.34,.34),1-Math.exp(-4.4*dt));
 manual.yaw=lerp(manual.yaw,turn,ease);
 manual.pitch=lerp(manual.pitch,pitch,ease);
 speed=lerp(speed,drive?(drive<0?11:19)*drive*boost:forward,ramp);
 speedY=lerp(speedY,rise*13*boost,ramp);
 let vec=V(0,0,-speed).applyEuler(new T.Euler(manual.pitch,manual.yaw,0,'YXZ'));vec.y+=speedY;
 if(vec.length()>.04){
  let steps=Math.max(1,Math.ceil(vec.length()*dt/.65));
  for(let i=0;i<steps;i++){manual.p.addScaledVector(vec,dt/steps);collide(manual.p)}
 }
 let a={...manual,p:manual.p.clone()};a.p.y+=.035*Math.sin(clock*1.29);a.bank+=.004*Math.sin(clock*.83);
 
 if(moved)manualNearest+=dt;
 paint(a,clock,vec.length(),moved?manualNearest:manualNearest+Math.sin(clock*.7)*.61);
}
let dirty=true,budgetAvg=0;
function frame(ms){
 requestAnimationFrame(frame);
 if(document.hidden){last=0;return}
 if(paused&&!dirty)return;
 const target=auto||Math.abs(speed)>.1||Math.abs(speedY)>.1||keys.size||dragId!==null||joyId!==null||Math.abs(manual.yaw-turn)>.0004||Math.abs(manual.pitch-pitch)>.0004;
 const gap=target?(q===0?28:14):q===0?64:39;
 if(!dirty&&ms-lastDraw<gap)return;
 let dt=last?clamp((ms-last)/1000,0,.09):0;
 last=ms;lastDraw=ms;step++;
 if(auto&&audioOn&&!music.paused&&progress>0&&music.currentTime>0&&Math.abs(music.currentTime-progress)>.17&&progress<47.85){if(music.currentTime<progress-.8)music.currentTime=progress;else dt=clamp(music.currentTime-progress,0,.12)}
 advance(paused?0:dt);dirty=false;
 if(!paused&&step>5&&target&&dt>0){budgetAvg=lerp(budgetAvg||dt,dt,.09);if(q===1&&budgetAvg>.064&&step>80){q=0;adapt();notice('已切换流畅画质');budgetAvg=0}}
}
function clean(){
 if(!$('info').hidden)help();ui.classList.toggle('clean');
}
function help(){
 $('info').hidden=!$('info').hidden;
 if(!$('info').hidden&&!paused)togglePause();else if($('info').hidden&&paused)togglePause();
}
function fs(){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>notice('当前浏览器不支持全屏'))}catch{notice('当前浏览器不支持全屏')}}
function cycle(){q=(q+1)%3;adapt();dirty=true;budgetAvg=0;notice(['流畅 · 节省算力','均衡 · 适合飞行','精细 · 适合观景'][q])}
function events(){
 if(touch){ui.classList.add('touching');$('tips').textContent='左杆飞行 · 右侧滑动转向 · 按箭头升降'}
 $('cruise').onclick=cruise;$('sound').onclick=()=>sound(!audioOn);$('q').onclick=cycle;$('fs').onclick=fs;$('eye').onclick=clean;$('help').onclick=help;$('close').onclick=help;
 for(let b of document.querySelectorAll('[data-site]'))b.onclick=()=>site(+b.dataset.site);
 const movement=new Set('KeyW KeyA KeyS KeyD ArrowUp ArrowDown ArrowLeft ArrowRight KeyE KeyQ KeyX KeyZ ShiftLeft ShiftRight'.split(' '));
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(movement.has(e.code)){
   e.preventDefault();if(!e.repeat){handoff();keys.add(e.code);forward=0;dirty=true}
   return;
  }
  if(e.repeat)return;
  if(/^Digit[1-4]$/.test(e.code))site(+e.code.slice(-1)-1);
  else switch(e.code){
   case 'Space':e.preventDefault();cruise();break;
   case 'KeyR':auto=false;status();site(0);break;
   case 'KeyP':togglePause();break;
   case 'KeyF':fs();break;
   case 'KeyH':clean();break;
   case 'KeyM':sound(!audioOn);break;
   case 'Escape':if(!$('info').hidden)help();else if(ui.classList.contains('clean'))clean();else if(auto)handoff();else forward=0;break;
  }
 });
 window.addEventListener("keyup",e=>keys.delete(e.code));
 const clear=()=>{keys.clear();sx=sy=forward=0;joyId=dragId=null;$('joy').firstElementChild.style.transform=''};
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{clear();last=0;if(document.hidden)music.pause();else if(!paused&&audioOn)sound(true)});
 can.addEventListener('pointerdown',e=>{
  if(dragId!==null)return;
  if(!$('info').hidden){help();return}
  startX=dragX=e.clientX;startY=dragY=e.clientY;dragId=e.pointerId;can.setPointerCapture(e.pointerId)
 });
 can.addEventListener('pointermove',e=>{
   if(e.pointerId!==dragId)return;
   if(Math.hypot(e.clientX-startX,e.clientY-startY)<3)return;
   handoff();moved=true;
   turn-=(e.clientX-dragX)*2.3/Math.max(380,innerWidth);pitch=clamp(pitch-(e.clientY-dragY)*1.6/Math.max(345,innerHeight),-1.19,1.18);dragX=e.clientX;dragY=e.clientY;
 });
 can.addEventListener('pointerup',e=>{if(e.pointerId===dragId&&Math.hypot(e.clientX-startX,e.clientY-startY)<4&&ui.classList.contains('clean'))clean()});
 can.onlostpointercapture=()=>dragId=null;
 can.addEventListener('wheel',e=>{e.preventDefault();handoff();forward=clamp(forward-e.deltaY*.026,-10,33);notice('巡航空速 '+Math.round(forward)+' m/s · W 或 Esc 取消',1100)},{passive:false});
 const joy=$('joy');
 function stick(e){
  const rect=joy.getBoundingClientRect(),d=rect.width*.35,l=e.clientX-rect.left-rect.width*.5,h=e.clientY-rect.top-rect.height*.5;
  const z=Math.max(d,Math.hypot(l,h));sx=l/z;sy=h/z;joy.firstElementChild.style.transform='translate('+sx*d+'px,'+sy*d+'px)'
 }
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joyId=e.pointerId;handoff();stick(e)};
 joy.onpointermove=e=>{if(joyId===e.pointerId)stick(e)};
 joy.onlostpointercapture=()=>{sx=sy=0;joyId=null;joy.firstElementChild.style.transform=''};
 for(const [id,key] of [['up','Rise'],['down','Drop']]){
  $(id).onpointerdown=e=>{handoff();$(id).setPointerCapture(e.pointerId);keys.add(key)};
  $(id).onlostpointercapture=()=>keys.delete(key);
 }
 window.addEventListener('resize',()=>{adapt();dirty=true});
 can.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('图形上下文中断，请重新加载网页')});
}
async function start(){
 renderer=new T.WebGLRenderer({canvas:can,powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:filming});
 world=new T.Scene();rig=new T.Scene();
 cam=new T.PerspectiveCamera(53,16/9,.15,1800);eye=new T.PerspectiveCamera(53,16/9,.018,25);rig.add(eye);route=flightRail(T);
 peaks(T,world,K);garden=createLotusValley(T,world,K);
 temples=createShrines(T,world,K);isles=skyIsles(T,world,K);
 packRidges(T,world,await window.wetReady);
 world.updateMatrixWorld(true);world.traverse(collect);
 ride=createRider(T,rig,eye);guide=escorts(T,world,K,route);fx=createAir(T,world,cam,renderer,rig,eye);
 rig.onBeforeRender=()=>ride.lighting(cam,fx.sun,temples.gates);
 site(0,true);music.volume=.64;
 if(filming){
   ui.classList.add('clean');
   const seek=(t)=>{const a=route(t);paint(a,t,route(Math.min(t+.01,48)).p.distanceTo(a.p)*100,t)};
   window.captureRide={resize:(w,h,k=3)=>resize(w,h,k),draw:seek,shot(t){seek(t);return can.toDataURL('image/jpeg',.978)},pose:t=>route(t)};
   resize(960,540,1);seek(0);
 }else{
   adapt();events();advance(0);
   requestAnimationFrame(frame);setTimeout(()=>$('tips').style.opacity=0,7200)
 }
 $('start').hidden=true;
 window.rideState=()=>({auto,paused,q,step,time:clock,pos:cam.position.toArray(),rotation:[cam.rotation.x,cam.rotation.y,cam.rotation.z],audio:audioOn,trees:trees.size})
}
function enterFlight(){
 $('cover').hidden=true;
 $('start').hidden=false;
 window.readyFlight=start().catch(e=>{
   fail('启动失败。请使用支持 WebGL 2 的 Chrome、Edge 或 Safari，并开启硬件加速。');
   console.error(e);throw e;
 });
}
if(filming)enterFlight();
else $('enter-flight').addEventListener('click',enterFlight,{once:true});
})();
