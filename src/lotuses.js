/* 千叶峡. Petal sweep, veined parasols, rain spout and the black-awning skiff
 * adapted from ../fp01/src/lotus.py. World X east, Y up, Z towards viewer.
 * Thin tissues use light, shadow and a view-dependent transmission lobe.
 */
window.createLotusValley=function createLotusValley(T,scene,K){
 const {V,C,PI,tau,craft,group}=K,root=group(scene,'千叶峡 · 莲与水'),up=V(0,1,0);
 let seed=12845;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),U=(lo,hi)=>lo+rand()*(hi-lo);
 const {sin,cos,pow,abs,max,min}=Math, sat=x=>max(0,min(1,x)), mix=(x,y,t)=>x+(y-x)*t, point=(c,d,a)=>c.clone().addScaledVector(d,a);
 const sun=V(-.42,.295,-.81).normalize(), materials={}, clock={value:0};
 // Reflective wax, vein noise and the transmission lobe share one leaf tangent frame.
 // Technique: r180/examples/jsm/shaders/SubsurfaceScatteringShader.js L61-66.
 // Estimate thickness from distance to rim and veins, using the existing Lambert/GGX light pass.
 const tissue=`
 varying vec2 lotusCoord; varying vec3 valleyP;
 uniform float pTime;
 float spot(vec2 p){
   vec3 a=fract(p.xyx*vec3(.1031,.0933,.0973));a+=dot(a,a.zyx+33.1);return fract((a.x+a.y)*a.z);
 }
 float veinField(vec2 p){
   vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(spot(i),spot(i+vec2(1.,0.)),f.x),mix(spot(i+vec2(0.,1.)),spot(i+1.),f.x),f.y);
 }
 `;
 function painted(id,frag='',rough,lit=''){
   let m=materials[id];if(m)return m;
   const settings={vertexColors:true,side:T.DoubleSide};
   m=rough?new T.MeshStandardMaterial({...settings,roughness:rough}):new T.MeshBasicMaterial(settings);
   m.name='水图 · '+id; materials[id]=m;
   if(frag){
    m.customProgramCacheKey=()=>'lotus-valley-2-'+id;
    m.onBeforeCompile=s=>{
     s.uniforms.pTime=clock;
     s.vertexShader='varying vec2 lotusCoord; varying vec3 valleyP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lotusCoord=uv;valleyP=(modelMatrix*vec4(position,1.)).xyz;');
     s.fragmentShader=tissue+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec2 q=lotusCoord;\n'+frag+'\n');
     if(lit)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 Llotus=normalize(mat3(viewMatrix)*vec3(-.42,.295,-.81));
      vec3 eyeLotus=normalize(vViewPosition);
      float translucence=pow(max(0.,dot(eyeLotus,-normalize(Llotus+normal*.27))),3.9);
      float sideLight=max(0.,-dot(normal,Llotus));
      float waxF=pow(1.-clamp(dot(eyeLotus,normal),.0,1.),3.);
      `+lit+'\n#include <opaque_fragment>');
    };
   }
   return m;
 }
 const petal=painted('透玉',`
  float tissueX=q.x*(.72+.28*sin(q.y*2.63))+.039*sin(q.y*4.84+q.x*3.)+.012*sin(q.x*16.+q.y*5.);
  float split=veinField(vec2(tissueX*53.,q.y*4.));
  float thin=veinField(vec2(tissueX*225.,q.y*13.));
  float zoomPetal=1.-smoothstep(.005,.024,fwidth(q.x));
  float veins=pow(clamp(split,0.,1.),3.)*.183+zoomPetal*(thin-.45)*.167;
  float blush=veinField(valleyP.xz*.69+valleyP.y*.137);
  float thickness=.18+.68*smoothstep(.03,.68,q.y)+.21*abs(q.x);
  float edgeBloom=smoothstep(.967,.998,abs(q.x))+.67*smoothstep(.986,.999,q.y);
  diffuseColor.rgb*=vec3(.957,1.066,1.155)*(.985+.156*(blush-.5)-veins);
  `,.54,`
  float tr=thickness*(.055+.48*sideLight+.78*translucence)*(1.-.72*veins);
  float veinGlow=smoothstep(.17,.59,q.y)*(1.-smoothstep(.66,1.,q.y))*(1.-smoothstep(.29,.86,abs(q.x)));
  outgoingLight*=.82+.16*blush;
  outgoingLight+=diffuseColor.rgb*tr*vec3(1.07,.93,.94);
  outgoingLight+=vec3(1.15,.744,.59)*(.059+.44*translucence+.19*sideLight)*thickness*veinGlow*(1.-veins);
  outgoingLight+=vec3(.93,.497,.319)*(.094*waxF+.16*edgeBloom)*(.13+sideLight+translucence);
  `);
 const leafMat=painted('青玉伞',`
  float radiusLeaf=length(q),ang=atan(q.y,q.x+.00001);
  float fan=sin(7.*ang+.152*radiusLeaf*sin(6.*radiusLeaf+ang*4.));
  float rib=1.-smoothstep(.0,.064+fwidth(fan)*.56,abs(fan));
  float marbled=veinField(q*8.)*.54+veinField(q*26.)*.27+veinField(q*98.)*.19;
  float little=veinField(vec2(105.*radiusLeaf-abs(fan)*5.45+marbled*3.,31.*ang));
  float leafTip=smoothstep(.66,1.,radiusLeaf);
  diffuseColor.rgb*=vec3(.72,.863,.884)*(.54+.86*marbled+.235*little);
  diffuseColor.rgb+=vec3(.048,.084,.025)*rib*(1.-smoothstep(.11,.85,fwidth(fan)));
  `,.46,`
  outgoingLight+=vec3(.214,.274,.036)*(.088+.91*marbled)*(.064+.36*sideLight+.43*translucence)*(.32+.75*leafTip)*(1.-rib*.61);
  outgoingLight+=vec3(.79,.531,.078)*smoothstep(.977,1.,radiusLeaf)*(.045+.12*translucence);
  `);
 const reed=painted('玄绿梗',`
   vec2 stalkUV=vec2(q.x*3.96,q.y*9.13);
   float knot=veinField(stalkUV);
   float fibre=veinField(stalkUV*vec2(4.5,1.64));
   float pore=veinField(stalkUV*vec2(7.14,23.));
   diffuseColor.rgb*=vec3(.75,.82,.99)*(.24+.86*knot+.49*fibre+.27*pore);
   diffuseColor.rgb+=vec3(.122,.109,.043)*smoothstep(.75,.89,pore)*smoothstep(.46,.71,knot);
   diffuseColor.rgb*=.66+.34*smoothstep(.05,.25,q.y);
 `,.47,`
   outgoingLight+=vec3(.38,.467,.245)*(.29+.75*knot)*(.18+translucence)*waxF*.56;
 `);
 const glints=painted('水银',`
   vec3 nDrop=normalize(vDrop); vec3 eyeDrop=normalize(cameraPosition-valleyP);
   float glint=pow(max(.0,dot(reflect(normalize(vec3(.42,-.295,.81)),nDrop),eyeDrop)),45.);
   float reflectance=pow(max(.0,1.-abs(dot(nDrop,eyeDrop))),3.);
   diffuseColor.rgb=mix(diffuseColor.rgb*.48,vec3(.69,.89,.91),reflectance)+glint*vec3(5.3,4.2,3.4);
   diffuseColor.a=.32+.55*reflectance+.66*glint;
 `);
 glints.transparent=true;glints.depthWrite=false;glints.forceSinglePass=true;
 const compileDew=glints.onBeforeCompile;
 glints.onBeforeCompile=s=>{compileDew(s);s.vertexShader='attribute vec3 dropN; varying vec3 vDrop;\n'+s.vertexShader.replace('lotusCoord=uv;','lotusCoord=uv;vDrop=dropN;');s.fragmentShader='varying vec3 vDrop;\n'+s.fragmentShader;};
 const foam=painted('薄沫','diffuseColor.rgb*=.63+.27*sin(q.y*21.+q.x+2.7*pTime);diffuseColor.a*=.29+.67*veinField(valleyP.xz*3.+.49*pTime);');
 foam.transparent=true;foam.opacity=.7;foam.depthWrite=false;
 const river=painted('叶泉',`
  float fall=q.y*28.5-pTime*14.6;
  float strand=veinField(vec2(q.x*.74+sin(q.y*9.5),fall));
  float thread=veinField(vec2(q.x*2.7+2.*strand,fall*2.39));
  float glint=smoothstep(.42,.93,thread*.48+strand*.52);
  diffuseColor.rgb*=.44+glint*2.18;
  diffuseColor.a*=mix(.093,.014,q.y)+glint*.83;
 `);
 river.transparent=true;river.opacity=.8;river.depthWrite=false;river.forceSinglePass=true;
 const soft=painted('青莲'), solid=painted('蕊');
 function Batch(name,mat){
   const p=[],col=[],tex=[],ix=[],dropN=[];
   function pt(v,c,u=0,w=0,dir=null){
     if(mat===glints)dropN.push(dir.x,dir.y,dir.z);
     const i=p.length/3;p.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b);tex.push(u,w);return i;
   }
   function join(a,b,loop=false){
     for(let j=loop?0:1;j<a.length;j++){
       const k=(j||a.length)-1;ix.push(a[k],a[j],b[j],a[k],b[j],b[k]);
     }
   }
   function finish(parent=root){
     if(!p.length)return;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));
     g.setAttribute('color',new T.Float32BufferAttribute(col,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(ix);g.computeBoundingSphere();
     if(mat.isMeshStandardMaterial)g.computeVertexNormals();
     if(mat===glints)g.setAttribute('dropN',new T.Float32BufferAttribute(dropN,3));
     const o=new T.Mesh(g,mat);o.name=name;
     if(mat.isMeshStandardMaterial){o.castShadow=name!=='青萍';o.receiveShadow=true;}
     parent.add(o);return o;
   }
   return {pt,join,finish,tri:(a,b,c)=>ix.push(a,b,c)};
 }
 const dew=Batch('莲叶 · 露珠',glints),ribs=Batch('金丝叶脉',soft),strands=Batch('叶沿 · 流觞',river);
 const pops=Batch('细雨涟漪',foam);
 const ball=new T.IcosahedronGeometry(1,0).attributes.position,pearl=new T.IcosahedronGeometry(1,1).attributes.position;
 function gem(b,c,r,col,stretch=1,lit=true){
   const phase=U(0,20),model=b===dew&&r>.065?pearl:ball;
   const a=V(),h=V(-.41,.738,.52).normalize();
   for(let j=0;j<model.count;j+=3){
     let tri=[];
     for(let i=0;i<3;i++){
       a.fromBufferAttribute(model,j+i);
       const bright=b===dew?.18+.82*max(0,-a.y)+.11*abs(a.z):.36+2.9*pow(max(0,h.dot(a)),5)+.36*abs(a.y);
       tri.push(b.pt(V(c.x+r*a.x,c.y+r*stretch*a.y,c.z+r*a.z),col.clone().multiplyScalar(lit?bright:1),phase,a.y*.011,a));
     }
     b.tri(...tri);
   }
 }
 function tube(b,path,n,radius,pigment){
   let E=null,old;
   for(let i=0;i<path.length;i++){
     const t=i/(path.length-1),v=path[i],d=path[min(path.length-1,i+1)].clone().sub(path[max(i-1,0)]).normalize();
     if(!E)E=(abs(d.y)>.9?V(1,0,0):up.clone()).cross(d).normalize();
     const F=d.clone().cross(E).normalize();E=F.clone().cross(d).normalize();
     const r=typeof radius==='function'?radius(t):radius, row=[];
     for(let j=0;j<=n;j++){
       const a=tau*j/n,w=E.clone().multiplyScalar(cos(a)).addScaledVector(F,sin(a)),q=point(v,w,r);
       row.push(b.pt(q,typeof pigment==='function'?pigment(t,a,w):pigment,a,t));
     }
     if(old)b.join(old,row);old=row;
   }
 }
 const stems=Batch('千叶峡 · 莲茎',reed);
 function stalk(c,r,dx,dz,detail){
   const path=[],N=detail?16:6;
   for(let j=0;j<=N;j++){
     const t=j/N;
     path.push(V(c.x+dx*(1-t)+r*.63*sin(PI*t),mix(-.88,c.y,t),c.z+dz*(1-t)+r*.8*sin(tau*t)));
   }
   tube(stems,path,detail?18:8,t=>r*(1+.13*cos(PI*t)+.29*t**8),(t,a,w)=>{
     const l=.86+.145*max(0,w.dot(sun))+.18*pow(1-abs(w.z),3)+.084*cos(5*a)+.038*sin(16*a+t*64);
     return C(0x163f37).lerp(C(0x6f933e),t*.74).multiplyScalar(l);
   });
   if(detail)for(let i=0;i<27;i++){
     const k=U(.11,.95),j=Math.floor(k*N),a=U(.21,3);
     const v=path[j].clone().lerp(path[j+1],k*N-j),R=r*(1+.13*cos(PI*k)+.29*k**8);
     v.x+=cos(a)*R;v.z+=sin(a)*R;
     gem(dew,v,r*U(.02,.086),C(0xb4e5d5),1.3);
   }
 }
 const disk=Batch('千叶峡 · 玉伞',leafMat), distant=Batch('远汀',soft),floaters=Batch('青萍',leafMat);
 function parasol(c,r,tx,tz,level){
   const N=V(tx,1,tz).normalize(),X=V(1,-tx,0).normalize(),Y=X.clone().cross(N),phase=U(0,tau);
   const whole=level>1,m=[14,24,56,112][level],steps=[2,4,7,13][level],b=level===0?floaters:(level===1?distant:disk);
   function sheet(a,t){
     const D=X.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a));
     const outline=1+.052*sin(5*a+phase)+.028*sin(11*a+.6*phase)+.011*cos(29*a+phase);
     const h=.13*t**1.7+.084*sin(3*a+phase)*t**1.9+.062*cos(7*a)*t**3+.032*sin(13*a)*t**4+.013*sin(33*a)*t**3;
     return point(c,D,outline*r*t).addScaledVector(N,r*h*(level>0?1:.29));
   }
   let old;
   const green=rand(),hue=C(0x12423c).lerp(C(0x225954),green);
   for(let j=0;j<=steps;j++){
    const t=max(.0005,j/steps),row=[];
    for(let k=0;k<=m;k++){
     const a=k*tau/m;
     const l=.459+.18*sin(a*5+phase)+.16*cos(13*a+phase)+.14*sin(9*a+7*t)+.21*sin(2*a+.73);
     const tone=level===0?C(0x1f5655).lerp(C(0x89a64f),sat(.24+l*.28)):hue.clone().lerp(C(0x90ad47),sat((l-.1)*.5));
     const trans=(whole?.61:.56)+.236*t+.13*cos(a*3+phase)+min(1,t**5)*(.22+.11*cos(7*a));
     row.push(b.pt(sheet(a,t),tone.multiplyScalar(level===0?.75+.32*l:trans),t*cos(a),t*sin(a)));
    }
    if(old)b.join(old,row);old=row;
   }
   if(level===3){
     for(let j=0;j<14;j++){
       const a=j*tau/14,path=[];
       for(let i=0;i<=10;i++){const t=.016+.096*i;path.push(sheet(a,t).addScaledVector(N,-r*.006*(1-t)))}
       tube(ribs,path,4,t=>r*(.009-.008*t),C(0x536334));
       for(let i=2;i<=6;i+=2)for(const s of [-1,1]){
         const t=.016+.096*i;
         tube(ribs,[path[i],sheet(a+.068*s,t+.082),sheet(a+.153*s,t+.163)],3,t=>r*(.0026-.0023*t),C(0x72853e));
       }
     }
     for(let j=0;j<25;j++){
       const a=U(0,tau),q=sheet(a,j<15?1:U(.4,.96)),dr=U(.022,.103);
       q.y+=j<15?-dr*.52:dr*.51;gem(dew,q,dr,C(0xbbebda),j<15?1.35:.79);
     }
   }
   return sheet;
 }
 const pet=Batch('倾光 · 巨莲',petal),chalice=Batch('莲心',solid);
 function bloom(c,scale,main,tilt){
   const N=V(tilt,1,.29).normalize(),X=V(1,-tilt,0).normalize(),Y=X.clone().cross(N);
   stalk(c,scale*.89,tilt<0?1.88:-1.88,1.2,main);
   const seq=main?[[6,6.4,.4,2.66],[10,12.76,3.63,4.35],[10,11.38,7.54,4.37],[8,8.62,10.89,3.94],[7,5.39,12.5,3.17],[6,3.08,11.5,2.01]]:
    [[7,11.6,4.1,5.1],[6,9.13,8.34,4.55],[5,4.68,11.9,3.6]];
   for(let band=0;band<seq.length;band++){
    const [n,span,height,w]=seq[band],green=band===0&&main;
    for(let i=0;i<n;i++){
      const a=i*tau/n+.534*band+U(-.12,.12),D=X.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a)),S=N.clone().cross(D);
      const L=span*U(.94,1.03),H=height*U(.93,1.082),W=w*U(.86,1.12),twist=U(-.91,.91),pulse=U(0,tau);
      const shade=.638+.356*rand(),back=sat(.47-.5*D.dot(sun));
      function blade(t,q){
       const edge=1+.055*sin(7*t+pulse)*q+.032*sin(17*t-pulse)*q*t;
       const broad=W*(.006+.994*pow(max(0,sin(PI*t**1.046)),.752))*edge;
       const rise=H*(.185*t+.815*t*t)-t**6*(.57+.78*sin(pulse)*sin(pulse))+.36*t;
       const waist=.493*broad*q*q,bend=(band<2?.68:1.60)*sin(PI*t);
       const w=sin(q*21+pulse+t)*broad*.008+q*t*.51*twist+.16*sin(6*q+pulse)*t*t+.226*sin(7*t+pulse)*sin(t*PI);
       const p=point(c,D,scale*(.4+L*t+bend-waist*t*.69));
       return p.addScaledVector(S,scale*(q*broad+twist*t*t)).addScaledVector(N,scale*(rise+waist*(1-.108*band)+w));
      }
      let prev;
      const v=main?22:7,h=main?14:6;
      for(let j=0;j<=v;j++){
       let row=[];const t=j/v;
       for(let k=0;k<=h;k++){
        const q=2*k/h-1,d=sat(t*.875+.093*q*q+.13*t**6),lum=.46+.53*t+.36*(1-q*q)*sin(PI*t)+.17*abs(q);
        let col;
        if(green)col=C(0x34593e).lerp(C(0xaca057),d).multiplyScalar(.75);
        else{
         col=C(0xb97d61).lerp(C(0xffe5d5),sat(t*2.72));
         col.lerp(C(0xf9c3cd),sat((d-.36)*1.63)).lerp(C(0xd2586d),sat((d-.79)*4.65));
         const blush=.55+.406*back+.145*sin(2*a+pulse)+.18*abs(q);
         col.multiplyScalar(max(.285,blush)*lum*shade*(.63+.37*t+.083*sin(q*7+pulse+t*2.7)));
         const f=sat(1.12-abs(t-.61)*2.85-abs(q)*.57)*back*(.067+.09*back);
         col.add(C(0xffc1a1).multiplyScalar(f));
        }
        row.push((green?chalice:pet).pt(blade(t,q),col,q,t));
       }
       if(prev)(green?chalice:pet).join(prev,row);prev=row;
      }
      if(main&&band>0&&band<5&&(D.x<0||D.z>.26))for(let j=0;j<7;j++){
        const v=blade(U(.38,.979),U(-.93,.94));gem(dew,v,U(.022,.098),C(0xffe8da),.9);
      }
    }
   }
   if(main){
    tube(chalice,[c,point(c,N,3.3),point(c,N,4.3)],24,t=>.53+1.05*t,C(0xb46113));
    for(let i=0;i<35;i++){
     const a=i*tau/35,D=X.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a));
     const tip=point(c,N,U(4.1,6.3)).addScaledVector(D,U(1.65,2.23));
     tube(chalice,[point(c,N,.41),point(c,N,3).addScaledVector(D,1.61),tip],4,t=>.06-.046*t,C(0xdb851e));
     gem(chalice,tip,.094,C(0xffb738),1.58);
    }
   }
 }
 bloom(V(17.96,8.08,2.7),1,true,-.278);
 for(const e of [[-26,10,-28,.48],[31,11,-48,.68],[-20,6,-77,.43],[43,26,-97,.94],[-34,10,46,.77],[-40,16,-126,.88],[36,8,31,.58]]){
  bloom(V(...e),e[3],false,Math.sign(e[0])*(-.14));
 }
 let spout;
 const plants=[
 [-13.58,13.71,11.94,7.82,.235,.17,.82],[-16.1,18.2,-1,15.23,.27,.26,1.13],
 [11.14,17.6,16.6,6.84,-.21,.07,.66],[15.95,5.6,9.75,5.22,-.38,.27,.48],
 [-12,4.2,-9,4.35,.38,.17,.32],[12.9,23,-15.5,10.37,-.26,.08,.91],
 [-21.6,24,-20,11.46,.13,.02,.76],[20,7.11,-15,5.5,-.39,.26,.41],
 [-21.2,17.41,-36,8.87,.19,.22,.88],[16.2,26,-33,9.44,.23,.02,.81],
 [14,15,-54,7.8,.25,.277,.85],[-23,27,-57,9.62,.38,.02,.92],
 [-26,31,-71,12,.04,.27,1.03],[15.2,33,-76,11,-.19,.23,.98],
 [-21.4,39,-96,12.15,.23,.19,.92],[28.6,26,-89,10.26,-.07,.23,.89],
 [-17.72,20,32,12,.05,.27,.73],[18.9,22.55,39,11.4,-.15,.23,.96]
 ];
 for(let i=0;i<plants.length;i++){
   const [x,y,z,r,tx,tz,s]=plants[i],p=V(x,y,z);
   stalk(p,s,Math.sign(x)*U(.6,2),U(-1.31,1.6),i<6);
   const sheet=parasol(p,r,tx,tz,i<5?3:2);
   if(i===0)spout=sheet(.921,1);
 }
 for(let i=0;i<78;i++){
  const x=(i%2===0?-1:1)*U(30,64),z=U(-145,55),r=U(5,13.6),height=U(3.2,31.5);
  const p=V(x,height,z);stalk(p,r*.072,U(-3,3),U(-2,2),false);
  parasol(p,r,U(-.38,.38),U(-.38,.38),1);
 }
 for(let j=0;j<187;j++){
   const z=U(-110,41),x=(j%2?1:-1)*U(7.6,28),r=U(.23,1.39);
   parasol(V(x,U(.038,.146),z),r,U(-.028,.028),U(-.024,.024),0);
   if(j%7===0){
    const p=V(x+r*.47,.34,z+r*.15);
    for(let j=0;j<8;j++){
      const a=j*tau/8,dir=V(cos(a),0,sin(a)),s=V(-sin(a),0,cos(a));
      const tip=point(p,dir,.355).addScaledVector(up,.21);
      const w=point(p,dir,.223).addScaledVector(up,.032);
      const row=[point(w,s,-.127),p,point(w,s,.127)];
      const fn=v=>solidPt(v);
      function solidPt(v){return chalice.pt(v,C(0xf8adbb).multiplyScalar(U(.87,1.45)))}
      const [a1,b1,c1]=row.map(fn),d1=fn(tip);chalice.tri(a1,b1,d1);chalice.tri(b1,c1,d1);
    }
   }
 }
 stems.finish();disk.finish();floaters.finish();distant.finish();pet.finish();chalice.finish();dew.finish();ribs.finish();
 // Glassy water pulled off the leaf lip. Thin, separate filaments catch light in sequence.
 const pool=V(spout.x+.69,.072,spout.z+.3);
 for(let j=0;j<4;j++){
  const path=[];for(let i=0;i<47;i++){
   const t=i/46;path.push(V(spout.x+.69*t+(.215*sin(j*2.3+17*t)+.037*sin(j*3.4+41*t))*t,spout.y*(1-t*t),spout.z+(.045*j-.04)*(1+t)+.181*t+.097*cos(1.7*j+t*19)*t));
  }
  tube(strands,path,5,t=>(.123+.035*sin(t*31+j*2)+.021*cos(t*67+1.85*j))*(1-.90*t)/(1+j*.67),C(j%2?0xa6d5d2:0xf6ffff));
 }
 strands.finish();
 function wake(c,r,h,s,tint){
  const path=[];for(let i=0;i<40;i++){const a=i/39*tau;path.push(V(c.x+r*cos(a),h,c.z+s*r*sin(a)))}
  tube(pops,path,3,t=>.006+.011*sin(t*PI),C(tint));
 }
 for(let j=0;j<6;j++)wake(pool,.24+j*.33,.049+.004*j,1+.13*sin(j),0x9bcece);
 function foamCloud(){
   const pos=[],colors=[],dirs=[],s=[];
   for(let i=0;i<744;i++){
    let splash=i>468;
    const a=U(0,tau),d=U(.04,splash?.84:.56);
    const x=d*cos(a),z=d*sin(a),t=rand();
    pos.push(x,t,z);colors.push(U(.46,1.3),U(.77,1.55),U(.88,1.55));dirs.push(splash?1:0,U(.7,1.2),d);
    s.push(U(.016,.096));
   }
   const g=new T.BufferGeometry();
   for(let [name,data,n] of [['position',pos,3],['color',colors,3],['drift',dirs,3],['diameter',s,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
   const m=new T.ShaderMaterial({
    uniforms:{moment:clock,from:{value:spout},into:{value:pool}},
    vertexColors:true,transparent:true,depthWrite:false,
    vertexShader:`uniform float moment;uniform vec3 from,into;attribute vec3 drift;attribute float diameter;
    varying vec3 pigment;varying float fade;
    void main(){
     float t=fract(position.y+moment*drift.y*(drift.x>.5?1.72:.58));
     vec3 p=mix(from,into,vec3(t,t*t,t))+vec3(position.x,0.,position.z)*(.13+1.19*t*t);
     if (drift.x>.5)p=into+vec3(position.x*t*1.4,3.*t*(1.-t)*drift.y*(1.31-drift.z),position.z*t*1.4);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;gl_PointSize=clamp(diameter*773./max(1.,-v.z),1.,13.);
     fade=smoothstep(0.,.18,t)*(1.-smoothstep(.85,1.,t))*smoothstep(-170.,-63.,v.z);pigment=color;}`,
    fragmentShader:`varying vec3 pigment;varying float fade;
    void main(){float r=length(gl_PointCoord-.5);float shine=pow(max(0.,1.-length(gl_PointCoord-vec2(.401,.282))*4.9),2.);gl_FragColor=vec4(pigment*(.65+shine*3.8),.84*fade*(1.-smoothstep(.13,.5,r)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
   });
   const o=new T.Points(g,m);o.name='雨珠 · 腾沫';o.frustumCulled=false;root.add(o);
 }
 foamCloud();
 const timber=painted('舟木',`
   float fibre=veinField(valleyP.zx*vec2(11.,4.)+valleyP.y*36.);
   float contact=smoothstep(.019,.51,valleyP.y);
   diffuseColor.rgb*=vec3(.93,.93,.78)*(.26+.71*contact)*(.7+.35*fibre);
 `,.68);
 const wood=Batch('轻舟 · 烟篷',timber),core=group(root,'千叶 · 乌篷船',-8.1,.091,6.05);
 core.rotation.y=2.66;
 const boat=(u,v,w)=>V(v*.83,w*.82,u*.84),wheat=C(0xa16237),hull=C(0x543026),dark=C(0x211c1c);
 let old;
 for(let i=0;i<=22;i++){
  const t=i/11-1,w=.84*(1-.92*t**4),h=.45*t**4;
  const row=[[-1,.41],[-.79,.08],[-.54,-.29],[.54,-.29],[.79,.08],[1,.41],[-1,.41]].map(([v,y],j)=>wood.pt(boat(t*3.24,v*w,h+y),j<2||j>4?hull:dark));
  if(old)wood.join(old,row);old=row;
 }
 for(let k of [-1,1]){
  const rim=[];for(let i=0;i<=23;i++){
   const t=2*i/23-1;rim.push(boat(3.24*t,k*.84*(1-.92*t**4),.44+.45*t**4));
  }
  tube(wood,rim,6,.047,wheat);
 }
 old=null;
 for(let j=0;j<16;j++){
   const a=-1.8+j*.192,arch=[];
   for(let i=0;i<=16;i++){const t=i*PI/16;arch.push(boat(a,.871*cos(t),.433+1.25*sin(t)))}
   const row=arch.map((v,k)=>wood.pt(v,dark.clone().lerp(C(0x86735a),.37*pow(sin(PI*k/16),2))));
   if(old)wood.join(old,row);old=row;
   if(j%3===0)tube(wood,arch,5,.033,wheat);
 }
 const lamp=boat(2.1,.16,1.4);
 tube(wood,[boat(2.1,-.25,.15),boat(2.1,-.25,2.01),boat(2.1,.37,1.96)],7,.037,hull);
 tube(wood,[lamp,boat(2.1,.16,1.98)],5,.014,hull);
 gem(wood,lamp,.191,C(0xff8526).multiplyScalar(13),1.48,false);
 for(const k of [-1,1])tube(wood,[point(lamp,up,k*.208),point(lamp,up,k*.264)],7,.114,wheat);
 for(let j=0;j<3;j++)for(let k of [-1,1]){
  const path=[];for(let i=0;i<=20;i++){let t=i/20;path.push(boat(-1.9-6.4*t,k*(.76+t*(.88+j*.64)+.094*sin(j+t*17)),-.065))}
  const wp=path.map(x=>x.applyMatrix4(new T.Matrix4().makeRotationY(core.rotation.y)).add(core.position));
  tube(pops,wp,3,t=>.023*(.16+.82*sin(PI*t)),C(0x9bbfb5));
 }
 wood.finish(core);pops.finish();
 root.userData={spout:spout.toArray(),clip:'千叶峡'};
 return {root,update(t){clock.value=t;core.position.y=.091+.025*sin(t*1.91);core.rotation.z=.024*sin(t*1.15);core.rotation.x=.015*cos(t*.66)}};
};
