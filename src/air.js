// Projected planar water, sunlight, discrete shadow bake, air-depth cloud integration.
window.createAir=function(T,S,camera,r,R,eye){
 const sky=buildSky(T,S), sunDir=new T.Vector3(-.42,.295,-.81).normalize(),sun=new T.DirectionalLight(0xffe2b0,4.35);
 sun.position.set(0,72,-232).addScaledVector(sunDir,640);
 sun.target.position.set(0,72,-232);
 Object.assign(sun.shadow.camera,{left:-291,right:310,top:282,bottom:-225,near:160,far:1230});
 sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.00011;sun.shadow.normalBias=.05;sun.shadow.radius=1.4;
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 const hemi=new T.HemisphereLight(0xd3e8ff,0xc7bea7,1.53);
 const rim=new T.DirectionalLight(0xffe8c9,.87);rim.position.set(51,28,44);
 S.add(sun,sun.target,hemi,rim);S.fog=new T.FogExp2(0xb3ced6,.005);
 const edge=new T.DirectionalLight(0xffe1bc,3.1);edge.position.set(-4,6,-11);
 R.add(new T.HemisphereLight(0xedf4ff,0xcdb799,1.47),edge);
 // Pigment on aged timber, weather on stone, and irregular lacquer highlights.
 const treated=new Set();
 S.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||!m.name.startsWith("D1 ")||treated.has(m))return;
  treated.add(m);
  m.onBeforeCompile=sh=>{
   sh.uniforms.bark=sky.breeze;
   sh.vertexShader='varying vec3 caisson;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n caisson=position;');
   sh.fragmentShader='uniform sampler2D bark;varying vec3 caisson;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvb=caisson.xz+vec2(.146,.217)*caisson.y;
    vec3 cA=texture2D(bark,uvb*.094).rgb;
    vec3 cB=texture2D(bark,uvb*.86+cA.gr*.016).rgb;
    float stain=(cA.r-.5)*.65+(cB.g-.5)*.46+.12*(cB.b-.7);
    diffuseColor.rgb *= clamp(vec3(.93+stain)+vec3(.047,.021,-.012),.47,1.35);
    diffuseColor.rgb*=.84+.16*smoothstep(-.53,.29,normal.y);
   `.replace('normal.y','vNormal.y'));
  };
 });
 const water=new Reflector(new T.PlaneGeometry(4500,4500),{textureWidth:712,textureHeight:465,clipBias:.00003,multisample:0});
 water.rotation.x=-Math.PI/2;water.position.set(0,0,-160);water.name='碧波';water.renderOrder=2;S.add(water);
 const wm=water.material;
 Object.assign(wm.uniforms,{clock:{value:0},breeze:sky.breeze,sunDir:{value:sunDir}});
 wm.vertexShader=`varying vec4 mir;varying vec3 wp;uniform mat4 textureMatrix;
 void main(){vec4 p=vec4(position,1.);wp=(modelMatrix*p).xyz;mir=textureMatrix*p;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 wm.fragmentShader=`uniform float clock;uniform sampler2D tDiffuse,breeze;uniform vec3 sunDir;varying vec4 mir; varying vec3 wp;
 void main(){
  vec3 v=normalize(cameraPosition-wp);
  float f=abs(v.y);
  vec2 p=wp.xz*vec2(.014,.059);
  vec2 a=texture2D(breeze,p+vec2(.002,.006)*clock).rg-.5;
  vec2 b=texture2D(breeze,3.53*p-vec2(.006,.012)*clock+.07*a).gr-.5;
  // Directional travelling normals + local droplet ring groups and a reflected hull wake.
  vec2 rip=wp.xz-vec2(-7.67,18.85);
  float rr=length(rip);
  float rA=cos(16.1*rr-clock*12.)+.51*cos(26.6*rr-clock*16.7+1.4);
  vec2 tail=wp.xz-vec2(-8.1,6.05);
  vec2 axis=vec2(sin(2.66),cos(2.66));
  vec2 rel=vec2(dot(tail,axis),dot(tail,vec2(axis.y,-axis.x)));
  float l=-rel.x, track=abs(rel.y)-.21*l-.27;
  float wake=smoothstep(.2,1.8,l)*(1.-smoothstep(4.,9.5,l))*exp(-abs(track)*1.94);
  vec2 d=a*.81+.46*b+.43*sin(23.*track-clock*3.8)*wake*vec2(1.,.34);
  d+=.68*rA*exp(-rr*.61)*rip/max(rr,.09);
  d+=.22*(texture2D(breeze,vec2(.27,.34)*p.yx+clock*.003).rg-.5);
  vec3 n=normalize(vec3(d.x*.14,1.,d.y*.22));
  vec2 uv=mir.xy/mir.w+vec2(.011,.028)*d;
  vec3 col=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
  vec3 base=mix(vec3(.008,.046,.041),vec3(.028,.127,.102),texture2D(breeze,wp.xz*.003).r);
  float fres=.026+.974*pow(1.-max(0.,dot(n,v)),5.);
  col=mix(base,col*vec3(.67,.84,.88),.235+.69*fres);
  col+=vec3(.018,.035,.028)*smoothstep(.4,.69,texture2D(breeze,wp.xz*.009).r);
  col+=vec3(.64,.73,.715)*(wake*.66*pow(.5+.5*cos(23.*track-clock*3.8),3.)+.265*pow(max(0.,rA*.6),4.)*exp(-rr*.44));
  float sp=max(0.,dot(normalize(v+sunDir),n));
  col+=vec3(2.4,1.78,1.03)*(.29*pow(sp,128.)+3.9*pow(sp,1330.));
  col=mix(col,vec3(.376,.546,.625),smoothstep(85.,440.,length(cameraPosition-wp)));
  gl_FragColor=vec4(mix(col,vec3(.439,.554,.712),smoothstep(53.,122.,cameraPosition.y)),1.);
 }`;
 const mirrorUpdate=water.onBeforeRender;
 water.onBeforeRender=function(...args){if(camera.position.y<134)mirrorUpdate.apply(this,args)};
 const half=r.extensions.has('EXT_color_buffer_float'),type=half?T.HalfFloatType:T.UnsignedByteType;
 function rt(depth=false){return new T.WebGLRenderTarget(8,8,{type,depthBuffer:depth})}
 const frame=rt(true),volume=rt(),buf=rt(true),ga=rt(),gb=rt(),gc=rt(),gd=rt();
 frame.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType);
 const flat=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,2);
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),null);plane.frustumCulled=false;flat.add(plane);
 const vs='varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const mat=(u,fs)=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:vs,fragmentShader:fs});
 const u={sunUV:{value:new T.Vector3()},clock:{value:0},src:{value:frame.texture},cloud:{value:volume.texture},zBuffer:{value:frame.depthTexture},sunDir:{value:sunDir},breeze:sky.breeze,inv:{value:new T.Matrix4()},pos:{value:camera.position},budget:{value:40},size:{value:new T.Vector2(1,1)}};
 // Three dimensional value noise volume; hardware trilinear lookups with a repeatable seed.
 let seed=1009;const bytes=new Uint8Array(64*64*64);
 for(let i=0;i<bytes.length;i++)bytes[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
 let nx=new T.Data3DTexture(bytes,64,64,64);nx.format=T.RedFormat;nx.type=T.UnsignedByteType;nx.wrapS=nx.wrapT=nx.wrapR=T.RepeatWrapping;nx.minFilter=nx.magFilter=T.LinearFilter;nx.needsUpdate=true;
 u.field={value:nx};
 const code=`varying vec2 v;uniform float clock,budget;uniform sampler2D src,zBuffer,breeze,cloud;uniform vec3 sunDir,pos,sunUV;uniform mat4 inv;uniform vec2 size;
 float viewZ(vec2 tc){return .15/(1.-texture2D(zBuffer,tc).r*(1.-.15/1800.));}
 vec3 getRay(){vec4 q=inv*vec4(v*2.-1.,1.,1.);return q.xyz/q.w-pos;}`;
 const cloudMat=mat(u,code+`
 uniform highp sampler3D field;
 // Method references: Nubis cloud authoring (Schneider/Vos, 2017) and
 // Takram three-geospatial packages/clouds/src/shaders/{clouds.glsl,clouds.frag}.
 // Independent local-space approximation: two profiles in metres, one wind field,
 // no dependency on globe coordinates, external map tiles or history buffers.
 float n(vec3 q){return textureLod(field,(q+.5)*.015625,0.).r;}
 // Thinner anvil above a dense lower bank. The dry slot is anchored to the
 // valley in world space. Turning a free camera does not move it.
 float cloudMass(vec3 p,bool detailed){
   float inland=smoothstep(184.,282.,-p.z);
   if(inland<=0.||p.y>195.||p.y<21.)return 0.;
   vec3 wind=p+vec3(clock*.68,-.074*clock,.235*clock);
   vec2 wx=textureLod(breeze,wind.xz*.00156+vec2(.18,.74),0.).rg;
   float lower=1.-smoothstep(95.,111.,p.y);
   vec3 q=wind*vec3(.026,.036,.026);
   float structure=.69*n(q)+.31*n(q*2.32+vec3(13.,7.,41.));
   float baseH=mix(101.,22.,lower)+8.*(wx.y-.51);
   float weather=clamp((wx.r-.315)*1.8+.35*wx.y,.0,1.);
   float topH=mix(146.,66.,lower)+52.*(weather-.5)+61.*(structure-.5);
   float h=(p.y-baseH)/max(20.,topH-baseH);
   float profile=smoothstep(.0,.28,h)*(1.-smoothstep(.62,1.07,h));
   if(profile<.0001)return .0;
   float mass=profile*(.79*structure+.63*weather+.138);
   if(detailed&&budget>25.&&mass<1.10) {
    float erosion=.67*n(q*5.2+17.0)+.33*n(q*13.78+.64);
    mass-=.41*mix(erosion,1.-erosion,smoothstep(.1,.51,h));
   }else mass-=.19;
   // Keep witness features dimly readable through the flight corridor.
   vec2 part=(p.xz-vec2(32.,-251.))/vec2(27.,39.);
   float clear=1.-smoothstep(.30,1.48,length(part)+.47*(structure-.50));
   float valley=smoothstep(209.,297.,-p.z);
   float coverage=mix(inland,valley,lower);
   float veil=mix(1.-.82*clear,1.09,lower);
   return coverage*veil*smoothstep(.035,.81,mass)*(.64+.53*structure);
 }
 // Coarse, geometrically increasing light steps. The coarse medium is also
 // the average of the high-frequency erosion, which suppresses shadow shimmer.
 float towardSun(vec3 p){
   float optical=0.,s=1.6,w=3.6;
   for(int j=0;j<5;j++){
     optical+=cloudMass(p+sunDir*s,false)*w;
     w*=1.69;s+=.76*w;
     if((budget<26.&&j==1)||(budget<48.&&j==2)||(budget<60.&&j==3))break;
   }
   return .077*optical;
 }
 void main(){
  vec3 rr=getRay(),dir=normalize(rr);float lim=min(765.,viewZ(v)*length(rr)/1800.);
  float h=dir.y;h=abs(h)<.0001?.0001:h;
  float t1=(21.-pos.y)/h,t2=(195.-pos.y)/h;
  float nearT=max(0.,min(t1,t2));float farT=min(lim,max(t1,t2));
  if(dir.z<-.0001)nearT=max(nearT,(-184.-pos.z)/dir.z);
  else if(dir.z>.0001)farT=min(farT,(-184.-pos.z)/dir.z);
  float d=max(0.,dot(dir,sunDir)),glow=pow(d,10.);
  vec4 sum=vec4(0.);
  if(farT>nearT){
   float inc=clamp((farT-nearT)/budget,.45,8.);
   float hash=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float t=nearT+inc*(.22+.56*hash);
   for(int i=0;i<96;i++){
    if(t>=farT||sum.a>.995)break;
    vec3 p=pos+t*dir;
    float rho=cloudMass(p,true);
    if(rho>.008){
     float tau=towardSun(p);
     float direct=exp(-tau);
     float forward=1./pow(max(.22,1.375-1.18*d),1.28);
     // Single scattering plus a broad second-order lobe; in-scatter and
     // extinction use the same local mass. Cool ambient, warm solar rim.
     float diffuse=exp(-.29*tau);
     float blue=smoothstep(34.,178.,p.y);
     float skyVisibility=.21+.55*diffuse+.24*blue;
     vec3 col=mix(vec3(.081,.125,.202),vec3(.346,.474,.675),skyVisibility);
     col+=vec3(1.,.818,.594)*(.35+.44*forward)*(.89*direct+.46*diffuse);
     col+=vec3(1.,.744,.425)*glow*.32*(1.-min(rho,1.))*direct;
     col=mix(col,vec3(.545,.659,.81),.63*smoothstep(177.,726.,t));
     float alpha=1.-exp(-rho*inc*.076);
     sum+=vec4(col,1.)*alpha*(1.-sum.a);
    }
    t+=inc;
   }
  }
  gl_FragColor=sum;
 }`);
 const veil=mat(u,code+`
 void main(){
 vec3 base=texture2D(src,v).rgb;
 vec3 rr=getRay();float z=viewZ(v),dist=min(1400.,z*length(rr)/1800.);
 vec3 ray=normalize(rr);float d=max(0.,dot(ray,sunDir));
 vec4 cl=texture2D(cloud,v);
 vec3 col=base*(1.-cl.a)+cl.rgb;
 // Low mist: two nearly horizontal broken layers and a suspended band below the monastery.
 float lum=0.;
 for(int k=0;k<2;k++){
  float ht=k==0?3.:49.,thick=k==0?6.0:10.;
  float dh=ht-pos.y;float t=clamp(dh*ray.y/(.00076+ray.y*ray.y),0.,dist);
  vec2 coord=(pos.xz+ray.xz*t-vec2(clock*.53,0.))*.0038;
  float flecks=texture2D(breeze,coord*.57).r*.8+texture2D(breeze,coord*1.76).g*.26;
  float w=1.-smoothstep(.2,thick*1.98,abs(t*ray.y-dh));
  float fall=1.-smoothstep(.053,.54,abs(ray.y));
  lum+=w*(.027+fall*.19)*smoothstep(11.,128.,dist)*(.18+smoothstep(.33,.79,flecks)*.86);
 }
 vec3 vap=mix(vec3(.31,.51,.55),vec3(1.15,.93,.7),pow(d,3.5));
 col=mix(col,vap,min(.40,lum)*(1.-smoothstep(72.,132.,pos.y))*(1.-cl.a));
 // Veil ground-level silhouettes through a narrow parting below the upper cloud ocean.
 vec3 P=pos+ray*min(dist,200.);
 float gate=smoothstep(150.,267.,-P.z)*(1.-smoothstep(81.,126.,pos.y));
 if(gate>0.){
   vec2 h2=(pos.xy+.93*ray.xy*min(dist,204.)*.96+vec2(-clock*.32,0.))*.0026;
   float rw=texture2D(breeze,h2).r+.27*texture2D(breeze,h2*3.).g;
   float wall=smoothstep(174.,273.,-(pos+ray*min(dist,288.)).z);
   vec3 halo=mix(vec3(.254,.348,.456),vec3(1.04,.968,.878),smoothstep(.29,.82,rw));
   col=mix(col,halo,wall*smoothstep(10.,58.,pos.y)*(1.-smoothstep(76.,114.,pos.y))*(1.-cl.a*.89)*.91);
   col=mix(col,mix(vec3(.14,.281,.432),vec3(.9,.879,.789),rw),.23*gate*(1.-cl.a));
 }
 float sun=pow(d,11.)*.045+pow(d,80.)*.172;
 vec3 rel=ray-sunDir;
 float ang=atan(rel.y,rel.x);
 float beam=texture2D(breeze,vec2(cos(ang),sin(ang))*.27+vec2(.5,.3+clock*.00085)).r;
 // Let each pixel's air column carry the sunlight. No binary screen-space
 // occlusion switches at the silhouette of a passing ridge.
 float openSun=mix(.06,.84,smoothstep(9.,142.,dist))*(1.-.86*cl.a);
 sun*=.48+.52*openSun;
 col+=vec3(1.,.64,.265)*pow(d,38.)*openSun*.18;
 col+=vec3(1.,.82,.53)*pow(max(.0,d),6.)*(.046+.255*beam)*smoothstep(41.,155.,dist)*(.19+.81*openSun);
 float air=1.-exp(-min(200.,dist)*.007);
 col+=vec3(1.,.73,.41)*sun*air*smoothstep(12.,84.,dist);
 gl_FragColor=vec4(col,1.);
 }`);
 const blur=mat({base:{value:null},stepPix:{value:new T.Vector2()},start:{value:0}},`
 varying vec2 v;uniform sampler2D base;uniform vec2 stepPix;uniform float start;
 vec3 sampleD(float w){vec3 col=texture2D(base,v+stepPix*w).rgb;
 if(start>0.){float l=max(max(col.r,col.g),col.b);col*=smoothstep(.89,2.13,l);col=min(col,vec3(4.2));}return col;}
 void main(){vec3 glow=.227027*sampleD(0.)+.316216*(sampleD(-1.384615)+sampleD(1.384615))+.070270*(sampleD(-3.23077)+sampleD(3.23077));
 gl_FragColor=vec4(glow,1.);}`);
 const grade=mat({base:{value:buf.texture},small:{value:gb.texture},wide:{value:gd.texture},px:u.size},`
 varying vec2 v;
 uniform sampler2D base,small,wide;uniform vec2 px;
 vec3 film(vec3 c){return c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);}
 void main(){
  vec3 col=texture2D(base,v).rgb;
  vec3 mean=texture2D(base,v+vec2(px.x,0.)).rgb+texture2D(base,v-vec2(px.x,0.)).rgb+texture2D(base,v+vec2(0.,px.y)).rgb+texture2D(base,v-vec2(0.,px.y)).rgb;
  col+=.19*clamp(col-.25*mean,-.09,.15);
  col+=(.16*texture2D(small,v).rgb+.295*texture2D(wide,v).rgb)*vec3(1.,.915,.788);
  float vign=1.-.51*dot(v-.5,v-.5);
  col=film(max(vec3(0.),col)*.83*vign);
  float L=dot(col,vec3(.222,.690,.088));
  col=mix(vec3(L),col,1.045);
  col+=vec3(.001,.005,.009)*(1.-L);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(linearToOutputTexel(vec4(max(vec3(0.),col),1.)).rgb+(grain-.5)*.009,1.);
 }`);
 let q=1;
 function pass(target,mat){plane.material=mat;r.setRenderTarget(target);r.render(flat,lens)}
 function glow(a,b,x,y,hot){blur.uniforms.base.value=a.texture;blur.uniforms.start.value=hot;blur.uniforms.stepPix.value.set(x/b.width,y/b.height);pass(b,blur)}
 function resize(w,h,quality){
  q=quality;r.setSize(w,h,false);u.size.value.set(1/w,1/h);u.budget.value=[22,36,54,70][q];
  const ms=q>=2&&half?Math.min(4,r.capabilities.maxSamples):0;
  if(frame.samples!==ms){frame.dispose();buf.dispose();frame.samples=buf.samples=ms}
  for(let a of [frame,buf])a.setSize(w,h);
  let s=[.25,.39,.47,.53][q];volume.setSize(Math.ceil(w*s),Math.ceil(h*s));
  for(let a of [ga,gb])a.setSize(Math.ceil(w/4),Math.ceil(h/4));
  for(let a of [gc,gd])a.setSize(Math.ceil(w/12),Math.ceil(h/12));
  s=[.27,.41,.58,.66][q];water.getRenderTarget().setSize(Math.ceil(s*w),Math.ceil(s*h));
 }
 function draw(t){
  let alt=camera.position.y;water.visible=true;sky.update(t,sunDir);wm.uniforms.clock.value=t;
  camera.updateMatrixWorld();window.riderLight?.(camera,sunDir,t);eye.quaternion.identity();eye.position.set(0,0,0);
  S.fog.density=.00436-.00262*T.MathUtils.smoothstep(alt,10,190);
  S.fog.color.set(0xa0babd).lerp(new T.Color(0xb2c5dd),T.MathUtils.smoothstep(alt,30,160));
  u.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  u.sunUV.value.copy(camera.position).addScaledVector(sunDir,800).project(camera);u.clock.value=t;
  r.setRenderTarget(frame);r.render(S,camera);
  pass(volume,cloudMat);pass(buf,veil);
  r.autoClear=false;r.clearDepth();r.render(R,eye);r.autoClear=true;
  glow(buf,ga,.8,0,1);glow(ga,gb,0,.8,0);glow(gb,gc,1.34,0,0);glow(gc,gd,0,1.34,0);
  pass(null,grade);
 }
 return {draw,resize,sun};
}
