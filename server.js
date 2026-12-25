const express=require('express'),http=require('http'),{Server}=require('socket.io');
const {MAP}=require('./public/map.js');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static('public'));
const rooms=new Map(),GOAL=10;

const GUNS=MAP.guns,full=()=>Object.fromEntries(Object.entries(GUNS).map(([k,v])=>[k,v.mag]));
function spawn(r,p){const others=r.players.filter(x=>x!==p&&Number.isFinite(x.x));
  const near=s=>Math.min(99,...others.map(o=>Math.hypot(s[0]-o.x,s[1]-o.z)));const s=[...MAP.spawns[p.side]].sort((a,b)=>near(b)-near(a))[0];
  Object.assign(p,{x:s[0],z:s[1],hp:100,st:0,y:0,mags:full(),dead:false,reloading:false,n:(p.n||0)+1,budget:2,at:Date.now()});
  io.to(p.id).emit('spawn',{x:p.x,z:p.z,n:p.n,map:r.map,yaw:Math.atan2(p.x,p.z)})}
const info=r=>io.to(r.code).emit('info',{ready:r.started,max:r.max,goal:r.goal,count:r.players.length,players:r.players.map(p=>({id:p.id,side:p.side,name:p.name,skin:p.skin,hp:p.hp,gun:p.gun,ammo:p.mags?p.mags[p.gun]:0,kills:p.kills,reloading:p.reloading}))});
function reset(r){r.over=false;r.started=r.players.length>=r.max||(r.started&&r.players.length>1);r.players.forEach(p=>{p.kills=0;spawn(r,p)});info(r)}
io.on('connection',s=>{
  let r,me;
  function enter(room,cb){r=room;const side=[0,1,2].find(i=>!r.players.some(p=>p.side===i));me={id:s.id,side,name:s.data.name||'Player '+(side+1),skin:s.data.skin||0,kills:0,gun:'rifle'};r.players.push(me);s.join(r.code);me.key=Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);s.emit('seat',{code:r.code,key:me.key});cb({code:r.code});
    if(r.players.length===r.max)reset(r);else{spawn(r,me);info(r)}}
  s.on('create',(o,cb)=>{if(r||!o||typeof cb!=='function')return;let code;do code=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms.has(code));
    const room={code,players:[],map:[0,1,2,3].includes(+o.map)?+o.map:0,max:+o.max===3?3:2,goal:+o.goal===10?10:5,started:false};rooms.set(code,room);enter(room,cb)});
  s.on('profile',p=>{if(!p)return;s.data.name=String(p.name||'').replace(/[^\w ]/g,'').trim().slice(0,12);s.data.skin=[0,1,2,3].includes(+p.skin)?+p.skin:0});
  s.on('quick',(o,cb)=>{if(r||!o||typeof cb!=='function')return;const max=+o.max===3?3:2;
    let room=[...rooms.values()].find(x=>x.public&&x.max===max&&!x.started&&x.players.length<max);
    if(!room){let code;do code=Math.random().toString(36).slice(2,6).toUpperCase();while(rooms.has(code));
      room={code,players:[],map:[0,1,2,3].includes(+o.map)?+o.map:0,max,goal:5,started:false,public:true};rooms.set(code,room)}
    enter(room,cb)});
  let said=0;s.on('chat',i=>{if(r&&[0,1,2,3].includes(i)&&Date.now()-said>1500){said=Date.now();io.to(r.code).emit('chat',{name:me.name,i})}});
  s.on('join',(code,cb)=>{if(r||typeof cb!=='function')return;const room=rooms.get(String(code).toUpperCase());
    if(!room||room.players.length>=room.max)return cb({error:'Room not found or full.'});enter(room,cb)});
  s.on('gun',g=>{if(!r||!Object.hasOwn(GUNS,g)||g===me.gun)return;me.gun=g;me.reloading=false;me.load=(me.load||0)+1;info(r)});
  s.on('pos',d=>{if(!r||!d||me.dead||d.n!==me.n||![d.x,d.z,d.yaw].every(Number.isFinite))return;
    const now=Date.now();me.budget=Math.min(4,me.budget+(now-me.at)/1000*9);me.at=now;
    const dist=Math.hypot(d.x-me.x,d.z-me.z);
    if(dist>me.budget||MAP.get(r.map).blocked(d.x,d.z))return s.emit('fix',{x:me.x,z:me.z});
    me.budget-=dist;me.x=d.x;me.z=d.z;me.st=[0,1,2].includes(d.st)?d.st:0;me.y=Math.min(1.4,Math.max(0,+d.y||0));s.to(r.code).volatile.emit('foe',{id:s.id,x:d.x,z:d.z,yaw:d.yaw,st:me.st,y:me.y})});
  s.on('shoot',a=>{const now=Date.now();if(!r||!a||r.over||!r.started||me.dead||me.reloading)return;const g=GUNS[me.gun];
    if(!me.mags[me.gun]||now-(me.shot||0)<g.cd||!Number.isFinite(a.yaw+a.pitch))return;me.shot=now;me.mags[me.gun]--;
    const o=[me.x,[1.6,1.1,.5][me.st]+me.y,me.z],c=Math.cos(a.pitch),d=[-Math.sin(a.yaw)*c,Math.sin(a.pitch),-Math.cos(a.yaw)*c];
    let end=MAP.get(r.map).wall(o,d),f=null;
    for(const p of r.players){if(p===me||p.dead||p.away)continue;const t=MAP.ray(o,d,[p.x-.45,p.y,p.z-.45],[p.x+.45,p.y+[2,1.4,.7][p.st],p.z+.45]);if(t<end){end=t;f=p}}
    io.to(r.code).emit('shot',{by:s.id,from:o,to:o.map((v,i)=>v+d[i]*end),hit:!!f});
    if(f){let dmg=o[1]+d[1]*end>f.y+[2,1.4,.7][f.st]-.5?g.head:g.dmg;if(me.gun==='shotgun'&&end>9)dmg=Math.round(dmg/4);f.hp-=dmg;io.to(f.id).emit('hurt',{x:me.x,z:me.z});if(o[1]+d[1]*end>f.y+[2,1.4,.7][f.st]-.5)s.emit('head');
      if(f.hp<=0){f.hp=0;f.dead=true;me.kills++;io.to(r.code).emit('kill',{by:s.id,who:f.id,gun:me.gun});const room=r;
        if(me.kills>=r.goal){r.over=true;io.to(r.code).emit('over',s.id)}
        else setTimeout(()=>{if(room.players.includes(f)&&!room.over){spawn(room,f);info(room)}},2000)}}
    info(r)});
  s.on('rtc',x=>{if(r&&x)s.to(r.code).emit('rtc',x)});
  s.on('reload',()=>{if(!r||me.reloading||me.dead||me.mags[me.gun]===GUNS[me.gun].mag)return;me.reloading=true;info(r);const n=me.n,g=me.gun,id=me.load=(me.load||0)+1,room=r,p=me;
    setTimeout(()=>{if(p.n===n&&p.load===id){p.mags[g]=GUNS[g].mag;p.reloading=false;info(room)}},GUNS[g].load)});
  s.on('rematch',()=>{if(r&&r.over&&r.players.length>1)reset(r)});
  s.on('ping2',cb=>typeof cb==='function'&&cb());
  s.on('resume',(v,cb)=>{if(typeof cb!=='function')return;const room=v&&rooms.get(v.code),p=room&&room.players.find(x=>x.key===v.key);if(r||!p)return cb(false);
    r=room;me=p;clearTimeout(p.timer);p.id=s.id;p.away=false;p.n++;p.budget=2;p.at=Date.now();s.join(r.code);
    if(p.dead&&!r.over){spawn(r,p)}else s.emit('spawn',{x:p.x,z:p.z,n:p.n,map:r.map,yaw:Math.atan2(p.x,p.z)});cb(true);info(r)});
  s.on('disconnect',()=>{if(!r||me.id!==s.id)return;const room=r,p=me;
    const drop=()=>{room.players=room.players.filter(x=>x!==p);if(!room.players.length)return rooms.delete(room.code);
      if(room.started&&!room.over&&room.players.length===1){room.over=true;io.to(room.code).emit('over',room.players[0].id)}info(room)};
    if(!room.started||room.over)return drop();p.away=true;p.timer=setTimeout(drop,30000)});
});
server.listen(process.env.PORT||3000,()=>console.log('Arena running'));
