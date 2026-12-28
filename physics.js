/* Dimensionless Kerr quantities. Also importable in Node for validation. */
(function(root){
'use strict';
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function horizon(a){return 1+Math.sqrt(1-a*a)}
function ergo(a,theta){return 1+Math.sqrt(1-a*a*Math.cos(theta)**2)}
function isco(a){
 const z1=1+Math.cbrt(1-a*a)*(Math.cbrt(1+a)+Math.cbrt(1-a)),z2=Math.sqrt(3*a*a+z1*z1);
 return 3+z2-Math.sqrt((3-z1)*(3+z1+2*z2));
}
function orbit(r,a){
 const s=Math.sqrt(r),d=Math.sqrt(r*s-3*s+2*a)*Math.pow(r,.75);
 return {E:(r*s-2*s+a)/d,L:(r*r-2*a*s+a*a)/d,O:1/(r*s+a)};
}
function constants(x,y,i,a){const l=-x*Math.sin(i);return [l,y*y+(x*x-a*a)*Math.cos(i)**2]}
function potential(u,l,q,a){const k=(l-a)**2+q,p=1+(a*a-a*l)*u*u,d=1-2*u+a*a*u*u;return p*p-d*k*u*u}
function accel(u,m,l,q,a){const c=a*a-a*l,k=(l-a)**2+q;return [2*c*u*(1+c*u*u)-k*u*(1-3*u+2*a*a*u*u),(a*a-l*l-q)*m-2*a*a*m*m*m]}
function fluxTable(a,n=512,rmax=32){
 const ri=isco(a),out=new Float32Array(n),dr=(rmax-ri)/(n-1);
 let integral=0,prev=orbit(ri,a),max=0;
 for(let j=1;j<n;j++){
  const r=ri+j*dr,o=orbit(r,a),w=o.E-o.O*o.L,wp=prev.E-prev.O*prev.L;
  integral+=.5*(w+wp)*(o.L-prev.L);
  const op=-1.5*Math.sqrt(r)*o.O*o.O;
  out[j]=Math.max(0,-op*integral/(r*w*w));max=Math.max(max,out[j]);prev=o;
 }
 // One common normalization, not one per spin, preserves relative heating.
 return Float32Array.from(out,v=>v/0.0002);
}
const api={clamp,horizon,ergo,isco,orbit,constants,potential,accel,fluxTable};
if(typeof module!=='undefined')module.exports=api;else root.Kerr=api;
})(globalThis);
