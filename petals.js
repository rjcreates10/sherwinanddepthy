// A shallow, curled rose petal. All petals share one geometry and one draw call.
;(() => {
 const T=window.THREE
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 if(!T || motion.matches)return
 const cover=document.querySelector('#welcome')
 const viewer=document.querySelector('#viewer')
 const canvas=document.createElement('canvas')
 canvas.id='petals'
 canvas.setAttribute('aria-hidden','true')
 let renderer
 try{
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power',depth:false})
 }catch{return}
 ;(cover||document.body).append(canvas)
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,1,800)
 camera.position.z=400
 const geometry=new T.PlaneGeometry(1,1,14,16)
 const pos=geometry.attributes.position
 const colors=[]
 const base=new T.Color(0xd36678), rim=new T.Color(0xffcec8)
 for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)*2, v=pos.getY(i)+.5
   const width=Math.pow(Math.sin(Math.PI*v),.53)*(.32+.26*v)
   const x=u*width+.08*v*v
   const y=v-.5-.072*Math.exp(-u*u*19)*v**6
   const z=.20*u*u*width+.17*v*v+.055*u*v+.03*Math.sin(u*6)*v**3
   pos.setXYZ(i,x,y,z)
   const tone=base.clone().lerp(rim,.13+.57*v+.2*u*u)
   colors.push(tone.r,tone.g,tone.b)
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
   opacity:.84,depthWrite:false,depthTest:false,forceSinglePass:true})
 const count=22
 const petals=new T.InstancedMesh(geometry,material,count)
 petals.frustumCulled=false
 const light=new T.DirectionalLight(0xfff5ed,1.7)
 light.position.set(-3,5,5)
 scene.add(petals,new T.AmbientLight(0xffffff,2.35),light)
 const mesh=new T.Object3D()
 const unit=x=>x-Math.floor(x)
 const seeds=Array.from({length:count},(_,i)=>({
   side:i%2?1:-1,
   lane:unit(.382*i+.24),
   depth:unit(.731*i+.35),
   phase:unit(.217*i+.43)*Math.PI*2,
   height:unit(.618*i+.03)
 }))
 let w,h,n,raf=0,previous=0,t=0,scroll=window.scrollY,until=0
 function resize(){
   if(w===canvas.clientWidth && h===canvas.clientHeight)return
   w=canvas.clientWidth
   h=canvas.clientHeight
   if(!w||!h)return
   n=w<700?10:count
   petals.count=n
   renderer.setPixelRatio(Math.min(1.4,devicePixelRatio||1,1600/Math.max(w,h)))
   renderer.setSize(w,h,false)
   Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   camera.updateProjectionMatrix()
 }
 function paint(now){
   raf=0
   if(document.hidden||motion.matches||viewer.open||!canvas.isConnected)return
   const dt=Math.min(.05,Math.max(0,(now-previous)/1000))
   previous=now
   const wind=Math.min(1,Math.max(0,(until-now)/1150))
   t+=dt*wind*wind*(3-2*wind)
   scroll+=(Math.max(0,window.scrollY)-scroll)*(1-Math.exp(-dt*9))
   const narrow=w<700
   for(let i=0;i<n;i++){
     const {depth:d,lane,side,phase:a,height}=seeds[i]
     const angle=a+t*(.68+d*.42)+scroll*.0016
     const fall=height*(h+100)+t*(23+25*d)-scroll*(.11+.19*d)
     const y=(.5-unit(fall/(h+100)))*(h+100)
     const inset=(narrow ? .025 : .038)+lane*(narrow ? .11 : .22)
     const x=side*w*(.5-inset)+Math.sin(angle)*Math.min(36,w*.041)+9*Math.sin(angle*1.73)
     mesh.position.set(x,y,d*100)
     mesh.rotation.set(.85*Math.sin(angle*1.42),a+angle*.69,a+.46*angle+.7*Math.sin(angle))
     mesh.scale.setScalar((narrow?11:14)+d*d*(narrow?14:23))
     mesh.updateMatrix()
     petals.setMatrixAt(i,mesh.matrix)
   }
   petals.instanceMatrix.needsUpdate=true
   renderer.render(scene,camera)
   if(now<until)raf=requestAnimationFrame(paint)
 }
 function wake(duration=1850){
   if(motion.matches||document.hidden||viewer.open)return
   const now=performance.now()
   until=Math.max(until,now+duration)
   if(!raf){previous=now;raf=requestAnimationFrame(paint)}
 }
 function stop(){
   cancelAnimationFrame(raf)
   raf=0
   until=0
 }
 if(cover){
   const transition=new MutationObserver(()=>{
     if(cover.isConnected)return
     transition.disconnect()
     document.body.append(canvas)
     resize()
     wake(4300)
   })
   transition.observe(document.body,{childList:true})
   cover.addEventListener('click',()=>wake(3000))
 }
 canvas.addEventListener('webglcontextlost',()=>{stop();canvas.hidden=true})
 document.addEventListener('visibilitychange',()=>document.hidden?stop():wake())
 motion.addEventListener('change',()=>{if(motion.matches)stop();else{resize();wake()}})
 viewer.addEventListener('close',()=>wake())
 window.addEventListener('scroll',()=>wake(),{passive:true})
 window.addEventListener('resize',()=>{resize();wake()})
 resize()
 wake(4600)
})()
