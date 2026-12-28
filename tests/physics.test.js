const assert=require('node:assert/strict'),K=require('../physics');
const near=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<e,`${x} != ${y}`);
near(K.isco(0),6);near(K.horizon(0),2);near(K.isco(.998),1.236970655,1e-8);
for(const a of [0,.5,.9,.998]){
 assert.ok(K.isco(a)>K.horizon(a));near(K.ergo(a,Math.PI/2),2);
 const t=K.fluxTable(a);assert.equal(t[0],0);assert.ok(t.every(x=>Number.isFinite(x)&&x>=0));assert.ok(Math.max(...t)>0);
 const [l,q]=K.constants(4,3,1.1,a),u=.1,m=.2,eps=1e-6;
 near(K.accel(u,m,l,q,a)[0],(K.potential(u+eps,l,q,a)-K.potential(u-eps,l,q,a))/(4*eps),1e-7);
 const Q=m=>q+(a*a-l*l-q)*m*m-a*a*m**4;
 near(K.accel(u,m,l,q,a)[1],(Q(m+eps)-Q(m-eps))/(4*eps),1e-7);
 near(q+(a*a-l*l-q)*Math.cos(1.1)**2-a*a*Math.cos(1.1)**4,(3*Math.sin(1.1))**2);
}
near(K.potential(1/3,Math.sqrt(27),0,0),0);
near(K.accel(1/3,0,Math.sqrt(27),0,0)[0],0);
console.log('Kerr horizon, ISCO, flux, screen constants, radial/polar derivatives and Schwarzschild photon sphere: PASS');
