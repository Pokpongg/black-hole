'use strict';
const $=s=>document.querySelector(s),canvas=$('#view'),K=Kerr;
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false});
const vertex=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const ray=`#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 grid,span,pan;
uniform float a,inc,az,risco,rh,zoom,clock,exposure;
uniform bool plasma;
uniform sampler2D nt;
const float PI=3.14159265359;
float sq(float x){return x*x;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec4 deriv(vec4 z,float l,float q){
 float u=z.x,m=z.z,c=a*a-a*l,k=sq(l-a)+q;
 return vec4(z.y,2.*c*u*(1.+c*u*u)-k*u*(1.-3.*u+2.*a*a*u*u),z.w,(a*a-l*l-q)*m-2.*a*a*m*m*m);
}
vec3 spectrum(float T){
 // relative Planck intensities at illustrative red, green and blue bands
 vec3 f=vec3(.80,1.,1.26);
 return f*f*f/(exp(min(vec3(50.),f/max(T,.015)))-1.);
}
float shift(float r,float l){
 float s=sqrt(r),omega=1./(r*s+a);
 float w=sqrt(max(0.,1.-3./r+2.*a/(r*s)))/(1.+a/(r*s));
 return clamp(w/max(.015,1.-omega*l),.015,4.);
}
float flux(float r){
 float x=clamp((r-risco)/(32.-risco),0.,1.)*511.;
 int j=int(floor(x));
 return mix(texelFetch(nt,ivec2(j,0),0).r,texelFetch(nt,ivec2(min(j+1,511),0),0).r,fract(x));
}
vec2 traceRay(vec2 p){
 float b=length(p),si=sin(inc),ci=cos(inc);
 float l=-p.x*si,q=p.y*p.y+(p.x*p.x-a*a)*ci*ci;
 vec4 z=vec4(0.,1.,ci,p.y*si);
 float phi=az,delay=0.,trans=1.;
 vec3 light=vec3(0.);float bolometric=0.;bool escaped=false;
 if(b<42.){
 for(int j=0;j<1250;j++){
  float u=z.x,m=z.z;
  float h=.034/max(1.,b);
  float r=1./max(u,.00001),d=1.-2.*u+a*a*u*u;
  if(u>=1./rh*.9995)break;
  if(j>3&&u<=0.){escaped=true;break;}
  // Shorten steps near the horizon to avoid the BL azimuth singularity.
  h*=clamp(d*8.,.10,1.);
  vec4 k1=deriv(z,l,q),k2=deriv(z+.5*h*k1,l,q),k3=deriv(z+.5*h*k2,l,q),k4=deriv(z+h*k3,l,q);
  vec4 next=z+h*(k1+2.*k2+2.*k3+k4)/6.;
  float um=max(.000001,.5*(u+next.x)),mm=clamp(.5*(m+next.z),-.999999,.999999);
  float rr=1./um,dd=max(.00001,1.-2.*um+a*a*um*um);
  float P=1.+(a*a-a*l)*um*um;
  float phidot=l/max(.00001,1.-mm*mm)-a+a*P/dd;
  // Past-directed propagation: subtract future-directed azimuth.
  float nextPhi=phi-h*phidot;
  // Finite relative delay: discard common distant segment outside r=80.
  float td=(rr*rr+a*a)*P/dd+a*(l-a*(1.-mm*mm));
  float nextDelay=delay+(rr<80.?h*max(0.,td):0.);
  if(r>risco&&r<32.&&plasma){
   float g=shift(r,l),om=1./(r*sqrt(r)+a);
   float phase=phi-om*(clock-delay);
   float turbulent=max(.12,1.+.4*sin(6.*phase+1.7*r)+.25*sin(13.*phase-3.1*r+sin(7.*phase)));
   float density=exp(-sq(m/.17))*pow(risco/r,1.8)*turbulent;
   float dl=h*(r*r+a*a*m*m)/g;
   float tau=clamp(.014*density*dl,0.,3.);
   vec3 source=spectrum(.45*g*pow(risco/r,.5))*2.2;
   light+=trans*source*(1.-exp(-tau));bolometric+=trans*.035*pow(g,4.)*pow(risco/r,2.)*(1.-exp(-tau));trans*=exp(-tau);
  }
  if(m*next.z<0. && min(u,next.x)<1./rh){
   float f=clamp(m/(m-next.z),0.,1.),hitU=mix(u,next.x,f);
   float hitR=1./max(.00001,hitU);
   if(hitU>0.&&hitR>risco&&hitR<32.){
    float g=shift(hitR,l),om=1./(hitR*sqrt(hitR)+a);
    float phase=mix(phi,nextPhi,f)-om*(clock-mix(delay,nextDelay,f));
    float fnt=flux(hitR);
    float texture=max(.25,1.+.27*sin(4.*phase+3.*hitR+sin(9.*phase))+.2*sin(11.*phase-7.*hitR)+.16*sin(19.*hitR+3.*sin(6.*phase)));
    float taper=1.-smoothstep(19.,23.,hitR);
    float T=.85*pow(fnt*texture,.25)*g;
    float opacity=.82;
    light+=trans*opacity*spectrum(T)*3.5*taper;
    bolometric+=trans*opacity*fnt*pow(g,4.)*texture*taper;
    trans*=1.-opacity;
   }
  }
  z=next;phi=nextPhi;delay=nextDelay;
  if(trans<.012)break;
 }
 }else{escaped=true;phi=az+p.x*.022;z.z=clamp(ci+p.y*.018,-.999,.999);}
 // Match Classic's perceptual brightness curve; physics supplies the flux.
 float fluxDisplay=bolometric*.19 + .004*max(max(light.r,light.g),light.b);
 float visible=max(0.,fluxDisplay*exposure/1.7*6.7-.0006);
 float level=clamp(15.*(1.-exp(-1.65*pow(visible,.47))),0.,14.);
 // Stars are decorative, sampled separately in screen space; never tile warped sky cells.
 // Exclude captured rays and the luminous disk.
 float star=escaped&&level<.5&&hash(floor(gl_FragCoord.xy)+vec2(45.,73.))<.0069?1.:0.;
 return vec2(level/14.,star);
}
void main(){
 vec2 p=((gl_FragCoord.xy/grid-.5)*span-pan)/zoom;
 vec2 center=traceRay(p);
 float b=length(p);
 if(b>2.0 && b<9.0){
 vec2 d=span/grid/zoom*.33;
 float sum=0.;
 for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)sum+=traceRay(p+vec2(float(x),float(y))*d).x;
 center.x=(center.x+sum)/5.;
 }
 outColor=vec4(center,0.,1.);
}`;
const glyph=`#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D image,atlas;
uniform vec2 screen,grid;
uniform float count;
void main(){
 vec2 uv=gl_FragCoord.xy/screen*grid,cell=floor(uv),local=fract(uv);
 vec2 sampleCell=texelFetch(image,ivec2(clamp(cell,vec2(0.),grid-1.)),0).rg;
 float tone=sampleCell.r*14.; int level=int(clamp(ceil(tone),0.,14.));
 // Shared warm high-luminance palette, with a white highlight shoulder.
 const vec3 palette[15]=vec3[15](
 vec3(0.),
 vec3(145.,69.,30.)/255.,
 vec3(186.,85.,29.)/255.,
 vec3(223.,105.,34.)/255.,
 vec3(247.,134.,45.)/255.,
 vec3(255.,156.,60.)/255.,
 vec3(255.,175.,80.)/255.,
 vec3(255.,195.,102.)/255.,
 vec3(255.,208.,120.)/255.,
 vec3(255.,218.,142.)/255.,
 vec3(255.,228.,166.)/255.,
 vec3(255.,237.,189.)/255.,
 vec3(255.,242.,211.)/255.,
 vec3(255.,247.,228.)/255.,
 vec3(255.,245.,225.)/255.);
 bool star=sampleCell.g>.5;
 vec3 ink=star?vec3(138,135,130)/255.:mix(palette[int(floor(tone))],palette[level],fract(tone));
 // Palette supplies luminance without per-channel clipping.
 float i=star?1.:float(level);
 // Avoid atlas bleed between adjacent glyphs.
 // Integrate the glyph footprint over the actual device pixel to suppress moire.
 vec2 footprint=grid/screen;
 float alpha=0.;
 for(int sy=0;sy<3;sy++)for(int sx=0;sx<3;sx++){
  vec2 p=clamp(local+(vec2(float(sx),float(sy))-1.)*footprint/3.,vec2(.025),vec2(.975));
  alpha+=texture(atlas,vec2((i+mix(.02,.98,p.x))/count,1.-p.y)).r/9.;
 }
 if(!star && level>0)alpha=max(pow(alpha,.28),.78*sqrt(tone/14.));
 outColor=vec4(mix(vec3(5,6,8)/255.,ink,alpha),1.);
}`;
function fail(e){$('#error').hidden=false;$('#error').textContent='WebGL2 rendering unavailable: '+e+' ';const a=document.createElement('a');a.href='classic.html';a.textContent='Open classic mode';$('#error').append(a)}
const music=new Audio(window.score);music.loop=true;music.volume=1;
let optedOut=false, pending=false;
const soundButton=$('#music');
function syncSound(){soundButton.textContent=music.paused?'▷ ORBIT · SOUND OFF':'♫ ORBIT · SOUND ON'}
function startSound(){if(pending||!music.paused)return;pending=true;music.play().then(syncSound).catch(()=>{soundButton.textContent='▷ RETRY SOUND'}).finally(()=>{pending=false})}
soundButton.onclick=()=>{if(!music.paused){optedOut=true;music.pause();syncSound()}else{optedOut=false;startSound()}};
function gesture(e){if(optedOut||soundButton.contains(e.target))return;startSound()}
for(const event of ['click','pointerdown','pointerup','touchend','keydown'])document.addEventListener(event,gesture,{capture:true,passive:true});
music.addEventListener('playing',syncSound);
music.addEventListener('pause',syncSound);
try{start()}catch(e){console.error(e);fail(e.message)}
function start(){
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 function program(src){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,src));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
 const cpu=!gl,ctx2=cpu?canvas.getContext('2d',{alpha:false}):null;
 const R=cpu?null:program(ray),G=cpu?null:program(glyph);if(gl)gl.bindVertexArray(gl.createVertexArray());
 const loc=new Map();function u(p,n){const key=(p===R?'r':'g')+n;if(!loc.has(key))loc.set(key,gl.getUniformLocation(p,n));return loc.get(key)}
 const f=(p,n,v)=>gl.uniform1f(u(p,n),v),i=(p,n,v)=>gl.uniform1i(u(p,n),v),v=(p,n,x,y)=>gl.uniform2f(u(p,n),x,y);
 function tex(unit){gl.activeTexture(gl.TEXTURE0+unit);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
 const nt=cpu?null:tex(0),image=cpu?null:tex(1),atlas=cpu?null:tex(2),fb=cpu?null:gl.createFramebuffer();
 const chars=' .,:;i!+txX%#&@',ac=document.createElement('canvas');ac.width=chars.length*32;ac.height=48;const ctx=ac.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,ac.width,48);ctx.fillStyle='#fff';ctx.font='bold 46px monospace';ctx.textAlign='center';ctx.textBaseline='middle';[...chars].forEach((c,j)=>ctx.fillText(c,j*32+16,24));if(gl){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ac);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);}
 let spin=.5,inc=78,az=0,zoom=1,px=0,py=0,auto=false,paused=false,panMode=false,dirty=true,gw=0,gh=0,clock=0,last=0,lastDraw=0,adaptive=2.8,avg=34,frames=0,tableSpin=-1,spanX=42,spanY=42;
 const palette=['#050608','#91451e','#ba551d','#df6922','#f7862d','#ff9c3c','#ffaf50','#ffc366','#ffd078','#ffda8e','#ffe4a6','#ffedbd','#fff2d3','#fff7e4','#fffefa'];
 let worker=null,busy=false;
 if(cpu){$('#status').textContent='CPU ray tracing · preparing first frame…';worker=new Worker('kerr-cpu.js?v=kerr-20261228-15');worker.onerror=e=>{busy=false;paused=true;fail(e.message||'CPU worker failed')};worker.onmessage=e=>{busy=false;const {gw:nx,gh:ny,levels}=e.data;const cw=canvas.width/nx,ch=canvas.height/ny;ctx2.fillStyle=palette[0];ctx2.fillRect(0,0,canvas.width,canvas.height);ctx2.font='bold '+(cw*1.78)+'px monospace';ctx2.textAlign='center';ctx2.textBaseline='middle';for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const level=levels[y*nx+x];if(!level)continue;ctx2.fillStyle=level===15?'#8a8782':palette[level];ctx2.fillText(level===15?'.':chars[level],(x+.5)*cw,(ny-y-.5)*ch)}$('#status').textContent=nx+' × '+ny+' ASCII · '+zoom.toFixed(2)+'× · CPU fallback';};}
 function resize(){let d=Math.min(3,devicePixelRatio||1),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
 const cell=(cpu?{low:7,high:3,ultra:2,auto:4.25}:{low:6,high:2.6,ultra:1.8,auto:Math.min(3.4,Math.max(2.6,adaptive))})[$('#quality').value],nx=Math.max(32,Math.round(canvas.clientWidth/cell)),ny=Math.max(24,Math.round(canvas.clientHeight/(cell*1.45)));
 if(nx!==gw||ny!==gh){gw=nx;gh=ny;if(gl){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,image);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gw,gh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete ray framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,null);}dirty=true}
 const ratio=w/Math.max(1,h);const frameScale=Math.min(w/53,h/(31+30*Math.abs(Math.cos(inc*Math.PI/180))));spanX=w/frameScale;spanY=h/frameScale;
 }
 function updateGestureZone(){
 const zone=$('#orbitZone');if(!zone)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const scale=w/spanX;
 const cx=w/2+px*scale,cy=h/2-py*scale;
 const rx=23*zoom*scale,ry=(12+11*Math.abs(Math.cos(inc*Math.PI/180)))*zoom*scale;
 Object.assign(zone.style,{left:Math.max(0,cx-rx)+'px',top:Math.max(0,cy-ry)+'px',width:Math.max(0,Math.min(w,cx+rx)-Math.max(0,cx-rx))+'px',height:Math.max(0,Math.min(h,cy+ry)-Math.max(0,cy-ry))+'px'});
 }
 function sync(){spin=+$('#spin').value;inc=+$('#tilt').value;$('#spinOut').value=spin.toFixed(3);$('#tiltOut').value=inc.toFixed(1)+'°';$('#exposureOut').value=(+$('#exposure').value).toFixed(1);$('#physics').textContent='r+ '+K.horizon(spin).toFixed(3)+'M · ISCO '+K.isco(spin).toFixed(3)+'M · ERGO(eq) '+K.ergo(spin,Math.PI/2).toFixed(2)+'M';dirty=true}
 function draw(){
 resize();updateGestureZone();if(cpu){if(!busy){busy=true;dirty=false;worker.postMessage({gw,gh,spanX,spanY,px,py,zoom,spin,inc:(Math.abs(inc-90)<.0001?89.999:inc)*Math.PI/180,az,clock,exposure:+$('#exposure').value,plasma:$('#plasma').checked});}return}if(tableSpin!==spin){tableSpin=spin;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,nt);gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,512,1,0,gl.RED,gl.FLOAT,K.fluxTable(spin))}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,gw,gh);gl.useProgram(R);v(R,'grid',gw,gh);v(R,'span',spanX,spanY);v(R,'pan',px,py);f(R,'a',spin);f(R,'inc',(Math.abs(inc-90)<.0001?89.999:inc)*Math.PI/180);f(R,'az',az);f(R,'risco',K.isco(spin));f(R,'rh',K.horizon(spin));f(R,'zoom',zoom);f(R,'clock',clock);f(R,'exposure',+$('#exposure').value);i(R,'plasma',$('#plasma').checked?1:0);i(R,'nt',0);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,image);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(G);v(G,'grid',gw,gh);v(G,'screen',canvas.width,canvas.height);f(G,'count',chars.length);i(G,'image',1);i(G,'atlas',2);gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;
 $('#status').textContent=gw+' × '+gh+' ASCII · '+zoom.toFixed(2)+'× · WebGL2';
 }
 function angle(d){$('#tilt').value=K.clamp(inc+d,1,179);sync()}
 function move(x,y){px+=x/canvas.clientWidth*spanX;py-=y/canvas.clientHeight*spanY;dirty=true}
 function magnify(mult){zoom=K.clamp(zoom*mult,.45,5);dirty=true}
 for(const id of ['spin','tilt','exposure','quality','plasma'])$('#'+id).addEventListener('input',sync);
 function toggle(id,b){$('#'+id).setAttribute('aria-pressed',b)}
 $('#auto').onclick=()=>{auto=!auto;toggle('auto',auto)};
 $('#pan').onclick=()=>{panMode=!panMode;toggle('pan',panMode)};
 $('#pause').onclick=()=>{paused=!paused;toggle('pause',paused);$('#pause').textContent=paused?'▷ PLAY':'Ⅱ PAUSE'};
 $('#reset').onclick=()=>{az=px=py=0;zoom=1;$('#tilt').value=78;sync()};
 const pointers=new Map(), gestureSurface=matchMedia('(pointer:coarse)').matches?$('#orbitZone'):canvas;gestureSurface.addEventListener('contextmenu',e=>e.preventDefault());
 gestureSurface.addEventListener('pointerdown',e=>{gestureSurface.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);});
 gestureSurface.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),next=[e.clientX,e.clientY],dx=next[0]-old[0],dy=next[1]-old[1];if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const dist=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);magnify(dist(next)/Math.max(1,dist(old)));move(dx/2,dy/2)}else if(pointers.size===1){if(panMode||e.shiftKey||e.buttons===2)move(dx,dy);else{az-=dx*.012;angle(dy*.25)}}pointers.set(e.pointerId,next);dirty=true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])gestureSurface.addEventListener(type,e=>pointers.delete(e.pointerId));
 gestureSurface.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))},{passive:false});
 window.addEventListener('keydown',e=>{if(/INPUT|BUTTON|SELECT|SUMMARY/.test(e.target.tagName))return;const key=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(key))return;e.preventDefault();if(key==='ArrowLeft')az-=.1;if(key==='ArrowRight')az+=.1;if(key==='ArrowUp')angle(-3);if(key==='ArrowDown')angle(3);if(key==='+'||key==='=')magnify(1.1);if(key==='-')magnify(.9);dirty=true});
 window.addEventListener('resize',()=>dirty=true);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('GPU context lost; reload to retry')});
 sync();function frame(t){const dt=Math.min(100,t-last||16);last=t;if(!paused){clock+=dt*.018;if(auto){az+=dt*.00022;$('#tilt').value=78+24*Math.sin(clock*.006);sync()}}
 if(!busy&&(dirty||(!paused&&t-lastDraw>=(cpu?700:45)))){if(lastDraw){avg=.9*avg+.1*(t-lastDraw);if($('#quality').value==='auto'&&++frames%20===0){if(avg>85)adaptive=Math.min(7,adaptive+.35);else if(avg<57)adaptive=Math.max(1.6,adaptive-.15)}}lastDraw=t;draw()}requestAnimationFrame(frame)}requestAnimationFrame(frame);
}


