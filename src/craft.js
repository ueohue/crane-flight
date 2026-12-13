// D1 — Every solid uses world units in metres. All sources are local.
window.D1Tools=function(T){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),PI=Math.PI,tau=2*PI;
 const mats={}, I=new T.Matrix4(),up=V(0,1,0),N=new T.Matrix3(),p=V(),q=V();
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),geom={};
 const preset={
 stone:[.62,.04],jade:[.29,.21],metal:[.32,.68],wood:[.48,.12],lamp:[.4,.08],heaven:[.25,.55],silk:[.78,0],rock:[.91,.01]
 };
 const group=(parent,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g};
 function craft(name){
 let parts={}, space=I;
 function add(type,h,G,tx,ty,tz,sx=1,sy=1,sz=1,angle){
   let b=parts[type]||(parts[type]={pos:[],norm:[],col:[],ix:[]}),{position:P,normal:A}=G.attributes,idx=G.index;
   let color=h.isColor?h:C(h), base=b.pos.length/3;
   const R=angle?.isQuaternion?angle:new T.Quaternion().setFromEuler(new T.Euler(...(angle||[0,0,0])));
   const M=new T.Matrix4().compose(V(tx,ty,tz),R,V(sx,sy,sz)).premultiply(space); N.getNormalMatrix(M);
   for(let k=0;k<P.count;k++){p.fromBufferAttribute(P,k).applyMatrix4(M);q.fromBufferAttribute(A,k).applyMatrix3(N).normalize();b.pos.push(p.x,p.y,p.z);b.norm.push(q.x,q.y,q.z);b.col.push(...color.toArray())}
   for(let k=0;k<(idx?idx.count:P.count);k++)b.ix.push(base+(idx?idx.getX(k):k));
 }
 function place(x,y,z,ry,fn){let old=space;space=new T.Matrix4().makeRotationY(ry).setPosition(x,y,z).premultiply(old);fn();space=old}
 const cube=(type,c,...arg)=>add(type,c,box,...arg);
 const sphere=(type,c,...arg)=>add(type,c,ball,...arg);
 function cyl(type,c,x,y,z,r1,r2,h,n=20,rot){
    const id=[r1,r2,n].join(':');add(type,c,geom[id]||(geom[id]=new T.CylinderGeometry(r1,r2,1,n,1,false)),x,y,z,1,h,1,rot)
 }
 function ring(type,c,x,y,z,r,thick,hor=true,n=40,aspect=1){
   let id='ring'+[r,thick,n].join(':');
   add(type,c,geom[id]||(geom[id]=new T.TorusGeometry(r,thick,6,n)),x,y,z,1,aspect,1,hor?[PI/2,0,0]:null)
 }
 function rod(type,c,a,b,r,n=8,r2=r){let A=V(...a),D=V(...b).sub(A),length=D.length();A.addScaledVector(D,.5);cyl(type,c,A.x,A.y,A.z,r2,r,length,n,new T.Quaternion().setFromUnitVectors(up,D.normalize()))}
 function pipe(type,c,points,r,n=24,sides=6){
   const G=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),n,r,sides,false);add(type,c,G,0,0,0);G.dispose()
 }
 function done(){
   const gr=new T.Group();gr.name=name;
   for(let [type,b] of Object.entries(parts)){
    let g=new T.BufferGeometry();
    for(let [key,v] of [['position',b.pos],['normal',b.norm],['color',b.col]])g.setAttribute(key,new T.Float32BufferAttribute(v,3));
    g.setIndex(b.ix);g.computeBoundingSphere();
    let [roughness,metalness]=preset[type], light=type==='lamp'||type==='heaven';
    let m=mats[type]||(mats[type]=light?new T.MeshBasicMaterial({vertexColors:true,color:type==='lamp'?C(0xffeac4).multiplyScalar(2.35):C(0xffedcb).multiplyScalar(1.45),side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide}));
    m.name='D1 '+type;
    let o=new T.Mesh(g,m);o.name=name+' · '+type;o.castShadow=o.receiveShadow=!light;gr.add(o);
   }
   parts={};return gr;
 }
 return {add,place,cube,sphere,cyl,ring,rod,pipe,done};
 }
 function at(parent,obj,x,y,z,s=1,rot=0,inv=false){
    const g=obj.clone(); g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=rot;if(inv)g.rotation.z=PI;parent.add(g);return g
 }
 return {V,C,PI,tau,mats,craft,at,group}
}
