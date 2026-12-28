/* CPU worker fallback: same Kerr null-geodesic RK4 and display transfer as WebGL.
   The render is asynchronous; the main thread retains interactive controls. */
'use strict';
importScripts('physics.js?v=kerr-20261228-4');
const {sqrt,sin,cos,pow,exp,min,max,abs,ceil,floor,PI}=Math;
const sq=x=>x*x,clamp=(x,l,h)=>min(h,max(l,x));
const smooth=(l,h,x)=>{const t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)};
function spectrum(T){return .512/(exp(min(50,.8/max(T,.015)))-1)}
function shift(r,l,a){const s=sqrt(r),omega=1/(r*s+a),w=sqrt(max(0,1-3/r+2*a/(r*s)))/(1+a/(r*s));return clamp(w/max(.015,1-omega*l),.015,4)}
let lastSpin=-1,nt;
function render(o){
 const {gw,gh,spanX,spanY,px,py,zoom,spin:a,inc,az,clock,exposure,plasma}=o;
 if(lastSpin!==a){nt=Kerr.fluxTable(a);lastSpin=a}
 const ri=Kerr.isco(a),rh=Kerr.horizon(a),si=sin(inc),ci=cos(inc),limit=1/rh;
 const result=new Uint8Array(gw*gh);let seed=753;
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
  seed=seed*16807%2147483647;
  const X=((x+.5)/gw*spanX-spanX/2-px)/zoom,Y=((y+.5)/gh*spanY-spanY/2-py)/zoom,b=Math.hypot(X,Y);
  const l=-X*si,q=Y*Y+(X*X-a*a)*ci*ci,c=a*a-a*l,k=sq(l-a)+q,A=a*a-l*l-q;
  const au=u=>2*c*u*(1+c*u*u)-k*u*(1-3*u+2*a*a*u*u),am=m=>A*m-2*a*a*m*m*m;
  let u=0,v=1,m=ci,w=Y*si,phi=az,delay=0,trans=1,light=0,bol=0,escaped=b>=42;
  if(b<42)for(let j=0;j<1250;j++){
   if(u>=limit*.9995)break;
   if(j>3&&u<=0){escaped=true;break}
   const r=1/max(u,.00001),d=1-2*u+a*a*u*u,h=.034/max(1,b)*clamp(d*8,.10,1);
   const u1=v,v1=au(u),m1=w,w1=am(m);
   const u2=v+h*v1/2,v2=au(u+h*u1/2),m2=w+h*w1/2,w2=am(m+h*m1/2);
   const u3=v+h*v2/2,v3=au(u+h*u2/2),m3=w+h*w2/2,w3=am(m+h*m2/2);
   const u4=v+h*v3,v4=au(u+h*u3),m4=w+h*w3,w4=am(m+h*m3);
   const nu=u+h*(u1+2*u2+2*u3+u4)/6,nv=v+h*(v1+2*v2+2*v3+v4)/6,nm=m+h*(m1+2*m2+2*m3+m4)/6,nw=w+h*(w1+2*w2+2*w3+w4)/6;
   const um=max(.000001,(u+nu)/2),mm=clamp((m+nm)/2,-.999999,.999999),rr=1/um,dd=max(.00001,1-2*um+a*a*um*um),P=1+c*um*um;
   const np=phi-h*(l/max(.00001,1-mm*mm)-a+a*P/dd);
   const nd=delay+(rr<80?h*max(0,(rr*rr+a*a)*P/dd+a*(l-a*(1-mm*mm))):0);
   if(plasma&&r>ri&&r<32){
    const g=shift(r,l,a),om=1/(r*sqrt(r)+a),phase=phi-om*(clock-delay);
    const turbulence=max(.12,1+.4*sin(6*phase+1.7*r)+.25*sin(13*phase-3.1*r+sin(7*phase)));
    const density=exp(-sq(m/.17))*pow(ri/r,1.8)*turbulence;
    const tau=clamp(.014*density*h*(r*r+a*a*m*m)/g,0,3),emit=1-exp(-tau);
    light+=trans*spectrum(.45*g*pow(ri/r,.5))*2.2*emit;
    bol+=trans*.035*pow(g,4)*sq(ri/r)*emit;trans*=1-emit;
   }
   if(m*nm<0&&min(u,nu)<limit){
    const f=clamp(m/(m-nm),0,1),hu=u+(nu-u)*f,hr=1/max(.00001,hu);
    if(hu>0&&hr>ri&&hr<32){
     const g=shift(hr,l,a),om=1/(hr*sqrt(hr)+a),phase=phi+(np-phi)*f-om*(clock-delay-(nd-delay)*f);
     const t=clamp((hr-ri)/(32-ri),0,1)*511,idx=floor(t),fnt=nt[idx]+(nt[min(idx+1,511)]-nt[idx])*(t-idx);
     const texture=max(.25,1+.27*sin(4*phase+3*hr+sin(9*phase))+.2*sin(11*phase-7*hr)+.16*sin(19*hr+3*sin(6*phase)));
     const taper=1-smooth(19,23,hr),T=.85*pow(fnt*texture,.25)*g;
     light+=trans*.82*spectrum(T)*3.5*taper;bol+=trans*.82*fnt*pow(g,4)*texture*taper;
     trans*=.18;
    }
   }
   u=nu;v=nv;m=nm;w=nw;phi=np;delay=nd;if(trans<.012)break;
  }
  const visible=max(0,(bol*.19+.004*light)*exposure/1.7*5.025-.0006);
  const level=clamp(ceil(15*(1-exp(-1.65*pow(visible,.47)))),0,14);
  result[y*gw+x]=level|| (escaped&&seed%145===0?15:0);
 }
 return result;
}
self.onmessage=e=>{const o=e.data,levels=render(o);self.postMessage({gw:o.gw,gh:o.gh,levels},[levels.buffer])};

