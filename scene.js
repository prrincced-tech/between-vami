'use strict';
const $=s=>document.querySelector(s),world=$('.world'),cv=$('main>canvas'),ctx=cv.getContext('2d'),titleEl=$('#title'),rules=$('#rules'),offers=$('#prices'),hint=$('#hint');
const E=Object.fromEntries(['land','pull','woman','relax','drop','night'].map(k=>[k,$('#'+k)]));
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>clamp((x-a)/(b-a)),ease=x=>x*x*(3-2*x),s=(a,b,x)=>ease(step(a,b,x)),out=t=>1-(1-t)**3;
const tau=Math.PI*2, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const small=matchMedia('(pointer:coarse), (max-width: 760px)').matches;
let W,H,R,mob,U,X,Y,base,designW,designH,tw,th,offerHeight;
const file=n=>media?media[n]:'media/'+n+'.webp?v=10';
let seed=27629;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}

function layout(){
 W=world.offsetWidth;H=world.offsetHeight;R=Math.min(devicePixelRatio,small?1.25:2,(small?1120:2350)/Math.max(W,H));cv.width=W*R;cv.height=H*R;ctx.setTransform(R,0,0,R,0,0);
 rig.width=cv.width;rig.height=cv.height;g.setTransform(R,0,0,R,0,0);g.imageSmoothingQuality=small?'low':'medium';mob=W/H<1.07;designW=mob?1000:1920;designH=mob?2000:1080;
 U=Math.min(W/designW,H/designH);if(mob)U=Math.min(U*1.12,W/1000,H/1660);
 X=(W-U*designW)/2;Y=(H-U*designH)/2;
 const src=file(mob?'tall':'wide');if(E.land.getAttribute('src')!==src)E.land.src=src;
 base=Math.max(W/(mob?1:16/9),H/(mob?2:1));
 tw=titleEl.offsetWidth;th=titleEl.offsetHeight;offerHeight=offers.offsetHeight;
}
function put(el,x,y,w,angle,px,py,alpha=1){
 const k=w/el.naturalWidth;
 el.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+k+') translate('+-px*100+'%,'+-py*100+'%)';
 el.style.opacity=alpha
}
function point(obj,x,y){
 let [a,b,w,ang,ox,oy,aspect]=obj,A=ang*Math.PI/180,dx=(x-ox)*w,dy=(y-oy)*w*aspect;
 return [a+dx*Math.cos(A)-dy*Math.sin(A),b+dx*Math.sin(A)+dy*Math.cos(A)]
}
function glow(x,y,r,opacity,color='255,221,162'){
 if(r<1||opacity<=0)return;
 let g=ctx.createRadialGradient(x,y,0,x,y,r);
 for(let [k,a] of [[0,1],[.12,.86],[.35,.35],[.68,.095],[1,0]])g.addColorStop(k,'rgba('+color+','+(opacity*a)+')');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}

