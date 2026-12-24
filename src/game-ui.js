import {cards,mapInfo,isUpperWall,visibleToGuard,newGame,move,hide,interact,battleAction} from './campus-game.js'

export function mountGame(onOpen){
 const open=document.querySelector('#game-open')
 const dialog=document.querySelector('#game-dialog')
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d')
 const status=dialog.querySelector('#game-status'),message=dialog.querySelector('#game-message')
 const actions=dialog.querySelector('#game-actions'),bag=dialog.querySelector('#game-bag')
 const log=dialog.querySelector('#game-log')
 let state
 const labels={search:'查',supply:'補',card:'卡',lift:'梯',delivery:'餐',exit:'門'}
 const colors={search:'#f3cf76',supply:'#a4d8ad',card:'#a9c9ff',lift:'#a9c9ff',delivery:'#ffb28a',exit:'#ddd5b6'}
 const size=40
 canvas.width=mapInfo.width*size;canvas.height=mapInfo.height*size
 function draw(){
  const {width,height}=mapInfo
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const wall=state.floor===2?isUpperWall(x,y):mapInfo.isWall(x,y)
   ctx.fillStyle=wall?'#38534e':(x+y)%2?'#d7e5d5':'#dfebdc'
   ctx.fillRect(x*size,y*size,size,size)
   if(!wall&&visibleToGuard(state,x,y)){
    ctx.fillStyle='#ed795b55';ctx.fillRect(x*size,y*size,size,size)
   }
   if(!wall){ctx.strokeStyle='#c5d8c5';ctx.strokeRect(x*size+.5,y*size+.5,size-1,size-1)}
  }
  const dot=(x,y,color,text)=>{
   const cx=(x+.5)*size,cy=(y+.5)*size
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,15,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#17332d';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,cx,cy)
  }
  if(state.floor===2)dot(9,4,colors.lift,'梯')
  else mapInfo.sites.forEach((site,i)=>dot(site.x,site.y,state.visited.includes(i)?'#b4bdb2':colors[site.type],labels[site.type]))
  for(const g of state.guards)if((g.id===3)===(state.floor===2))dot(g.x,g.y,'#ef9a87','教')
  dot(state.player.x,state.player.y,'#ffdd57','我')
 }
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label
  b.onclick=()=>{fn();render()};actions.append(b)
 }
 function render(){
  draw()
  status.textContent=state.floor+' 樓　·　回合 '+state.turn+'　·　專注 '+state.focus+'/100　·　'+
   ['講義','電梯','外送'].map((n,i)=>n+([state.found,state.lift,state.delivery][i]?' ✓':' ○')).join('　')
  message.textContent=state.message
  const nearby=mapInfo.sites.filter(p=>Math.abs(p.x-state.player.x)+Math.abs(p.y-state.player.y)<=1)
  dialog.querySelector('#game-nearby').textContent=state.floor===2?'電梯在藍色「梯」格。':
   nearby.length?'附近：'+nearby.map(p=>p.label).join('、'):'附近沒有調查點。'
  bag.textContent='道具：'+Object.entries(state.inventory).filter(([,n])=>n>0).map(([id,n])=>cards[id].name+' ×'+n).join('、')
  log.textContent=state.log.join('　／　')
  actions.replaceChildren()
  if(state.won){button('再玩一次',()=>state=newGame());return}
  if(state.battle){
   const b=state.battle
   status.textContent='課業對戰　·　教官分數 '+b.hp+'/'+b.max+'　·　專注 '+state.focus
   for(const [id,card] of Object.entries(cards))if(state.inventory[id]>0)
    button(card.name+' ＋'+card.power+'（'+state.inventory[id]+'）',()=>battleAction(state,id))
   button('整理筆記',()=>battleAction(state,'guard'))
   if(!b.final)button('離開對戰',()=>battleAction(state,'escape'))
  }else{
   button('調查 E',()=>interact(state))
   button('躲藏 F',()=>hide(state))
  }
 }
 const act=(fn)=>{if(!state)return;fn();render()}
 const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
 for(const b of dialog.querySelectorAll('[data-direction]')){
  b.onclick=()=>act(()=>move(state,...directions[b.dataset.direction]))
 }
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape')return
  const dir={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}[e.key]||
   {w:'up',s:'down',a:'left',d:'right'}[e.key.toLowerCase()]
  if(dir||e.key.toLowerCase()==='e'||e.key.toLowerCase()==='f'){
   e.preventDefault()
   act(()=>dir?move(state,...directions[dir]):e.key.toLowerCase()==='e'?interact(state):hide(state))
  }
 })
 dialog.addEventListener('keyup',e=>e.stopPropagation())
 open.onclick=()=>{
  onOpen();state??=newGame();render();dialog.showModal()
 }
 dialog.querySelector('#game-close').onclick=()=>dialog.close()
 dialog.querySelector('#game-new').onclick=()=>{state=newGame();render()}
}
