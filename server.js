const express=require('express'),http=require('http'),{Server}=require('socket.io');
const {MAP}=require('./public/map.js');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static('public'));
const rooms=new Map(),GOAL=10;

function spawn(r,p){const o=r.players.find(x=>x!==p);const list=MAP.spawns[p.side];
  const far=s=>o?Math.hypot(s[0]-o.x,s[1]-o.z):0;const s=[...list].sort((a,b)=>far(b)-far(a))[0];
  Object.assign(p,{x:s[0],z:s[1],hp:100,st:0,y:0,ammo:30,dead:false,reloading:false,n:(p.n||0)+1,budget:2,at:Date.now()});
  io.to(p.id).emit('spawn',{x:p.x,z:p.z,n:p.n,map:r.map,yaw:p.side?Math.PI/2:-Math.PI/2})}
const info=r=>io.to(r.code).emit('info',{ready:r.players.length===2,players:r.players.map(p=>({id:p.id,side:p.side,hp:p.hp,ammo:p.ammo,kills:p.kills,reloading:p.reloading}))});
function reset(r){r.over=false;r.players.forEach(p=>{p.kills=0;spawn(r,p)});info(r)}

io.on('connection',s=>{
  let r,me;
  function enter(room,cb){r=room;me={id:s.id,side:r.players.some(p=>p.side===0)?1:0,kills:0};r.players.push(me);s.join(r.code);cb({code:r.code});reset(r)}
  s.on('create',(map,cb)=>{if(r||typeof cb!=='function')return;let code;do code=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms.has(code));
    const room={code,players:[],map:[0,1,2,3].includes(+map)?+map:0};rooms.set(code,room);enter(room,cb)});
  s.on('join',(code,cb)=>{if(r||typeof cb!=='function')return;const room=rooms.get(String(code).toUpperCase());
    if(!room||room.players.length>1)return cb({error:'Room not found or full.'});enter(room,cb)});
  s.on('pos',d=>{if(!r||!d||me.dead||d.n!==me.n||![d.x,d.z,d.yaw].every(Number.isFinite))return;
    const now=Date.now();me.budget=Math.min(4,me.budget+(now-me.at)/1000*9);me.at=now;
    const dist=Math.hypot(d.x-me.x,d.z-me.z);
    if(dist>me.budget||MAP.get(r.map).blocked(d.x,d.z))return s.emit('fix',{x:me.x,z:me.z});
    me.budget-=dist;me.x=d.x;me.z=d.z;me.st=[0,1,2].includes(d.st)?d.st:0;me.y=Math.min(1.4,Math.max(0,+d.y||0));s.to(r.code).volatile.emit('foe',{x:d.x,z:d.z,yaw:d.yaw,st:me.st,y:me.y})});
  s.on('shoot',a=>{const now=Date.now();
    if(!r||!a||r.over||r.players.length<2||me.dead||me.reloading||!me.ammo||now-(me.shot||0)<110||!Number.isFinite(a.yaw+a.pitch))return;
    me.shot=now;me.ammo--;
    const o=[me.x,[1.6,1.1,.5][me.st]+me.y,me.z],c=Math.cos(a.pitch),d=[-Math.sin(a.yaw)*c,Math.sin(a.pitch),-Math.cos(a.yaw)*c];
    const f=r.players.find(p=>p!==me),wall=MAP.get(r.map).wall(o,d);
    const top=f.y+[2,1.4,.7][f.st];
    const t=f.dead?Infinity:MAP.ray(o,d,[f.x-.45,f.y,f.z-.45],[f.x+.45,top,f.z+.45]);
    const hit=t<wall,end=Math.min(wall,t);
    io.to(r.code).emit('shot',{by:s.id,from:o,to:o.map((v,i)=>v+d[i]*end),hit});
    if(hit){f.hp-=o[1]+d[1]*t>top-.5?45:20;
      if(f.hp<=0){f.hp=0;f.dead=true;me.kills++;const room=r;
        if(me.kills>=GOAL){r.over=true;io.to(r.code).emit('over',s.id)}
        else setTimeout(()=>{if(room.players.includes(f)&&!room.over){spawn(room,f);info(room)}},3000)}}
    info(r)});
  s.on('rtc',x=>{if(r&&x)s.to(r.code).emit('rtc',x)});
  s.on('reload',()=>{if(!r||me.reloading||me.dead||me.ammo===30)return;me.reloading=true;info(r);const n=me.n,room=r,p=me;
    setTimeout(()=>{if(p.n===n){p.ammo=30;p.reloading=false;info(room)}},1500)});
  s.on('rematch',()=>{if(r&&r.over&&r.players.length===2)reset(r)});
  s.on('disconnect',()=>{if(!r)return;r.players=r.players.filter(p=>p!==me);r.players.length?info(r):rooms.delete(r.code)});
});
server.listen(process.env.PORT||3000,()=>console.log('Arena running'));
