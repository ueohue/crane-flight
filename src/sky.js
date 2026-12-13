// D1 · Cloud terraces. Coordinates in metres, time in seconds, linear HDR throughout.
// Follows the local director sky's periodic field + direction-only sky convention.
// The two texture bakes below are deterministic and stay in memory.
window.buildSky = function buildSky(T, scene) {
  let seed = 0xcccdd103;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(bytes, width, tile) {
    const tex = new T.DataTexture(bytes, width, width, T.RGBAFormat);
    if (tile) tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }
  // Two independent fBm fields, scalloped cells and one channel of white noise.
  function makeField() {
    const size = 512, data = new Uint8Array(4 * size * size);
    const rng = new Float32Array(256 * 256);
    for (let i = 0; i < rng.length; i++) rng[i] = random();
    const at = (i, j, mask) => rng[(i & mask) + ((j & mask) << 8)];
    function fractal(x, y, off) {
      let s = 0, amp = .465;
      for (let cells = 8; cells <= 256; cells *= 2) {
        const mask = cells - 1;
        let u = x * cells + off + .32, v = y * cells + .73 * off;
        const i = Math.floor(u), j = Math.floor(v);
        u -= i; v -= j;
        u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
        s += amp * ((1 - v) * ((1 - u) * at(i, j, mask) + u * at(i + 1, j, mask))
          + v * ((1 - u) * at(i, j + 1, mask) + u * at(i + 1, j + 1, mask)));
        amp *= .546;
      }
      return s;
    }
    for (let j = 0, p = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const u = i / size, v = j / size;
      const x = u * 16, y = v * 16;
      let f = 1;
      for (let b = (y | 0) - 1; b <= (y | 0) + 1; b++)
        for (let a = (x | 0) - 1; a <= (x | 0) + 1; a++) {
          const dx = x - a - at(a,b,15), dy = y - b - at(-b-5,a+2,15);
          f = Math.min(f, dx*dx + dy*dy);
        }
      data[p++] = 255 * fractal(u,v,1);
      data[p++] = 255 * fractal(u,v,5.7);
      data[p++] = 255 * Math.sqrt(1-f);
      data[p++] = 255 * random();
    }
    return texture(data, size, true);
  }

  // Each cloud is a projected set of nested lobes. Integrate the density of
  // (1-r²) along Z analytically, keeping the nearest skin for relief lighting.
  // Transparent gutters isolate the 16 variants during filtering and warping.
  const crest = new Float32Array(16);
  function makeClouds() {
    const n = 192, width = n*4, rgba = new Uint8Array(4*width*width);
    const mass = new Float32Array(n*n), face = new Float32Array(n*n);
    function lobe(x,y,z,r,k) {
      if (x-r < 5 || y-r < 5 || x+r >= n-5 || y+r >= n-5) return;
      const rr = r*r;
      for (let j = Math.ceil(y-r); j <= y+r; j++) {
        const w = rr - (y-j)*(y-j);
        for (let i = Math.ceil(x-r); i <= x+r; i++) {
          const h = w-(x-i)*(x-i);
          if (h <= 0) continue;
          const d = Math.sqrt(h), id = i+j*n;
          mass[id] += d*h/rr;
          face[id] = Math.max(face[id], z+d);
        }
      }
      if (k > 0) {
        const turns = 5 + (random()*4 | 0);
        for (let c = 0; c < turns; c++) {
          const a = (c + random())*Math.PI*2/turns;
          const dz = random()*1.55-.63, radial = Math.sqrt(1-dz*dz)*r*.92;
          lobe(x+Math.cos(a)*radial, y+Math.sin(a)*radial,
            z + dz*r*.86, r*(.29+random()*.28), k-1);
        }
      }
    }
    for (let tile = 0; tile < 16; tile++) {
      mass.fill(0); face.fill(0);
      const x = n*(.4+.2*random()), y = n*(.46+.08*random());
      lobe(x,y,24,33+random()*12,4);
      for (let i = 0; i < 8; i++) {
        const px = 43 + 106*(i+random())/8;
        lobe(px, 72 + 22*random(), 9 + random()*32,
          (17+random()*15)*(1-.004*Math.abs(px-x)), 3);
      }
      for (let i = 0; i < n; i++) {
        let canopy = 0;
        for (let j = n-1; j >= 0; j--) {
          const id = i+j*n, p = 4*(i + n*(tile%4) + width*(j + n*(tile>>2)));
          const tau = mass[id];
          if(tau > 3) crest[tile] = Math.max(crest[tile],(j+.5)*2/n-1);
          rgba[p] = 255*(1-Math.exp(-.023*tau));
          rgba[p+1] = Math.min(255, face[id]*2.15);
          rgba[p+2] = 255*Math.exp(-.052*canopy);
          rgba[p+3] = 255*(1-Math.exp(-tau*.166));
          canopy = .976*canopy + (1-Math.exp(-tau*.061));
        }
      }
    }
    return texture(rgba, width, false);
  }

  const uniforms = {
    uD1Time: {value:0}, uD1Night: {value:0},
    uD1Sun: {value:new T.Vector3(-.46,.31,-.8).normalize()},
    uBreeze: {value:makeField()}
  };
  const common = `
    uniform float uD1Time, uD1Night;
    uniform vec3 uD1Sun;
    uniform sampler2D uBreeze;
    vec3 lightTint(){
      return mix(vec3(1.0,.686,.365),vec3(.23,.47,.89),uD1Night);
    }
    float lobeLight(vec3 ray){
      float f = max(0.,dot(ray,uD1Sun));
      return f*f*(.24+.76*f*f*f*f);
    }
    vec3 air(vec3 ray){
      vec3 blue = mix(vec3(.265,.392,.621), vec3(.036,.078,.179),uD1Night);
      vec3 gold = mix(vec3(.868,.608,.446), vec3(.077,.149,.272),uD1Night);
      return mix(blue,gold,lobeLight(ray));
    }
    float plaza(vec2 p){
      vec2 edge = abs(p-vec2(0.,5.))-vec2(18.,25.);
      return smoothstep(.01,6.,max(edge.x,edge.y));
    }
  `;
  function add(name, geometry, vs, fs, index, opts={}) {
    const mat = new T.ShaderMaterial({
      uniforms, vertexShader:common+vs, fragmentShader:common+fs, ...opts
    });
    mat.forceSinglePass = true;
    const object = new T.Mesh(geometry, mat);
    object.name = name;
    object.frustumCulled = false;
    object.renderOrder = index;
    scene.add(object);
    return object;
  }

  const sky = add('D1 · First light', new T.SphereGeometry(1,32,20), `
    varying vec3 bearing;
    void main(){
      bearing = position;
      vec4 clip = projectionMatrix*vec4(mat3(viewMatrix)*bearing,1.);
      gl_Position = clip.xyww;
    }`,`
    varying vec3 bearing;
    void main(){
      vec3 r = normalize(bearing);
      float h = max(0.,r.y), d = length(r-uD1Sun);
      float f = lobeLight(r);
      vec3 zenith = mix(vec3(.023,.095,.247),vec3(.002,.005,.023),uD1Night);
      vec3 mid = mix(vec3(.093,.264,.483),vec3(.009,.025,.081),uD1Night);
      vec3 col = mix(mid,zenith,smoothstep(.12,.79,h));
      col = mix(col,air(r),exp(-h*10.6));
      vec3 gold = lightTint()*mix(1.,.205,uD1Night);
      col += gold*(.031*f+.42*exp(-d*8.)+1.59*exp(-d*31.));
      vec2 q = r.xz/(1.+h)*146.;
      float star = texture2D(uBreeze,(floor(q)+.5)/512.).a;
      vec2 spot = fract(q)-.5;
      col += uD1Night*smoothstep(.08,.36,h)*smoothstep(.985,1.,star)
        *exp(-110.*dot(spot,spot))*vec3(.37,.52,.81);
      float w = max(.00024,fwidth(d));
      float disc = 1.-smoothstep(.017-w,.017+w,d);
      col+=vec3(.64,.49,.324)*exp(-d*6.2)+vec3(.052,.069,.082);
      col += disc*mix(vec3(9.,7.4,4.95),vec3(1.41,1.85,2.14),uD1Night);
      // High streaks catch the oblique light. Keep the central opening clear.
      vec2 v = r.xz/(h+.092)*vec2(.137,.334)-vec2(.00066,.00013)*uD1Time;
      vec2 a = texture2D(uBreeze,v*.43).rg;
      vec4 b = texture2D(uBreeze,v+(a-.5)*.19);
      vec4 c = texture2D(uBreeze,2.97*v+(a-.5)*.4+.05*b.rg);
      float vapor = smoothstep(.548,.77,.35*a.g+.36*b.r+.19*c.g+.10*b.b);
      vapor *= smoothstep(.008,.119,h)*(.43-.24*smoothstep(.22,.65,h));
      vec3 silk = mix(vec3(.49,.564,.73),vec3(.05,.09,.175),uD1Night)
        + gold*(f*.73+.45*(b.b-.4));
      col = mix(col,silk,vapor*(1.-.91*disc));
      gl_FragColor = vec4(col,1.);
      #include <colorspace_fragment>
    }`, 980, {side:T.BackSide, depthWrite:false});
  sky.layers.enable(1);


  const volumeAtlas = makeClouds();
  const banks = [];
  function bank(x,z,y,w,h,alpha=.96) {
    banks.push({x,y,z,w,h,alpha,seed:random()*16,order:0});
  }
  // Far skyline, a lower sea under the hermitage, then two upper cloud banks.
  for(let i=0;i<90;i++){
    let a=i*2.39996,r=430+310*random();
    bank(r*Math.cos(a),-340+r*Math.sin(a),106+random()*170,108+random()*81,35+random()*61,.86)
  }
  for(let i=0;i<86;i++){
    const x=(random()-.5)*540,z=-245-148*random();
    bank(x,z,36+random()*38,42+random()*87,20+random()*32,.87)
  }
  for (let i=0;i<108;i++){
   const x=(random()-.5)*560,z=-330-random()*590;
   bank(x,z,137+random()*36,48+random()*84,31+random()*34,.91)
  }
  for(let j=0;j<55;j++){
   let x=(random()-.5)*400,z=-202-112*random();
   if(Math.abs(x-35)<47&&z>-295)continue;
   bank(x,z,113+random()*22,33+random()*74,26+random()*19,.9)
  }
  for(let j=0;j<50;j++){
   let x=(random()-.5)*290,z=-712-random()*182;
   bank(x,z,268+random()*59,55+random()*61,22+random()*29,.81)
  }
  for (let k=0;k<50;k++){
   const x=(random()-.5)*232,z=-109-110*random();
   if(Math.abs(x)<22 && z>-145)continue;
   bank(x,z,17+random()*22,18+random()*40,4+random()*9,.37)
  }
  for(let i=0;i<30;i++){
    const x=(i%2?1:-1)*(27+random()*31);
    bank(x,30-152*random(),1.+random()*7,14+random()*14,2+random()*3,.24)
  }
  // The sort table is uploaded per camera (including a mirror camera). No
  // dependence on frame order or on shared transforms between the two eyes.
  const count = banks.length;
  const table = new Float32Array(count*8);
  const records = new T.DataTexture(table,2,count,T.RGBAFormat,T.FloatType);
  records.needsUpdate = true;
  const base = new T.PlaneGeometry(2,2);
  const geo = new T.InstancedBufferGeometry();
  geo.setIndex(base.index);
  geo.setAttribute('position',base.attributes.position);
  geo.instanceCount = count;
  const opacity = {value:1};
  const billows = add('D1 · Strata of pearl',geo,`
    uniform sampler2D uBanks;
    varying vec2 coord;
    varying vec3 world;
    varying vec4 details;
    varying vec3 localSun;
    void main() {
      vec4 c = texelFetch(uBanks,ivec2(0,gl_InstanceID),0);
      vec4 sizes = texelFetch(uBanks,ivec2(1,gl_InstanceID),0);
      float phase = sizes.y;
      float wave = .082*uD1Time + 9.41*phase;
      c.x += min(2.8,.162*c.w)*sin(wave);
      c.z += .54*cos(wave*.73);
      c.y += .19*sin(wave*1.32);
      vec3 delta = cameraPosition-c.xyz;
      float r = length(delta);
      vec3 face = normalize(delta+vec3(.00003,0.,.00007));
      vec3 across = normalize(vec3(face.z,0.,-face.x));
      vec3 up = cross(face,across);
      vec2 extent = vec2(c.w,sizes.x*(1.+.04*sin(wave*.915)));
      extent.y = mix(extent.y,.71*c.w,face.y*face.y);
      world = c.xyz+position.x*extent.x*across+position.y*extent.y*up;
      localSun = vec3(dot(across,uD1Sun), dot(up,uD1Sun), dot(face,uD1Sun));
      coord = position.xy*.5+.5;
      details = vec4(phase,sizes.z,r,c.y);
      gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
    }`,`
    varying vec2 coord;
    varying vec3 world;
    varying vec4 details;
    varying vec3 localSun;
    uniform sampler2D uAtlas;
    uniform float uOpacity;
    vec4 layer(vec2 tile, vec2 p) {
      return texture2D(uAtlas,.25*(tile+clamp(p,vec2(.012),vec2(.988))));
    }
    void main() {
      float phase = details.x, range = details.z;
      vec2 tile = vec2(mod(floor(phase),4.),floor(phase*.25));
      float wind = uD1Time*.0048;
      vec2 p = coord*vec2(.83,.64)+vec2(phase*.612,phase*.244);
      vec3 curl = texture2D(uBreeze,p*.58-vec2(wind,wind*.31)).rgb-.5;
      vec3 eddy = texture2D(uBreeze,p*1.67+curl.gr*.17-vec2(wind*2.,wind*.45)).rgb-.5;
      vec2 uvw = coord+curl.rg*.132+eddy.gr*.065;
      vec4 vapor = layer(tile,uvw);
      float visibility = vapor.a;
      float height = world.y+.96*curl.r+.48*eddy.g;
      // Keep cards out of the near flight volume, especially where they cut
      // through the sky colonnade. Long, distant strata retain their silhouettes.
      float flight=smoothstep(158.,249.,-world.z)*(1.-smoothstep(170.,254.,world.y));
      visibility*=smoothstep(13.,56.,range)*details.y*uOpacity;
      visibility*=mix(1.,.14+.74*smoothstep(106.,224.,range),flight);
      visibility*=1.-(1.-smoothstep(59.,97.,height))*smoothstep(102.,155.,cameraPosition.y);
      visibility *= 1.-smoothstep(544.,1035.,range);
      vec2 key = localSun.xy*vec2(1.,1.29);
      // Sample along the *projected* light ray. A thin cap seen against
      // the sun transmits amber light. Deep valleys receive cool skylight.
      vec4 step1 = layer(tile,uvw+key*.053);
      vec4 step2 = layer(tile,uvw+key*.232);
      if (visibility < .002) discard;
      vec3 ray = normalize(world-cameraPosition);
      float forward = lobeLight(ray);
      float alt = smoothstep(-1.,98.,height);
      float canopy = smoothstep(.23,.78,coord.y);
      float relief = (vapor.g-step1.g)*1.07 + (vapor.r-step1.r)*.46;
      float occluded = .38*step1.r+.62*step2.r;
      float exposed = .022+.54*vapor.b+.152*canopy+.38*max(0.,localSun.z)
        -.51*occluded + relief + .18*curl.b + .14*eddy.b + .147*eddy.r;
      float direct = smoothstep(.162,.923,exposed);
      float fill = .115+.218*alt+.165*canopy+.534*vapor.b
        -.31*occluded+.18*curl.g+.165*relief;
      vec3 shade = mix(vec3(.051,.079,.155),vec3(.441,.55,.676),clamp(fill,0.,1.));
      shade *= mix(vec3(1.),vec3(.112,.21,.29),uD1Night);
      float rim = pow(max(0.,1.-.48*vapor.r-.52*step1.r),2.65);
      rim *= (.12+.88*canopy)*(.14+.86*vapor.b)*(.47+.53*forward);
      float keyEnergy = direct*(.76+.49*forward)*(.62+.38*alt);
      vec3 edging = mix(vec3(1.06,.435,.112),vec3(.09,.174,.32),uD1Night);
      vec3 pearl = shade+lightTint()*mix(1.,.31,uD1Night)*keyEnergy
        + edging*rim*(.35+.79*forward);
      // The first ridges retain their contact shadows. Distant towers
      // progressively pick up the horizon colour.
      pearl = mix(pearl,air(ray),1.-exp(-.0012*max(0.,range-23.)));
      gl_FragColor = vec4(pearl,visibility);
      #include <colorspace_fragment>
    }`,-88,{
      side:T.DoubleSide, transparent:true, depthWrite:false,
      uniforms:{...uniforms, uAtlas:{value:volumeAtlas}, uBanks:{value:records}, uOpacity:opacity}
    });

  billows.onBeforeRender = function(renderer,world,camera) {
    const m = camera.matrixWorldInverse.elements;
    for(const b of banks) b.order = m[2]*b.x + m[6]*b.y + m[10]*b.z;
    banks.sort((a,b)=>a.order-b.order);
    let j = 0;
    for(const b of banks) {
      table[j++] = b.x; table[j++] = b.y; table[j++] = b.z; table[j++] = b.w;
      table[j++] = b.h; table[j++] = b.seed; table[j++] = b.alpha; table[j++] = 0;
    }
    records.needsUpdate = true;
    billows.material.uniformsNeedUpdate = true;
  };

 return {breeze:uniforms.uBreeze,update(t,su) {uniforms.uD1Time.value=t;uniforms.uD1Sun.value.copy(su)}};
};
