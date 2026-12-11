(function(){
const handler={get(t,p){ if(p===Symbol.toPrimitive)return()=>0; if(p==='then')return undefined; if(p in t)return t[p]; return (t[p]=mkP());},
 apply(){return mkP();}, construct(){return mkP();}, set(t,p,v){t[p]=v;return true;}};
function mkP(){const f=function(){}; return new Proxy(f,handler);}
class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;this.z+=(v.z-this.z)*t;return this;} clone(){return new Vector3(this.x,this.y,this.z);}}
class Curve{constructor(p){this.p=p;} getSpacedPoints(n){const P=this.p,M=P.length,out=[];
 const raw=[];for(let i=0;i<M;i++){const p0=P[(i-1+M)%M],p1=P[i],p2=P[(i+1)%M],p3=P[(i+2)%M];for(let k=0;k<50;k++){const t=k/50,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);raw.push([f(p0.x,p1.x,p2.x,p3.x),f(p0.z,p1.z,p2.z,p3.z)]);}}
 raw.push(raw[0]); const L=[0];for(let i=1;i<raw.length;i++)L.push(L[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));const tot=L[L.length-1];
 let j=0;for(let i=0;i<=n;i++){const d=tot*i/n;while(j<L.length-2&&L[j+1]<d)j++;const a=(d-L[j])/(L[j+1]-L[j]||1);out.push(new Vector3(raw[j][0]+(raw[j+1][0]-raw[j][0])*a,0,raw[j][1]+(raw[j+1][1]-raw[j][1])*a));}return out;}}
const base={Vector3,CatmullRomCurve3:Curve};
window.THREE=new Proxy(base,{get(t,p){if(p in t)return t[p];return function(){return mkP();};}});
})();
