// Turn-based campus adventure. All combat values represent fictional study-card points.
export const cards={
 handout:{name:'化學講義',power:48,description:'全校唯一，可重複使用'},
 food:{name:'外食單',power:5,description:'常見的低傷害消耗卡'},
 classwork:{name:'課內卷',power:14,description:'穩定的消耗卡'},
 mystery:{name:'妙妙卷',power:22,description:'高分消耗卡'},
 elevator:{name:'電梯卡',power:9,description:'搭電梯的必要道具，可重複出牌'}
}

const width=17,height=13
const walls=new Set()
const key=(x,y)=>x+','+y
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 if(x===0||y===0||x===width-1||y===height-1||
   (x===5&&y>=2&&y<=10&&y!==4&&y!==8)||
   (x===11&&y>=2&&y<=10&&y!==3&&y!==9)||
   (y===6&&x>=7&&x<=9))walls.add(key(x,y))
}
const sites=[
 {x:2,y:2,type:'search',label:'圖書館書架'},
 {x:8,y:2,type:'search',label:'教室置物櫃'},
 {x:14,y:2,type:'search',label:'實驗室書桌'},
 {x:3,y:10,type:'supply',label:'課本櫃',card:'classwork'},
 {x:9,y:10,type:'supply',label:'練習簿箱',card:'mystery'},
 {x:14,y:10,type:'supply',label:'外食單箱',card:'food'},
 {x:7,y:8,type:'card',label:'電梯卡櫃'},
 {x:9,y:4,type:'lift',label:'教學樓電梯'},
 {x:15,y:7,type:'delivery',label:'圍牆外送點'},
 {x:2,y:11,type:'exit',label:'校門終點'}
]
const routes=[
 [[4,3],[4,4],[4,5],[3,5],[2,5],[3,5],[4,5],[4,4]],
 [[7,2],[8,2],[9,2],[10,2],[10,1],[9,1],[8,1],[7,1]],
 [[13,5],[14,5],[15,5],[15,6],[15,7],[14,7],[13,7],[13,6]],
 [[7,3],[8,3],[9,3],[10,3],[10,4],[9,4],[8,4],[7,4]]
]
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)
const upperWall=(x,y)=>x<7||x>10||y<3||y>4
export const isUpperWall=upperWall
const add=(s,id,n=1)=>{s.inventory[id]=(s.inventory[id]||0)+n}
const note=(s,message)=>{s.message=message;s.log.unshift(message);s.log=s.log.slice(0,5)}
export const mapInfo={width,height,sites,isWall:(x,y)=>walls.has(key(x,y))}

