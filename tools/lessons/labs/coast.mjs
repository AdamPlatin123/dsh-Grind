/** Rebuild the geographic layer from Natural Earth's public-domain 1:110m land polygons.
 * Input is the unzipped ESRI .shp, not a screenshot. The same rings generate both views.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [, , path, svg, fallback] = process.argv
if (!path || !svg || !fallback) throw Error('Usage: node coast.mjs input.shp land.svg coast-data.ts')
const raw = readFileSync(path)
const int = offset => raw.readInt32LE(offset)
assert.equal(raw.readInt32BE(0), 9994)
assert.equal(int(32), 5) // Polygon
assert.equal(raw.readInt32BE(24) * 2, raw.length)
const rings = []
for (let start = 100; start < raw.length;) {
  const size = raw.readInt32BE(start + 4) * 2
  start += 8
  assert.equal(int(start), 5)
  const count = int(start + 36), n = int(start + 40)
  assert.ok(n > 0 && count > 0 && 44 + 4 * count + n * 16 <= size)
  const first = start + 44 + 4 * count
  const offsets = Array.from({length:count}, (_,i) => int(start+44+i*4)).concat(n)
  for (let i=0;i<count;i++) {
    const ring = []
    for (let j=offsets[i];j<offsets[i+1];j++) {
      const lon=raw.readDoubleLE(first+16*j), lat=raw.readDoubleLE(first+16*j+8)
      assert.ok(Math.abs(lon)<180.001 && Math.abs(lat)<90.001)
      ring.push([180+lon,90-lat])
    }
    rings.push(ring)
  }
  start += size
}
// Coarser coastlines use the same projection. Drop consecutive points in the same cell.
function outline(factor) {
  return rings.map(r => {
    const pts=r.map(([x,y])=>Math.round(x*factor)+','+Math.round(y*factor)).filter((v,i,a)=>!i||a[i-1]!==v)
    return pts.length>3?'M'+pts.slice(0,-1).join(' ')+'Z':''
  }).filter(Boolean)
}
const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 720" width="1440" height="720"><path transform="scale(.4)" d="${outline(10).join('')}" fill="#b0c7fc" fill-rule="evenodd" stroke="#375cb3" stroke-width="2.5" stroke-linejoin="round"/></svg>`
writeFileSync(svg, art)
const small=outline(.5)
writeFileSync(fallback, '// Natural Earth 1:110m land · public domain · 2° grid. See art/history/README.md.\nexport const shore = [\n'+
  small.map(s=>"  '"+s+"',").join('\n')+"\n].join('')\n")
console.log('coast polygons',rings.length,'fallback parts',small.length)
