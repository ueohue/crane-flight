/* 鹤渡 · 丹顶鹤
 * The point strips, cupped coverts and shoulder/nape rig are adapted from
 * fp01/src/mount.py. Each body section only costs one draw. Local axes:
 * +Y sky, -Z flight, +X toward the right wing. All colours are linear.
 */
window.createRider = function createRider(T,scene,camera) {
  const V=(...x)=>new T.Vector3(...x),up=V(0,1,0),{abs,PI,sin,cos,sqrt}=Math, turn=2*PI;
  let bits=140125;
  const A=(a=0,b=1)=>a+(b-a)*((bits=Math.imul(1664525,bits)+1013904223>>>0)/4294967296);
  const choose=a=>a[Math.floor(A()*a.length)], mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  const ivory=[.81,.782,.726],milk=[.89,.885,.852],ash=[.59,.623,.659],
        shade=[.24,.274,.315],black=[.007,.008,.014],ink=[.023,.027,.035],
        vermilion=[.735,.019,.008],horn=[.37,.244,.117],pearl=[milk,ivory,ash,ivory];
  const wind={value:0},gust={value:1};
  // Same light space and packed depth as the world's Three r180 directional-light shader.
  const dress={uWingBend:{value:new T.Vector2()},uWingWave:{value:0},
    uSkyUp:{value:V(0,1,0)},uSun:{value:V(-.42,.295,-.81).normalize()},uAmber:{value:1},
    uFog:{value:0},uRoom:{value:0},uShadow:{value:null},uLightSpace:{value:new T.Matrix4()}};
  const mat=new T.ShaderMaterial({
    name:'鹤羽 · 玄墨与象牙',side:T.DoubleSide,transparent:false,
    uniforms:{uWind:wind,uGust:gust,...dress},
    vertexShader:`
      attribute float fold;
      uniform vec2 uWingBend;
      uniform float uWingWave;
      uniform mat4 uLightSpace;
      varying vec3 vLight;
      attribute vec3 vane;
      attribute vec3 pigment;
      attribute float flex;
      uniform float uWind, uGust;
      varying vec3 vPigment,vVane,vNormal,vEye;
      void main(){
        vec3 v = position;
        float k = uWind+vane.z*5.77+v.x*5.0+v.z*7.1;
        float a = flex*uGust;
        v.y += a * (sin(k) + .41*cos(1.74*k+v.z*12.));
        v.x += a * .49 * cos(k*.91+v.z*15.);
        v.z += a * .24 * cos(k*1.21+v.x*8.);
        vec3 norm=normal;
        if(abs(fold)>.5) {
          // The wrist trails the humerus. Rotate around the local chord, then flex the primaries.
          float span=abs(position.x);
          float wrist=uWingBend.x+uWingBend.y*smoothstep(.47,1.96,span);
          float lead=clamp(.46+position.z*1.27,0.,1.);
          float addTwist=lead*uWingWave*smoothstep(.0,.81,span);
          float h=fold*(wrist+addTwist);
          mat2 bend=mat2(cos(h),sin(h),-sin(h),cos(h));
          v.xy=vec2(fold*.33,.03)+bend*(v.xy-vec2(fold*.33,.03));
          v.xy=mix(position.xy,v.xy,smoothstep(.27,.55,span));
          norm.xy=bend*norm.xy;
        }
        vec4 mv = modelViewMatrix*vec4(v,1.);
        vNormal = normalMatrix*norm;
        vLight=(uLightSpace*mv).xyz;
        vEye = -mv.xyz;
        vVane=vane;
        vPigment=pigment;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader:`
      #include <packing>
      uniform sampler2D uShadow;
      uniform vec3 uSun,uSkyUp;uniform float uFog,uRoom;
      varying vec3 vLight;
      float visibility(vec3 p){
        if(min(p.x,p.y)<.002||max(p.x,p.y)>.998||p.z>=1.||p.z<=0.)return 1.;
        float hit=0.;
        for(int i=0;i<12;i++){
          float a=float(i)*2.399963;
          vec2 d=sqrt((float(i)+.2)/12.)*vec2(sin(a),cos(a));
          float depth=unpackRGBAToDepth(texture2D(uShadow,p.xy+d*.00142));
          hit+=smoothstep(-.00048,.00048,depth-p.z+.00012);
        }
        return hit/12.;
      }
      float fiberRand(float a){return fract(sin(a*.124301)*1543.42);}

      varying vec3 vPigment,vVane,vNormal,vEye;
      float threads(float p){
        float scale=1.-smoothstep(1.3,3.18,fwidth(p));
        return sin(p)*scale;
      }
      void main(){
        vec3 N=normalize(vNormal);
        if(!gl_FrontFacing) N=-N;
        vec3 E=normalize(vEye);
        vec3 L=normalize(uSun);
        float cover=visibility(vLight)*(1.-.82*uFog);
        float nl=dot(N,L);
        float sky=clamp(.5+.5*dot(N,uSkyUp),.0,1.);
        float edge=pow(max(0.,1.-abs(dot(N,E))),2.65);
        float dew=pow(max(0.,dot(N,normalize(E+L))),24.);
        vec3 light=(vec3(.089,.096,.118)+sky*vec3(.218,.247,.281))*(1.-.23*uRoom);
        float wrap=clamp((nl+.19)/1.19,0.,1.);
        light+=cover*(vec3(1.,.795,.531)*wrap*1.075+vec3(.71,.393,.135)*edge*(.24+.76*sky));
        float t=vVane.y, seed=vVane.z;
        float rib=t*137.+seed*94.27+vVane.x*1.36+sin(t*35.+seed*4.)*.86;
        float r=abs(vVane.x);
        float ridge=23.0*(t-.07*r)+seed*12.1;
        float ridges=threads(rib)*.058+threads(rib*.59+seed)*.044+threads(rib*1.76)*.035;
        ridges+=threads(ridge)*.022+threads(1.91*ridge)*.022;
        float spine=(1.-smoothstep(.004,.032+fwidth(vVane.x),abs(vVane.x)))*.092;
        // A cold occlusion under the neighbouring covert. The bevel
        // catches a warm rim only at the raised end of each shaft.
        float lip=smoothstep(.55,.99,t);
        float seam=smoothstep(.56,1.,r);
        float along=clamp(t,0.,1.);
        float silk=sin(rib*.81+1.3*sin(vVane.x*17.0+seed))*sin(41.*vVane.x+5.*t+seed);
        float broken=smoothstep(.54,.99,r)*smoothstep(.0,.65,along);
        
        float p=276.*t+seed*42.;
        float fib=mix(fiberRand(floor(p)),fiberRand(1.+floor(p)),fract(p))-.5;
        float aa=1.-smoothstep(.62,1.9,fwidth(p));
        float crimson=step(.24,vPigment.r-vPigment.g);
        float sheen=pow(max(0.,dot(E,-L)),3.);
        light+=vec3(.43,.266,.136)*cover*(.41*edge+lip*.74)*(1.-crimson)*(.3+.6*sheen);
        light*=mix(vec3(1.),vec3(.77,.812,.903),seam);
        light*=mix(vec3(.73,.79,.9),vec3(1.),smoothstep(.62,1.28,vEye.z));
        light*=.76+.24*smoothstep(-.18,.73,t+.21*r);
        vec3 c=vPigment*light*(1.+.73*ridges+.61*spine+.12*silk*aa+fib*aa*(.26+.52*broken));
        // Charcoal secondaries carry a cooler sky reflection and a warmer rachis.
        c+=vec3(.034,.045,.064)*(1.-smoothstep(.025,.20,vPigment.g))*(1.-crimson)
             *(.16+.95*spine+1.26*sky*sky+.31*edge)*(.51+along*.52)*(1.+.45*ridges);
        c+=vec3(.061,.009,.002)*crimson;
        c+=vec3(1.,.82,.56)*dew*cover*(.035+.128*vPigment.g)*(1.-.94*crimson);
        c=mix(c,vec3(.64,.745,.82),.19*uFog);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  // Thin wisps are isolated from the opaque contours. Feathering the
  // silhouette in fragment space also works in the non-MSAA mobile mode.
  const down=mat.clone();
  down.name='鹤羽 · 逆光绒丝';
  down.uniforms=mat.uniforms;
  down.transparent=true;down.depthWrite=false;down.forceSinglePass=true;
  down.fragmentShader=mat.fragmentShader.replace('vec4(c,1.)',`
       vec4(c*(1.06+cover*.26),
       .76*(1.-smoothstep(.04,1.,abs(vVane.x)))*(1.-smoothstep(.41,.995,vVane.y)))
    `);
  const group=(parent,name,p=V())=>{const o=new T.Group();o.name=name;o.position.copy(p);parent.add(o);return o;};
  if(!camera.parent)scene.add(camera);
  const root=group(camera,'云外钟声 · 骑鹤'),rig=group(root,'骑鹤 · 风场');
  function interp(rows,v){
    for(let i=1;i<rows.length;i++) if(v<=rows[i][0]){
      const a=rows[i-1],b=rows[i],t=Math.max(0,(v-a[0])/(b[0]-a[0]));
      return a.map((x,j)=>x+(b[j]-x)*t)
    }
    return rows[rows.length-1]
  }
  function at(rows,d,a,h=0){
    const [,x,y,w,b]=interp(rows,d),n=V(sin(a),cos(a),0);
    return [V(x+w*n.x,y+b*n.y,-d).addScaledVector(n,h),n];
  }
  const sShort=[[0,.25],[.36,.985],[.685,.86],[.873,.55],[1,.016]],
        sLong=[[0,.21],[.20,.69],[.463,1],[.705,.93],[.865,.67],[.957,.361],[1,.014]],
        vLong=[-1,-.48,-.047,0,.047,.48,1],vShort=[-1,-.41,0,.41,1];
  function forms(soft=false){
    const tips=soft?null:forms(true);
    const xyz=[],pig=[],barb=[],ff=[],idx=[];
    function pt(p,c,h=.89,t=0,s=.53,fr=0){
      xyz.push(p.x,p.y,p.z);pig.push(c[0],c[1],c[2]);barb.push(h,t,s);ff.push(fr);
      return ff.length-1;
    }
    function band(pr,n,loop=false,reverse=false){
      const cur=pr+n;
      for(let i=0;i<n-(loop?0:1);i++){
        const j=(i+1)%n;
        if(reverse)idx.push(pr+i,cur+i,pr+j,pr+j,cur+i,cur+j);
        else idx.push(pr+i,pr+j,cur+i,pr+j,cur+j,cur+i);
      }
    }
    function tube(rows,n,colour){
      const start=ff.length;
      rows.forEach(([d,x,y,w,b],j)=>{
        for(let i=0;i<n;i++){
          const a=turn*i/n;
          pt(V(x+w*sin(a),y+b*cos(a),-d),typeof colour==='function'?colour(j,a):colour,sin(a),1.8*d,cos(a)*.07);
        }
        if(j)band(ff.length-2*n,n,true)
      });
      for(let i=1,e=ff.length-n;i<n-1;i++)idx.push(start,start+i+1,start+i,e,e+i,e+i+1);
    }
    function ell(x,y,z,rx,ry,rz,c,n=12){
      tube([-1.57,-1.17,-.72,-.39,0,.39,.72,1.17,1.57].map(a=>[-z+rz*sin(a),x,y,rx*cos(a),ry*cos(a)]),n,c)
    }
    function blade(p,q,n,w,c,lift=0,twist=0,long=false,bend=.0018){
      const line=q.clone().sub(p),side=line.clone().cross(n).normalize(),normal=side.clone().cross(line).normalize();
      const seed=A(-5,5),skew=A(-.285,.285),curl=A(-.21,.24),hs=long?vLong:vShort;
      let i=0;
      for(const [t,width] of (long?sLong:sShort)){
        const mid=p.clone().addScaledVector(line,t).addScaledVector(normal,lift*sin(t*PI)+curl*w*t*t).addScaledVector(side,w*skew*t*t);
        for(let h of hs){
          const v=h*width*w;
          const ptcol=mul(c,(.75+.27*t)*(1-.15*abs(h))*(1+.063*h)*(h===0?1.065:1));
          const xyz=mid.clone().addScaledVector(side,v).addScaledVector(normal,twist*t*v-.217*w*width*h*h);
          pt(xyz,ptcol,h,t-.25*abs(h)*width,seed,bend*t*t);
        }
        if(i++)band(ff.length-hs.length*2,hs.length)
      }
    }
    function wisp(p,q,n,w,c,bow,amp=.004){
      if(tips)return tips.wisp(p,q,n,w,c,bow,amp);
      w*=1.33;
      const s=q.clone().sub(p).cross(n).normalize();
      let i=0,seed=A(-3,3);
      for(let j=0;j<=10;j++){
        const t=j*.1,v=(.91+.092*sin(t*3.1))*Math.pow(1.001-t,.55);
        const mid=p.clone().lerp(q,t).addScaledVector(n,bow*(sin(t*PI)+.102*sin(t*turn+seed)*sin(t*PI)));
        for(let h of [-1,1])pt(mid.clone().addScaledVector(s,h*w*v),mul(c,.94+t*.15),h,t,seed,amp*t*t);
        if(i++)band(ff.length-4,2);
      }
    }
    function bake(parent,name,pivot){
      const g=new T.BufferGeometry();
      for(const [name,arr,size] of [['position',xyz,3],['vane',barb,3],['pigment',pig,3],['flex',ff,1]]){
        g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
      }
      const f=name.includes('右翼')?1:name.includes('左翼')?-1:0;
      g.setAttribute('fold',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(f),1));
      g.setIndex(idx);g.computeVertexNormals();if(pivot)g.translate(-pivot.x,-pivot.y,-pivot.z);
      const mesh=new T.Mesh(g,soft?down:mat);mesh.name=name;mesh.frustumCulled=false;
      parent.add(mesh);if(tips&&tips.length)tips.bake(mesh,name+' · 风翎',pivot);return mesh;
    }
    return {pt,band,tube,ell,blade,wisp,bake,get length(){return ff.length}};
  }
  const BODY=[[.34,-.021,-.57,.19,.135],[.53,-.022,-.556,.274,.203],[.72,-.023,-.547,.312,.225],[.86,-.018,-.547,.317,.23],[1,-.011,-.539,.278,.199],[1.131,0,-.532,.197,.152],[1.245,.012,-.505,.118,.100],[1.299,.016,-.489,.067,.063]];
  const NECK=[[1.097,.006,-.462,.118,.112],[1.205,.022,-.447,.096,.091],[1.342,.052,-.442,.079,.077],[1.493,.081,-.435,.068,.067],[1.682,.116,-.424,.064,.063],[1.837,.142,-.407,.059,.061],[1.947,.16,-.376,.062,.064],[2,.162,-.364,.050,.049]];
  const hinge=V(.009,-.461,-1.107),head=V(.16,-.376,-1.947);
  const neck=group(rig,'鹤 · 项',hinge),eye=group(neck,'鹤 · 颅',head.clone().sub(hinge));
  {
    const s=forms();s.tube(BODY,30,mul(ash,.79));
    for(let j=0;j<10;j++)for(let i=-16;i<=16;i++){
      const a=(i+.5*(j%2)+A(-.325,.325))*.078,d=.701+.061*j+A(-.025,.025);
      const [p,n]=at(BODY,d,a,.003+.0012*j);
      const [q]=at(BODY,d-A(.18,.274),a*1.23+A(-.053,.053),.015+.00125*j);
      s.blade(p,q,n,A(.013,.023),mul(choose(pearl),A(.93,1.065)),A(.003,.017),A(-.29,.29),true,.0035);
    }
    for(let i=0;i<515;i++){
      const a=A(-1.31,1.31),[p,n]=at(BODY,A(.73,1.26),a,.014);
      const q=p.clone().add(V(A(-.017,.017)+.076*sin(a),.006,A(.092,.178))).addScaledVector(n,A(.005,.034));
      s.wisp(p,q,n,A(.0007,.0018),choose(pearl),A(.003,.012),A(.001,.0034));
    }
    s.bake(rig,'鹤 · 肩背');
  }
  {
    const s=forms();s.tube(NECK,40,(j,a)=>cos(a)>(.54+.026*j)?mul(ash,.95):ink);
    for(let j=0;j<17;j++)for(let i=-10;i<=10;i++){
      let d=1.16+.0486*j+A(-.016,.016),a=(i+.5*(j%2)+A(-.21,.21))*.163;
      let [p,n]=at(NECK,d,a,.001),[q]=at(NECK,d-A(.092,.153),a*1.135+A(-.075,.075),.006);
      let c=cos(a)>.606+A(-.049,.049)?choose([ivory,milk]):choose([black,ink]);
      s.blade(p,q,n,A(.0054,.0092),c,A(.001,.003),A(-.16,.16),false,.0019);
      if(A()<.62)s.wisp(p,q.clone().addScaledVector(n,.007),n,.00096,c,.005,.0022);
    }
    // Silk lifted off the leading edges of the scapulars.
    for(let i=0;i<44;i++){
      let a=choose([-1,1])*A(.32,1.2),[p,n]=at(NECK,A(1.1,1.39),a,.008);
      let q=p.clone().addScaledVector(n,A(.005,.015)).add(V(A(.017,.041)*sin(a),A(-.012,.01),A(.082,.136)));
      s.wisp(p,q,n,A(.0008,.00162),mul(choose(pearl),A(.99,1.315)),A(.003,.011),A(.001,.004));
    }
    s.bake(neck,'鹤 · 颈羽',hinge);
  }
  {
    const s=forms();
    const skull=[[-.078,0,-.015,.019,.026],[-.058,0,-.009,.047,.054],[-.036,0,.001,.065,.066],[-.007,0,.006,.073,.072],[.026,0,.009,.072,.068],[.058,0,.006,.06,.055],[.086,0,-.002,.042,.037],[.109,0,-.008,.034,.022]];
    s.tube(skull,32,(j,a)=>j>=4&&cos(a)<.64?black:cos(a)>.25?ivory:ink);
    for(let i=0;i<167;i++){
      const d=A(-.034,.082),a=A(-1.82,1.82);
      let [p,n]=at(skull,d,a,.002),[q]=at(skull,Math.max(-.077,d-A(.028,.06)),a+A(-.11,.11),.008);
      s.blade(p,q,n,.0077,(d<.024&&cos(a)>.13)||cos(a)>.59?ivory:black,.003,A(-.2,.2),false,.00036);
    }
    const cap=[[-.063,0,.047,.014,.008],[-.045,0,.052,.045,.014],[-.024,0,.059,.057,.021],[.006,0,.062,.059,.024],[.031,0,.062,.055,.022],[.049,0,.058,.048,.014],[.066,0,.046,.026,.009],[.07,0,.04,.012,.008]];
    s.tube(cap,32,(j,a)=>mul(vermilion,.82+.24*cos(a)+.126*sin(17*a+2*j)));
    for(let i=0;i<127;i++){
      let d=A(-.05,.055),a=A(-1.68,1.68),[p,n]=at(cap,d,a,.001);
      let [q]=at(cap,Math.max(-.063,d-A(.011,.023)),a+.09,.002);
      s.wisp(p,q,n,.00136,mul(vermilion,A(.81,1.28)),.0019,.00013);
    }
    s.tube([[.065,0,-.001,.033,.017],[.095,0,-.004,.034,.019],[.145,0,-.001,.024,.015],[.235,0,.004,.011,.008],[.307,0,.004,.002,.0019],[.316,0,.002,.00035,.00035]],14,(j,a)=>mul(horn,.47+.72*Math.max(0,cos(a))));
    s.tube([[.082,0,-.019,.029,.013],[.12,0,-.018,.027,.011],[.178,0,-.012,.019,.008],[.255,0,-.004,.008,.004],[.309,0,.001,.0005,.0005]],12,mul(horn,.31));
    for(let k of [-1,1]){
      s.ell(k*.03,-.002,-.119,.0014,.004,.015,black,8);
      s.ell(k*.065,.014,-.045,.006,.0115,.0127,black);
      s.ell(k*.068,.014,-.045,.005,.0085,.0089,[.73,.317,.049]);
      s.ell(k*.07,.014,-.045,.005,.005,.0057,[.002,.003,.004]);
      s.ell(k*.074,.0165,-.043,.0017,.0017,.0017,milk,8);
    }
    s.bake(eye,'鹤 · 丹顶与喙');
  }
  const AIR=[[-.123,-.023,-.01,.235,.078],[.04,0,0,.272,.094],[.214,.01,.021,.288,.089],[.43,.047,.034,.304,.078],[.649,.092,.009,.316,.072],[.867,.145,-.018,.307,.063],[1.067,.195,-.048,.29,.048],[1.314,.236,-.048,.24,.037],[1.601,.291,-.086,.208,.013],[1.91,.278,-.121,.16,.006],[2.15,.25,-.14,.11,.004]];
  function wing(side){
    const s=forms();
    for(let i=0;i<AIR.length;i++){
      let [d,y,z,ch,h]=AIR[i];
      for(let j=0;j<20;j++){
        let a=j*turn/20;
        s.pt(V(side*d,y+h*cos(a),z+ch*sin(a)),sin(a)>.48?[.023,.03,.046]:shade);
      }
      if(i)s.band(s.length-40,20,true,side>0);
    }
    function shell(span,v,h){
      let [,cy,cz,ch,th]=interp(AIR,span);
      return V(side*span,cy+th*sqrt(Math.max(0,1-v*v))+h,cz+ch*v);
    }
    for(let [k,[v1,v2,count,w,height]] of [[.08,1.27,18,.087,-.001],[-.22,.88,23,.067,.009],[-.45,.59,28,.059,.018],[-.67,.25,35,.045,.022],[-.83,.016,39,.043,.017],[-.966,-.285,45,.036,.011],[-1.022,-.565,55,.03,.004]].entries()){
      for(let i=0;i<count;i++){
        const u=(i+A(-.19,.19)+.48*(k%2))/count,d=-.08+u*1.78;
        const p=shell(d,v1,.004+height),q=shell(d+.097+.267*u+A(-.024,.024),v2+A(-.11,.058),height+.014);
        const c=k?choose(pearl):choose([[.066,.082,.108],[.031,.042,.061],[.051,.062,.08]]),n=V(-.206*side,1,.19*v1).normalize();
        s.blade(p,q,n,w*A(.9,1.18),mul(c,A(.81,1.12)),A(.01,.019),A(-.29,.31),true,A(.002,.006));
        if(k>=2)for(let r=0;r<2;r++){
          s.wisp(p.clone().lerp(q,.19),q.clone().add(V(side*A(-.012,.035),.011,.024)),n,A(.00079,.00143),mul(c,1.26),A(.002,.009),.002);
        }
      }
    }
    // Thin overlapping secondary flight feathers soften the exposed black area on the upstroke.
    for(let i=0;i<42;i++){
      const d=.015+.034*i;
      const c=choose([[.046,.056,.076],[.069,.078,.093],[.032,.043,.059]]);
      const a=shell(d,.415,.0007),b=shell(d+(.141+.114*d),1.29+A(-.08,.08),.011);
      s.blade(a,b,V(-.19*side,1,.07).normalize(),A(.03,.052),mul(c,A(.73,1.28)),.011,.16,true,.0046);
    }
    let o=s.bake(rig,side>0?'鹤 · 右翼':'鹤 · 左翼');
    o.position.set(.184*side,-.468,-.909);return o;
  }
  const arms=[wing(-1),wing(1)];
  function update(t,bank=0,climb=0,speed=10){
    const sh=Math.tan(camera.fov*PI/360)*2,a=camera.aspect;
    root.scale.set(sh*Math.min(1.19,Math.max(.405,(a/1.778)**.80)),sh,1);
    const loading=T.MathUtils.smoothstep(climb,.095,.64);
    const stroke=T.MathUtils.smoothstep(.5+.5*cos(.943*t+.51),.09,.82);
    const fl=.316+.493*stroke+.18*loading;
    const p=t*turn*.708+.26*sin(.88*t);
    const phase=p-.12*cos(p*2.);
    dress.uWingBend.value.set(.267*fl*(sin(phase-.64)-sin(phase)),.41*fl*(sin(phase-1.30)-sin(phase-.64)));
    dress.uWingWave.value=-.158*fl*cos(phase-.36);
    wind.value=(t*6.25)%6283;
    gust.value=.71+Math.min(1.1,Math.max(0,speed)/50);
    const roll=.043*sin(.771*t+.33)+.026*sin(.365*t-1.55)+bank*.219;
    rig.position.set(.008*sin(.91*t),-.008+.007*cos(.904*t)-.022*fl*sin(phase-.62),0);
    rig.rotation.set(.0052*cos(p),.018*sin(.741*t),roll);
    neck.rotation.set(.023*sin(t*1.21)-.014*fl*cos(p)+.042*climb,.112*sin(.502*t-.48)+.257*bank,-.046*sin(.871*t));
    eye.rotation.set(-.027+.046*sin(1.18*t)+.018*cos(p),-.635-.111*sin(.613*t+.4)-.042*sin(.32*t)+.103*bank,-.8*roll+.063*sin(1.28*t));
    for(let i=0;i<2;i++){
      const side=i*2-1,swing=phase+.04*side,bow=.509*fl*(sin(swing)-.057*cos(swing*2))*(1.-.16*dress.uRoom.value);
      arms[i].rotation.set(-.077*fl*cos(swing-.69),-.031*side*cos(swing),side*(.052+bow)+.079*sin(.634*t+.93)+bank*.114);
    }
  }
  // The dedicated close camera follows the same sunlight and receives the same world shadow map.
  const inverseQ=new T.Quaternion();
  function lighting(cam,sun,arches){
    const pos=cam.position;
    dress.uLightSpace.value.multiplyMatrices(sun.shadow.matrix,cam.matrixWorld);
    dress.uShadow.value=sun.shadow.map?.texture;
    inverseQ.copy(cam.quaternion).invert();
    dress.uSun.value.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(inverseQ);
    dress.uSkyUp.value.set(0,1,0).applyQuaternion(inverseQ);
    let sky=0;
    for(const g of arches){
      if(pos.y>g.y0)continue;
      const q=Math.min(g.halfD-Math.abs(g.z-pos.z),g.halfW-Math.abs(g.x-pos.x));
      sky=Math.max(sky,T.MathUtils.smoothstep(q,-14,10)*(1-T.MathUtils.smoothstep(g.y0-pos.y,39,94)));
    }
    dress.uRoom.value=sky;
    dress.uFog.value=T.MathUtils.smoothstep(-pos.z,173,228)*T.MathUtils.smoothstep(pos.y,78,124)*(1.-T.MathUtils.smoothstep(pos.y,132,177));
  }
  update(0);return {root,update,lighting};
};
