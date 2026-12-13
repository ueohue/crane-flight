/* 鹤渡 · 松崖 / 云阙. The folded hip profile, bells and coffer proportions
   follow fp01/halls.py, rebatched for WebGL. Coordinates use +Y up, -Z ahead. */
window.createShrines=function(T,scene,K){
 'use strict';
 const {PI,tau,group,craft,at,V,C}=K;
 const {sin,cos,pow,abs,max,min,sqrt}=Math;
 const root=group(scene,'山中钟声 · 云上天宫'),columns=[],gates=[],bells=[];
 const crimson=0x983421, verm=0xc45332, red=0x973c28, beam=0x632f25, cedar=0x46291d, dark=0x281919;
 const slate=0x222e37,blue=0x3e5359,green=0x21545a,teal=0x347579,bronze=0x94613a,gold=0xe4ae60,light=0xffdb8c;
 const stone=0x998b79,charcoal=0x51515a,plaster=0xdfc69d;
 let seed=23559;
 function R(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 const mul=(c,v)=>C(c).multiplyScalar(v);
 function solid(parent,g,x=0,y=0,z=0){
   let q=g.done();q.position.set(x,y,z);parent.add(q);return q
 }
 // Loft the ridges as actual grooved surfaces with a second timber skin.
 function hip(g,x,y,z,w,d,h,k,n,ratio=.44,royal=false){
   const e=.039*d,L=w*ratio;
   for(let face=0;face<4;face++){
     const W=face%2?d:w,D=face%2?w:d,A=face%2?.003:L,B=face%2?L:.003;
     const N=Math.round(n*W/w),rows=7;
     g.place(x,y,z,face*PI/2,()=>{
       function p(u,t,dy=0,a=0){return [u*(A+(W-A)*t),h*pow(1-t,1.86)+k*pow(t,2.48)*pow(abs(u),4.5)+dy,B+(D-B)*t+a]}
       for(let j=0;j<2;j++){
         const P=[],I=[],cols=j?16:3*N;
         for(let iy=0;iy<=rows;iy++){
          const t=iy/rows;
          for(let i=0;i<=cols;i++){
           P.push(...p(2*i/cols-1,t,(j?-1.24:[.46,.018,.025][i%3]*(A+(W-A)*t)/W)*e));
           if(i&&iy){const a=iy*(cols+1)+i,b=a-cols-1;
             if(j)I.push(b-1,b,a,b-1,a,a-1);else I.push(b-1,a-1,a,b-1,a,b)}
          }
         }
         const geo=new T.BufferGeometry();
         geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setIndex(I);geo.computeVertexNormals();
         g.add(j?'wood':'jade',j?cedar:blue,geo,0,0,0);geo.dispose();
       }
       for(let i=0;i<=N;i++){
        const u=2*i/N-1,a=p(u,1,.01*e);
        g.cyl('metal',royal?gold:bronze,...a,.424*e,.424*e,.94*e,7,[PI/2,0,0]);
        if(royal)g.cyl('metal',light,...p(u,1,.01*e,.516*e),.225*e,.225*e,.13*e,6,[PI/2,0,0]);
        if(!(i%2))g.rod('wood',beam,p(u,.76,-1.1*e),p(u,1,-1.17*e),e*.27,5);
       }
       for(let [dy,c,r] of [[-.32,cedar,.49],[-.92,beam,.42],[-1.23,gold,.092],[.11,royal?gold:slate,.11]]){
        let points=Array.from({length:17},(_,i)=>p(i/8-1,1,dy*e,.06*e));
        g.pipe(c===gold?'metal':'wood',c,points,r*e,20,5);
       }
       const rim=Array.from({length:12},(_,i)=>p(1,i/11,.54*e));
       rim.push([W+e*.58,k+e*1.1,D+.63*e],[W+.91*e,k+1.99*e,D+e],[W+.86*e,k+2.57*e,D+.97*e]);
       g.pipe('jade',royal?bronze:blue,rim,.495*e,16,6);
       g.pipe('metal',royal?gold:bronze,rim.map(a=>[a[0],a[1]+.49*e,a[2]]),.119*e,16,5);
       for(let u of [.965]){
        let [xx,yy,zz]=p(u,.97,-2.77*e);
        g.cyl('metal',bronze,xx,yy,zz,.24*e,.46*e,.76*e,8);
        g.cyl('metal',gold,xx,yy+.85*e,zz,.06*e,.06*e,1.16*e,5);
        g.cyl('metal',gold,xx,yy-.73*e,zz,.053*e,.046*e,.91*e,5);
       }
     })
   }
   for(let [dy,W,H,c] of [[.38,1.48,1.18,slate],[1.03,1.55,.15,gold],[1.24,1.36,.33,blue]])
    g.cube(c===gold?'metal':'jade',c,x,y+h+dy*e,z,2*L+.3*e,e*H,e*W);
   for(let s of [-1,1]){
    let end=[[-.92,.68],[-.2,1.21],[.49,2.07],[.48,2.68],[.05,3.21],[-.41,3.4]].map(([a,b])=>[x+s*(L+a*e),y+h+b*e,z]);
    g.pipe('metal',royal?gold:bronze,end,e*.39,9,6);
    g.rod('metal',gold,end[2],end[4],e*.7,8,e*.12);
   }
 }
 function corbel(g,x,y,z,s){
   for(let [q,w,d,h,c] of [[.12,.74,.74,.27,cedar],[.28,.81,.81,.08,gold],[.43,1.4,.52,.22,red],[.68,.48,1.64,.26,teal],[.9,1.82,.54,.27,beam],[1.13,.63,2.11,.24,red],[1.27,2.27,.77,.09,bronze],[1.41,2.57,.95,.24,green]]){
    g.cube('wood',c,x,y+s*q,z,w*s,h*s,d*s)
   }
   for(let i=0;i<4;i++){
    let a=i*PI/2;
    g.rod('wood',bronze,[x+s*.27*cos(a),y+s*.189,z+s*.27*sin(a)],[x+s*1.33*cos(a),y+s*1.38,z+s*1.33*sin(a)],s*.126,5);
    g.cube('wood',cedar,x+s*.88*cos(a),y+s*1.09,z+s*.88*sin(a),.33*s,.52*s,.33*s);
   }
 }
 function lantern(g,x,y,z,s=.26){
  g.cyl('metal',bronze,x,y-.6*s,z,.055*s,.055*s,s*1.29,6);
  g.cyl('lamp',0xcd6416,x,y-2.32*s,z,s*.82,s*.87,1.88*s,10);
  for(let j of [1.3,3.35])g.cyl('metal',bronze,x,y-j*s,z,.84*s,.84*s,.24*s,10);
  g.cyl('wood',verm,x,y-3.98*s,z,s*.16,s*.09,1.27*s,8);
 }
 function bell(parent,x,y,z,r,small){
   const g=craft('青铜莲钟'),qs=[[.26,.815],[.061,.91],[0,.99],[.043,1.04],[.1,1.03],[.24,.92],[.58,.82],[1.58,.73],[1.76,.71],[1.9,.59],[1.98,.37],[2,.03]];
   const shell=new T.LatheGeometry(qs.map(([a,b])=>new T.Vector2(b,a)),32);
   g.add('metal',0x79603f,shell,0,0,0);shell.dispose();
   for(let [a,w,q] of [[.079,1.047,.055],[.31,.916,.041],[.39,.895,.028],[.68,.834,.04],[1.49,.759,.035],[1.63,.756,.059],[1.82,.69,.04],[1.98,.36,.091]])
    g.ring('metal',a<1.6?bronze:gold,0,a,0,w,q,true,24);
   for(let i=0;i<16;i++)g.place(0,0,0,i*tau/16,()=>{
    g.rod('metal',bronze,[0,.66,.824],[0,1.48,.745],.016,4);
    for(let h of [.76,1.27,1.38])g.cyl('metal',gold,.14,h,.872-.085*h,.029,.047,.084,6,[PI/2,0,0])
   });
   g.pipe('metal',bronze,Array.from({length:11},(_,j)=>[-.32*cos(j*PI/10),1.97+.53*sin(j*PI/10),0]),.086,12,8);
   g.cyl('metal',bronze,0,2.82,0,.084,.105,1.46,8);
   if(small){
    g.cyl('metal',bronze,0,-.45,0,.04,.055,1,8);
    g.sphere('metal',gold,0,-1.43,0,.273,.659,.064);
   }
   const pivot=group(parent,'悬钟',x,y+r*3.55,z);pivot.scale.setScalar(r);
   solid(pivot,g,0,-3.55,0);
   bells.push([pivot,small?.138:.013,small?2.44:1.12]);
 }
 function rail(g,x,y,z,width,n){
  for(let h of [.31,.79,.954])g.cube('wood',h>.9?bronze:red,x,y+h,z,width,.122,.14);
  for(let i=0;i<=n;i++){
   let p=x+width*(i/n-.5);
   g.cube('wood',beam,p,y+.59,z,.158,1.18,.158);g.cyl('metal',gold,p,y+1.21,z,.1,.1,.09,7);
   if(i<n)for(let j=1;j<4;j++)g.cube('wood',red,p+width*j/(4*n),y+.56,z,.054,.4,.063)
  }
 }
 const temple=group(root,'松崖禅院',0,68,0);
 const court=craft('石梁仙径');
 // Temple wings and cloister
 let main=window.buildHall(T,{level:1});
 main.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();
   m.material.color.set(m.name.includes('碧瓦')?0x909198:0xd2b899);
   if(m.name.includes('窗纱')){m.material.color.set(0x532611);m.material.emissiveIntensity=.066}});
 const sanctuary=at(temple,main,-26,.07,-188,1,.14);
 sanctuary.scale.set(1.12,.86,.96);
 at(temple,main,-37,.18,-195,.63,.98);
 for(let [x,z,w,d] of [[-26,-187,24,17],[-37,-194,14,13],[-14,-183,9.8,5.8],[-6.34,-180,10.4,10.25],[-24,-177.8,27,5.8]]){
  court.cube('stone',0x423e3b,x,-.64,z,w,1.24,d);
  court.cube('stone',0x6e6251,x,.013,z,w+.12,.114,d+.13);
  court.cube('stone',0x312f2b,x,-1.25,z,w+.2,.21,d+.2)
 }
 for(let z of [-181.1,-184.7]){
  court.cube('wood',beam,-14,3.41,z,9.65,.33,.31);
  for(let x of [-18,-15.25,-12.6,-10.1]){
   court.cyl('wood',red,x,1.86,z,.144,.17,3.48,10);corbel(court,x,3.58,z,.43)
  }
 }
 rail(court,-14,.1,-180.84,7.65,6);hip(court,-14,4.33,-183,5.65,2.95,1.52,.53,22,.66);
 let bx=-6.34,bz=-180;
 court.cube('stone',charcoal,bx,.34,bz,9.7,.56,9.14);
 court.cube('stone',0x736253,bx,.72,bz,9.91,.26,9.41);
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   let x=bx+3.38*s,z=bz+3.38*k;
   court.cyl('wood',red,x,3.45,z,.216,.294,5.29,16);
   court.cyl('stone',stone,x,1.07,z,.36,.36,.46,14);
   for(let h of [1.32,5.59])court.cyl('metal',gold,x,h,z,.297,.297,.11,14);
   corbel(court,x,5.93,z,.97);lantern(court,x,5.82,bz+3.985*k,.249)
  }
  for(let [h,w,c] of [[5.73,.47,cedar],[5.48,.047,gold]]){
   court.cube('wood',c,bx, h,bz+3.38*s,7.87,w,.43);
   court.cube('wood',c,bx+3.38*s,h,bz,.43,w,7.87);
  }
  rail(court,bx,.88,bz+4.28*s,9.36,8);
  court.place(bx+4.45*s,.88,bz,PI/2,()=>rail(court,0,0,0,8.56,8));
 }
 court.cube('wood',beam,bx,6.41,bz,1.24,.71,8.94);court.cube('wood',beam,bx,6.83,bz,8.94,.59,1.22);
 hip(court,bx,7.49,bz,5.48,5.36,2.76,1.14,32,.225);
 bell(temple,bx,1.99,bz,1.365,false);
 bell(temple,bx+5.04,6.05,bz+4.92,.31,true);
 // Straight stairs and balustrades at the cliff edge.
 for(let i=0;i<5;i++)court.cube('stone',stone,-26,.115+.112*i,-177.5-i*.39,6.4,.19,.53);
 for(let x of [-33,-18.8])rail(court,x,.08,-175.36,7.4,6);
 for(let x=-36;x<-4;x+=3){
  court.rod('wood',cedar,[x,-6.4,-180.65],[x,-1.19,-175.49],.227,7);
  court.cube('wood',beam,x,-1.36,-177.91,.38,.38,5.3);
 }
 // Cut stone courses, burnt-wood corbels, mossed retaining wall, eave braces.
 for(let row=0;row<4;row++)for(let j=0;j<24;j++){
   let x=-36.82+1.46*j+(row%2)*.71;
   let c=mul(0x555245,.62+.76*R());
   court.cube('stone',c,x,-.20-row*.388,-174.92+R()*.10,1.45,.371,.5+.24*R())
 }
 for(let i=0;i<9;i++){
  const a=bz-3.88+i;
  court.cube('wood',0x513226,-3.6,-1.29,a,5.24,.34,.24);
  court.rod('wood',0x513226,[-4.82,-6.4,a],[-1.19,-1.26,a],.203,7);
  court.cube('metal',0x93704b,-.98,-1.26,a,.122,.295,.222);
 }
 for(let row=0;row<3;row++)for(let j=0;j<8;j++){
  court.cube('stone',mul(0x524635,.63+R()*.39),-1.12+R()*.076,-.226-row*.403,-184.37+1.162*j+(row%2)*.41,.205,.395,1.13)
 }
 for(let i=0;i<35;i++){
  let x=-36.36+i*.998,z=-174.39+R()*.81;
  for(let j=0;j<4;j++)court.cyl('rock',mul(0x506236,.52+R()*.51),x+.4*sin(2*j),-.9+R()*.6,z+.44*cos(2*j),.18+R()*.4,.36+R()*.45,.56+R(),6);
 }
 solid(temple,court);
 // Fissures run vertically through shoulders of varied scale. All colours
 // are deterministic in object space; no camera-dependent geometry swaps.
 const vertices=[],indices=[],hues=[];
 function pinnacle(x,z,h,f,w,d,phase=0,n=64,rows=26){
  let start=vertices.length/3;
  function point(a,t){
   const groove=.061*sin(a*11+phase+.64*t)+.041*sin(a*19-phase*2+t*2)+.037*cos(37*a-.56*t)+.067*cos(5*a+.58*t);
   const slice=(.032*sin(43*t+phase)+.017*sin(103*t+phase-.38*a))*Math.max(.01,1-t);
   const flat=h===67.995;
   const ridge=pow(max(.001,1-t*t),.32),mesa=flat?1:(.09+ridge*.94);
   const radius=mesa*(1.005+groove+slice+.134*sin(8*t+a*3)+.086*(R()-.5))*(1+.245*(1-t));
   let X=x+w*sin(a)*radius+1.32*(1-t)*sin(phase-.3), Z=z+d*cos(a)*radius,
    Y=f+t*(h-f)+(1-t)*(.74*sin(a*4+1.3*t)+.61*(R()-.5));
   if(flat){
    if(z===-188)X=Math.min(X,-4.8-.84*sin(a*4));
    else X=Math.min(X,-1.79-.41*cos(a*6));
    Y-=max(0,t-.78)*5.16*(.45+.22*sin(13*a)+.46*sin(3*a)+R()*.62);
   }else{
    X+=w*(t-.5)*.74*cos(phase);Z+=d*(t-.5)*.41*sin(phase);
    Y+=sin(a*3.7+.8*t)*min(1.52,w*.075)+.72*R()
   }
   const moss=min(1,max(0,(-groove+.023)*3+(t>.95?.47:0)+sin(5*a+17*t+phase)*.36+.13*R()));
   const c=C(0x686865).lerp(C(0x435935),moss).multiplyScalar(max(.09,(.48+R()*.62+2.94*groove+.175*sin(t*rows*3.4))*(.52+.56*t)));
   vertices.push(X,Y,Z);hues.push(c.r,c.g,c.b);
  }
  for(let j=0;j<=rows;j++){
   for(let i=0;i<n;i++){
    point(tau*i/n,j/rows);
    if(j){let a=start+j*n+i,b=start+j*n+(i+1)%n;indices.push(a-n,b-n,a,a,b-n,b)}
   }
  }
  let previous=start+rows*n;
  for(let j=1;j<=5;j++){
   let edge=vertices.length/3;
   for(let i=0;i<n;i++){
    let q=(start+rows*n+i)*3,r=(1-j/5);
    const c=C(0x42502b).multiplyScalar(.33+.82*R());
    vertices.push(x+(vertices[q]-x)*r,h+.017+(h===67.995?-.30-.59*R():sqrt(1-r)*.94*(.6+R()*.4)),z+(vertices[q+2]-z)*r);
    hues.push(c.r,c.g,c.b);
    const a=previous+i,b=previous+(i+1)%n,e=edge+i,ee=edge+(i+1)%n;
    indices.push(a,b,e,e,b,ee);
   }
   previous=edge
  }
 }
 pinnacle(-24,-188,67.995,-3,21.71,14.5,.94,113,46);
 pinnacle(-6.86,-180,67.995,-5,5.21,5.12,.46,42,31);
 for(let [x,z,h,w,d] of [[-43,-200,79,8.5,7],[-34,-205,81,9,7],[-28,-208,78,6,6.5],[-50,-194,74,8.1,8],[-20,-202,72,6,5],[-42,-179,61,6,7],[-17,-173,52,4,4],[-31,-174,58,4,6],[-8.4,-183,61,6,5]]){
  pinnacle(x,z,h,-2,w,d,R()*6,33,31)
 }
 for(let i=0;i<42;i++){
  let a=i*2.397,h=26+R()*31;
  let x=-24+sin(a)*21,z=-188+cos(a)*16;
  if(x< -8.8)pinnacle(x,z,h,h-14-R()*20,1.1+R()*2.3,1.3+R()*2.61,R()*6,11,8)
 }
 // A battered wall is built from irregular blocks over a projecting cliff.
 for(let i=0;i<15;i++){
   const x=-36.4+2.22*i;
   pinnacle(x,-175.5+R()*.94,67.45+R()*.95,37+R()*8,1.7+R()*1.82,2+R()*1.14,R()*6,11,9)
 }
 for(let j=0;j<6;j++)pinnacle(-3.19-.54*R(),-175.8-j*1.83,67.4+R()*.6,43+R()*8,1.16,1.91,R()*6,10,9);
 const cragG=new T.BufferGeometry();
 cragG.setAttribute('position',new T.Float32BufferAttribute(vertices,3));cragG.setAttribute('color',new T.Float32BufferAttribute(hues,3));cragG.setIndex(indices);cragG.computeVertexNormals();
 const rockmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide});
 const crag=new T.Mesh(cragG,rockmat);crag.receiveShadow=crag.castShadow=true;crag.name='青嶂·悬壁';root.add(crag);
 const path=craft('悬栈·鹤径');
 function stepAt(i){
   const p=i/62,ang=.84-p*2.04;
   return V(-24+24.35*sin(ang),67.71-i*.3,-188+20.12*cos(ang))
 }
 for(let i=0;i<62;i++){
  const a=stepAt(i),b=stepAt(i+1),A=(.84-(i+.5)*2.04/62);
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,h=(a.y+b.y)*.5;
  path.place(x,h,z,A,()=>{
   path.cube('wood',mul(0x71422b,.81+R()*.46),0,0,0,.93,.27,2.4);
   path.cube('metal',bronze,0,-.113,1.22,.87,.09,.065);
   if(i%3===0){
    path.cube('wood',beam,0,.47,1.06,.115,1.24,.115);
    path.cyl('metal',gold,0,1.09,1.06,.082,.092,.089,6);
    path.rod('wood',cedar,[0,-3.83,-5],[0,-.195,1.11],.137,6);
    path.cube('wood',cedar,0,-.278,-1.61,.27,.31,5.71);
   }
   for(let j of [.43,1.01])path.rod('wood',j>.7?bronze:beam,[.455,j+.16,1.06],[-.455,j-.16,1.06],.055,6);
   if(i%12===1)lantern(path,0,1.61,1.08,.185)
  })
 }
 solid(root,path);
 // Compress D1's full pine into a reusable coarse crown: the distant cedars
 // share the same topology, with varied proportions and orientations.
 const tree=window.buildPine(T),tp=tree.children[0],tgeo=tp.geometry;
 function rebranch(step){
   const cache=new Map(),p=[],c=[],ix=[],ref=[];
   const {position:v,color:k}=tgeo.attributes,ii=tgeo.index.array;
   for(let i=0;i<v.count;i++){
    const a=v.getX(i),b=v.getY(i),d=v.getZ(i);
    const s=step*(b<1.7?.57:1);
    const id=(Math.round(a/s)+520)*200000+(Math.round(b/s)+75)*500+Math.round(d/s);
    let ix0=cache.get(id);
    if(ix0===undefined){ix0=p.length/3;cache.set(id,ix0);p.push(a,b,d);c.push(k.getX(i),k.getY(i),k.getZ(i))}
    ref.push(ix0)
   }
   for(let i=0;i<ii.length;i+=3){
    const a=ref[ii[i]],b=ref[ii[i+1]],d=ref[ii[i+2]];
    if(a!==b&&a!==d&&b!==d){const id=[a,b,d].sort((l,r)=>l-r).join("/");if(!cache.has(id)){cache.set(id,1);ix.push(a,b,d)}}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g
 }
 const pine=new T.Mesh(rebranch(.395),tp.material);pine.name='松云';pine.receiveShadow=pine.castShadow=true;
 tp.geometry.dispose();
 for(let [x,y,z,s,a] of [[-42,76,-200,.83,3.12],[-34,77.2,-204,1.15,1.36],[-27.5,75.1,-208,.72,2.44],[-18,69.8,-200,.9,3.45],[-36,67.5,-177,.84,.24],[-14.46,66.6,-177.1,.45,1.04],[-30,58,-170,.77,.24],[-13.2,52,-174,.72,2.65]]){
   let m=at(root,pine,x,y,z,s,a);m.scale.y*=.94+R()*.47
 }
 // A distant procession through open columns. The first three bays surround
 // the route, the last, high-set gate frames the next layer of sky.
 const arch=craft('天外天 · 云阙母架');
 function pillar(x,z){
  const start=-16,end=216;
  arch.cyl('wood',crimson,x,(start+end)*.5,z,5.58,6.37,end-start,58);
  function collar(y,r,h,panels){
   arch.cyl('metal',0x63462a,x,y,z,r,r,h,54);
   for(let s of [-1,1]){
    arch.cyl('metal',gold,x,y+s*h*.5,z,r+.18,r+.18,.32,54);
    arch.cyl('metal',bronze,x,y+s*(h*.5+.44),z,r+.11,r+.11,.126,54);
    arch.cyl('metal',light,x,y+s*(h*.5-.53),z,r+.065,r+.065,.099,54)
   }
   if(panels) for(let j=0;j<18;j++){
    let a=j*tau/18;
    function ring(t,v){return [x+(r+.105)*sin(a+t),y+v*h,z+(r+.105)*cos(a+t)]}
    for(let s of [-1,1]){
      const p0=ring(0,-.41),p1=ring(.121*s,-.27),p2=ring(.129*s,-.06),p3=ring(.068*s,.20),p4=ring(0,.424);
      arch.pipe('metal',gold,[p0,p1,p2,p3,p4],.116,6,5);
      arch.pipe('metal',bronze,[ring(0,-.32),ring(.078*s,-.125),ring(.072*s,.022),ring(0,.29)],.08,5,4)
    }
    arch.rod('metal',gold,ring(0,-.36),ring(0,.167),.048,4,.018)
   }
  }
  collar(166,6.35,2.45,false);collar(183,6.23,8.84,true);collar(209,6.07,4.23,false);collar(214.8,6.59,3.48,false);
  corbel(arch,x,216,z,8.55);
  for(let s of [-1,1]){
   arch.cube('wood',beam,x,224.21,z+s*12,9.1,3.76,30);
   arch.cube('metal',bronze,x,226,z+s*12,9.66,.43,30);
   arch.cube('jade',green,x,227,z+s*12,11.09,1.42,33);
   corbel(arch,x,220.12,z+s*14,5.36);
  }
 }
 for(let s of [-1,1])pillar(s*38,0);
 for(let z of [-17.2,-5.41,5.41,17.2]){
  arch.cube('wood',cedar,0,224,z,106,4.46,3.93);
  for(let [a,h,c] of [[-2.11,.47,bronze],[-1.63,.3,green],[1.81,.16,gold]])
    arch.cube(c===green?'jade':'metal',c,0,224+a,z,106.49,h,4.38);
  for(let x=-46;x<=46;x+=9.2)corbel(arch,x,225.85,z,3.18)
 }
 arch.cube('wood',beam,0,229.41,0,103.6,2.42,42.22);
 for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
  const x=i*10.4,z=j*11.34;
  arch.cube('metal',bronze,x,228.04,z,9.74,.62,9.7);
  arch.cube('jade',teal,x,227.75,z,9.12,.54,9.12);
  arch.cube('jade',slate,x,227.47,z,7.2,.46,7.2);
  arch.cyl('metal',gold,x,227.14,z,2.72,2.72,.51,8);
  arch.cyl('jade',green,x,226.84,z,2.02,2.02,.17,8);
  arch.cyl('lamp',0xffbb50,x,226.68,z,.93,.93,.29,12)
 }
 hip(arch,0,232,0,62,30,14,6.81,58,.5,true);
 arch.cube('wood',red,0,245.39,0,82,9.1,26);
 for(let s of [-1,1]){
  for(let i=-6;i<=6;i++){
   const x=i*6.3;
   arch.cube('wood',dark,x,245.3,s*13.05,5.7,6.63,.2);
   for(let j=-2;j<=2;j++)arch.cube('jade',teal,x+j*.92,245.8,s*13.22,.314,5.5,.28);
   arch.cyl('wood',verm,x+3.11,245.18,s*13.86,.52,.52,8.46,10);
   corbel(arch,x,249.26,s*14,2.19);
  }
  arch.cube('metal',bronze,0,248.89,s*14.08,86,1.34,1.44);
  arch.cube('metal',gold,0,248.32,s*14.17,86.41,.16,1.55)
 }
 hip(arch,0,253,0,50.6,24.05,14.55,6.33,46,.43,true);
 const bay=arch.done();
 for(let [x,z,s,dy] of [[54,-300,1,0],[10,-364,1,0],[-18,-429,1,6],[-68,-576,1.14,73]]){
  let m=at(root,bay,x,dy,z,s);
  m.name='云阙 · '+(gates.length+1);
  if(s>1){
   const o=m.children.find(c=>c.material.name==='D1 wood');
   if(o){
    o.geometry=o.geometry.clone();
    const v=o.geometry.attributes.position;
    for(let k=0;k<v.count;k++)if(v.getY(k)<0)v.setY(k,(-16-dy)/s);
    o.geometry.computeBoundingSphere()
   }
  }
  gates.push({x,z,halfW:64*s,halfD:32*s,y0:dy+221*s,y1:dy+272*s});
  for(let a of [-38,38])columns.push({x:x+a*s,z,r:6.6*s,y0:-10,y1:dy+221*s})
 }
 return {root,columns,gates,update(t){for(let [o,mag,w] of bells)o.rotation.z=mag*Math.sin(t*w)}};
};

