const fs=require('node:fs'),vm=require('node:vm');
process.chdir(__dirname);
const tmp=process.argv.includes('test');
const f=(x)=>fs.readFileSync(x,'utf8');
const js=x=>{let c=f(x).replace(/\/\/# sourceMappingURL=.*$/gm,'');try{new vm.Script(c)}catch(e){if(tmp&&x.includes('temple'))return '';throw e}return '<script>\n'+c.replace(/<\/script/gi,"<\\/script")+'\n</script>'};
let list=['lib/three.iife.min.js','lib/bvh.js','lib/Reflector.js',...['craft','palace','pine','sky','stone','air','ranges','rider','lotuses','temples','skyline','trail','guide','app'].map(i=>'src/'+i+'.js')];
const source=tmp?'qa/lab.html':'src/index.html';
let html=f(source).replace('<!--flight-->',()=>'<!--\n'+f('lib/THREE-LICENSE')+'\n'+f('lib/THREE-ADDONS-LICENSE')+'\n'+f('lib/BVH-LICENSE')+'\n-->\n'+list.filter(x=>!tmp||(fs.existsSync(x)&&!x.endsWith('app.js'))).map(js).join('\n'));
if(!tmp)html=html.replace('@@music@@',()=>fs.readFileSync('audio/ride.m4a').toString('base64'));
for(const [k,v] of Object.entries({rock:'mossy_rock',slope:'mossy_rock_nor_gl',grain:'mossy_rock_rough'}))html=html.replace('@@'+k+'@@',()=>fs.readFileSync('assets/'+v+'.jpg').toString('base64'));
const to=tmp?'qa/look.html':'public/index.html';
fs.writeFileSync(to,html);
console.log(to,Buffer.byteLength(html))
