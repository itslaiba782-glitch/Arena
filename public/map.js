// shared by browser and server. box: [x,z,width,depth,height,type]
(function(g){
const mir=(h,mid)=>[...h,...h.map(([x,z,...r])=>[-x,-z,...r]),...mid,[0,-15,41,1,5,'wall'],[0,15,41,1,5,'wall'],[-20.5,0,1,30,5,'wall'],[20.5,0,1,30,5,'wall']];
const L=[
 // desert
 mir([[-14,0,.6,8,3,'wall'],[-9,-9,6,2.4,2.6,'red'],[-9,9,6,2.4,2.6,'blue'],[-6,-2,1.6,1.6,1.3,'crate'],[-4,6,1.6,1.6,2.6,'crate'],[-3,-11,.6,6,3,'wall'],[-17,-10,2.4,5,2.6,'blue'],[-17,10,2.4,5,2.6,'red']],
  [[0,0,5,.8,3,'wall'],[0,-3.5,1.6,1.6,1.3,'crate'],[0,3.5,1.6,1.6,1.3,'crate']]),
 // war city
 mir([[-13,0,.8,6,2.8,'ruin'],[-10,-6,4,2,1.5,'car'],[-8,7,2,4,1.5,'wreck'],[-5,1,.8,4,1.6,'ruin'],[-4,-9,5,.8,3.4,'ruin'],[-15,10,4,3,4,'ruin'],[-15,-11,3,3,4.5,'ruin']],
  [[0,0,2,4,1.5,'wreck'],[0,-8,1,4,2.4,'ruin'],[0,8,1,4,2.4,'ruin']]),
 // snow base
 mir([[-12,-5,4,4,3,'wall'],[-12,7,5,1,1.3,'crate'],[-6,0,1,7,2.6,'wall'],[-6,-11,4,2.4,2.6,'blue'],[-3,8,2,2,2,'crate']],
  [[0,-5,6,1,1.3,'crate'],[0,5,6,1,1.3,'crate']]),
 // night city
 mir([[-13,-8,5,5,6,'ruin'],[-13,8,5,5,6,'ruin'],[-6,-4,2,4,1.5,'car'],[-6,10,6,3,5,'wall'],[-9,0,.8,3,2.6,'wall']],
  [[0,0,5,5,6,'wall'],[0,-10,4,2,1.5,'car'],[0,10,4,2,1.5,'car']])];
// distance along ray to a box, or Infinity
function ray(o,d,min,max){let a=0,b=Infinity;for(let i=0;i<3;i++){let t1=(min[i]-o[i])/(d[i]||1e-9),t2=(max[i]-o[i])/(d[i]||1e-9);
 if(t1>t2)[t1,t2]=[t2,t1];a=Math.max(a,t1);b=Math.min(b,t2)}return a<=b?a:Infinity}
const big=L.map(l=>l.map(([x,z,w,d,...r])=>[x*1.3,z*1.3,w>20?w*1.3:w,d>20?d*1.3:d,...r]));
const maps=big.map(boxes=>({boxes,
 wall:(o,d)=>Math.min(100,...boxes.map(([x,z,w,p,h])=>ray(o,d,[x-w/2,0,z-p/2],[x+w/2,h,z+p/2]))),
 blocked:(x,z)=>boxes.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+.4&&Math.abs(z-bz)<d/2+.4)}));
const guns={rifle:{dmg:20,head:45,cd:120,mag:30,load:1500},smg:{dmg:13,head:26,cd:75,mag:35,load:1200},sniper:{dmg:100,head:100,cd:1100,mag:5,load:2200},shotgun:{dmg:65,head:100,cd:700,mag:6,load:2000}};
g.MAP={ray,guns,get:i=>maps[i]||maps[0],spawns:[[[-23,0],[-22,-6.5],[-22,6.5]],[[23,0],[22,6.5],[22,-6.5]],[[0,16],[0,-16],[9,16]]]};
})(typeof window==='undefined'?module.exports:window);
