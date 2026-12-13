// Karst towers in metre coordinates. A shared geometry per distance band, single draw per band.
window.peaks=function(T,S,K){
 const {V,C,tau}=K;let seed=317;const r=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const {sin,cos,pow,exp,abs,max,min}=Math,cl=x=>max(0,min(1,x)), P=[],I=[],A=[],rocks=[],groves=[];
 const stone=C(0x495358),green=C(0x385845),foot=C(0x394850),high=C(0x767263),pale=C(0x887c65),hue=C(0);
 const peak=(x,z,w,h,d=1,tier=1)=>{
  if(tier<2) rocks.push({x,z,w,h,d});
  const M=[56,36,19][tier],N=[35,27,15][tier];
  const b=P.length/3,p=r()*57,k=r()*13,v=r()*3, tx=(r()-.5)*w*.6,tz=(r()-.5)*w*.61;
  const top=(.09+r()*.26);
  for(let j=0;j<=N;j++){
   const t=j/N, rad=(1.09-.42*pow(t,.37)-(.67-top)*t**2.7)*Math.sqrt(1-t**19),layer=.035*sin(18*t+p)+.036*cos(43*t+k)+.017*cos(75*t);
   for(let i=0;i<M;i++){
    let a=tau*(i+(j%2)*.15)/M,theta=a+.056*sin(6*t+k)+.08*sin(4*a+v);
    let cleft=sin(8*a+.52*sin(21*a)+k+1.2*t),spur=cos(a*5+p-.4*t),shale=sin(12*a+p+v+t*.9);
    let rag=1+.25*spur+.13*cleft+.17*sin(3*a+p)+.06*shale+.085*sin(a*19+p+t*2)+.04*(r()-.5);
    let radius=max(0,(rad*rag+layer*(.42+.58*cleft)))*(j===N?0:1);
    const pt=[x+w*radius*cos(theta)+tx*t,-6+(h+6)*t+(j<N?.012*h*sin(a*3.0+k+4*t)+h*.007*(r()-.5):0),z+w*radius*d*sin(theta)+tz*t];
    P.push(...pt);
    let turf=cl(.18+.33*spur+.37*cos(6*a+p-t*5)+.13*(r()-.5)+.21*sin(14*t+v)+1.2*t**6);
    hue.copy(foot).lerp(stone,cl(t*6)).lerp(high,cl(.12+.26*spur+.27*shale+.39*t)).lerp(pale,.22*cl(cleft)).lerp(green,turf);
    hue.multiplyScalar((.8+.2*cleft+.09*shale+.058*sin(55*t+a*2)+.28*r())*(.73+.4*t));
    A.push(hue.r,hue.g,hue.b);
    if (tier<2&&t>.21&&r()<turf*.19&&pt[1]<117)groves.push([pt,1.1+r()*1.98,turf]);
    if (j<N){let l=b+j*M+i,u=l+M,g=b+j*M+(i+1)%M;I.push(l,u,g,g,u,g+M)}
   }
  }
 };
 for(const sign of [-1,1]){
  for(let i=0;i<8;i++){
   const z=65-36*i;peak(sign*(57+r()*39),z,20+r()*19,26+r()*47,.9,i===3||i===4?0:1);
  }
  for(let i=0;i<14;i++){
   peak(sign*(124+48*r()),90-i*41,25+24*r(),45+87*r(),1.4,1)
  }
  for(let i=0;i<18;i++){
   peak(sign*(215+85*r()),150-i*53,36+r()*44,67+142*r(),1.26,2)
  }
 }
 for(const a of [[-24,-188,21,59,1.18,0],[-36,-164,18,60,1,0],[-41,-207,17,87,1.4,0],[-53,-227,23,90,1,0],[44,-124,18,72,.98,0],[54,-159,14,64,1.3,1],[75,-222,32,109,1,0],[-39,-100,15,53,.9,0],[-25,-120,14,40,.92,1],[50,18,19,29,1,1],[-40,-32,14,43,1.6,1]])peak(...a);
 for(let i=0;i<8;i++)peak((i-3.5)*24,124+r()*29,26,36+50*r(),1,1);
 for(let i=0;i<20;i++)peak((i-10)*18,-270-150*r(),25,32+64*r(),1,2);
 for(let i=0;i<105;i++){const a=tau*i/105,d=460+r()*146;peak(d*cos(a),d*sin(a)-226,57+r()*28,81+pow(r(),2)*210,1.2,2)}
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("color",new T.Float32BufferAttribute(A,3));g.setIndex(I);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 m.onBeforeCompile=x=>{
 x.vertexShader='varying vec3 ridge;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridge=position;');
 x.fragmentShader=`varying vec3 ridge;
 float grain(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float n=dot(i,vec3(1.,57.,113.));vec4 of=vec4(0,57,113,170);
  vec4 a=mix(fract(sin(of+n)*4375.15),fract(sin(of+n+1.)*4375.15),f.x);
  return mix(mix(a.x,a.y,f.y),mix(a.z,a.w,f.y),f.z);
 }
 `+x.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float crag=grain(ridge*vec3(.41,.054,.46))+.38*grain(ridge*vec3(1.52,.34,1.65));
  float moss=grain(ridge*.26)+.41*grain(ridge*.872);
  diffuseColor.rgb*=.45+.58*crag+grain(ridge*3.)*.38;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.046,.12,.053)*(.36+crag),smoothstep(.79,1.21,moss)*.79);
  `);
 };
 const cliffs=new T.Mesh(g,m);cliffs.name="近远群峰";S.add(cliffs);cliffs.receiveShadow=true;cliffs.castShadow=true;
 const shrub=new T.IcosahedronGeometry(1,1),brush=new T.InstancedMesh(shrub,new T.MeshLambertMaterial({flatShading:true}),groves.length);
 const M=new T.Matrix4();
 for(let i=0;i<groves.length;i++){
  let [[x,y,z],a,f]=groves[i];M.makeScale(a*.63,a*(.17+.25*r()),a*.6);M.setPosition(x,y,z);
  brush.setMatrixAt(i,M);brush.setColorAt(i,C(0x284833).lerp(C(0x658047),r()*.61).multiplyScalar(.45+.57*r()))
 }
 brush.receiveShadow=true;S.add(brush);
 return rocks;
}
