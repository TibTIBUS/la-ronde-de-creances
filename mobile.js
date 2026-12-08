(function(root){
'use strict';
function direction(x,y){return Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3)}
function padDirection(clientX,clientY,rect,current=null){
 const x=clientX-rect.left-rect.width/2,y=clientY-rect.top-rect.height/2;
 const ax=Math.abs(x),ay=Math.abs(y);
 if(Math.max(ax/rect.width,ay/rect.height)<.115)return null;
 const next=direction(x,y);
 if(current!==null&&current%2!==next%2&&Math.abs(ax-ay)<8)return current;
 return next;
}
function moveStick(stick,x,y){
 let dx=x-stick.x,dy=y-stick.y;
 const r=Math.hypot(dx,dy),max=39;
 if(r>max){
  dx*=max/r;dy*=max/r;
  stick.x=x-dx;stick.y=y-dy;
 }
 const ax=Math.abs(dx),ay=Math.abs(dy),prev=stick.direction;
 let next=null;
 if(Math.max(ax,ay)>=(prev===null?10:6)){
  next=direction(dx,dy);
  if(prev!==null&&prev%2!==next%2&&Math.abs(ax-ay)<5)next=prev;
 }
 stick.direction=next;
 return {changed:next!==prev,direction:next,dx,dy};
}
function mobile({controls,surface,getMode,saveMode,canInput,input}){
 const pad=controls.querySelector('.dpad'),buttons=[...pad.querySelectorAll('[data-dir]')];
 const joyBtn=controls.querySelector('#mode-joystick'),padBtn=controls.querySelector('#mode-pad');
 const hint=controls.querySelector('#joystick-hint'),ring=surface.querySelector('#joystick-ring');
 let finger=null,dpadDir=null,stick=null,mode='pad';
 const joystickActive=()=>mode==='joystick'&&!controls.hidden&&controls.getClientRects().length!==0;
 function paint(d){buttons.forEach(btn=>btn.classList.toggle('is-down',Number(btn.dataset.dir)===d))}
 function releasePad(){
  const id=finger;
  finger=dpadDir=null;paint(null);
  if(id!==null&&pad.hasPointerCapture?.(id))pad.releasePointerCapture(id);
 }
 function releaseStick(){
  const id=stick?.id;
  stick=null;ring.hidden=true;
  if(id!==undefined&&surface.hasPointerCapture?.(id))surface.releasePointerCapture(id);
 }
 function release(){releasePad();releaseStick()}
 function setMode(next,persist=false){
  release();
  mode=next==='pad'?'pad':'joystick';
  surface.dataset.touchMode=mode;
  pad.hidden=mode!=='pad';hint.hidden=mode!=='joystick';
  joyBtn.setAttribute('aria-pressed',String(mode==='joystick'));
  padBtn.setAttribute('aria-pressed',String(mode==='pad'));
  if(persist)saveMode(mode);
 }
 function padMove(e){
  if(e.pointerId!==finger||!canInput())return;
  const d=padDirection(e.clientX,e.clientY,pad.getBoundingClientRect(),dpadDir);
  if(d!==dpadDir){dpadDir=d;paint(d);if(d!==null)input(d)}
 }
 pad.addEventListener('pointerdown',e=>{
  if(mode!=='pad'||!canInput()||finger!==null||e.button!==0)return;
  e.preventDefault();finger=e.pointerId;pad.setPointerCapture?.(finger);padMove(e);
 });
 pad.addEventListener('pointermove',padMove);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(e.pointerId===finger)releasePad()});
 buttons.forEach(btn=>btn.addEventListener('click',e=>{if(e.detail===0&&mode==='pad'&&canInput())input(Number(btn.dataset.dir))}));
 function drawStick(dx,dy) {
  const box=surface.getBoundingClientRect();
  const safe=(n,length)=>length<92?length/2:Math.min(length-46,Math.max(46,n));
  ring.style.setProperty('--stick-x',safe(stick.x-box.left,box.width)+'px');
  ring.style.setProperty('--stick-y',safe(stick.y-box.top,box.height)+'px');
  ring.style.setProperty('--thumb-x',dx*.64+'px');
  ring.style.setProperty('--thumb-y',dy*.64+'px');
 }
 surface.addEventListener('pointerdown',e=>{
  if(!joystickActive()||!canInput()||stick||e.button!==0||e.target.closest?.('button,a,dialog'))return;
  e.preventDefault();
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,direction:null};
  surface.setPointerCapture?.(e.pointerId);
  drawStick(0,0);ring.hidden=false;
 });
 surface.addEventListener('pointermove',e=>{
  if(stick?.id!==e.pointerId||!canInput())return;
  const res=moveStick(stick,e.clientX,e.clientY);
  drawStick(res.dx,res.dy);
  if(res.changed&&res.direction!==null)input(res.direction);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{if(e.pointerId===stick?.id)releaseStick()});
 joyBtn.addEventListener('click',()=>setMode('joystick',true));
 padBtn.addEventListener('click',()=>setMode('pad',true));
 setMode(getMode());
 return {release,get joystickActive(){return joystickActive()}};
}
const api={mobile,padDirection,moveStick};
if(typeof module==='object'&&module.exports)module.exports=api;else root.RondeMobile=api;
})(typeof globalThis==='undefined'?this:globalThis);
