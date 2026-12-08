(() => {
'use strict';
const {make,maps,types,W,H,TUN,BONUS,START,xy,id,position,DIR}=Ronde;
const $=s=>document.querySelector(s), canvas=$('#board'), screen=$('#screen'), ctx=canvas.getContext('2d',{alpha:false});
const veil=$('#veil'), primary=$('#primary'), secondary=$('#secondary'), help=$('#help'), signal=$('#signal');
const soundBtn=$('#sound'), pauseBtn=$('#pause'), controls=$('#controls'), shareStatus=$('#share-status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const storage={get(k,d){try{return localStorage.getItem('ronde_creances_'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('ronde_creances_'+k,v)}catch{}}};
let best=Math.max(0,Number(storage.get('best',0))||0), muted=storage.get('sound','off')!=='on', ac=null, playing=false, menu='intro', beforeHelp=false, runBest=best;
let renderTime=0,frame=0,last=0,acc=0,particles=[],pop=[],flash=0, panelKey='', lastSound=0, lastMusic=0, musicBeat=0;
const dotColors=['#fff0c8','#fbe3aa','#eecd80','#fff6db'];
const fmt=(n,min=5)=>String(n).padStart(min,'0');
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
const circle=(c,x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()};
const fill=(c,x,y,w,h,r,col)=>{rr(c,x,y,w,h,r);c.fillStyle=col;c.fill()};
function star(c,x,y,r,rin,col,points=4){
 c.beginPath();for(let i=0;i<points*2;i++){const a=i*Math.PI/points-Math.PI/2,sz=i%2?rin:r;const xx=x+Math.cos(a)*sz,yy=y+Math.sin(a)*sz;if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy)}
 c.closePath();c.fillStyle=col;c.fill()
}
function bell(c,x,y,s,col='#f4ce79'){
 c.save();c.translate(x,y);c.scale(s,s);
 circle(c,0,-.17,.071,col);
 c.beginPath();c.moveTo(-.21,.13);c.quadraticCurveTo(-.14,.073,-.139,-.047);c.quadraticCurveTo(-.13,-.194,0,-.192);c.quadraticCurveTo(.13,-.194,.139,-.047);c.quadraticCurveTo(.14,.073,.21,.13);c.closePath();c.fillStyle=col;c.fill();
 circle(c,0,.171,.044,col);fill(c,-.11,.042,.22,.038,.019,'#9b6938');c.restore()
}
const scratch=document.createElement('canvas');scratch.width=W*32;scratch.height=H*32;
const back=scratch.getContext('2d');let layerFor=null;
function tileLayer(map){
 if(layerFor===map)return;
 layerFor=map;back.setTransform(32,0,0,32,0,0);
 const shade=back.createLinearGradient(0,0,W,H);shade.addColorStop(0,'#142933');shade.addColorStop(.55,'#0e2028');shade.addColorStop(1,'#101d29');
 back.fillStyle=shade;back.fillRect(0,0,W,H);
 const wall=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&map.wall[id(x,y)];
 const clean=(x,y)=>!wall(x,y);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(!wall(x,y)){
   if((x*13+y*7)%7===2){back.strokeStyle='#21313b';back.lineWidth=.024;back.beginPath();back.moveTo(x+.1,y+.91);back.lineTo(x+.55,y+.91);back.stroke()}
   continue;
  }
  const l=wall(x-1,y),r=wall(x+1,y),u=wall(x,y-1),d=wall(x,y+1);
  const a=l?0:.095,b=u?0:.1,c=r?0:.095,e=d?0:.1;
  back.fillStyle=map.dark;back.fillRect(x+a,y+b,1-a-c,1-b-e);
  back.strokeStyle=map.color;back.lineWidth=.075;back.lineCap='round';back.beginPath();
  if(!l){back.moveTo(x+a,y+b+.04);back.lineTo(x+a,y+1-e-.04)}
  if(!r){back.moveTo(x+1-c,y+b+.04);back.lineTo(x+1-c,y+1-e-.04)}
  if(!u){back.moveTo(x+a+.04,y+b);back.lineTo(x+1-c-.04,y+b)}
  if(!d){back.moveTo(x+a+.04,y+1-e);back.lineTo(x+1-c-.04,y+1-e)}
  back.stroke();
  if(!u&&y>0&&y!==H-1){back.strokeStyle='#cdebeb70';back.lineWidth=.043;back.beginPath();back.moveTo(x+.22,y+.18);back.lineTo(x+.72,y+.18);back.stroke()}
  if(x>1&&x<W-2&&y>1&&y<H-2&&(x*11+y*15)%19===0){
   fill(back,x+.31,y+.43,.39,.29,.05,'#0d1e26');fill(back,x+.38,y+.48,.24,.14,.026,map.warm);
  }
  if(y===0||y===H-1)if(x%2===0&&x>0&&x<W-1){circle(back,x+.5,y+.51,.075,x%4===0?'#e7be78':'#c37e75')}
 }
 // Original landmark at the centre, built on non-walkable tiles.
 back.save();back.translate(12.5,11.5);
 const halo=back.createRadialGradient(0,0,.12,0,0,1.14);halo.addColorStop(0,'#bcac5f55');halo.addColorStop(1,'#bcac5f00');circle(back,0,0,1.15,halo);
 fill(back,-.10,.47,.20,.37,.025,'#957752');
 for(let i=2;i>=0;i--){back.beginPath();back.moveTo(0,-.66+i*.28);back.lineTo(-(.36+i*.14),-.13+i*.34);back.lineTo(.36+i*.14,-.13+i*.34);back.closePath();back.fillStyle=['#639480','#528875','#406f69'][i];back.fill();back.strokeStyle='#89b09a';back.lineWidth=.025;back.stroke()}
 star(back,0,-.68,.22,.09,'#f3d996',5);[[-.20,.12],[.2,.26],[-.38,.46],[.34,.51],[0,.58]].forEach(([x,y],i)=>circle(back,x,y,.048,i%2?'#f7ca7b':'#f99681'));
 back.restore();
 for(const x of [.46,W-.46]){back.save();back.translate(x,11.5);back.strokeStyle='#e6bd77';back.lineWidth=.055;for(let i=0;i<2;i++){back.beginPath();back.arc(0,0,.19+i*.12,-Math.PI/2,Math.PI/2);back.stroke()}back.restore()}
}
function gift(c,x,y){
 fill(c,x-.25,y-.19,.5,.38,.06,'#b85463');fill(c,x-.28,y-.24,.56,.14,.06,'#f78482');
 c.fillStyle='#ffdc96';c.fillRect(x-.046,y-.245,.092,.435);c.lineWidth=.045;c.strokeStyle='#ffdc96';c.beginPath();c.ellipse(x-.092,y-.28,.095,.052,.52,0,7);c.ellipse(x+.092,y-.28,.095,.052,-.52,0,7);c.stroke()
}
function courier(c,x,y,a,t){
 const [dx,dy]=DIR[a.dir], tilt=dx*.1, bob=Math.sin(t*21)*.032, stride=Math.sin(t*33)*(a.to===-1?.015:.084);
 c.save();c.translate(x,y+bob);c.rotate(tilt);c.scale(1.13,1.13);
 circle(c,0,-.02,.41,'#f5c37626');
 fill(c,-.34,.21,.68,.15,.07,'#080e128c');
 fill(c,-.22,.19+stride,.17,.14,.065,'#652e36');fill(c,.054,.19-stride,.17,.14,.065,'#652e36');
 fill(c,-.28,-.04,.56,.30,.117,'#f0b858');
 fill(c,-.27,-.015,.54,.11,.041,'#f9d782');
 circle(c,0,-.115,.218,'#ffdea1');
 c.beginPath();c.moveTo(-.246,-.15);c.quadraticCurveTo(-.248,-.4,-.01,-.44);c.quadraticCurveTo(.07,-.445,.26,-.315);c.lineTo(.19,-.243);c.quadraticCurveTo(.03,-.324,-.19,-.18);c.closePath();c.fillStyle='#d57b52';c.fill();
 fill(c,-.235,-.24,.434,.074,.032,'#fff0bc');circle(c,.253,-.309,.065,'#fff0bc');
 c.fillStyle='#7d4037';c.beginPath();c.moveTo(-dx*.15,.06);c.lineTo(-dx*.31-.024,.15);c.lineTo(-dx*.27+.058,.18);c.lineTo(-dx*.07+.025,.10);c.fill();
 circle(c,-.073+dx*.055,-.106+dy*.018,.031,'#51313a');circle(c,.067+dx*.055,-.106+dy*.018,.031,'#51313a');
 fill(c,-.055+dx*.044,-.029,.11,.04,.019,'#ad624d');c.restore()
}
function elf(c,x,y,a,s,t){
 const k=types[a.kind], [dx,dy]=DIR[a.dir], bob=Math.sin(t*16+a.kind)*.035+(a.released?0:.015);
 c.save();c.translate(x,y+bob);c.scale(1.08,1.08);
 if(a.eyes){fill(c,-.18,-.116,.36,.19,.085,'#f5efd7');circle(c,-.053+dx*.035,-.028+dy*.026,.035,'#26445b');circle(c,.082+dx*.035,-.028+dy*.026,.035,'#26445b');c.restore();return}
 const blue=s.fright>0, flick=blue&&s.fright<1.6&&!reduce&&Math.floor(t*7)%2===0;
 const col=flick?'#eddd92':blue?'#779ce3':k.color, shade=blue?'#4c69ad':k.dark;
 fill(c,-.33,.24,.66,.13,.06,'#070d1377');
 fill(c,-.27,-.04,.54,.31,.095,shade);
 circle(c,-.21,.209,.081,col);circle(c,.21,.209,.081,col);
 circle(c,-.18,-.074,.095,col);circle(c,.18,-.074,.095,col);
 fill(c,-.194,-.199,.388,.292,.134,'#f5d6a5');
 c.beginPath();c.moveTo(-.29,-.152);c.quadraticCurveTo(-.21,-.37,.03,-.453);c.quadraticCurveTo(.19,-.43,.30,-.31);c.lineTo(.16,-.238);c.quadraticCurveTo(.22,-.207,.24,-.151);c.closePath();c.fillStyle=col;c.fill();
 fill(c,-.271,-.178,.529,.069,.03,shade);circle(c,.297,-.317,.06,'#f7ecd1');
 circle(c,-.074+dx*.055,-.054+dy*.013,.039,'#243047');circle(c,.074+dx*.055,-.054+dy*.013,.039,'#243047');
 if(blue){c.strokeStyle='#27476c';c.lineWidth=.024;c.beginPath();c.moveTo(-.073,.047);c.lineTo(-.025,.016);c.lineTo(.025,.047);c.lineTo(.073,.016);c.stroke()}
 else {fill(c,-.06,.029,.12,.028,.011,'#9c5e59');star(c,0,.137,.065,.028,'#fff0b3',4)}
 c.restore()
}
function tone(f,len=.12,opt={}){
 if(muted||!ac||ac.state!=='running')return;
 const now=ac.currentTime+(opt.delay||0), o=ac.createOscillator(),g=ac.createGain();
 o.type=opt.wave||'triangle';o.frequency.setValueAtTime(f,now);if(opt.end)o.frequency.exponentialRampToValueAtTime(opt.end,now+len);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(opt.gain||.064,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+len);
 o.connect(g);g.connect(ac.destination);o.start(now);o.stop(now+len+.02)
}
function unlock(){
 if(muted)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
}
function tune(a,gain=.06,step=.10){a.forEach((f,i)=>{if(f)tone(f,.18,{delay:i*step,gain,wave:'sine'})})}
const melody=[392,0,493.88,0,587.33,493.88,440,0,349.23,0,440,0,523.25,440,392,0];
function music(){
 if(!playing||g.s.paused||menu||muted||!ac||g.s.status!=='play')return;
 if(renderTime-lastMusic>.255){lastMusic=renderTime;const i=musicBeat++%melody.length,f=melody[i];if(f)tone(f,.29,{wave:'sine',gain:.025});if(i%4===0)tone(i<8?196:174.61,.46,{wave:'triangle',gain:.015})}
}
let dotNotes=0;
const g=make({emit(e){
 switch(e.type){
  case 'dot':if(renderTime-lastSound>.07){tone([493.88,587.33][dotNotes++%2],.062,{gain:.037});lastSound=renderTime}break;
  case 'power':tune([659,880,1174,1318],.08,.07);burst(xy(e.n).map(v=>v+.5),'#ffd88a',13);flash=.15;break;
  case 'tag':tune([622,932,1244],.075,.055);burst(e.at,'#a8c9ff',12);pop.push({pos:e.at,points:e.points,t:1});break;
  case 'bonusAppear':tune([523,784],.05,.1);break;
  case 'bonus':tune([523,659,784,1046],.085,.06);pop.push({pos:xy(e.n).map(v=>v+.5),points:e.points,t:1.2});break;
  case 'extra':tune([440,587,740,880],.06,.095);break;
  case 'lost':tone(359,.55,{wave:'triangle',end:115,gain:.1});burst(position(g.s.player),'#ffa991',18);break;
  case 'clear':tune([523,659,784,1046,1318],.085,.10);break;
  case 'stage':particles=[];pop=[];break;
  case 'over':tune([440,349,294],.06,.15);break;
  case 'won':tune([523,659,784,880,1046,1318],.08,.13);break;
 }
}});
function burst(pos,col,count){
 if(reduce)return;
 for(let i=0;i<count;i++){const angle=i*2.399+frame*.11,len=1.5+(i%5)*.51;particles.push({x:pos[0],y:pos[1],vx:Math.cos(angle)*len,vy:Math.sin(angle)*len,col,t:.32+(i%4)*.071})}
}
function repeated(c,at,draw,...args){const [x,y]=position(at);draw(c,x,y,at,...args);if(y>=TUN&&y<=TUN+1){if(x<.6)draw(c,x+W,y,at,...args);if(x>W-.6)draw(c,x-W,y,at,...args)}}
function draw(dt){
 const s=g.s,m=s.map;tileLayer(m);
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 ctx.drawImage(scratch,0,0,W,H);
 const time=reduce?0:renderTime;
 for(let i=0;i<s.dots.length;i++){
  const d=s.dots[i];if(!d)continue;const [x,y]=xy(i);
  if(d===1){
   if((x+y)%4===0)star(ctx,x+.5,y+.5,.116,.048,dotColors[(x+y)%3]);
   else circle(ctx,x+.5,y+.5,.066,dotColors[(x*7+y)%4]);
  }else{
   const r=.29+.04*Math.sin(time*5);circle(ctx,x+.5,y+.5,r,'#efd08b25');bell(ctx,x+.5,y+.5,1.15);
  }
 }
 if(s.bonus>0){const [x,y]=xy(BONUS);if(reduce||s.bonus>1.8||Math.floor(time*6)%2===0)gift(ctx,x+.5,y+.5+Math.sin(time*6)*.08)}
 if(!playing){for(let i=0;i<26;i++){const x=((i*3.721+time*.37)%W+W)%W,y=(i*8.331+time*(.21+i%4*.09))%H;circle(ctx,x,y,.035+i%4*.009,'#d7f0f09f')}}
 if(!playing||s.status!=='lost'||reduce||Math.floor(time*9)%2===0)repeated(ctx,s.player,courier,time);
 for(const a of s.enemies)repeated(ctx,a,elf,s,time);
 if(flash>0){flash-=dt;ctx.fillStyle='rgba(241,204,123,'+Math.max(0,flash*.39)+')';ctx.fillRect(0,0,W,H)}
 particles=particles.filter(p=>p.t>0);for(const p of particles){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.globalAlpha=Math.max(0,p.t/.7);star(ctx,p.x,p.y,.105,.038,p.col);ctx.globalAlpha=1}
 pop=pop.filter(p=>p.t>0);for(const p of pop){p.t-=dt;ctx.globalAlpha=Math.min(1,Math.max(0,p.t*3));ctx.fillStyle='#ffe2a0';ctx.font='800 .6px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+'+p.points,p.pos[0],p.pos[1]-.5-(1-p.t)*.65);ctx.globalAlpha=1}
}
let sigText='';
function hud(){
 const s=g.s;const next=[s.stage,s.score,s.lives,s.left,best,s.status,Math.ceil(s.fright)].join('|');
 if(next!==panelKey){panelKey=next;$('#score').textContent=fmt(s.score);$('#best').textContent=fmt(best);
  const lives=$('#lives');lives.textContent=s.lives?'♥ '.repeat(s.lives).trim():'0';lives.setAttribute('aria-label',s.lives+(s.lives===1?' vie':' vies'));
  $('#level').textContent=fmt(s.stage+1,2)+' / 03 · '+s.map.name;
  const rem=$('#remaining'),lab=$('#mobile-level');
  rem.textContent=s.left;rem.setAttribute('aria-label',s.left+' étoile'+(s.left===1?' restante':'s restantes'));
  lab.textContent=(s.stage+1)+'/3';lab.setAttribute('aria-label','Labyrinthe '+(s.stage+1)+' sur 3');
  const percent=Math.round((s.total-s.left)*100/s.total);$('#track span').style.width=percent+'%';$('#track').setAttribute('aria-valuenow',percent)
 }
 const msg=playing&&!s.paused&&!menu?({ready:'À toi de jouer !',lost:s.lives?'Un lutin t’a attrapé !':'Dernière vie perdue',clear:'Labyrinthe terminé !'}[s.status]||''):'';
 if(msg!==sigText){sigText=msg;signal.hidden=!msg;signal.replaceChildren();if(msg){const el=document.createElement('span');el.textContent=msg;signal.append(el)}}
 if(s.score>best){best=s.score;storage.set('best',best)}
}
function setDirection(i){g.input(i)}
const mobile=RondeMobile.mobile({controls,surface:controls.parentElement,
 getMode:()=>storage.get('touch_mode','joystick'),saveMode:mode=>storage.set('touch_mode',mode),
 canInput:()=>playing&&!menu&&['ready','play'].includes(g.s.status),
 input:setDirection});
