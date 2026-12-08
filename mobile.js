(function(root){
'use strict';
function padDirection(clientX,clientY,rect,current=null){
 const x=clientX-rect.left-rect.width/2,y=clientY-rect.top-rect.height/2;
 const ax=Math.abs(x),ay=Math.abs(y);
 if(Math.max(ax/rect.width,ay/rect.height)<.115)return null;
 const next=ax>ay?(x>0?0:2):(y>0?1:3);
 // Resist a flip between perpendicular directions near the diagonal.
 if(current!==null&&current%2!==next%2&&Math.abs(ax-ay)<8)return current;
 return next;
}
function mobile({controls,canInput,input}){
 const pad=controls.querySelector('.dpad'),buttons=[...pad.querySelectorAll('[data-dir]')];
 let finger=null,dpadDir=null;
 function paint(d){buttons.forEach(btn=>btn.classList.toggle('is-down',Number(btn.dataset.dir)===d))}
 function release(){
  const id=finger;
  finger=dpadDir=null;paint(null);
  if(id!==null&&pad.hasPointerCapture?.(id))pad.releasePointerCapture(id);
 }
 function padMove(e){
  if(e.pointerId!==finger||!canInput())return;
  const d=padDirection(e.clientX,e.clientY,pad.getBoundingClientRect(),dpadDir);
  if(d!==dpadDir){dpadDir=d;paint(d);if(d!==null)input(d)}
 }
 pad.addEventListener('pointerdown',e=>{
  if(!canInput()||finger!==null||e.button!==0)return;
  e.preventDefault();finger=e.pointerId;pad.setPointerCapture?.(finger);padMove(e);
 });
 pad.addEventListener('pointermove',padMove);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(e.pointerId===finger)release()});
 buttons.forEach(btn=>btn.addEventListener('click',e=>{if(e.detail===0&&canInput())input(Number(btn.dataset.dir))}));
 return {release};
}
const api={mobile,padDirection};
if(typeof module==='object'&&module.exports)module.exports=api;else root.RondeMobile=api;
})(typeof globalThis==='undefined'?this:globalThis);
