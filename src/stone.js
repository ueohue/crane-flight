// Three.js sampler colour management as in EZ-Tree. Rock maps use triplanar projection.
// https://catlikecoding.com/unity/tutorials/advanced-rendering/triplanar-mapping/
window.wetReady=(async function(){
 const T=window.THREE;
 const load=async(k,data)=>{
  const x=await new T.TextureLoader().loadAsync(data);
  x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=4;
  x.colorSpace=k==='albedo'?T.SRGBColorSpace:T.NoColorSpace;
  return [k,{value:x}]
 };
 const imgs=await Promise.all([load('albedo','data:image/jpeg;base64,@@rock@@'),load('slope','data:image/jpeg;base64,@@slope@@'),load('grain','data:image/jpeg;base64,@@grain@@')]);
 return Object.fromEntries(imgs);
})();
window.packRidges=function(T,world,maps){
 const touched=new Set();
 world.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.material.isMeshStandardMaterial)return;
   if(!['近远群峰','青山 · 绝壁','青嶂·悬壁'].includes(o.name))return;
   const m=o.material;if(touched.has(m))return;touched.add(m);
   const prior=m.onBeforeCompile;
   const big=o.name==='青山 · 绝壁';
   const key=o.name;
   m.customProgramCacheKey=()=>'stone-b2-'+key;
   m.onBeforeCompile=function(sh,r){
    prior.call(m,sh,r);
    Object.assign(sh.uniforms,{reliefColor:maps.albedo,reliefSlope:maps.slope,reliefRough:maps.grain,pitchRock:{value:big?.0285:.098}});
    sh.vertexShader='varying vec3 stoneP;varying vec3 stoneN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n stoneP=position;stoneN=normal;');
    sh.fragmentShader=`varying vec3 stoneP; varying vec3 stoneN;
     uniform float pitchRock; uniform sampler2D reliefColor,reliefSlope,reliefRough;
     vec3 triRock(sampler2D tx,vec3 xyz,vec3 w) {
      return texture2D(tx,xyz.zy).rgb*w.x +texture2D(tx,xyz.xz).rgb*w.y+texture2D(tx,xyz.xy).rgb*w.z;
     }
    `+sh.fragmentShader.replace('#include <alphamap_fragment>',`
     #include <alphamap_fragment>
     vec3 gN=normalize(stoneN);
     vec3 ws=pow(abs(gN),vec3(4.));ws/=max(.0001,ws.x+ws.y+ws.z);
     vec3 st=stoneP*pitchRock;
     vec3 cm=triRock(reliefColor,st,ws);
     vec3 coat=triRock(reliefColor,st*.34+vec3(.52,.16,.18),ws);
     vec3 pattern=clamp((cm*.87+coat*.36)*vec3(5.05,4.7,5.6),.118,2.21);
     diffuseColor.rgb=mix(diffuseColor.rgb*pattern,cm*vec3(.33,.37,.44),.26);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(triRock(reliefRough,st,ws).x*.82+.048,.28,.94);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 nx=texture2D(reliefSlope,st.zy).rg*2.-1.;
      vec2 ny=texture2D(reliefSlope,st.xz).rg*2.-1.;
      vec2 nz=texture2D(reliefSlope,st.xy).rg*2.-1.;
      vec3 dv=ws.x*vec3(0.,nx.y,nx.x)+ws.y*vec3(ny.x,0.,ny.y)+ws.z*vec3(nz.x,nz.y,0.);
      dv=dv-gN*dot(gN,dv);
      normal=normalize(normal+.93*mat3(viewMatrix)*dv);
    `);
   }
 });
};
