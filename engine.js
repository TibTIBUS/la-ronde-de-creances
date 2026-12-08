(function(root){
'use strict';
const W=25,H=23,TUN=11, DIR=[[1,0],[0,1],[-1,0],[0,-1]], opposite=d=>(d+2)%4, id=(x,y)=>y*W+x, xy=i=>[i%W,Math.floor(i/W)], START=id(12,19), HOME=id(12,13), BONUS=id(12,15), GSPAWN=[[12,9],[12,13],[10,11],[14,11]].map(a=>id(...a)), POW=[[1,3],[23,3],[1,19],[23,19]].map(a=>id(...a));
const levels=[
 {name:'La Place du marché', color:'#3b9a91', dark:'#153c41', warm:'#e9be77', speed:7.7, blocks:[[2,2,4,3],[6,2,10,3],[12,1,12,4],[2,5,4,7],[6,5,6,9],[7,6,10,6],[9,7,10,8],[2,9,4,10],[2,12,4,13],[6,11,8,11],[7,12,8,14],[2,15,4,17],[6,16,10,17],[2,19,4,20],[6,19,9,20],[11,10,13,12],[12,16,12,17],[11,21,13,21]]},
 {name:'Les Venelles du bourg',color:'#9c81c3',dark:'#33264e',warm:'#edb781',speed:8.0,blocks:[[2,2,5,3],[7,2,8,5],[9,2,11,3],[2,5,3,8],[4,7,7,8],[9,5,11,6],[9,7,9,9],[2,10,5,10],[2,12,3,14],[5,12,8,13],[6,14,8,15],[11,10,13,12],[10,14,10,17],[2,16,4,17],[4,18,4,20],[6,17,8,18],[6,20,10,20],[12,20,12,21],[12,8,12,8]]},
 {name:'Le Réveillon des dunes',color:'#679ad1',dark:'#1d3357',warm:'#f2c271',speed:8.15,blocks:[[2,2,3,4],[4,2,8,2],[5,4,8,5],[10,2,11,4],[12,4,12,6],[2,6,3,9],[5,7,7,8],[8,7,10,7],[9,8,10,9],[2,12,4,14],[4,15,4,16],[6,10,8,10],[6,12,8,12],[7,13,8,15],[11,10,13,12],[11,16,13,17],[2,19,5,20],[6,17,9,18],[7,20,10,20],[12,21,12,21]]}
];
function compile(spec){
 const wall=Array(W*H).fill(false);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if((x===0||x===W-1)&&y!==TUN||y===0||y===H-1)wall[id(x,y)]=true;
 for(const [a,b,c,d] of spec.blocks)for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){wall[id(x,y)]=true;wall[id(W-1-x,y)]=true}
 const next=wall.map((s,i)=>s?[-1,-1,-1,-1]:DIR.map(([dx,dy])=>{let [x,y]=xy(i);x=(x+dx+W)%W;y+=dy;return y>=0&&y<H&&!wall[id(x,y)]?id(x,y):-1}));
 const walk=wall.map((s,i)=>s?-1:i).filter(i=>i>=0);
 function bfs(t){let dist=new Int16Array(W*H);dist.fill(999);const qq=[t];dist[t]=0;for(let i=0;i<qq.length;i++)for(const n of next[qq[i]])if(n!==-1&&dist[n]===999){dist[n]=dist[qq[i]]+1;qq.push(n)}return dist}
 const needed=[START,HOME,BONUS,...GSPAWN,...POW];if(needed.some(n=>wall[n]))throw new Error(spec.name+' : emplacement bloqué '+needed.filter(n=>wall[n]).map(xy));
 const distances=wall.map((s,i)=>s?null:bfs(i));
 const lost=walk.filter(i=>distances[START][i]===999);if(lost.length)throw new Error(spec.name+' : couloirs isolés '+lost.map(xy).join(' '));
 return {...spec,wall,next,walk,distances};
}
const maps=levels.map(compile);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const phases=[7,18,6,20,5,Infinity];
const types=[
 {name:'Flamme',alias:'La pisteuse',color:'#ff6c7d',dark:'#9c304d',corner:[23,1]},
 {name:'Givre',alias:'L’embusqué',color:'#71dbec',dark:'#2588ad',corner:[1,1]},
 {name:'Houx',alias:'Le rabatteur',color:'#a1df9b',dark:'#3c9167',corner:[23,21]},
 {name:'Praline',alias:'L’imprévisible',color:'#f9ae77',dark:'#b26958',corner:[1,21]}
];
function position(a){
 const [x,y]=xy(a.at);if(a.to===-1)return [x+.5,y+.5];const [dx,dy]=DIR[a.dir];return [(x+.5+dx*a.p+W)%W,y+.5+dy*a.p];
}
function close(a,b,r){const [x,y]=position(a),[v,w]=position(b);const diff=Math.abs(x-v);return Math.hypot(Math.min(diff,W-diff),y-w)<r}
function actor(at,dir){return {at,dir,to:-1,p:0}}
function make(opts={}){
 const emit=opts.emit||(()=>{});let state;
 function signal(type,detail){emit({type,...detail})}
 function reset(){
  state={stage:0,run:1,score:0,lives:3,elapsed:0,status:'ready',stateTime:1.55,seed:0x7d082026,extra:false,paused:false};
  setup(0);return state;
 }
 function random(){let x=state.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;state.seed=x>>>0;return state.seed/4294967296}
 function add(n){state.score+=n;if(!state.extra&&state.score>=10000&&state.lives<5){state.extra=true;state.lives++;signal('extra')}}
 function setup(stage){
  state.stage=stage;state.map=maps[stage];state.dots=new Uint8Array(W*H);
  for(const n of state.map.walk)state.dots[n]=1;
  for(const n of [START,HOME,BONUS,...GSPAWN,id(0,TUN),id(W-1,TUN)])state.dots[n]=0;
  POW.forEach(n=>state.dots[n]=2);state.left=state.dots.reduce((a,b)=>a+(b>0?1:0),0);state.total=state.left;state.bonusMilestones=0;state.bonus=0;resetActors();
 }
 function resetActors(){
  state.player=actor(START,2);state.want=2;state.enemies=GSPAWN.map((n,i)=>({...actor(n,i%2?0:2),kind:i,delay:.35+i*2.35,eyes:false,released:false}));state.phase=0;state.phaseClock=0;state.fright=0;state.chain=0;state.invincible=1.45;
 }
 function input(d){if(!state||!Number.isInteger(d)||d<0||d>3)return; const a=state.player;state.want=d;if(state.status==='play'&&a.to!==-1&&d===opposite(a.dir)){[a.at,a.to]=[a.to,a.at];a.p=1-a.p;a.dir=d}}
 function near(tx,ty){
  tx=clamp(tx,1,W-2);ty=clamp(ty,1,H-2);if(!state.map.wall[id(tx,ty)])return id(tx,ty);
  let nearest=Infinity,out=START;for(const n of state.map.walk){const [x,y]=xy(n),d=Math.abs(x-tx)+Math.abs(y-ty);if(d<nearest){nearest=d;out=n}}return out;
 }
 function seek(a){
  const n=state.map.next[a.at];let all=DIR.map((_,i)=>i).filter(i=>n[i]!==-1);
  if(!all.length)return -1;
  let valid=all.filter(i=>i!==opposite(a.dir));if(!valid.length||a.eyes)valid=all;
  if(!a.eyes&&state.fright>0)return valid[Math.floor(random()*valid.length)];
  let target=HOME;
  if(!a.eyes){
   const p=state.player,pt=p.to===-1?p.at:p.to,[x,y]=xy(pt),[dx,dy]=DIR[p.dir],[cx,cy]=types[a.kind].corner;
   if(state.phase%2===0)target=near(cx,cy);
   else if(a.kind===0)target=pt;
   else if(a.kind===1)target=near(x+dx*4,y+dy*4);
   else if(a.kind===2){const [u,v]=xy(state.enemies[0].at);target=near(2*(x+dx*2)-u,2*(y+dy*2)-v)}
   else target=state.map.distances[a.at][pt]>8?pt:near(cx,cy);
  }
  const f=state.map.distances[target];return valid.reduce((best,d)=>f[n[d]]<f[n[best]]?d:best,valid[0]);
 }
 function collect(n){
  const value=state.dots[n];if(value){state.dots[n]=0;state.left--;add(value===2?50:10);signal(value===2?'power':'dot',{n});
   if(value===2){state.fright=Math.max(3,7-state.stage*1.35);state.chain=0}
   const threshold=state.bonusMilestones===0?.34:.69;
   if(state.bonusMilestones<2&&state.total-state.left>=state.total*threshold){state.bonus=10;state.bonusMilestones++;signal('bonusAppear',{n:BONUS})}
  }
  if(n===BONUS&&state.bonus>0){state.bonus=0;const points=300+state.stage*200;add(points);signal('bonus',{n,points})}
 }
 function advance(a,dt,v,choose,onArrive){
  let rem=dt*v;
  for(let i=0;i<5&&rem>1e-8;i++){
   if(a.to===-1){const d=choose(a);if(d===-1)return;a.dir=d;a.to=state.map.next[a.at][d];if(a.to===-1)return}
   const p=Math.min(rem,1-a.p);a.p+=p;rem-=p;
   if(a.p>0.999999){a.at=a.to;a.to=-1;a.p=0;onArrive?.(a.at)}
  }
 }
 function update(dt){
  if(!state||state.paused||!['ready','play','lost','clear'].includes(state.status))return;
  dt=Math.max(0,Math.min(.035,dt));if(!dt)return;
  state.elapsed+=dt;
  if(state.status!=='play'){
   state.stateTime-=dt;if(state.stateTime>0)return;
   if(state.status==='lost'){
    if(state.lives<=0){state.status='over';signal('over');return}
    resetActors();state.status='ready';state.stateTime=1.1;return;
   }
   if(state.status==='clear'){
    if(state.stage===maps.length-1){state.status='won';signal('won');return}
    setup(state.stage+1);state.status='ready';state.stateTime=1.65;signal('stage');return;
   }
   state.status='play';return;
  }
  state.invincible=Math.max(0,state.invincible-dt);state.bonus=Math.max(0,state.bonus-dt);
  state.fright=Math.max(0,state.fright-dt);
  if(state.fright<=0){state.phaseClock+=dt;if(state.phaseClock>=phases[state.phase]){state.phase++;state.phaseClock=0}}
  const p=state.player,speed=state.map.speed;
  advance(p,dt,speed, a=>{const n=state.map.next[a.at];return n[state.want]!==-1?state.want:n[a.dir]!==-1?a.dir:-1},collect);
  for(const a of state.enemies){
   if(a.delay>0){a.delay-=dt;if(a.delay>0)continue}
   a.released=true;
   const v=a.eyes?speed*1.46:state.fright>0?speed*.61:speed*(.76+state.stage*.044+a.kind*.028);
   advance(a,dt,v,a=>a.delay>0?-1:seek(a),n=>{if(a.eyes&&n===HOME){a.eyes=false;a.delay=1.35;a.released=false;a.to=-1}});
   if(a.eyes||!a.released||!close(p,a,.62))continue;
   if(state.fright>0){a.eyes=true;const points=200*(2**Math.min(3,state.chain++));add(points);signal('tag',{at:position(a),points});continue}
   if(state.invincible<=0){state.lives--;state.status='lost';state.stateTime=1.0;signal('lost');return}
  }
  if(state.left===0){add(500);state.status='clear';state.stateTime=1.35;signal('clear')}
 }
 reset();
 return {get s(){return state}, reset,update,input,pause(v){state.paused=v??!state.paused;return state.paused}};
}
const api={make,maps,types,W,H,TUN,BONUS,START,HOME,xy,id,position,close,DIR};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Ronde=api;
})(typeof globalThis==='undefined'?this:globalThis);