export function newGame(random=Math.random){
 const s={player:{x:2,y:9},inventory:{food:3,classwork:1},visited:[],
  handoutSite:Math.floor(random()*3),found:false,lift:false,delivery:false,floor:1,
  won:false,turn:0,focus:100,battle:null,guards:routes.map((r,i)=>({x:r[0][0],y:r[0][1],step:0,id:i})),
  log:[],message:''}
 note(s,'先找電梯卡與化學講義。靠近地點按 E 調查，留意巡邏教官。')
 return s
}
function sight(a,b){
 const steps=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
 for(let i=1;i<steps;i++){
  const x=Math.round(a.x+(b.x-a.x)*i/steps),y=Math.round(a.y+(b.y-a.y)*i/steps)
  if(walls.has(key(x,y)))return false
 }
 return true
}
export function visibleToGuard(s,x,y){
 const point={x,y}
 return s.guards.some(g=>(g.id===3)===(s.floor===2)&&distance(g,point)<=2&&sight(g,point))
}
function encounter(s,id,final=false){
 s.battle={id,final,hp:final?85:42,max:final?85:42,guarding:false}
 note(s,final?'終點教官發起課業對戰！':'被教官發現了！進入課業對戰。')
}
function advance(s,hidden=false){
 s.turn++
 for(const g of s.guards){
  const route=routes[g.id];g.step=(g.step+1)%route.length
  ;[g.x,g.y]=route[g.step]
 }
 const seen=s.guards.find(g=>(g.id===3)===(s.floor===2)&&distance(g,s.player)<=(hidden?0:2)&&sight(g,s.player))
 if(seen)encounter(s,seen.id)
 return !!seen
}
export function move(s,dx,dy){
 if(s.battle||s.won||Math.abs(dx)+Math.abs(dy)!==1)return false
 const x=s.player.x+dx,y=s.player.y+dy
 if(x<0||x>=width||y<0||y>=height||(s.floor===2?upperWall(x,y):walls.has(key(x,y))))return false
 s.player={x,y};note(s,'移動了一格。');advance(s);return true
}
export function hide(s){
 if(s.battle||s.won)return
 note(s,'放慢腳步躲藏一回合。');advance(s,true)
}
export function interact(s){
 if(s.battle||s.won)return
 if(s.floor===2){
  if(distance(s.player,{x:9,y:4})>1){note(s,'靠近電梯按 E 返回一樓。');return}
  s.floor=1;s.player={x:9,y:4};note(s,'電梯返回一樓。');advance(s,true);return
 }
 const i=sites.findIndex(site=>distance(site,s.player)<=1)
 if(i<0){note(s,'附近沒有可調查的地點。');return}
 const site=sites[i]
 if(site.type==='lift'){
  if(s.lift){note(s,'已完成電梯任務。');return}
  if(!s.inventory.elevator){note(s,'需要先找到電梯卡。');return}
  if(advance(s))return
  s.lift=true;s.floor=2;s.player={x:9,y:4};note(s,'成功搭乘電梯到二樓！靠近電梯按 E 返回。');return
 }
 if(site.type==='delivery'){
  if(s.delivery){note(s,'已領取外送。');return}
  if(advance(s))return
  s.delivery=true;add(s,'food',3);note(s,'成功領取外送，取得三張外食單。');return
 }
 if(site.type==='exit'){
  if(!s.lift||!s.delivery||!s.found){note(s,'先完成電梯、外送與講義搜尋任務。');return}
  encounter(s,3,true);return
 }
 if(s.visited.includes(i)){note(s,'這裡已經調查過了。');return}
 s.visited.push(i)
 if(site.type==='search'){
  const index=sites.slice(0,i).filter(p=>p.type==='search').length
  if(index===s.handoutSite){add(s,'handout');s.found=true;note(s,'找到了全校唯一的化學講義！')}
  else{add(s,'classwork');note(s,'找到課內卷。')}
 }else if(site.type==='supply'){add(s,site.card,site.card==='food'?3:1);note(s,'取得'+cards[site.card].name+'。')}
 else if(site.type==='card'){add(s,'elevator');note(s,'取得電梯卡。')}
 advance(s,true)
}
export function battleAction(s,action){
 if(!s.battle||s.won)return
 const b=s.battle
 if(action==='escape'){
  if(b.final){note(s,'終點對戰必須完成。');return}
  s.battle=null;s.floor=1;s.player={x:2,y:9};s.focus=Math.max(1,s.focus-12)
  note(s,'退回起點，消耗 12 專注。')
  return
 }
 if(action==='guard'){s.focus=Math.min(100,s.focus+8);b.guarding=true;note(s,'整理筆記，恢復 8 專注並減免下次扣分。')}
 else{
  const card=cards[action]
  if(!card||!s.inventory[action])return
  if(action!=='handout'&&action!=='elevator')s.inventory[action]--
  b.hp=Math.max(0,b.hp-card.power);note(s,card.name+'造成 '+card.power+' 點課業分數。')
  if(b.hp===0){
   s.battle=null
   if(b.final){s.won=true;note(s,'完成校園冒險！');return}
   add(s,'food');note(s,'贏得對戰，獲得一張外食單。');return
  }
 }
 const loss=b.guarding?3:b.final?13:9
 b.guarding=false;s.focus=Math.max(0,s.focus-loss)
 if(s.focus===0){
  s.battle=null;s.player={x:2,y:9};s.floor=1;s.focus=100
  note(s,'專注耗盡，回到起點休息。已取得的道具與任務保留。')
 }
}
