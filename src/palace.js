/* 云津殿 · metres, Y up, platform centre at (0,0,0), entrance +Z.
 * The whole building, including the lights, can be inverted at its root.
 * Rigid batching follows the local village.js convention. No assets or I/O. */
window.buildHall = function buildHall(T, opt = {}) {
  const far = opt.level === 1, hall = new T.Group();
  hall.name = far ? '云津殿 · 远' : '云津殿';
  const V = T.Vector3, Q = T.Quaternion, pi = Math.PI, half = pi/2;
  const Y = new V(0,1,0), I = new Q(), turn = new Q();
  const gold=0xffcf75, old=0xbf762d, pale=0xffe3a0, wood=0x561f21,
    red=0xb43725, cinnabar=0xe06038, ink=0x152b36, jade=0x197273,
    blue=0x144455, verdigris=0x57b69e, stone=0xe3d8bf;
  const porcelain=0x68bfcd, tile=0x296d8f, shadow=0x0a2239;
  const batches = [], shapes = new Map(), colors = new Map();
  function batch(name, settings) {
    const b={name,settings,p:[],n:[],c:[],i:[]};
    batches.push(b);
    return b;
  }
  const paint=batch('朱漆与石台',{roughness:.74,metalness:.04});
  const brass=batch('鎏金',{roughness:.31,metalness:.39,side:T.DoubleSide});
  const glaze=batch('碧瓦与檐底',{roughness:.30,metalness:.073,side:T.DoubleSide});
  const paper=batch('窗纱',{roughness:.85,emissive:0xff761b,emissiveIntensity:.53});
  const flame=batch('宫灯',{roughness:.72,emissive:0xff5910,emissiveIntensity:1.66});
  function color(c) {
    if(!colors.has(c)) colors.set(c,new T.Color(c));
    return colors.get(c);
  }
  function shape(key,make) {
    if(!shapes.has(key)) shapes.set(key,make());
    return shapes.get(key);
  }
  const unit=shape('block',()=>new T.BoxGeometry());
  const M=new T.Matrix4(), N=new T.Matrix3(), p=new V(), n=new V(), q=new Q();
  function add(g,x,y,z,w,h,d,c,b,rot=I) {
    const start=b.p.length/3, rgb=color(c);
    M.compose(p.set(x,y,z).applyQuaternion(turn),q.multiplyQuaternions(turn,rot),n.set(w,h,d));
    N.getNormalMatrix(M);
    const a=g.attributes.position, norm=g.attributes.normal;
    for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(M);
      n.fromBufferAttribute(norm,j).applyMatrix3(N).normalize();
      b.p.push(p.x,p.y,p.z); b.n.push(n.x,n.y,n.z); b.c.push(rgb.r,rgb.g,rgb.b);
    }
    if(g.index) for(let j=0;j<g.index.count;j++) b.i.push(start+g.index.getX(j));
    else for(let j=0;j<a.count;j++) b.i.push(start+j);
  }
  function block(x,y,z,w,h,d,c,b=paint,roll=0){
    add(unit,x,y,z,w,h,d,c,b,roll ? new Q().setFromAxisAngle(new V(0,0,1),roll) : I);
  }
  function column(x,y,z,r,h,c,b=paint,sides=far?6:12,top=1,rot=I) {
    const g=shape('c'+sides+'/'+top,()=>new T.CylinderGeometry(top,1,1,sides));
    add(g,x,y,z,r,h,r,c,b,rot);
  }
  function bead(x,y,z,w,h,d,c,b=brass){
    const g=shape('gem',()=>new T.SphereGeometry(1,far?5:8,far?3:5));
    add(g,x,y,z,w,h,d,c,b);
  }
  function rod(a,b,r,c,mat=brass,top=1,sides=6){
    const u=new V(...a), v=new V(...b).sub(u), len=v.length();
    if(len<.0001) return;
    u.addScaledVector(v,.5);
    column(u.x,u.y,u.z,r,len,c,mat,sides,top,new Q().setFromUnitVectors(Y,v.normalize()));
  }
  function pipe(points,r,c,b=brass,count=points.length-1,sides=far?4:6) {
    const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
    const g=new T.TubeGeometry(curve,count,r,sides);
    add(g,0,0,0,1,1,1,c,b);
    g.dispose();
  }
  function around(fn) {
    for(let k=0;k<4;k++) {
      turn.setFromAxisAngle(Y,k*half);
      fn(k,k%2===1);
    }
    turn.identity();
  }
  // Grid surfaces get independent, smooth normals before joining the rigid batch.
  function sheet(cols,rows,sample,mat,reverse=false) {
    const pts=[],indices=[],rgb=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const [x,y,z,c,shade=1]=sample(i/cols,j/rows,i,j);
      const col=color(c);
      pts.push(x,y,z); rgb.push(col.r*shade,col.g*shade,col.b*shade);
      if(!i || !j) continue;
      const a=j*(cols+1)+i, b=a-1, d=a-cols-1, e=d-1;
      if(reverse) indices.push(e,d,a,e,a,b);
      else indices.push(e,b,a,e,a,d);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    const base=mat.c.length;
    add(geo,0,0,0,1,1,1,0xffffff,mat);
    for(let j=0;j<rgb.length;j++) mat.c[base+j]=rgb[j];
    geo.dispose();
  }
  // Stepped marble plinth, its top is the outdoor colonnade floor.
  block(0,.13,0,16,.26,12,stone);
  block(0,.36,0,15.6,.22,11.6,0x938e86);
  block(0,.52,0,15.93,.17,11.93,0xf5e8d3);
  if(!far) {
    block(0,.407,0,15.77,.046,11.77,old,brass);
    around((k,side)=>{
      const z=side?7.79:5.79, bays=side?5:7;
      for(let i=0;i<bays;i++) {
        const x=2*i-bays+1;
        block(x,.317,z,1.78,.106,.072,0xc7ba9d);
        block(x,.325,z+.054,.112,.112,.052,gold,brass,pi/4);
      }
    });
    for(let i=0;i<4;i++) block(0,.075+i*.15,6.84-.25*i,4.05,.15,.29,stone);
  }
  function lantern(x,y,z,r) {
    const h=r*1.26, y0=y-h-r*1.5;
    column(x,y-.77*r,z,.024,1.55*r,old,brass,5);
    bead(x,y0,z,r,h,r,0xffbb4c,flame);
    if(far) return;
    for(const s of [-1,1]) {
      column(x,y0+s*.91*h,z,r*.58,r*.24,wood,paint,8);
      column(x,y0+s*.84*h,z,r*.63,r*.085,gold,brass,8);
    }
    for(let i=0;i<8;i++) {
      const a=i*pi/4;
      const points=[-.86,-.48,0,.48,.86].map(t=>{
        const R=r*1.02*Math.sqrt(1-t*t);
        return [x+R*Math.sin(a),y0+t*h,z+R*Math.cos(a)];
      });
      pipe(points,.012,old,brass,4,3);
    }
    column(x,y0-h-.45*r,z,.023,.96*r,gold,brass,5);
    bead(x,y0-h-.64*r,z,.22*r,.26*r,.22*r,gold);
    column(x,y0-h-1.48*r,z,.17*r,1.34*r,red,paint,7,.52);
  }
  function bracket(x,z,y,s) {
    const part=(dx,dy,dz,w,h,d,c,b)=>block(x+s*dx,y+s*dy,z+s*dz,s*w,s*h,s*d,c,b);
    part(0,.09,0,.76,.25,.75,blue);
    part(0,.30,.12,1.22,.225,.56,0x2e9185);
    part(0,.49,.39,.41,.24,1.35,red);
    part(0,.74,.53,1.74,.231,.54,0x1f6474);
    part(0,.50,1.084,.375,.155,.068,gold,brass);
    if(far) return;
    part(0,.19,0,.8,.063,.801,gold,brass);
    part(0,.64,.98,.54,.17,.51,jade);
    part(0,.82,1.09,.88,.22,.44,red);
    part(0,.85,1.325,.43,.092,.06,pale,brass);
    part(0,1.014,1.08,1.16,.168,.43,0x287d85);
    part(0,1.089,1.102,1.2,.048,.47,gold,brass);
    for(const sign of [-1,1]) {
      part(.44*sign,.476,.1,.285,.18,.45,verdigris);
      part(.44*sign,.629,.39,.232,.17,1.09,blue);
      part(.44*sign,.63,.947,.207,.135,.036,gold,brass);
      part(.675*sign,.88,.46,.27,.143,.53,jade);
      part(.675*sign,.958,.46,.293,.05,.565,gold,brass);
      part(.76*sign,.758,.866,.227,.154,.16,cinnabar);
      part(.76*sign,.758,.957,.16,.112,.041,pale,brass);
      block(x+s*sign*.44,y+s*.171,z+.16*s,.83*s,.099*s,.156*s,cinnabar,paint,sign*.50);
    }
  }
  // Seven front bays and a recessed wall allow parallax through the colonnade.
  function storey(upper) {
    const X=upper?5:7, Z=upper?3:5, base=upper?7.76:.61;
    const cap=upper?8.91:4.80, s=upper?.73:1, inset=upper?.36:1.04;
    const h=cap-base;
    block(0,base+h/2,0,2*(X-inset),h,2*(Z-inset),wood);
    block(0,cap+.47*s,0,2*X+.8*s,1.13*s,2*Z+.8*s,ink);
    // The eaves rise away from the bracket purlins. Close the attic well
    // behind them without flattening the open shadow below the projecting tips.
    const soffit=upper?10.72:6.58;
    block(0,(cap+soffit)/2,0,2*X-.34,soffit-cap,2*Z-.34,wood);
    block(0,cap+1.11*s,0,2*X-.16,.16*s,2*Z-.16,blue);
    if(!far) block(0,cap+1.19*s,0,2*X-.15,.035*s,2*Z-.15,old,brass);
    around((k,side)=>{
      const W=side?Z:X, D=side?X:Z, z=D-inset, span=(W-inset)*2/W;
      block(0,cap-.087*s,D,2*W+.23,.31*s,.39*s,red);
      block(0,cap+.997*s,D+.65*s,2*W+2.06*s,.17*s,.54*s,jade);
      if(!far) {
        block(0,cap-.234*s,D+.012,2*W+.32,.064*s,.42*s,gold,brass);
        block(0,cap+.921*s,D+.83*s,2*W+2.1*s,.04,.27*s,gold,brass);
      }
      for(let i=0;i<=W;i++) {
        const x=i*2-W;
        // A corner has two facing sets of brackets but only one column.
        if(i<W) {
          column(x,base+h/2,D,.234*s,h,red,paint,far?6:14,.87);
          if(!far) {
            column(x,base+.11*s,D,.335*s,.22*s,stone,paint,12,.86);
            for(const off of [.235,.34,h/s-.41,h/s-.31])
              column(x,base+off*s,D,.246*s,.056*s,gold,brass,12);
            column(x,cap-.17*s,D,.251*s,.19*s,wood);
          }
        }
        bracket(x,D,cap,s);
        if(i===W) break;
        const center=(i-(W-1)/2)*span, gate=!upper&&k===0&&Math.abs(center)<.01;
        const cy=base+h*(upper?.52:.56), wh=h*(upper?.69:.65), ww=span*.83;
        block(center,cy,z+.024,ww,wh,.06,gate?0x853420:((i+k)%3?0xffbd5a:0xf28431),gate?paint:paper);
        if(!far) {
          for(const sign of [-1,1]) {
            block(center+sign*ww*.5,cy,z+.086,.083,wh+.16,.09,red);
            block(center,cy+sign*wh*.5,z+.092,ww,.086,.118,cinnabar);
            block(center,cy+sign*wh*.454,z+.105,ww,.024,.057,old,brass);
          }
          if(gate) {
            block(center,cy,z+.07,.045,wh,.07,ink);
            for(const sign of [-1,1]) {
              for(let a=0;a<3;a++) for(let j=0;j<6;j++)
                block(sign*(.136+a*.2),cy+.38*(j-2.5),z+.08,.066,.066,.066,gold,brass,pi/4);
              bead(sign*.15,cy,z+.119,.073,.096,.061,gold);
            }
          } else {
            for(let j=-4;j<=4;j++)
              block(center+ww*j*.096,cy,z+.084,j%4?.028:.055,wh,.05,wood);
            for(let j=-3;j<=3;j++)
              block(center,cy+wh*j*.12,z+.081,ww,j%3?.029:.055,.06,wood);
            if(!upper) {
              block(center,cy,z+.121,.48,.48,.053,gold,brass,pi/4);
              block(center,cy,z+.16,.371,.371,.051,wood,paint,pi/4);
              block(center,cy,z+.19,.168,.168,.048,0xffb941,paper,pi/4);
              block(center,base+.48,z+.012,ww,.62,.072,red);
              block(center,base+.48,z+.056,ww-.14,.47,.026,wood);
            }
          }
          block(x+1,cap-.069*s,D+.202*s,.165*s,.165*s,.062,gold,brass,pi/4);
        }
        if(!upper && (i===0||i===W-1||(!far&&!side&&(i===2||i===4))))
          lantern(x+1,cap-.24,D+.03,.272);
      }
    });
  }
  storey(false);
  storey(true);
  // The four faces of each roof share hip curves. The tile crowns and valleys
  // sit on the roof itself, so a close overhead flight never sees a flat print.
  function roof(upper) {
    const x=upper?7.91:9.84, z=upper?5.91:7.84;
    // Leave a narrow slot inside the ridge cap to keep hip triangles nonzero.
    const rx=upper?2.31:4.54, rz=upper?.086:2.54;
    const y=upper?9.82:6.03, rise=upper?2.96:2.14, lift=upper?1.02:1.15;
    around((k,side)=>{
      const width=side?z:x, depth=side?x:z, rw=side?rz:rx, rd=side?rx:rz;
      // LOD keeps relief: neighbouring tile runs merge into one broader crown.
      const ribs=2*Math.round(width*(far?1:2)), stride=far?3:6;
      const cuts=stride*ribs, rows=far?4:9;
      function point(u,t,h=0,out=0){
        return [u*(rw+(width-rw)*t),
          y+rise*(1-t)**1.82+lift*t**2.45*Math.abs(u)**4.6+h,
          rd+(depth-rd)*t+out];
      }
      // A convex barrel with a deeply shaded groove and a shallow pan between
      // barrels. Each pair of near rows forms one overlapping course of tiles.
      const heights=far?[.187,.003,.031]:[.15,.107,.009,.019,.008,.104];
      const tints=far?[0x62bbd2,shadow,0x22567e]:[porcelain,tile,shadow,0x255475,0x08192c,0x3987a2];
      sheet(cuts,far?rows:2*rows,(f,t,i,j)=>{
        const r=i%stride, lap=!far&&j%2===1;
        if(lap) t+=.035;
        const run=(rw+(width-rw)*t)/width;
        const h=heights[r]*run+(lap?.037*run:0);
        const d=.84+.15*t+.07*Math.cos(Math.floor((i+1)/stride)*1.92)+.04*Math.cos(j*3.6);
        return [...point(2*f-1,t,h),tints[r],d*(lap?1.095:.87)];
      },glaze);
      sheet(far?8:24,rows,(f,t)=>[...point(2*f-1,t,-.244),wood],glaze,true);
      const edgeN=far?10:36;
      const edge=(offset,out)=>Array.from({length:edgeN+1},(_,j)=>point(2*j/edgeN-1,1,offset,out));
      sheet(far?ribs:2*ribs,3,(f,t,i,j)=>[...point(2*f-1,1,-t*.293),
        [old,i%2?0x075264:0x76baab,i%2?wood:0xbc3a20,old][j]],glaze,true);
      pipe(edge(.005,.018),.091,gold,brass);
      const disc=new Q().setFromAxisAngle(new V(1,0,0),half);
      if(far) {
        const cap=shape('tile-cap',()=>new T.CircleGeometry(.205,6));
        for(let i=1;i<ribs;i++){
          const [a,b,d]=point(2*i/ribs-1,1,.042,.126);
          add(cap,a,b,d,1,1,1,pale,brass);
        }
      }
      if(!far) {
        pipe(edge(-.293,.01),.052,pale,brass);
        pipe(edge(-.223,.012),.052,cinnabar,paint);
        for(let i=1;i<ribs;i++){
          const u=2*i/ribs-1;
          const [a,b,d]=point(u,1,.045,.11);
          column(a,b,d,.136,.17,gold,brass,9,1,disc);
          column(a,b,d+.086,.095,.027,0x8c401e,brass,8,1,disc);
          column(a,b,d+.111,.055,.036,pale,brass,6,1,disc);
          const [e,f,g]=point(u+1/ribs,1,-.161,.053);
          block(e,f,g,.115,.115,.065,gold,brass,pi*.25);
          if(i%2===0) {
            const ang=Array.from({length:5},(_,j)=>point(u,.42+.145*j,-.255));
            pipe(ang,.067,i%4?red:cinnabar,paint,4,5);
          }
        }
      }
      // One hip per face. The last two points project beyond the fascia.
      const hip=Array.from({length:rows+1},(_,j)=>point(1,j/rows,.128));
      hip.push([width+.082,y+lift+.224,depth+.092]);
      pipe(hip,.201,far?gold:0xd28b34,brass,far?5:15);
      if(!far) {
        pipe(hip.map(([a,b,d])=>[a,b+.136,d]),.103,pale,brass,15);
        pipe(hip.map(([a,b,d])=>[a-.146,b+.039,d+.146]),.045,gold,brass,15);
        pipe(hip.map(([a,b,d])=>[a+.146,b+.039,d-.146]),.045,gold,brass,15);
      }
      const tail=point(1,1,.11);
      rod(tail,[width+.11,y+lift+.56,depth+.124],.155,gold,brass,.07);
      if(!far) {
        // Small crouched ridge guardians, facing the eaves.
        for(let j=0;j<4;j++) {
          const [a,b,d]=point(1,.925-j*.067,.302);
          const s=1-j*.087;
          bead(a,b+.055,d,.135*s,.168*s,.136*s,gold);
          bead(a+.085,b+.222*s,d+.084,.114*s,.107*s,.115*s,pale);
          rod([a-.085,b+.069,d-.08],[a-.145,b+.31*s,d-.145],.058,gold,brass,.08,5);
          rod([a+.075,b+.248*s,d+.08],[a+.033,b+.41*s,d+.02],.053,old,brass,.08,5);
        }
        const a=width-.25, b=depth-.25, h=y+lift-.52;
        rod([a,h+.25,b],[a,h-.43,b],.021,old);
        column(a,h-.51,b,.151,.23,gold,brass,8,.44);
        bead(a,h-.627,b,.059,.082,.059,pale);
        column(a,h-.891,b,.052,.446,red,paint,6,.34);
      }
    });
  }
  roof(false);
  roof(true);
  // Main ridge, paired upturned gilded tails and a lotus-shaped centre finial.
  block(0,12.927,0,4.81,.376,.414,old,brass);
  block(0,13.135,0,4.95,.134,.485,gold,brass);
  if(!far) {
    for(const s of [-1,1]){
      block(0,12.945,.212*s,4.66,.178,.028,jade);
      for(let i=-6;i<=6;i++) block(i*.332,12.95,.232*s,.121,.121,.034,pale,brass,pi/4);
    }
  }
  for(const s of [-1,1]) {
    const f=(x,y,z=0)=>[s*x,y,z];
    const crest=[f(2.03,13.07),f(2.38,13.13),f(2.59,13.4),f(2.64,13.77),f(2.53,14.046),f(2.27,14.19)];
    for(let j=0;j<5;j++) rod(crest[j],crest[j+1],.253-.042*j,gold,brass,.87,far?5:10);
    bead(s*2.43,13.18,0,.323,.323,.289,gold);
    if(!far) {
      for(const side of [-1,1]){
        bead(s*2.32,13.27,.248*side,.063,.063,.049,ink,paint);
        pipe(crest.map(([x,y],j)=>[x,y-.089,(.249-.044*j)*side]),.043,pale,brass,10);
        for(let j=0;j<4;j++)
          rod(f(2.56,13.19+j*.161,.109*side),f(2.96-j*.024,13.31+j*.223,.146*side),.107,old,brass,.07);
      }
      rod(f(2.39,13.11),f(2.006,13.142),.19,gold,brass,.7,8);
    }
  }
  column(0,13.233,0,.29,.184,old,brass,10,.69);
  bead(0,13.393,0,.163,.18,.163,pale);
  column(0,13.651,0,.085,.36,gold,brass,8,.05);
  for(const b of batches) {
    const geo=new T.BufferGeometry();
    for(const [key,src] of [['position',b.p],['normal',b.n],['color',b.c]])
      geo.setAttribute(key,new T.Float32BufferAttribute(src,3));
    geo.setIndex(b.i);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const material=new T.MeshStandardMaterial({vertexColors:true,...b.settings});
    const mesh=new T.Mesh(geo,material);
    mesh.name=b.name;
    mesh.receiveShadow=mesh.castShadow=b!==flame&&b!==paper;
    hall.add(mesh);
  }
  for(const geo of shapes.values()) geo.dispose();
  return hall;
};
