// Render a lightweight frame using the actual worker code in a Node VM.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'..');let frame;
const sandbox={Kerr:require('../physics.js'),importScripts(){},self:{postMessage:r=>frame=r}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(dir,'kerr-cpu.js'),'utf8'),sandbox);
const opts={gw:140,gh:66,spanX:53,spanY:36.4,px:0,py:0,zoom:1,spin:.9,inc:78*Math.PI/180,az:0,clock:5,exposure:1.7,plasma:true};
sandbox.self.onmessage({data:opts});const counts=Array(16).fill(0);for(const l of frame.levels)counts[l]++;
assert.equal(frame.levels.length,opts.gw*opts.gh);
assert(counts[0]>opts.gw*opts.gh*.5,'background and shadow are dark');
assert(counts[5]>0&&counts[9]>0&&counts[14]>0,'orange, gold and white all present');
assert(counts[15]>0&&counts[15]<opts.gw*opts.gh*.01,'sparse stars');
const first=Array.from(frame.levels);sandbox.self.onmessage({data:{...opts,spin:0,inc:52*Math.PI/180,px:2,zoom:1.2}});
assert.notDeepEqual(Array.from(frame.levels),first,'camera and spin affect rays');
console.log('CPU Kerr rendering, palette, sparse stars and camera response: PASS');