const field=new Float32Array(512*512);
for(let size=128;size>=2;size/=2){
 const n=512/size,grid=Float32Array.from({length:n*n},()=>random()-.5);
 for(let y=0;y<512;y++){
  const j=Math.floor(y/size)*n,k=(j+n)%(n*n),v=ease(y%size/size);
  for(let x=0;x<512;x++){
   const i=Math.floor(x/size),l=(i+1)%n,u=ease(x%size/size);
   field[y*512+x]+=mix(mix(grid[j+i],grid[j+l],u),mix(grid[k+i],grid[k+l],u),v)*Math.sqrt(size/128);
  }
 }
}
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),i=(b&511)*512,k=((b+1)&511)*512;
 return mix(mix(field[i+(a&511)],field[i+((a+1)&511)],x-a),
            mix(field[k+(a&511)],field[k+((a+1)&511)],x-a),y-b)
}
// A fixed cloud texture in world coordinates. Its zoom is driven by the same scroll value as the aperture.
const sky=E.night;
// A single moving cutout with a textured rim. No pixel readback or texture uploads.
function mobileReveal(q,exit,progress){
 const x=W*.5,y=H*(exit?.455:.5),d=Math.min(W,H);
 const r=Math.hypot(x,H-y)*1.18*(exit?q**1.7:1-(1-q)**2.2);
 const a=Math.min(d*.088,r*.26),path=new Path2D(),count=384;
 for(let i=0;i<count;i++){
  const angle=i*tau/count,cs=Math.cos(angle),sn=Math.sin(angle);
  const u=256+cs*153+q*97,v=256+sn*153-q*133;
  const radial=r+a*(noise(u,v)+.37*noise(u*3,v*3)+.16*noise(u*11,v*11));
  path.lineTo(x+cs*radial,y+sn*radial);
 }
 path.closePath();
 ctx.save();
 if(exit){
  ctx.fillStyle='rgba(6,12,17,'+(.69*s(.17,.68,q))+')';ctx.fillRect(0,0,W,H);
  ctx.clip(path);
  const side=Math.max(W,H)*mix(1.02,1.31,step(.752,1,progress));
  ctx.drawImage(sky,(W-side)/2,(H-side)/2,side,side);
  if(progress>.91){ctx.fillStyle='rgba(2,9,22,'+(.39*s(.91,.992,progress))+')';ctx.fillRect(0,0,W,H)}
 }else{
  const outside=new Path2D(path);outside.rect(-1,-1,W+2,H+2);
  ctx.fillStyle='#030304';ctx.fill(outside,'evenodd')
 }
 ctx.restore();
 if(q<=0||q>.97)return;
 ctx.save();ctx.globalAlpha=s(0,.046,q)*(1-s(.8,.97,q));
 ctx.lineJoin='round';
 for(const [width,colour] of [[12,'#fff0dc14'],[5,'#ffe7ca33'],[1.4,'#fffaedb5']]){
  ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke(path)
 }
 if(exit)glow(x,y,d*(.16+.42*q),s(0,.082,q)*(1-s(.11,.24,q)),'255,246,226');
 ctx.restore()
}
// Render the contour and reveal in one pass. Keep Canvas2D as a fallback.
function createEffect(){
 const surface=document.createElement('canvas');
 const gl=surface.getContext('webgl2',{antialias:false,depth:false,stencil:false,premultipliedAlpha:true});
 if(!gl)return null;
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 if(ext&&/SwiftShader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))&&!window.testGL)return null;
 const program=gl.createProgram();
 function compile(type,source){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 compile(gl.VERTEX_SHADER,`#version 300 es
 void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(2.*p-1.,0.,1.);
 }`);
 compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D image,actors,grain;
 uniform vec2 size,uvScale;
 uniform float q;
 uniform bool closing;
 out vec4 result;
 float field(vec2 xy){return texture(grain,(xy+.5)/512.).r*2.-1.;}
 vec3 sampleScene(vec2 uv){
 vec4 actor=texture(actors,uv);
 return texture(image,(uv-.5)*uvScale+.5).rgb*(1.-actor.a)+actor.rgb;
 }
 float lum(vec2 uv){return dot(sampleScene(uv),vec3(.25,.5,.25));}
 void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
 vec2 uv=p/size,center=size*vec2(.5,closing?.455:.5);
 float radius=length(size-center)*1.18*(closing?pow(q,1.7):1.-pow(1.-q,2.2));
 float motion=q*170.,amp=min(min(size.x,size.y)*.086,radius*.41);
 float gap=(length(p-center)-radius)*(closing?1.:-1.);
 float hot=0.;
 if(abs(gap)<amp*2.3){
 float f=field(p*.72+vec2(motion,-motion)),m=field(p*2.1+vec2(-motion,motion)),r=field(p*13.+vec2(motion*4.,-motion*2.));
 gap+=amp*(f+.34*m+.23*r);
 float band=max(0.,1.-abs(gap)/(amp*.53+.05));
 float spark=closing?.72*(1.-smoothstep(.17,.43,q)):.22;
 hot=band*band*max(.01,.33+f+m*.72+r*.89+spark*1.5)*1.18;
 }
 float a=smoothstep(-1.8,2.,gap);
 float engrave=closing?smoothstep(.17,.615,q):0.;
 float shade=(.91-.26*max(0.,max(1.-uv.y/.3,(uv.y-.65)/.35)))*(1.-.79*engrave);
 float edge=0.;
 if(engrave>0.&&a>0.){
 vec2 dx=vec2(1./size.x,0.),dy=vec2(0.,1./size.y);
 edge=max(0.,abs(lum(uv-dx)-lum(uv+dx))+abs(lum(uv-dy)-lum(uv+dy))-.024)*engrave*1.46;
 }
 float alpha=closing?max(a,min(1.,hot*1.55)):1.;
 vec3 rgb=sampleScene(uv)*a*shade+vec3(1.,.979,.946)*(hot+edge*a);
 result=vec4(min(rgb,vec3(alpha)),alpha);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const loc=n=>gl.getUniformLocation(program,n);
 const pos=['size','uvScale','q','closing'].map(loc);
 for(const [i,name] of ['image','actors','grain'].entries()){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const key of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,i===2?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.uniform1i(loc(name),i);
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(field,f=>clamp(.5+.5*f)*255));
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 let background;
 surface.setAttribute('aria-hidden','true');
 surface.style.opacity='0';cv.after(surface);gpuLayer=surface;
 surface.addEventListener('webglcontextlost',()=>{effect=null;surface.remove();gpuLayer=null;redraw()});
 return (w,h,bgW,q,exit)=>{
  if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h)}
  if(background!==E.land.currentSrc){
   gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,E.land);background=E.land.currentSrc
  }
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,rig);
  gl.uniform2f(pos[0],w,h);gl.uniform2f(pos[1],W/bgW,H*E.land.naturalWidth/(bgW*E.land.naturalHeight));
  gl.uniform1f(pos[2],q);gl.uniform1i(pos[3],exit?1:0);
  gl.drawArrays(gl.TRIANGLES,0,3);return surface;
 }
}
let effect=null,gpuLayer=null;
function transition(progress,a,bgW){
 if(gpuLayer)gpuLayer.style.opacity='0';
 const exit=progress>=.752,q=exit?step(.752,.963,progress):step(.012,.144,progress);
 if(!exit&&q===1)return;
 if(!exit&&!q){ctx.fillStyle='#030304';ctx.fillRect(0,0,W,H);return}
 if(small||!effect)return mobileReveal(q,exit,progress);
 if(exit){
  const width=Math.max(W,H)*mix(1.02,1.31,step(.752,1,progress));
  ctx.drawImage(sky,(W-width)/2,(H-width)/2,width,width);
  if(progress>.91){
   const veil=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(H*.44,W*.28));
   veil.addColorStop(0,'#020916bb');veil.addColorStop(.6,'#02091670');veil.addColorStop(1,'#02091600');
   ctx.save();ctx.globalAlpha=s(.91,.992,progress);ctx.fillStyle=veil;ctx.fillRect(0,0,W,H);ctx.restore()
  }
  if(q===1)return
 }
 const scale=Math.min(R,Math.sqrt((effect?960000:295000)/(W*H))),w=Math.round(W*scale),h=Math.round(H*scale);
 const layer=effect(w,h,bgW,q,exit);
 ctx.save();ctx.globalAlpha=exit?1-s(.89,1,q):1-s(.78,1,q);

 layer.style.opacity=ctx.globalAlpha;
 ctx.restore();
 if(exit){
  ctx.save();ctx.globalCompositeOperation='lighter';
  glow(W*.5,H*.455,Math.min(W,H)*(.16+.42*q),s(0,.082,q)*(1-s(.11,.24,q))*1.29,'255,246,226');ctx.restore()
 }
}
function textAt(x,y,width,opacity){
 titleEl.style.opacity=opacity;titleEl.style.transform='translate3d('+(x-tw/2)+'px,'+(y-th/2)+'px,0) scale('+width/tw+')'
}
const rig=$('#rig'),g=rig.getContext('2d');
// Registration points in each painted cel, normalized to 300 units.
const fingers=[[68,174],[71,171],[76,165],[84,163],[90,160],[97,155],[104,151],[113,146],[120,141]];
const tips=[[22,115,46,284],[22,115,46,284],[22,115,46,284],[17,120,56,287],[15,125,64,289],[11,134,77,290],[8,142,92,290],[6,153,109,289],[6,163,119,287]];
const blend=document.createElement('canvas'),ink=blend.getContext('2d');
blend.width=blend.height=small?264:418;ink.globalCompositeOperation='lighter';
// Matte wood and soft ochre feather marks at the scale of the painted bow.
const arrow=document.createElement('canvas');
function makeArrow(){
 arrow.width=360;arrow.height=56;
 const k=arrow.getContext('2d');k.translate(0,28);
 function mark(colour,points){
  k.fillStyle=colour;k.beginPath();for(const [x,y] of points)k.lineTo(x,y);k.closePath();k.fill()
 }
 mark('#644c38',[[14,-2.6],[168,-2],[352,-2.5],[358,1],[207,2.7],[16,2]]);
 mark('#b39165',[[18,-2.6],[340,-2],[347,-.6],[26,.4]]);
 mark('#856348',[[0,0],[32,-10],[27,0],[32,8]]);
 mark('#bf9c70',[[1,0],[30,-9],[25,-1]]);
 mark('#c2af8c',[[290,-2],[310,-11],[347,-13],[334,-2]]);
 mark('#968163',[[291,2],[337,1],[346,11],[313,10]]);
 mark('#d9c7a2',[[301,-5],[316,-11],[337,-12],[317,-8]]);
}
// Cosine acceleration at the ends, steady velocity over the middle of the shot.
const launch=.442, contact=.632;
function shotDistance(t){
 const ramp=.2;
 const start=x=>(x-ramp*Math.sin(Math.PI*x/ramp)/Math.PI)*.5/(1-ramp);
 if(t<ramp)return start(t);
 if(t>1-ramp)return 1-start(1-t);
 return (t-ramp*.5)/(1-ramp)
}
function archer(b,end,p,impact){
 const released=p>=.48,flight=step(.48,.65,p);
 const phase=released?step(.48,.738,p):s(.06,.448,p);
 const frame=8*(.58*phase+.42*ease(phase)),index=Math.min(7,Math.floor(frame));
 const between=points=>points[index].map((v,i)=>mix(v,points[index+1][i],frame-index));
 const [hx,hy]=released?fingers[8]:between(fingers), [x,y,u,v]=released?between(tips):tips[0];
 const hand=point(b,hx/300,hy/300),rest=point(b,25/300,204/300);

 const origin=Math.atan2(rest[1]-hand[1],rest[0]-hand[0]);
 const dir=mix(origin,Math.atan2(end[1]-hand[1],end[0]-hand[0]),s(.425,.48,p));
 const length=b[2]*.46,dist=Math.hypot(end[0]-hand[0],end[1]-hand[1]);
 const travel=shotDistance(flight)*(dist-length);
 const ax=hand[0]+Math.cos(dir)*(length+travel),ay=hand[1]+Math.sin(dir)*(length+travel);
 g.save();g.translate(b[0],b[1]);g.rotate(b[3]*Math.PI/180);
 g.scale(b[2]/300,b[2]*b[6]/300);g.translate(-b[4]*300,-b[5]*300);
 const atlas=released?E.drop:E.pull,size=atlas.naturalWidth/6;
 const f=frame*4,lo=Math.floor(f),hi=Math.min(32,lo+1);
 function cel(id){return [atlas,id%6*size,Math.floor(id/6)*size,size,size]}
 if(f===lo)g.drawImage(...cel(lo),0,0,300,300);
 else{
  ink.clearRect(0,0,size,size);
  ink.globalAlpha=1-(f-lo);ink.drawImage(...cel(lo),0,0,size,size);
  ink.globalAlpha=f-lo;ink.drawImage(...cel(hi),0,0,size,size);
  g.drawImage(blend,0,0,300,300);
 }
 const angle=dir-b[3]*Math.PI/180,delta=travel*300/b[2];
 const ny=hy+Math.sin(angle)*delta/b[6],nx=hx+Math.cos(angle)*delta;
 g.beginPath();g.moveTo(x,y);
 if(nx>mix(x,u,(ny-y)/(v-y)))g.lineTo(nx,ny);
 g.lineTo(u,v);g.strokeStyle='#58452f99';g.lineWidth=1.15;g.stroke();
 g.lineWidth=.65;g.strokeStyle='#cab38b';g.stroke();g.restore();
 if(impact<.039){
  g.save();g.translate(ax,ay);g.rotate(dir-Math.PI);g.globalAlpha=1-s(.006,.039,impact);
  g.drawImage(arrow,0,-length*31/360,length,length*62/360);g.restore();
 }
 return [ax,ay,dir,flight]
}
// Contact occurs at 60% of the scroll. Keep the landscape visible through her response.
function warmth(x,y,d,hit){
 if(hit<0||hit>.205)return;
 const pulse=s(0,.02,hit)*(1-s(.022,.083,hit)),open=s(0,.14,hit);
 const light=s(0,.022,hit)*(1-s(.052,.15,hit));
 ctx.save();
 ctx.globalCompositeOperation='screen';
 glow(x,y,d*(.22+.81*open),light*.42,'243,173,111');
 glow(x,y,d*(.045+.28*open),light*.53,'255,211,133');
 ctx.globalCompositeOperation='lighter';
 glow(x,y,d*.21,pulse*.45,'255,206,117');
 glow(x,y,d*.056,pulse*.71,'255,249,204');
 ctx.restore();
}
// Use two registered tracks. Hair, fabric and the rest of the body stay in the original painting.
const portrait=document.createElement('canvas'),brush=portrait.getContext('2d');
portrait.width=small?570:1140;portrait.height=small?690:1380;
if(small)brush.scale(.5,.5);
let lastEye=-1,lastHand=-1;
function response(hit,position){
 // She opens her fingers towards the bow, then releases them a little after her gaze softens.
 const blink=reduced?0:s(.233,.254,position)*(1-s(.254,.287,position));
 const eye=15*Math.max(blink,s(.009,.115,hit));
 const hand=15*Math.max(reduced?0:.82*(1-s(.162,.396,position)),s(.044,.181,hit));

 if(lastEye===eye&&lastHand===hand)return portrait;
 if(lastEye<0)brush.drawImage(E.woman,0,0);
 function update(frame,x,offset){
  const first=Math.floor(frame),t=frame-first;
  brush.clearRect(x,0,256,256);brush.globalCompositeOperation='lighter';
  function paintCel(i,a){
   brush.globalAlpha=a;
   brush.drawImage(E.relax,i%4*256,offset+Math.floor(i/4)*256,256,256,x,0,256,256)
  }
  paintCel(first,1-t);if(t)paintCel(first+1,t);
  brush.globalAlpha=1;brush.globalCompositeOperation='source-over'
 }
 if(eye!==lastEye)update(eye,440,0);
 if(hand!==lastHand)update(hand,860,1024);
 lastEye=eye;lastHand=hand;return portrait
}
// Extract only fine paint relief from the sky, without copying the clouds' colours.
let grain=null;
function makeGrain(){
 const tex=document.createElement('canvas');tex.width=tex.height=640;
 const k=tex.getContext('2d',{willReadFrequently:true});
 const img=E.land,w=img.naturalWidth,h=img.naturalHeight;
 k.drawImage(img,.19*w,.065*h,640,640,0,0,640,640);
 const ref=k.getImageData(0,0,640,640),b=ref.data;
 k.filter='blur(4px)';k.drawImage(tex,0,0);k.filter='none';
 const avg=k.getImageData(0,0,640,640).data;
 for(let i=0;i<b.length;i+=4){
  const v=(b[i]+2*b[i+1]+b[i+2]-avg[i]-2*avg[i+1]-avg[i+2])*.25;
  const x=(i/4)%640,y=Math.floor(i/2560);
  const fade=clamp(Math.min(x,y,639-x,639-y)/17);
  b[i]=v>0?246:40;b[i+1]=v>0?233:37;b[i+2]=v>0?212:32;
  b[i+3]=Math.min(52,Math.abs(v)*2.35)*fade
 }
 k.putImageData(ref,0,0);grain=g.createPattern(tex,'repeat');
}
function finishSurface(){
 if(!grain||small)return;
 g.save();g.globalCompositeOperation='source-atop';const haze=g.createLinearGradient(.37*W,.62*H,.7*W,.39*H);haze.addColorStop(0,'#403c3000');haze.addColorStop(1,'#39383226');g.fillStyle=haze;g.fillRect(0,0,W,H);g.fillStyle=grain;
 const scale=Math.max(.62,Math.min(1.15,W/1240));
 g.scale(scale,scale);g.fillRect(0,0,W/scale,H/scale);g.restore()
}
// Perspective changes affect the landscape transform only, never the figure canvas.
const tiltButton=$('#tilt');
const tiltAvailable=!reduced&&navigator.maxTouchPoints>0&&!!window.DeviceOrientationEvent;
let tiltOn=false,neutral=null,panFrame=0,previous=0;
let px=0,py=0,tx=0,ty=0,backgroundWidth=0,gain=0,drift=0;
function positionLandscape(){
 if(!backgroundWidth||!E.land.naturalWidth)return;
 const height=backgroundWidth*E.land.naturalHeight/E.land.naturalWidth;
 const dx=Math.min(W*.048,Math.max(0,(backgroundWidth-W)/2-2));
 const dy=Math.min(H*.039,Math.max(0,(height-H)/2-2));
 put(E.land,W/2-dx*gain*px,H/2+dy*gain*(drift-.64*py),backgroundWidth,0,.5,.5);
}
function easePan(now){
 panFrame=0;
 const weight=1-Math.exp(-Math.min(40,previous?now-previous:16)/82);
 previous=now;
 px+=(tx-px)*weight;py+=(ty-py)*weight;
 const settled=Math.abs(tx-px)+Math.abs(ty-py)<.002;
 if(settled){px=tx;py=ty;previous=0}
 if(gain)positionLandscape();
 if(!settled)panFrame=requestAnimationFrame(easePan);
}
function aim(x,y){
 if(reduced)return;
 tx=Math.max(-1,Math.min(1,x));ty=Math.max(-1,Math.min(1,y));
 if(!gain||document.hidden){px=tx;py=ty;return}
 if(!panFrame)panFrame=requestAnimationFrame(easePan)
}
function recenter(){neutral=null;aim(0,0)}
function orient(e){
 if(!tiltOn||document.hidden||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 const rad=Math.PI/180;
 const direction=(screen.orientation?.angle??window.orientation??0)*rad;
 const pitch=e.beta*rad,roll=e.gamma*rad;
 const raw=[Math.cos(pitch)*Math.sin(roll),Math.sin(pitch),Math.cos(pitch)*Math.cos(roll)];
 if(!neutral)neutral=raw;
 const x=raw[0]-neutral[0],y=(raw[1]-neutral[1])*neutral[2]-(raw[2]-neutral[2])*neutral[1];
 const quiet=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.009)*3.7;
 aim(quiet(x*Math.cos(direction)+y*Math.sin(direction)),quiet(y*Math.cos(direction)-x*Math.sin(direction)))
}
function setupParallax(){
 if(reduced)return;
 addEventListener('pointermove',e=>{
  if(!tiltOn&&e.pointerType==='mouse')aim(2*e.clientX/W-1,2*e.clientY/H-1)
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!tiltOn)recenter()});
 addEventListener('blur',recenter);
 addEventListener('orientationchange',recenter);
 document.addEventListener('visibilitychange',recenter);
 if(!tiltAvailable)return;
 tiltButton.onclick=async()=>{
  const sensor=window.DeviceOrientationEvent;
  if(!tiltOn&&typeof sensor.requestPermission==='function'){
   try{
    if(await sensor.requestPermission()!=='granted')throw Error('denied')
   }catch{
    tiltButton.textContent='Наклон недоступен';tiltButton.disabled=true;return
   }
  }
  tiltOn=!tiltOn;
  if(tiltOn)addEventListener('deviceorientation',orient,{passive:true});
  else removeEventListener('deviceorientation',orient);
  recenter();tiltButton.setAttribute('aria-pressed',String(tiltOn));
 };
}
// Move around a point of support without letting the whole figure slide.
function lean(body,x,y,degrees){
 const before=point(body,x,y);
 body[3]+=degrees;
 const after=point(body,x,y);
 body[0]+=before[0]-after[0];body[1]+=before[1]-after[1]
}
function gesture(a,b,position,impact){
 if(reduced)return;
 const arrival=1-s(.075,.307,position);
 const reach=s(.18,.491,position);
 const brace=s(.21,.414,position);
 const release=s(launch,.533,position);
 const settle=s(.522,.734,position);
 const inhale=s(-.072,.016,impact);
 const soften=s(.014,.165,impact);
 // The hand reaches first. The weight rests at the sash through the exhale.
 lean(a,.486,.42,-3.4*arrival+2.6*reach-1.15*inhale-3.65*soften);
 a[0]+=U*(-(mob?85:145)*arrival+9*reach-7*soften);
 a[1]+=U*(57*arrival-14*reach-8*inhale+18*soften);
 // Draw back against the bow, then follow the string and recover.
 b[0]+=U*((mob?57:113)*(1-s(.086,.266,position))+19*brace-27*release+9*settle);
 b[1]+=U*(-44*(1-s(.09,.291,position))-10*brace+14*release-8*settle);
}
function paint(position){
 // At ~21% per swipe the second gesture ends on full draw.
 const impact=position-contact;
 const progress=.342*step(0,.22,position)+.2716*step(.22,.408,position)
  +.0224*step(.408,launch,position)+.119*step(launch,contact,position)
  +.245*step(contact,1,position);
 const timeline=Math.min(.75,progress)+.25*step(.838,1,position);
 const p=step(.30,1,progress);
 if(!E.land.naturalWidth)return;
 const intro=s(.069,.332,progress),pull=s(.755,.946,timeline);
 const zoom=reduced?1.13:1.13+.34*(1-intro)+.17*pull+.035*s(.22,.81,position);
 const bgW=base*(mob?1:16/9)*zoom;
 backgroundWidth=bgW;
 // At both transition boundaries the shader and the CSS landscape share the same origin.
 gain=reduced?0:s(.144,.28,timeline)*(1-s(.794,.838,position));
 drift=.34-.68*s(.14,.81,position);
 positionLandscape();
 tiltButton.hidden=!tiltAvailable||position<.14||position>.838;
 const a=[X+U*(mob?280:461),Y+U*(mob?1015:387),U*724*.94,mob?-12:12,345/670,69/811,1380/1140];
 const b=[X+U*(mob?701:1430),Y+U*(mob?564:255),U*(mob?524:747)*.94*.944,0,203/700,298/700,1/.944];
 gesture(a,b,position,impact);
 const end=point(a,mob?.477:.502,.272),aimPt=point(b,120/300,141/300);
 b[3]=Math.atan2(end[1]-aimPt[1],end[0]-aimPt[0])*180/Math.PI-144.93;
 if(!reduced){
  const ready=1-s(.125,.408,position);
  const follow=s(launch,.533,position);
  // Keep the grip steady as the rear elbow rises.
  lean(b,25/300,204/300,-4.4*ready-2.6*follow+1.5*s(.57,.789,position));
 }
 rig.style.opacity=s(.096,.207,position);
 g.clearRect(0,0,W,H);
 if(position>.096&&timeline<.964){
 g.save();g.translate(a[0],a[1]);g.rotate(a[3]*Math.PI/180);
 g.drawImage(response(impact,position),-a[4]*a[2],-a[5]*a[2]*a[6],a[2],a[2]*a[6]);g.restore();
 archer(b,end,p,impact);
 finishSurface();
 ctx.clearRect(0,0,W,H);
 world.style.opacity=1;
 
 const d=Math.min(W,H);
 warmth(end[0],end[1],d,impact);
 }else{ctx.clearRect(0,0,W,H);world.style.opacity=1}
 transition(timeline,a,bgW);
 const final=s(.883,.987,timeline),initW=Math.min(W*.45,H*.22);
 const fw=Math.min(W*.81,H*.59),fh=fw*th/tw;
 const yFinal=(H-offerHeight-fh-Math.min(52,H*.055))/2+fh/2;
 if(progress<.8)textAt(W/2,H/2,initW,1-s(.097,.157,progress));
 else textAt(W/2,yFinal+(H+fh/2-yFinal)*(1-final),fw,final);
 const box=initW*1.47;
 rules.style.cssText='left:'+((W-box)/2)+'px;top:'+((H-box)/2)+'px;width:'+box+'px;height:'+box+'px;opacity:'+(1-s(.085,.174,progress));
 const prices=s(.932,1,timeline);
 offers.style.top=(yFinal+fh/2+Math.min(52,H*.055))+'px';offers.style.transform='translate(-50%,'+(1-prices)*55+'px)';offers.style.opacity=prices;
 hint.style.opacity=1-s(0,.048,progress);
}
// Ease each input delta over a short fixed window without extrapolating velocity.
let raf=0,expected=-1,steps=[];
function redraw(){
 const pos=scrollY;
 if(Math.abs(pos-expected)>.51)steps=[];
 const now=performance.now();
 let offset=0;
 for(const item of steps)offset+=item.delta*(1-s(0,item.duration,now-item.start));
 steps=steps.filter(item=>now-item.start<item.duration);
 paint(clamp((pos-offset)/Math.max(1,document.documentElement.scrollHeight-innerHeight)));
 if(steps.length&&!raf)raf=requestAnimationFrame(()=>{raf=0;redraw()});
}
// Limit individual wheel ticks and rapid bursts. Nothing is queued after input.
let credit=.12,lastEvent=-Infinity,sign=0,remainder=0;
function wheel(event){
 if(event.ctrlKey||event.metaKey||!event.cancelable||!event.deltaY)return;
 event.preventDefault();
 const direction=Math.sign(event.deltaY),now=event.timeStamp;
 if(direction!==sign||now-lastEvent>200){credit=.12;remainder=0}
 else credit=Math.min(.12,credit+Math.max(0,now-lastEvent)*.000245);
 sign=direction;lastEvent=now;
 const range=document.documentElement.scrollHeight-innerHeight;
 const pixels=Math.abs(event.deltaY)*(event.deltaMode===1?32:event.deltaMode===2?600:1);
 const advance=Math.min(credit,.042,pixels/2850);
 credit-=advance;
 const next=Math.min(range,Math.max(0,scrollY+remainder+direction*advance*range));
 const prior=scrollY;
 scrollTo(0,next);expected=scrollY;remainder=next-expected;
 if(!reduced&&(pixels>=8||event.deltaMode)&&prior!==expected){
  steps.push({start:performance.now(),duration:pixels>=38?165:90,delta:expected-prior});
 }
}
addEventListener('wheel',wheel,{passive:false});
// Single-touch travel is bounded for the entire gesture, including native momentum.
let drag=null;
const zoomed=()=>window.visualViewport&&visualViewport.scale>1.01;
function endTouch(){drag=null}
addEventListener('touchstart',event=>{
 endTouch();
 if(event.touches.length!==1||zoomed())return;
 const touch=event.touches[0];
 drag={id:touch.identifier,y:touch.clientY,start:scrollY,range:Math.max(1,document.documentElement.scrollHeight-innerHeight),height:innerHeight}
},{passive:true});
addEventListener('touchmove',event=>{
 if(!drag||event.touches.length!==1||zoomed()){endTouch();return}
 const touch=event.touches[0];if(touch.identifier!==drag.id)return;
 if(event.target.closest?.('#tilt')&&Math.abs(drag.y-touch.clientY)<6&&scrollY===drag.start)return;
 if(event.cancelable)event.preventDefault();
 const delta=(drag.y-touch.clientY)/drag.height;
 // A half-screen stroke travels ~20%, a full stroke at most one quarter.
 const distance=Math.abs(delta);
 const amount=Math.sign(delta)*Math.min(.2503,.211*Math.tanh(distance*3.9)+.041*s(.73,.86,distance));
 const prior=scrollY;
 scrollTo(0,drag.start+amount*drag.range);
 expected=scrollY;
 const change=expected-prior;
 if(!reduced&&change){
  // Use the same gesture distance, with a wider smoothing window around the release.
  const mid=(expected+prior)*.5/drag.range;
  const shotWeight=s(.29,launch,mid)*(1-s(contact,.78,mid));
  const duration=92+78*s(.012,.083,Math.abs(change)/drag.range)+shotWeight*94;
  steps.push({start:performance.now(),duration,delta:change});
 }
},{passive:false});
for(const type of ['touchend','touchcancel','blur'])addEventListener(type,endTouch,{passive:true});
async function init(){
 try{if(!small)effect=createEffect()}catch(error){console.warn(error)}
 makeArrow();
 layout();
 for(const k of ['pull','drop','woman','relax','night'])E[k].src=file(small&&['pull','drop'].includes(k)?k+'Small':k);
 await Promise.all(Object.values(E).map(i=>i.decode()));
 if(!small)makeGrain();E.land.onload=()=>{if(!small)makeGrain();redraw()};
 addEventListener('resize',()=>{if(world.offsetWidth!==W||world.offsetHeight!==H){layout();redraw()}});
 addEventListener('scroll',()=>{if(!raf)redraw()},{passive:true});
 setupParallax();redraw();window.ready=true;
}
init();
