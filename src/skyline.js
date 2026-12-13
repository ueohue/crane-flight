/* 云上山河. The valley's parametric rock profile and D1's hipped hall as
 * distant ridge settlements. All lodges share the five original hall meshes. */
window.skyIsles=function skyIsles(T,S,K){
 const {V,C,PI,tau,group,craft}=K,{sin,cos,max,min,pow,abs,sqrt}=Math;
 const root=group(S,'天外有天 · 云上山河'),rocks=[],parts=craft('登云栈与金阙');
 let seed=74742;
 const R=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296,U=(x,y)=>x+(y-x)*R();
 const rock=0x42555e,water=0x64757b,basalt=0x30434d,clay=0x81301b,jade=0x1d4351,brass=0xcf9650,ivory=0xc7b79a;
 const P=[],I=[],A=[],trees=[];
 // Each summit has a crown of exposed rock, fluted walls and tapering buttresses.
 // The high cliff continues below the lowest participating cloud layer.
 function peak(x,z,w,h,d,flat=.43,detail=0,start=85){
   const M=[29,43,69][detail],N=[15,22,35][detail],a0=R()*tau,k=R()*tau,b=P.length/3;
   if(!detail && z>-720){
     if(Math.abs(x)<w*1.3+85)x=(x<0?-1:1)*(227+w);
     if(x>0 && z>-630){h=169+(h-260)*.39;x+=80;}
   }
   const tx=U(-.19,.16)*w,tz=U(-.17,.18)*w;
   const q=C(0),f=C(rock),e=C(water),spruce=C(0x274d43),mid=C(basalt),rim=C(0x837966);
   for(let j=0;j<=N;j++){
    const t=j/N,wind=.051*sin(t*13+k)+.032*cos(t*34+a0)+.016*sin(t*78+k);
    const face=1.-(1-flat)*(.46*t+.44*pow(t,5.)+.10*(1.-pow(1-t,4.)))+wind*(1-pow(t,8));
    for(let i=0;i<M;i++){
     const a=i*tau/M,ya=cos(a*3+k+t),fold=sin(9*a+k+.54*sin(t*15+a)+.32*sin(4*a)),scar=cos(19*a+a0+.73*sin(6*t));
     const rag=.18*ya+.12*sin(a*5+2*t+k)+.12*fold+.042*scar+.07*(R()-.5);
     const theta=a+.048*sin(7*a+4*t+a0)+.025*sin(15*t);
     const r=w*face*(1.+rag*(1-.81*t**9))*(1.+.067*sin(k+7*t+5*a)+.075*cos(t*18.+k+7*a)*(1.-t**6));
     const elevation=start+(h-start)*t;
     const y=elevation+(flat<.29?t**5*(h-start)*(.052*sin(4*a+k)+.034*cos(a*7+2*t)+.053*sin(a+t*2)):0)+(j===N?0:((R()-.5)*.027+.014*fold+.018*ya)*(h-start)*(1-.83*t**7));
     const px=x+tx*(1-t)+cos(theta)*r,pz=z+tz*(1-t)+sin(theta)*r*d;
     P.push(px,y,pz);
     const forest=max(0,min(1,.28+.49*ya+.13*fold+.32*R()+.29*sin(24*t)+.55*t**9));
     q.copy(mid).lerp(f,t).lerp(e,.49+.41*fold).lerp(rim,.31+.23*scar).lerp(spruce,forest*.91);
     q.multiplyScalar((.66+.21*fold+.11*scar+.4*R())*(.8+.31*t)+.14*ya);
     A.push(q.r,q.g,q.b);
     if(j<N){
      const a1=b+j*M+i,a2=b+j*M+(i+1)%M;
      I.push(a1,a1+M,a2,a2,a1+M,a2+M);
     }
     if(detail && t>.45 && forest>.46 && R()<.072 && y<h-.4)
       trees.push([px,y,pz,U(.84,1.7)*min(w*.079,4.3),theta]);
    }
   }
   const c=P.length/3;P.push(x,h,z);A.push(.042,.097,.071);
   for(let i=0;i<M;i++)I.push(c,b+N*M+((i+1)%M),b+N*M+i);
   rocks.push({x,z,w:w*1.18,h,d});
 }
 const mother=window.buildHall(T,{level:1}),matrices=[],M4=new T.Matrix4(),axis=V(0,1,0);
 const place=(x,h,z,width,lift,turn,depth)=>{
   const sx=width/20,sz=depth/16;
   matrices.push(new T.Matrix4().compose(V(x,h,z),new T.Quaternion().setFromAxisAngle(axis,turn),V(sx,lift,sz)));
 };
 const ledges=[];
 function terrace(x,z,h,w,depth,turn,hero=false){
   const outline=w*.88,draw=depth*.91;
   parts.place(x,0,z,turn,()=>{
    for(let [sy,r,syh,c] of [[h-2.9,1.,5.2,rock],[h-.8,1.052,1.12,ivory],[h-.22,1.08,.73,brass]])
     parts.cube('stone',c,0,sy,0,r*outline,syh,r*draw);
    if(!hero)return;
    for(let side of [-1,1]){
     for(let dir of [-1,1]){
      const length=(outline-.19*outline)*.5;
      const from=.098*outline,stop=from+length;
      for(let i=0;i<=10;i++){
       const px=dir*(from+length*i/10),pz=side*draw*.514;
       parts.cube('stone',ivory,px,h+1.62,pz,.81,3.23,.81);
       parts.cyl('metal',brass,px,h+3.47,pz,.14,.76,.74,5);
      }
      parts.cube('stone',ivory,dir*(from+stop)*.5,h+2.31,side*draw*.514,length,.52,.63);
     }
    }
   });
 }
 function lodge(x,z,w,h,d,s,sy,turn,level=1,flat=.52){
   peak(x,z,w,h,d,flat,level);
   if(s){
     const depth=min(s*.82,w*d*flat*2.11);
     terrace(x,z,h,s,depth,turn,level===2);
     place(x,h,z,s,sy,turn,depth);
     ledges.push({x,z,w:s*.55,h:h+sy*14.3,d:depth/s});
   }
 }
 // Great hall across the last gate. A lower gallery curls down to the east,
 // a narrow ridge of stone pinnacles climbs up the opposite shoulder.
 lodge(-68,-851,116,399,.79,148,7.04,.058,2,.756);
 lodge(-152,-823,47,377,.85,53,3.84,.35,1,.71);
 lodge(13,-844,45,358,.87,48,2.8,-.22,1,.66);
 lodge(-114,-762,51,327,.84,46,2.45,.17,1,.57);
 lodge(-26,-764,47,311,.88,39,2.23,-.28,1,.65);
 lodge(-62,-735,33,314,1.12,30,1.75,.046,1,.62);
 lodge(102,-849,43,291,.86,54,3.06,-.41,1,.71);
 // The temple approach follows the face of the peak, with visible risers,
 // pairs of lamp standards, and a single terrace below.
 parts.place(-67,0,-851,.054,()=>{
   parts.cube("stone",0x6e6254,0,395.8,62,25.1,6.15,14);
   parts.cube("stone",0x614f44,0,379.3,86,24,8.1,50,[.724,0,0]);
   for(let i=0;i<=28;i++){
    let d=68+1.24*i,y=399-i*1.1;
    parts.cube('stone',i%2?0x887664:0x9d9180,0,y-.62,d,25.1,1.36,1.72);
    for(let sign of [-1,1]){
     parts.cube('stone',ivory,sign*12.32,y+.38,d,1.33,1.72,1.56);
     if(i%4===0){
      parts.cyl('wood',clay,sign*12.31,y+2.53,d,.41,.57,4.66,7);
      parts.cyl('lamp',0xffbb61,sign*12.31,y+5.6,d,.89,.82,1.75,6);
      parts.cyl('metal',brass,sign*12.31,y+6.8,d,.14,1.56,.96,6);
     }
    }
   }
 });
 // Grade the tread into a long sloping rock spur, rather than a floating road.
 for(let i=0;i<6;i++)peak(-63,-792+i*9,26-i,390-6.5*i,1.06,.84,0);
 for(let [x,z,w,h,d] of [[-202,-817,31,423,.69],[-189,-760,20,334,.75],[-134,-724,19,271,.95],[27,-897,59,436,.86],[70,-826,31,341,.74],[-136,-923,54,455,.72],[-37,-980,59,477,.89],[139,-902,61,303,.82],[-225,-932,73,370,.73]]){
  peak(x,z,w,h,d,.14,1);
 }
 // East turn. A taller, octagonal silhouette on a separate spine.
 lodge(186,-675,65,337,.72,74,4.18,-1.03,2,.78);
 lodge(136,-711,42,284,.81,42,2.68,-.41,1,.65);
 lodge(168,-582,37,238,.93,42,2.44,-1.57,1,.67);
 lodge(197,-466,54,254,.77,62,2.57,-1.71,1,.72);
 lodge(156,-368,33,199,.86,36,1.96,-1.11,1,.76);
 lodge(-195,-600,43,253,.98,53,2.68,.74,1,.72);
 lodge(-169,-443,47,233,.86,51,2.52,1.16,1,.68);
 lodge(-157,-346,37,185,1.05,45,2.53,1.55,1,.69);
 function spire(x,z,w,h,s,n){
   peak(x,z,w,h,.92,.47,1);
   const base=h;
   for(let i=0;i<n;i++){
     const taper=1-.057*i,r=s*taper,y=base+i*s*.818;
     parts.cyl('stone',0xaa8653,x,y,z,.71*r,.77*r,s*.21,8);
     parts.cyl('wood',0x97301f,x,y+.32*s,z,.644*r,.685*r,s*.63,8);
     for(let j=0;j<8;j++){
      const a=tau*(j+.5)/8;
      parts.cyl('lamp',0xe17729,x+cos(a)*r*.605,y+.361*s,z+sin(a)*r*.605,.083*r,.083*r,.235*s,5);
     }
     parts.cyl('metal',brass,x,y+.65*s,z,1.085*r,1.063*r,.043*s,8);
     parts.cyl('jade',jade,x,y+.80*s,z,.547*r,1.12*r,.28*s,8);
     for(let k=0;k<8;k++){
       let a=k*PI/4;
       parts.rod('metal',brass,[x+r*.53*sin(a),y+.92*s,z+r*.53*cos(a)],[x+r*1.18*sin(a),y+.844*s,z+r*1.18*cos(a)],.052*s,4,.022*s);
     }
   }
   parts.cyl('metal',brass,x,h+s*(n*.818+1.03),z,.032*s,.479*s,1.89*s,8);
   ledges.push({x,z,w:s*1.18,h:h+s*(n*.818+2.),d:1});
 }
 spire(222,-749,32,358,12,7);
 spire(-175,-727,26,297,9.4,5);
 for(let a of [[244,-683,34,317],[231,-592,26,226],[146,-502,30,207],[-178,-490,32,261],[-204,-345,31,232],[226,-388,45,231],[-157,-635,25,211],[-257,-594,33,267]])
  peak(...a,U(.64,1.14),.21,1);
 for(let i=0;i<13;i++){
  const a=tau*i/13;
  peak(-31+cos(a)*U(272,386),-749+sin(a)*U(255,331),U(34,71),U(261,416),U(.69,.98),.14,0);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(A,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide});
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 mountainCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n mountainCoord=position;');
  s.fragmentShader=`varying vec3 mountainCoord;
 float cliffField(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float n=dot(i,vec3(1.,57.,113.));vec4 four=vec4(0.,57.,113.,170.);
  vec4 a=mix(fract(sin(four+n)*4375.15),fract(sin(four+n+1.)*4375.15),f.x);
  return mix(mix(a.x,a.y,f.y),mix(a.z,a.w,f.y),f.z);
 }
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 pIsle=mountainCoord;
    float coarse=cliffField(pIsle*vec3(.187,.047,.19));
    float splinter=cliffField(pIsle*vec3(.59,.14,.76));
    float turf=cliffField(pIsle*.267);
    float crag=clamp((coarse+.49*splinter-.52)*1.78,0.,1.);
    diffuseColor.rgb*=.49+.95*crag;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.109,.063)*(.36+crag),smoothstep(.51,.74,turf)*.86);
    diffuseColor.rgb=mix(vec3(.31,.44,.56),diffuseColor.rgb,smoothstep(119.,212.,pIsle.y));
    diffuseColor.rgb+=vec3(.14,.17,.21)*(1.-smoothstep(155.,290.,pIsle.y))*(.6+.4*coarse);
  
  `);
 };
 const mount=new T.Mesh(g,stone);mount.name='青山 · 绝壁';mount.receiveShadow=true;root.add(mount);
 // Restrict total row count by instancing the five authored hipped-hall surfaces.
 for(let item of mother.children){
  const inst=new T.InstancedMesh(item.geometry,item.material,matrices.length);
  matrices.forEach((m,i)=>inst.setMatrixAt(i,m));
  inst.name='云端 · '+item.name;inst.frustumCulled=true;inst.receiveShadow=true;inst.castShadow=true;inst.computeBoundingSphere();root.add(inst);
 }
 const groups=parts.done();groups.traverse(o=>o.castShadow=false);root.add(groups);
 const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),trees.length);
 for(let j=0;j<trees.length;j++){
  let [x,y,z,r,a]=trees[j];M4.makeScale(r*.74,r*U(.44,.98),r*.67);M4.setPosition(x,y,z);
  shrubs.setMatrixAt(j,M4);shrubs.setColorAt(j,C(0x163e32).lerp(C(0x577042),R()*.58).multiplyScalar(.46+R()*.46));
 }
 shrubs.computeBoundingSphere();shrubs.name='峰顶云杉';root.add(shrubs);
 return {root,rocks:rocks.concat(ledges)};
}
