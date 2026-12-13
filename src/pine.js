// D1 · 天游松与悬崖。Local origin at the root collar, Y up, front +Z.
// Each call owns one indexed geometry, one material, and an independent seed.
(() => {
  'use strict';
  const {sin,cos,PI}=Math, tau=2*PI;
  function sculpt(T,seed,name){
    const V=T.Vector3, p=[],c=[],idx=[],palette=new Map();
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const jitter=()=>rand()-.5;
    function pt(v,col,t=1){
      if(!palette.has(col))palette.set(col,new T.Color(col));
      const k=palette.get(col);
      c.push(k.r*t,k.g*t,k.b*t);
      return p.push(v.x,v.y,v.z)/3-1;
    }
    function face(a,b,d,col,t=1){
      idx.push(pt(a,col,t),pt(b,col,t),pt(d,col,t));
    }
    function finish(scale,offset){
      const g=new T.BufferGeometry();
      for(const [k,v] of [['position',p],['color',c]]) g.setAttribute(k,new T.Float32BufferAttribute(v,3));
      if(scale)g.scale(...scale);
      if(offset)g.translate(...offset);
      g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
      const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
      const mesh=new T.Mesh(g,mat),root=new T.Group();
      root.name=name;mesh.name=name+' · 实体';mesh.castShadow=mesh.receiveShadow=true;
      root.add(mesh);return root;
    }
    // Parallel transport keeps the bark furrows continuous through hooked branches.
    function limb(knots,n=7,steps=2,col=0x49352d){
      const curve=new T.CatmullRomCurve3(knots.map(k=>new V(k[0],k[1],k[2])));
      const length=(knots.length-1)*steps;
      let u=curve.getTangent(0).cross(new V(.37,.18,.9)).normalize();
      const phase=rand()*tau, ridges=Array.from({length:n},()=>jitter());
      let prev,center,oldBark;
      for(let j=0;j<=length;j++){
        const t=j/length,s=curve.getPoint(t),dir=curve.getTangent(t),ring=[],bark=[];
        const k=Math.min(knots.length-2,Math.floor(j/steps)),f=j/steps-k;
        const r=knots[k][3]*(1-f)+knots[k+1][3]*f;
        u.addScaledVector(dir,-dir.dot(u)).normalize();
        const v=dir.clone().cross(u);
        for(let i=0;i<n;i++){
          const a=i*tau/n+phase+.24*sin(5*t)+.53*t;
          const grain=.23*ridges[i]+.063*sin(6*a+7*t)+.037*jitter();
          const off=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
          const tint=off.y>.42&&n>=10&&rand()<.15?0x686044:col;
          const point=s.clone().addScaledVector(off,r*(1+grain));
          ring.push(pt(point,tint,
            (.79+grain*2.45+.22*off.y+.20*jitter())*(j===0?.68:1)));
          if(n>=14)bark.push(point);
        }
        if(j===0||j===length)center=pt(s,col);
        for(let i=0;i<n;i++){
          const h=(i+1)%n;
          if(prev)idx.push(prev[i],prev[h],ring[i],prev[h],ring[h],ring[i]);
          if(prev&&n>=14&&r>.07&&sin(i*4.7+j*.93)>.04){
            // Broken flakes catch light along the grain instead of a painted texture.
            const drift=.22+.12*sin(j+i);
            const a=oldBark[i].clone().lerp(oldBark[h],drift);
            const b=bark[i].clone().lerp(bark[h],drift+.06);
            const peak=a.clone().lerp(b,.58).addScaledVector(bark[i].clone().sub(s),.042);
            const l=a.clone().lerp(b,.34).lerp(bark[i],.49);
            const q=a.clone().lerp(b,.59).lerp(oldBark[h],.51);
            face(l,a,peak,0x291f1b);face(a,q,peak,0x5e4636);
            face(q,b,peak,0x624f3c);face(b,l,peak,0x3b2e26);
          }
          if(!j)idx.push(center,ring[h],ring[i]);
          if(j===length)idx.push(center,ring[i],ring[h]);
        }
        prev=ring;oldBark=bark;
      }
    }
    return {V,pt,idx,rand,jitter,limb,face,finish};
  }

  window.buildPine=function buildPine(T){
    const {V,pt,idx,rand,jitter,limb,face,finish}=sculpt(T,121308,'虬松 · 迎云');
    // Main spine, low outstretched bough, short counterweight, then lateral fans.
    limb([[0,-.15,0,.93],[.22,.33,-.05,.68],[.27,.88,-.24,.57],[-.23,1.45,-.16,.54],
      [-.84,1.79,.07,.46],[-1.78,1.98,.11,.41],[-2.48,2.38,0,.42],[-3.24,2.61,-.2,.36],
      [-3.93,3.13,-.16,.38],[-4.27,3.68,.08,.28],[-4.10,4.36,.04,.24],
      [-3.79,4.75,-.17,.19],[-3.99,5.44,-.27,.18],[-4.45,5.98,-.12,.128],
      [-4.34,6.48,.12,.089],[-4.61,7.12,.24,.031]],32,5,0x44332e);
    limb([[-3.74,3,-.15,.28],[-4.65,2.83,.04,.26],[-5.24,2.46,.25,.22],
      [-5.87,1.77,.51,.205],[-6.55,1.44,.74,.17],[-7.64,1.47,.76,.15],
      [-8.48,1.24,.51,.114],[-9.3,1.34,.24,.105],[-10.14,1.19,.1,.08],
      [-10.94,1.35,.04,.05],[-11.66,1.76,-.04,.025]],16,4);
    limb([[-2.41,2.31,0,.248],[-1.7,2.64,-.46,.202],[-.72,2.68,-.75,.163],
      [.05,3.08,-.9,.132],[.54,3.54,-1,.105],[1.51,3.44,-.94,.078],[2.49,3.91,-.86,.023]],14,4);
    limb([[-4.14,4.1,.03,.21],[-4.93,4.11,.02,.17],[-5.69,4.56,.38,.14],
      [-6.56,4.52,.73,.121],[-7.26,4.09,.82,.082],[-8,4.14,.95,.046]],14,3);
    limb([[-3.98,5.4,-.26,.15],[-3.23,5.27,-.48,.133],[-2.45,5.54,-.55,.09],
      [-1.62,5.53,-.3,.076],[-.66,5.9,-.33,.042]],11,3);
    for(let i=0;i<13;i++){
      const a=tau*(i+rand()*.52)/13,reach=1.72+rand()*1.3;
      const root=(r,y,t,w)=>[r*cos(a+t)+.14,y,r*sin(a+t),w];
      const w=.18+rand()*.22;
      const b=root(reach*.55,.078,.26,w*.35);
      limb([root(.18,.64+rand()*.32,0,w),root(.66,.26,.14,w*.72),b,
        root(reach*.78,.013,.09,w*.22),root(reach,-.235,-.065,.014)],11,3);
      limb([b,root(reach*.72,.034,.43,.036),root(reach*.93,-.135,.6,.006)],6,2);
    }
    // Old lightning breaks and small dead twigs reveal the silhouette between clouds.
    for(const [x,y,z,dx,dy,dz] of [[.13,1,-.13,.84,.82,.22],[-3,2.6,-.14,.28,1,.2],
      [-5.79,1.91,.45,-.94,.36,.16],[-7.6,1.48,.71,-.62,-.52,0],[-4.26,3.71,.02,-.98,-.15,.51],
      [-3.82,4.74,-.19,.83,-.36,.06],[-1,2.7,-.74,.91,-.26,.13],[-8.51,1.29,.5,-1,-.29,-.22]]){
      const a=[x+.43*dx,y+.61*dy,z+.65*dz,.038];
      limb([[x,y,z,.09],a,[x+.83*dx,y+.63*dy,z+.76*dz,.019],[x+dx,y+dy,z+dz,.007]],7,2,0x553d31);
      limb([a,[a[0]-.09,a[1]+.18,a[2]+.08,.019],[a[0]-.05,a[1]+.31,a[2]+.17,.005]],5,1);
    }
    // A tuft has a dark volume beneath and separate, outward, sun-catching needles.
    function tuft(x,y,z,w,h,d,light){
      const hue=[0x234339,0x24463e,0x2a5043,0x315246,0x244338][Math.floor(rand()*5)];
      const top=pt(new V(x,y+h,z),hue,light*1.48);
      const base=pt(new V(x,y-h*.78,z),0x102922,light*.78);
      const edge=[],rim=[],a0=tau*rand();
      for(let i=0;i<8;i++){
        const a=a0+(i+jitter()*.36)*tau/8,r=1+jitter()*.47;
        const dx=cos(a)*r*w,dz=sin(a)*r*d,dy=h*(jitter()*.59-.08);
        const o=new V(x+dx,y+dy,z+dz);
        edge.push(pt(o,hue,light*(.72+rand()*.55)));
        rim.push(pt(new V(x+.61*dx,y+dy*.5+h*(.56+rand()*.4),z+.61*dz),hue,light*(1+rand()*.54)));
        const span=w*(.19+.19*rand());
        for(let k=0;k<3;k++){
          const b=a+(k-1)*.55+jitter()*.28;
          const q=new V(x+.84*dx,y+dy,z+.84*dz);
          const tip=o.clone().add(new V(cos(b)*span,h*(.17+rand()*.81),sin(b)*span));
          const side=q.clone().add(new V(-sin(b)*.076*w,.12*h,cos(b)*.076*w));
          face(q,side,tip,k===1&&rand()<.19?0x75895a:hue,light*(.75+rand()*.87));
        }
      }
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        idx.push(base,edge[i],edge[j],edge[i],rim[i],edge[j],edge[j],rim[i],rim[j],rim[i],top,rim[j]);
      }
    }
    function pad(start,x,y,z,w,d,tilt=0){
      const [sx,sy,sz]=start;
      const p=[x+(sx-x)*.09,y-.34*w,z+(sz-z)*.12,.033*w];
      const mid=[sx+(x-sx)*.52,sy+(y-sy)*.19,sz+(z-sz)*.43,.049*w];
      limb([[sx,sy,sz,.065*w],mid,[x+(sx-x)*.31,y-.44*w,z+(sz-z)*.23,.04*w],p],8,3);
      for(let i=0;i<8;i++){
        const a=(i+rand()*.44)*tau/8,r=i===0?.03:.49+rand()*.27;
        const dx=r*w*cos(a),dz=r*d*sin(a);
        const ox=x+dx,oy=y+w*(.095-.17*r+.10*jitter())+tilt*dx,oz=z+dz;
        const joint=[p[0]*.54+ox*.46,oy-w*(.19+.08*rand()),p[2]*.54+oz*.46,.017*w];
        limb([p,joint,[ox-.1*dx,oy-.115*w,oz-.1*dz,.012*w],[ox,oy,oz,.006*w]],5,1);
        for(let k=0;k<6;k++){
          const b=k*2.4+a,s=k===0?0:.18+rand()*.12;
          const xx=ox+w*s*cos(b),yy=oy+w*(.063-.35*s+.078*jitter()),zz=oz+d*s*sin(b);
          if(k===2||k===4)limb([joint,[xx,yy-.059*w,zz,.008*w],[xx,yy,zz,.004*w]],4,1);
          tuft(xx,yy,zz,w*(.16+.14*rand()),w*(.064+rand()*.086),d*(.24+.1*rand()),1.04-.49*s+.23*jitter());
        }
      }
    }
    for(const args of [
      [[-4.34,6.48,.12],-4.55,7.45,.22,2.37,1.24,.017],
      [[-4.31,6,-.11],-6.28,6.97,-.55,1.64,1.22,.1],
      [[-4.32,6.45,.12],-2.32,7.04,-.56,1.64,1.18,-.08],
      [[-4.33,6,.02],-4.04,6.72,1.74,1.88,1.28,.067],
      [[-1.63,5.5,-.31],-.88,6.16,-.29,1.54,1.21,-.075],
      [[-2.48,5.54,-.55],-2.86,6.22,-2.16,1.96,1.32,.055],
      [[-4.07,4.35,.04],-5.57,5.67,-1.36,2.15,1.34,.081],
      [[-5.66,4.54,.39],-6.53,5.41,1.69,1.63,1.53,.06],
      [[-7.26,4.09,.82],-8.16,4.66,1.04,1.65,1.23,.13],
      [[-6.57,4.52,.73],-7.58,5.17,-.51,1.38,1.13,.11],
      [[-4.11,4.29,.04],-3.47,5.15,1.69,1.48,1.21,-.05],
      [[-.01,3.06,-.91],.49,4.42,-1.95,1.46,1.05,-.033],
      [[1.51,3.44,-.94],2.43,4.17,-.93,1.42,1.14,-.09],
      [[-.74,2.68,-.74],.12,3.8,.78,1.41,1.19,-.09],
      [[-5.24,2.46,.25],-6.26,3.34,-1.37,1.45,1.34,.018],
      [[-6.52,1.45,.74],-7.89,2.91,.89,1.63,1.19,.12],
      [[-7.64,1.47,.76],-8.94,2.38,2.17,1.47,1.12,.045],
      [[-8.49,1.24,.5],-9.91,2.62,-.61,1.51,1.17,.063],
      [[-9.29,1.34,.24],-10.61,2.08,.82,1.28,1.04,-.015],
      [[-10.93,1.35,.04],-11.84,1.87,-.05,1.19,.89,.03]
    ])pad(...args);
    return finish();
  };

  window.buildCrag=function buildCrag(T){
    const {V,rand,jitter,limb,face,finish}=sculpt(T,283170,'青崖 · 挂萝');
    // Eroded joints run through the strata. Vertical facets share a mineral tone.
    const slate=[0x32434a,0x29383e,0x415054,0x3c4847,0x344449,0x28373e,0x35464b];
    const moss=[0x536344,0x5e6d48,0x445944,0x404f38,0x6e7648];
    const pick=a=>a[Math.floor(rand()*a.length)];
    function rock(x,y,z,w,d,h,a,n,profile,green,base){
      const ca=cos(a),sa=sin(a),cols=[];
      for(let i=0;i<n;i++){
        const ang=(i+.24*jitter())*tau/n,scale=1+jitter()*(n>16?.085:.24);
        cols.push([scale*cos(ang),scale*sin(ang),.87+.45*jitter(),pick(slate),jitter()]);
      }
      let prev;
      for(let k=0;k<profile.length;k++){
        const [t,r,lean]=profile[k];
        const ring=cols.map(([u,v,l,q,f])=>{
          const rx=w*(u*(r+.04*jitter())+lean),rz=d*v*(r+.04*jitter());
          return new V(x+rx*ca-rz*sa,y-t*h+(k?Math.min(.37,h*.081):Math.min(.047,h*.036))*(.72*f+.35*jitter()),z+rz*ca+rx*sa);
        });
        const center=new V(x+lean*w*ca,y-t*h,z+lean*w*sa);
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          if(!prev){
            const cap=green?pick(moss):base;
            face(center,ring[j],ring[i],n>16?0x485442:cap,n>16?.96+.08*rand():.86+.26*rand());
          }else{
            const tone=k===1&&green&&rand()>.33?pick(moss):k===2&&rand()<.12?0x716957:(rand()<.21?cols[i][3]:base);
            const light=(1.12-.69*t)*cols[i][2]*(k===1?1.25:1);
            face(prev[i],prev[j],ring[i],tone,light);
            face(ring[i],prev[j],ring[j],tone,light*(.8+.4*rand()));
          }
          if(k===profile.length-1)face(center,ring[i],ring[j],0x223035,.52);
        }
        prev=ring;
      }
    }
    const stratum=[[0,.88,0],[.044,1,0],[.16,.97,.01],[.21,.88,-.02],[.3,.93,-.02],
      [.57,.8,.04],[.63,.69,.06],[.86,.53,.11],[1,.18,.16]];
    const prism=[[0,.76,0],[.065,.98,0],[.18,1,.03],[.57,.87,.16],[.88,.51,.33],[1,.17,.38]];
    const flake=[[0,.62,0],[.25,1,0],[.74,.9,.05],[1,.48,.12]];
    rock(3.52,-.024,0,6.18,4.51,7.08,0,55,stratum,true,0x26363d);
    // Nested columns fill the gaps at the rim, tapering towards the underside.
    for(let i=0;i<35;i++){
      const a=(i+.35*jitter())*tau/35,ca=cos(a),sa=sin(a);
      const x=3.52+5.39*ca,z=3.91*sa,w=.78+rand()*.44,d=.57+rand()*.42;
      const h=2.41+rand()*2.02+.91*sin(a*5)+.57*cos(a*8);
      const y=-.16+rand()*.21;
      rock(x,y,z,w,d,h,a+PI,8,prism,rand()>.32,pick(slate));
      for(let k=0;k<4;k++){
        const offset=jitter()*d,rad=w*(.63+.22*rand());
        rock(x+ca*rad-sa*offset,y-.08-rand()*.66,z+sa*rad+ca*offset,
          w*(.22+.17*rand()),d*(.15+.22*rand()),h*(.34+.51*rand()),a+PI+.23*jitter(),6,prism,k===0,pick(slate));
      }
      if(i%3===0){
        rock(x-.38*ca,y+.15,z-.38*sa,.76,.51,.34,a,7,flake,true,0x40504a);
      }
    }
    // Small talus clusters, low moss pads and tufts of wind-swept grass.
    for(let i=0;i<109;i++){
      const a=tau*rand(),r=Math.sqrt(rand())*.91;
      const x=3.52+5.77*r*cos(a),z=4.11*r*sin(a);
      if(x*x+z*z<.65)continue;
      const s=.085+rand()*.37,h=s*(.13+.49*rand());
      rock(x,h-.029,z,s,s*(.43+.42*rand()),h+.078,a,7,flake,i%4!==1,pick(slate));
      for(let k=0;k<9;k++){
        const u=x+jitter()*s,v=z+jitter()*s,l=.043+rand()*.24;
        const p=new V(u,h*.52,v),q=new V(u-.28*l,h*.56+l*.59,v+.19*l);
        const w=new V(.019,0,.017*jitter()),top=new V(u-.78*l,h*.66+l,v+.35*l);
        face(p,p.clone().add(w),q,0x475739);
        face(q,p.clone().add(w),q.clone().add(w),0x526346);
        face(q,q.clone().add(w),top,0x808657);
      }
    }
    // Cascading runners emerge under the lip. Each leaf folds about its midrib.
    for(const a0 of [.41,.98,1.83,2.54,2.94,3.36,4.78,5.28]){
      for(let k=0;k<6;k++){
        const a=a0+.17*jitter(),ca=cos(a),sa=sin(a);
        const x=3.52+5.39*ca,z=3.91*sa,L=.67+rand()*2.77,phase=rand()*tau;
        const path=[[x-.52*ca,.065,z-.52*sa,.032],[x+.64*ca,.07,z+.64*sa,.027]];
        for(let j=0;j<=11;j++){
          const t=j/11,r=1.13+.07*sin(9*t+phase),s=.125*sin(5*t+phase)-.22*t*t;
          const u=x+ca*r-sa*s,v=z+sa*r+ca*s,y=-.09-L*t;
          path.push([u,y,v,.025-.021*t]);
          if(rand()<.22)continue;
          const sign=j%2?1:-1,w=(.074+.113*rand())*(1-.59*t);
          const b=new V(u,y,v),m=new V(u+w*(ca-.5*sa*sign),y-.42*w,v+w*(sa+.5*ca*sign));
          const e=m.clone().add(new V(-sa*w*.44,-w*.32,ca*w*.44));
          const f=m.clone().add(new V(sa*w*.44,-w*.32,-ca*w*.44));
          const tip=m.clone().add(new V(ca*w*.61,-w,sa*w*.61));
          const col=pick(moss);
          face(b,e,m,col);face(m,e,tip,col);face(b,m,f,col,.66);face(f,m,tip,col,.72);
        }
        limb(path,5,1,0x35412d);
      }
    }
    return finish([.966,.966,.928],[.14,.022,.14]);
  };
})();
