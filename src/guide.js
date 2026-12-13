window.escorts=function(T,s,K,rail){
 const {V,C,craft,at,tau,PI}=K;
 const spriteData=(array,attributes)=>{
   let g=new T.BufferGeometry();for(let i=0;i<attributes.length;i++){
    const [key,size,start]=attributes[i];g.setAttribute(key,new T.Float32BufferAttribute(array.flatMap(a=>a.slice(start,start+size)),size))
   }return g
 };
 const U={t:{value:0},dusk:{value:0},height:{value:600}};
 const gl=(g,vs,fs)=>{
    const obj=new T.Points(g,new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));obj.frustumCulled=false;obj.renderOrder=17;s.add(obj);return obj;
 };
 let seed=1903;const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const dust=Array.from({length:3600},()=>[(rand()-.5)*150,rand()*112,-235+rand()*270,rand()*13,rand(),rand()]);
 const fireflies=gl(spriteData(dust,[['position',3,0],['trait',3,3]]),
 `uniform float t,height;attribute vec3 trait;varying float alpha;void main(){
 float v=t*.32+trait.x;
 vec3 w=position+vec3(2.8*sin(v*.48),1.76*cos(v*.74),1.8*sin(v*.6));
 vec4 p=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(height*(.028+.124*trait.y)/-p.z,1.,8.);
 alpha=smoothstep(1.,6.,-p.z)*(.1+.9*pow(.5+.5*cos(t*1.6+trait.x),2.))*trait.z;}`,
 `uniform float dusk;varying float alpha;void main(){float a=clamp(1.-2.*length(gl_PointCoord-.5),0.,1.);gl_FragColor=vec4(vec3(1.,.68,.215),alpha*a*a*(1.4+3.5*dusk));}`);
 const birds=[];
 let b=craft('鹤 · 身'),light=0xfff1cd,black=0x282839;
 b.sphere('silk',light,0,0,0,.128,.104,.41);
 b.sphere('silk',black,0,0,.278,.093,.08,.188);
 b.pipe('silk',black,[[0,0,-.26],[0,.085,-.38],[0,.088,-.59],[0,.166,-.79]],.037,12);
 b.sphere('silk',light,0,.16,-.81,.057,.052,.098);
 b.sphere('wood',0xbd3721,0,.199,-.81,.041,.027,.045);
 b.rod('metal',0xb57734,[0,.15,-.85],[0,.135,-1.04],.032,6,.002);
 for(const a of [-1,1])b.rod('silk',black,[a*.039,0,.3],[a*.056,-.046,.96],.013,6,.009);
 const trunk=b.done(),wing=craft('鹤 · 羽');
 for(let i=0;i<15;i++){
  let a=i/14;wing.sphere('silk',a>.73?black:light,.08+a*.94,.12*Math.sin(a*PI*1.32),-.064+.16*a,.113,.017,.24+.063*a,[.16-a*.31,-.2-a*.35,.27*Math.cos(a*4)])
 }
 const feather=wing.done();
 for(let i=0;i<2;i++){
   let ob=trunk.clone();s.add(ob);
   const arms=[-1,1].map(a=>{let w=feather.clone();w.scale.x=a;ob.add(w);return w});
   ob.scale.setScalar(1.12+.27*rand());birds.push({ob,arms})
 }
 const up=V(0,1,0);
 function point(u,i){
   let a=rail(u);let z=a.p.clone();
   let end=T.MathUtils.smoothstep(u,42,47);
   if(u>=48)z.addScaledVector(V(-.45,-.16,.84),(u-48)*14);
   let f=V(-Math.sin(a.yaw),0,-Math.cos(a.yaw));
   z.addScaledVector(f.clone().cross(up),(i-.43)*3.47+Math.sin(u*.98+i*.6)*2.51);
   z.addScaledVector(f,Math.max(4,14-u*1.2)+i*1.5+14*end);
   z.y+=2.1+i*.58+.7*Math.sin(u*1.6+i*.8)+end*2.07;
   return z;
 }
 return (t,h,guide)=>{
  U.t.value=t;U.height.value=h;
  let beat=t*.23;
  for(let i=0;i<birds.length;i++){
   let u=guide===null?(t*.64%50)+1.74:guide+1.29;
   let x=u+[.51,.05,0][i];
   let {ob,arms}=birds[i];ob.position.copy(point(x,i));
   let v=point(x+.05,i).sub(ob.position).normalize();
   ob.rotation.order='YXZ';ob.rotation.set(Math.asin(v.y),Math.atan2(-v.x,-v.z),.19*Math.sin(u+i*.4),'YXZ');
   arms.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.14+.632*Math.sin(5.41*t+i*2.3)*(.57+.43*Math.cos(beat*4+i*.77))));
  }
 };
}
