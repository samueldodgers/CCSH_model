const assert=require('node:assert/strict')
const campus=require('../data/campus.json')
const roofs=require('../data/buildings/roofs.json')
const {metersPerPixel:scale,originPixel:origin,imageSize:size}=campus
assert.ok(Number.isFinite(scale)&&scale>0,'pixel scale must be positive')
assert.ok(Array.isArray(size)&&size.length===2&&size.every(n=>Number.isInteger(n)&&n>0),'image size')
assert.ok(Array.isArray(origin)&&origin.length===2&&origin.every((n,i)=>Number.isFinite(n)&&n>=0&&n<size[i]),'origin inside image')
assert.ok(Array.isArray(roofs)&&roofs.length>0,'roof data required')
const names=new Set()
for(const {name,boundsPx,floors} of roofs){
 assert.ok(typeof name==='string'&&name.trim()&&!names.has(name),'unique roof name: '+name)
 names.add(name)
 assert.ok(Number.isInteger(floors)&&floors>0,'floor count: '+name)
 assert.ok(Array.isArray(boundsPx)&&boundsPx.length===4&&boundsPx.every(Number.isFinite),'roof bounds: '+name)
 const [left,top,right,bottom]=boundsPx
 assert.ok(0<=left&&left<right&&right<=size[0]&&0<=top&&top<bottom&&bottom<=size[1],'bounds inside image: '+name)
 for(const [pixel,axis] of [[(left+right)/2,0],[(top+bottom)/2,1]]){
  const meters=(pixel-origin[axis])*scale
  assert.ok(Math.abs(meters/scale+origin[axis]-pixel)<1e-8,'coordinate round trip: '+name)
 }
}
console.log('Campus data validated:',roofs.length,'roofs')
