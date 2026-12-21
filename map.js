// shared by browser and server. box: [x,z,width,depth,height,type]
(function(g){
const half=[[-14,0,.6,8,3,'wall'],[-9,-9,6,2.4,2.6,'red'],[-9,9,6,2.4,2.6,'blue'],[-6,-2,1.6,1.6,1.3,'crate'],
 [-4,6,1.6,1.6,2.6,'crate'],[-3,-11,.6,6,3,'wall'],[-17,-10,2.4,5,2.6,'blue'],[-17,10,2.4,5,2.6,'red']];
const boxes=[...half,...half.map(([x,z,...r])=>[-x,-z,...r]),[0,0,5,.8,3,'wall'],[0,-3.5,1.6,1.6,1.3,'crate'],[0,3.5,1.6,1.6,1.3,'crate'],
 [0,-15,41,1,5,'wall'],[0,15,41,1,5,'wall'],[-20.5,0,1,30,5,'wall'],[20.5,0,1,30,5,'wall']];
// distance along ray to a box, or Infinity
function ray(o,d,min,max){let a=0,b=Infinity;for(let i=0;i<3;i++){let t1=(min[i]-o[i])/(d[i]||1e-9),t2=(max[i]-o[i])/(d[i]||1e-9);
 if(t1>t2)[t1,t2]=[t2,t1];a=Math.max(a,t1);b=Math.min(b,t2)}return a<=b?a:Infinity}
const wall=(o,d)=>Math.min(100,...boxes.map(([x,z,w,p,h])=>ray(o,d,[x-w/2,0,z-p/2],[x+w/2,h,z+p/2])));
const blocked=(x,z)=>boxes.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+.4&&Math.abs(z-bz)<d/2+.4);
g.MAP={boxes,ray,wall,blocked,spawns:[[[-18,0],[-17,-5],[-17,5]],[[18,0],[17,5],[17,-5]]]};
})(typeof window==='undefined'?module.exports:window);
