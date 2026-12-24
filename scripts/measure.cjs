const fs=require('node:fs')
const path=require('node:path')
const campus=require('../data/campus.json')
const roofs=require('../data/buildings/roofs.json')
// The scene uses 3.7 m per floor as an estimated modelling height.
const floorHeight=3.7
const rows=roofs.map(({name,boundsPx:[l,t,r,b],floors})=>
 `| ${name} | ${((r-l)*campus.metersPerPixel).toFixed(1)} | ${((b-t)*campus.metersPerPixel).toFixed(1)} | ${floors} | ${(floors*floorHeight).toFixed(1)} |`)
const table=['| 建築 | 東西寬 (m) | 南北深 (m) | 層數 | 主體高 (m) |','|---|---:|---:|---:|---:|',...rows].join('\n')
const file=path.join(__dirname,'../docs/建築尺寸紀錄.md')
const start='<!-- dimensions:start -->',end='<!-- dimensions:end -->'
const mode=process.argv[2]
if(!mode)console.log(table)
else if(mode==='--check'||mode==='--write'){
 const original=fs.readFileSync(file,'utf8')
 const a=original.indexOf(start),b=original.indexOf(end)
 if(a<0||b<a)throw new Error('Missing dimensions markers')
 const current=original.slice(a+start.length,b).replace(/\r\n/g,'\n').trim()
 if(mode==='--check'){
  if(current!==table){console.error('Dimensions differ. Run node scripts/measure.cjs --write');process.exitCode=1}
 }else fs.writeFileSync(file,original.slice(0,a+start.length)+'\n'+table+'\n'+original.slice(b))
}else throw new Error('Use --check or --write')