function setMenu(which,focus=false){
 menu=which;document.body.classList.toggle('is-playing',playing&&which!=='end');veil.hidden=!which;controls.hidden=!!which&&which!=='pause';pauseBtn.disabled=!playing||which==='end';pauseBtn.textContent=which==='pause'?'Reprendre':'Pause';$('#result-extra').hidden=which!=='end';shareStatus.textContent='';
 controls.querySelectorAll('button').forEach(button=>{button.disabled=!!which});
 if(!which)return;
 mobile.release();
 const title=$('#menu-title'), desc=$('#menu-text'),k=$('#menu-kicker');
 if(which==='intro'){k.textContent='LE DÉFI DU CALENDRIER';title.innerHTML='La Ronde<br><em>de Créances</em>';desc.innerHTML='Le marché s’est vidé. Pas les lutins.<br>Récupère les étoiles avant qu’ils ne t’attrapent.';primary.textContent='Jouer';secondary.textContent='Comment jouer';secondary.hidden=false}
 if(which==='pause'){k.textContent='ON GARDE TA PARTIE';title.textContent='Pause';desc.textContent='Les lutins t’attendent. Reprends quand tu veux.';primary.textContent='Reprendre';secondary.textContent='Recommencer';secondary.hidden=false}
 if(which==='end'){
  const s=g.s,v=s.status==='won';k.textContent=s.score>runBest?'NOUVEAU RECORD':v?'LES TROIS LABYRINTHES SONT TERMINÉS':'FIN DE PARTIE';
  title.textContent=v?'La ronde est gagnée !':'Bien joué !';
  desc.textContent=s.score.toLocaleString('fr-FR')+' points · '+(v?'les trois labyrinthes terminés':s.map.name);
  primary.textContent='Rejouer';secondary.hidden=true
 }
 if(focus)primary.focus({preventScroll:true});
}
function start(){unlock();playing=true;runBest=best;particles=[];pop=[];flash=0;acc=0;musicBeat=0;g.reset();setMenu(null);primary.blur();hud();tune([392,523,659],.065,.105)}
function pause(v){if(!playing||menu==='end')return;if(v===undefined)v=menu!=='pause';g.pause(v);setMenu(v?'pause':null,v);acc=0}
function openHelp(){beforeHelp=playing&&!g.s.paused;if(beforeHelp)pause(true);if(typeof help.showModal==='function')help.showModal();else help.setAttribute('open','')}
help.addEventListener('close',()=>{if(beforeHelp){beforeHelp=false;pause(false)}});
primary.addEventListener('click',()=>menu==='pause'?(unlock(),pause(false)):start());
secondary.addEventListener('click',()=>menu==='pause'?start():openHelp());
pauseBtn.addEventListener('click',()=>pause());
const full=$('#fullscreen'),fullStatus=$('#screen-status');
full.hidden=!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
document.addEventListener('fullscreenchange',()=>{
 const on=!!document.fullscreenElement;
 full.textContent=on?'Quitter le plein écran':'Plein écran';
 full.setAttribute('aria-pressed',String(on));
 fullStatus.hidden=true;
});
full.addEventListener('click',async()=>{
 fullStatus.hidden=true;
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{
  fullStatus.textContent='Le plein écran n’est pas disponible ici.';
  fullStatus.hidden=false;
 }
});
soundBtn.addEventListener('click',()=>{muted=!muted;storage.set('sound',muted?'off':'on');soundBtn.textContent=muted?'Activer le son':'Couper le son';soundBtn.setAttribute('aria-pressed',String(!muted));if(!muted){unlock();setTimeout(()=>tune([523,784],.052,.07),40)}else if(ac?.state==='running')ac.suspend().catch(()=>{})});
soundBtn.textContent=muted?'Activer le son':'Couper le son';soundBtn.setAttribute('aria-pressed',String(!muted));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!menu)pause(true)});
document.addEventListener('keydown',e=>{
 if(help.open||e.altKey||e.ctrlKey||e.metaKey)return;
 const d={ArrowRight:0,ArrowDown:1,ArrowLeft:2,ArrowUp:3,d:0,s:1,q:2,a:2,z:3,w:3}[e.key.length===1?e.key.toLowerCase():e.key];
 if(d!==undefined&&playing&&!menu){e.preventDefault();setDirection(d);return}
 if(e.key==='Escape'&&document.fullscreenElement)return;
 if((e.key==='Escape'||e.key.toLowerCase()==='p')&&playing&&menu!=='end'){e.preventDefault();if(!e.repeat)pause()}
});
let swipe=null;
canvas.addEventListener('pointerdown',e=>{if(mobile.joystickActive||menu||!playing||(!e.isPrimary&&e.pointerType!=='mouse'))return;swipe={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)});
function steer(e){
 if(!swipe||swipe.id!==e.pointerId||menu||mobile.joystickActive)return;
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
 if(Math.max(Math.abs(dx),Math.abs(dy))>=13){const d=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3);setDirection(d);swipe.x=e.clientX;swipe.y=e.clientY}
}
canvas.addEventListener('pointermove',steer);
canvas.addEventListener('pointerup',e=>{steer(e);if(swipe?.id===e.pointerId)swipe=null});
canvas.addEventListener('pointercancel',()=>{swipe=null});
$('#share').addEventListener('click',async()=>{
 const s=g.s,text='Mon score à La Ronde de Créances : '+s.score.toLocaleString('fr-FR')+' points ('+(s.status==='won'?'les 3 labyrinthes terminés':'labyrinthe '+(s.stage+1)+'/3')+').';
 try{if(navigator.share){await navigator.share({text});return}}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text);shareStatus.textContent='Score copié !'}catch{shareStatus.textContent=text}
});
function resize(){
 if(document.body.classList.contains('is-playing')){
  const fit=Math.floor(Math.min(screen.clientWidth,screen.clientHeight*W/H))+'px';
  if(screen.style.getPropertyValue('--board-fit')!==fit)screen.style.setProperty('--board-fit',fit);
 }
 const r=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2),w=Math.max(250,Math.round(r.width*dpr)),h=Math.round(w*H/W);if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}}
if('ResizeObserver'in window)new ResizeObserver(resize).observe(screen);else window.addEventListener('resize',resize);
function runner(now){
 const dt=last?Math.min(.055,(now-last)/1000):0;last=now;renderTime+=dt;frame++;
 if(playing&&!menu){acc+=dt;while(acc>=1/120){g.update(1/120);acc-=1/120}
  if(g.s.status==='over'||g.s.status==='won')setMenu('end',true)
 }
 music();draw(dt);hud();requestAnimationFrame(runner)
}
setMenu('intro');resize();requestAnimationFrame(runner);
})();
