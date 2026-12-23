function countdown(){
 const s=Math.floor((Date.parse('2027-01-09T10:00:00+08:00')-Date.now())/1000)
 document.querySelector('#timer').innerHTML=s<=0?'': [86400,3600,60,1].map((d,i)=>'<div>'+String(Math.floor(s/d)%[1e8,24,60,60][i]).padStart(2,'0')+'<small>'+['Days','Hours','Minutes','Seconds'][i]+'</small></div>').join('')
}
countdown()
setInterval(countdown,1000)
const menu=document.querySelector('#menu'),nav=document.querySelector('nav')
function toggle(open){nav.classList.toggle('open',open); menu.setAttribute('aria-expanded',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
// Keep play() inside the opening gesture, before the envelope animation.
;(() => {
 const music = document.querySelector('#music')
 const song = document.querySelector('#song')
 const hint = music.querySelector('span')
 let hintTimer, attempt=0
 song.volume=0.55

 function render(active){
   music.setAttribute('aria-pressed',String(active))
   music.setAttribute('aria-label',active?'Pause music':'Play music')
   if(active)hint.hidden=true
 }
 async function play(){
   const id=++attempt
   hint.hidden=true
   try{
     if(song.error)song.load()
     await song.play()
   }catch(error){
     if(id!==attempt || error.name==='AbortError')return
     render(false)
     hint.textContent=error.name==='NotAllowedError'?'Tap to play':'Tap to retry music'
     hint.hidden=false
     clearTimeout(hintTimer)
     hintTimer=setTimeout(()=>hint.hidden=true,8000)
   }
 }
 song.addEventListener('playing',()=>render(!song.paused))
 song.addEventListener('pause',()=>render(false))
 song.addEventListener('error',()=>render(false))
 document.querySelector('.unseal').addEventListener('click',play,{once:true})
 music.onclick=()=>{
   if(song.paused)return play()
   attempt++
   song.pause()
 }
})()

// Use native scrolling and measure stationary frames only on layout changes.
const tracks = Array.from(document.querySelectorAll('.track'))
const shots = Array.from(document.querySelectorAll('.shot'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const nativeMotion = CSS.supports('animation-timeline: view()') &&
                     CSS.supports('animation-range: exit 0% exit 100%')
const hero = document.querySelector('.scene')
const portrait = hero.querySelector('.portrait')
const photos = shots.map(shot=>shot.querySelector('img'))
let active = -1, frame = 0, measure = true, previousTime = 0
let starts, boxes, heroHeight, viewHeight, toolbar
let smoothY = window.scrollY
const clamp = value => Math.max(0,Math.min(1,value))
function updateScroll(time) {
 frame = 0
 const y = Math.max(0,window.scrollY)
 if(measure){
   // All measurements come from stationary elements, never animated children.
   starts = tracks.map(t=>t.getBoundingClientRect().top+window.scrollY)
   toolbar = document.querySelector('header').offsetHeight
   viewHeight = document.documentElement.clientHeight
   if(!nativeMotion){
     heroHeight = hero.offsetHeight
     boxes = shots.map(shot=>{
       const r = shot.getBoundingClientRect()
       return {top:r.top+window.scrollY,height:r.height}
     })
   }
   measure = false
 }
 const line = y + toolbar + (viewHeight-toolbar)*.28
 let current = 0
 for(let i=1;i<starts.length;i++)if(starts[i]<=line)current=i
 if(active!==current){
   active=current
   for(const link of nav.children)link.classList.toggle('active',link.hash==='#'+tracks[current].id)
 }
 if(nativeMotion || reduced.matches)return
 // Older browsers ease only the small image offset, never the document itself.
 const delta = Math.max(0,Math.min(40,time-previousTime))
 previousTime = time
 if(Math.abs(smoothY-y)>Math.min(viewHeight*.5,240))smoothY=y
 smoothY += (y-smoothY)*(1-Math.exp(-delta/65))
 if(Math.abs(smoothY-y)<.15)smoothY=y
 else scheduleScroll()
 const travel = clamp(smoothY/Math.max(1,heroHeight))
 portrait.style.setProperty('--portrait-size',(1+travel*.075).toFixed(5))
 boxes.forEach(({top,height},i)=>{
   if(y+viewHeight<top-100 || y>top+height+100)return
   const p = clamp((smoothY+viewHeight-top)/(viewHeight+height))
   const drift = (p*2-1)*(i%2 ? 3 : 4.5)
   photos[i].style.setProperty('--drift',drift.toFixed(3)+'%')
 })
}
function scheduleScroll(){
 if(!frame)frame=requestAnimationFrame(updateScroll)
}
function remeasure(){measure=true;scheduleScroll()}
window.addEventListener('scroll',scheduleScroll,{passive:true})
window.addEventListener('resize',remeasure)
window.addEventListener('pageshow',remeasure)
reduced.addEventListener('change',remeasure)
if('ResizeObserver' in window){
 const observer=new ResizeObserver(remeasure)
 tracks.forEach(t=>observer.observe(t))
}
remeasure()

const viewer = document.querySelector('#viewer')
const large = viewer.querySelector('img')
let currentPhoto = 0
function showPhoto(index){
 currentPhoto = (index + shots.length) % shots.length
 const photo = shots[currentPhoto].querySelector('img')
 large.src = photo.src
 large.alt = photo.alt
 large.style.filter = photo.style.filter
 viewer.querySelector('span').textContent = (currentPhoto+1)+' / '+shots.length
 if(!viewer.open) viewer.showModal()
}
shots.forEach((shot,i)=>shot.onclick=()=>showPhoto(i))
viewer.querySelector('.previous').onclick=()=>showPhoto(currentPhoto-1)
viewer.querySelector('.next').onclick=()=>showPhoto(currentPhoto+1)
viewer.querySelector('.close').onclick=()=>viewer.close()
viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
viewer.onkeydown=e=>{
 if(e.key==='ArrowLeft')showPhoto(currentPhoto-1)
 if(e.key==='ArrowRight')showPhoto(currentPhoto+1)
}
let finger
viewer.ontouchstart=e=>{finger=e.touches.length===1?e.touches[0]:null}
viewer.ontouchend=e=>{
 if(!finger)return
 const dx=e.changedTouches[0].clientX-finger.clientX
 const dy=e.changedTouches[0].clientY-finger.clientY
 if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5))showPhoto(currentPhoto+(dx<0?1:-1))
 finger=null
}

// The outer tracks never move. Their sticky children finish scrolling before
// the following page covers them, even when a long sponsor list is expanded.
;(() => {
 const leaves = tracks.map(track=>track.querySelector('section'))
 const root = document.querySelector('main')
 const bar = document.querySelector('header')
 const gauge = document.createElement('div')
 gauge.className = 'viewport-gauge'
 root.append(gauge)
 let vh, width, barHeight, edges=[], frameId=0, dirty=true
 const lastEdge=[]
 function geometry(index){
   const count = Math.max(12, Math.min(36, Math.round(width/31)))
   const shape = []
   for(let i=0;i<count;i++){
     const u=(i+.5)/count
     const delay=[u,Math.abs(2*u-1),1-u,1-Math.abs(2*u-1)][index-1]
     const wave=.5+.5*Math.sin(Math.PI*(u*(4+index)+index*.6))
     shape.push({delay,depth:.3+.7*wave})
   }
   return shape
 }
 function boundary(cols,p){
   const points=['0% 100%']
   const depth=Math.min(vh*.27,width*.32,224)
   const step=100/cols.length
   cols.forEach(({delay,depth:ratio},i)=>{
     const q=1-clamp(p*1.58-delay*.58)
     const fall=q*q*q
     const y=depth*ratio*fall
     // Round the crown of each strip and let its height ease to zero.
     const arc=Math.min(depth*.18,width/cols.length*.52)*fall
     const x=i*step
     for(const [across,down] of [[0,1],[.15,.39],[.42,.05],[.64,0],[.9,.32],[1,.72]]){
       points.push((x+step*across).toFixed(3)+'% '+(y+arc*down).toFixed(2)+'px')
     }
   })
   points.push('100% 100%')
   return 'polygon('+points.join(',')+')'
 }
 function paint(){
   frameId=0
   if(reduced.matches)return
   const y=Math.max(0,window.scrollY)
   if(dirty){
     dirty=false
     vh=gauge.offsetHeight
     width=root.clientWidth
     barHeight=bar.offsetHeight
     const heights=leaves.map(el=>el.offsetHeight)
     edges=tracks.map((t,i)=>({start:t.getBoundingClientRect().top+window.scrollY,cols:i?geometry(i):null}))
     leaves.forEach((el,i)=>{
       el.style.setProperty('--rest', Math.min(barHeight,vh-heights[i])+'px')
     })
     lastEdge.length=0
   }
   for(let i=1;i<leaves.length;i++){
     const {start,cols}=edges[i]
     const p=clamp((y+vh-start)/((vh-barHeight)*.59))
     if(lastEdge[i]===p)continue
     lastEdge[i]=p
     leaves[i].style.clipPath=p>=1?'':boundary(cols,p)
   }
 }
 function schedule(){if(!frameId)frameId=requestAnimationFrame(paint)}
 function layout(){dirty=true;schedule()}
 function mode(){
   root.classList.toggle('turn-pages',!reduced.matches)
   if(reduced.matches)leaves.forEach(el=>{el.style.clipPath='';el.style.removeProperty('--rest')})
   else {dirty=true;paint()}
 }
 if('ResizeObserver' in window && CSS.supports('position','sticky')){
   const observer=new ResizeObserver(layout)
   for(const node of [gauge,bar,...leaves])observer.observe(node)
   window.addEventListener('scroll',schedule,{passive:true})
   window.addEventListener('pageshow',layout)
   reduced.addEventListener('change',mode)
   mode()
 }
})()

// Reveal each name once, in reading order. Names remain readable without JS.
;(() => {
 if(reduced.matches || !('IntersectionObserver' in window))return
 function watchNames(){
   if(reduced.matches)return
   const observer=new IntersectionObserver(entries=>{
     const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>
       a.boundingClientRect.top-b.boundingClientRect.top ||
       a.boundingClientRect.left-b.boundingClientRect.left)
     const gap=Math.min(105,500/Math.max(1,visible.length-1))
     visible.forEach(({target},index)=>{
       observer.unobserve(target)
       target.style.setProperty('--delay',Math.round(index*gap)+'ms')
       target.classList.add('arrived')
     })
   })
   document.querySelectorAll('#entourage .member').forEach(el=>observer.observe(el))
   reduced.addEventListener('change',()=>observer.disconnect(),{once:true})
 }
 const cover=document.getElementById('welcome')
 if(!cover){watchNames();return}
 const gate=new MutationObserver(()=>{
   if(cover.isConnected)return
   gate.disconnect()
   watchNames()
 })
 gate.observe(document.body,{childList:true})
})()
