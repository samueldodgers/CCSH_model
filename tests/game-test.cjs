const assert=require('node:assert/strict')
const Module=require('node:module')
const {outputFiles}=require('esbuild').buildSync({entryPoints:['src/campus-game.js'],bundle:true,platform:'node',format:'cjs',write:false})
const compiled=new Module('game-test-module',module)
compiled._compile(outputFiles[0].text,'game-test-module')
const {newGame,move,hide,interact,battleAction,cards}=compiled.exports
assert.ok(cards.handout.power>Math.max(...Object.entries(cards).filter(([id])=>id!=='handout').map(([,c])=>c.power)))
assert.equal(move(newGame(()=>0),-1,0),true)
const blocked=newGame(()=>0);assert.equal(move(blocked,-1,0),true);assert.equal(move(blocked,-1,0),false)
// Explore movement and waiting at each patrol phase to find a safe interaction.
function reach(state,goal){
 const queue=[state],seen=new Set()
 for(let i=0;i<queue.length;i++){
  const s=queue[i],id=[s.player.x,s.player.y,s.turn%8,s.floor].join(',')
  if(seen.has(id))continue
  seen.add(id)
  const attempt=structuredClone(s);interact(attempt)
  if(!attempt.battle&&goal(attempt,s))return attempt
  for(const direction of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
   const next=structuredClone(s)
   if(direction[0]||direction[1]){if(!move(next,...direction))continue}else hide(next)
   if(!next.battle)queue.push(next)
  }
 }
 throw Error('No safe route to objective')
}
for(let site=0;site<3;site++){
 let s=newGame(()=> (site+.1)/3)
 s=reach(s,(a,b)=>(a.inventory.elevator||0)>(b.inventory.elevator||0))
 for(let i=0;i<3&&!s.found;i++)s=reach(s,(a,b)=>a.visited.some(n=>n<3&&!b.visited.includes(n)))
 assert.equal(s.inventory.handout,1)
 s=reach(s,a=>a.lift&&a.floor===2)
 s=reach(s,a=>a.floor===1)
 s=reach(s,a=>a.delivery)
 // The final encounter is deliberately initiated at the exit.
 const queue=[s],seen=new Set()
 let final
 for(let i=0;i<queue.length&&!final;i++){
  const v=queue[i],id=[v.player.x,v.player.y,v.turn%8].join(',')
  if(seen.has(id))continue
  seen.add(id)
  const a=structuredClone(v);interact(a);if(a.battle?.final){final=a;break}
  for(const d of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
   const n=structuredClone(v);if(d[0]||d[1]){if(!move(n,...d))continue}else hide(n)
   if(!n.battle)queue.push(n)
  }
 }
 assert.ok(final,'final encounter reachable')
 while(final.battle)battleAction(final,'handout')
 assert.ok(final.won);assert.equal(final.inventory.handout,1)
}
console.log('Campus adventure objectives and all handout locations verified.')
