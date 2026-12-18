import { createRequire } from 'module'; const sharp = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json')('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp/node_modules/sharp');
const [, , fa, fb, out] = process.argv;
const [a, b] = await Promise.all([fa, fb].map(f => sharp(f).raw().ensureAlpha().toBuffer({ resolveWithObject: true })));
const W = a.info.width; const bands = {};
for (let i = 0; i < a.data.length; i += 4) {
  if (Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]) > 24) {
    const p = i/4, x = p % W, y = Math.floor(p / W), k = Math.floor(y/50);
    const bb = bands[k] ||= { n:0, x0:1e9, x1:-1, y0:1e9, y1:-1 }; bb.n++; bb.x0=Math.min(bb.x0,x); bb.x1=Math.max(bb.x1,x); bb.y0=Math.min(bb.y0,y); bb.y1=Math.max(bb.y1,y);
  }
}
for (const [k, v] of Object.entries(bands)) console.log(JSON.stringify(v));
const first = Object.values(bands).sort((p,q)=>q.n-p.n)[0];
if (first && out) {
  const top = Math.max(0, first.y0-60), h = Math.min(260, a.info.height-top);
  const ca = await sharp(fa).extract({ left:0, top, width:W, height:h }).toBuffer();
  const cb = await sharp(fb).extract({ left:0, top, width:W, height:h }).toBuffer();
  await sharp({ create: { width: W, height: h*2+10, channels: 4, background: '#ff0000' } }).composite([{ input: ca, top:0, left:0 }, { input: cb, top:h+10, left:0 }]).png().toFile(out);
}
