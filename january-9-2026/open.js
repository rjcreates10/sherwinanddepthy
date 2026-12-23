;(() => {
  const cover = document.getElementById('welcome')
  const button = cover.querySelector('.unseal')
  const image = cover.querySelector('img')
  const canvas = cover.querySelector('canvas')
  const box = cover.querySelector('.package')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const page = [...document.querySelectorAll('body > header, body > main, body > footer')]
  const hashTarget = [...document.querySelectorAll('.track')].find(t=>location.hash==='#'+t.id)
  let graphics, opening = false, animation, timeout
  page.forEach(el=>el.inert=true)
  button.focus({preventScroll:true})

  function enter(){
    if(!cover.isConnected)return
    clearTimeout(timeout)
    cancelAnimationFrame(animation)
    cover.remove()
    page.forEach(el=>el.inert=false)
    const target = hashTarget || document.getElementById('invitation')
    target.scrollIntoView({behavior:'instant',block:'start'})
    const title = target.querySelector('h1,h2')
    title.tabIndex=-1
    title.focus({preventScroll:true})
    graphics?.dispose()
  }
  button.addEventListener('click',()=>{
    if(opening)return
    opening=true
    if(motion.matches){enter();return}
    const full = Boolean(graphics)
    cover.classList.add(full?'opening':'simple')
    timeout=setTimeout(enter,full?2300:510)
    cover.addEventListener('animationend',event=>{
      if(event.target===cover && event.animationName==='reveal')enter()
    })
    if(!full)return
    const start=performance.now()
    function play(now){
      if(motion.matches){enter();return}
      const elapsed=Math.max(0,now-start)/1000
      if(elapsed>2.22){enter();return}
      try{graphics.draw(elapsed)}catch{enter();return}
      animation=requestAnimationFrame(play)
    }
    animation=requestAnimationFrame(play)
  })

  function setup(T){
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
    const ratio=Math.min(2,devicePixelRatio||1)
    renderer.setSize(Math.ceil(canvas.clientWidth*ratio),Math.ceil(canvas.clientHeight*ratio),false)
    const world=new T.Scene()
    const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(1024/3000),1689.6/2048,10,5000)
    camera.position.z=3000
    const parcel=new T.Group()
    world.add(parcel)
    const hinge=new T.Group()
    hinge.position.y=359
    parcel.add(hinge)
    const print=new T.Texture(image)
    print.colorSpace=T.SRGBColorSpace
    print.needsUpdate=true

    // Cut the stationery into separate meshes in original print coordinates.
    function sheet(points,material,order,parent=parcel,sample){
      const path=points.map(([x,y])=>new T.Vector2(x-768,512-y-parent.position.y))
      const geo=new T.ShapeGeometry(new T.Shape(path))
      const pos=geo.attributes.position
      const uv=geo.attributes.uv
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i)+768, y=512-pos.getY(i)-parent.position.y
        const [u,v]=sample ? sample(x,y) : [x,y]
        uv.setXY(i,u/1536,1-v/1024)
      }
      const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
        map:print,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,...material
      }))
      mesh.renderOrder=order
      parent.add(mesh)
      return mesh
    }
    const paperUV=(x,y)=>[610+x*.24,197+y*.19]
    const triangle=[[146,154],[1369,154],[1355,198],[734,680],[155,222]]
    sheet([[148,155],[1367,155],[1367,869],[148,869]],{color:0x9a6369},1,parcel,paperUV)
    const lining=sheet(triangle,{color:0xffcebd},0,hinge,paperUV)
    const sealEdge=[[614,588],[612,622],[628,655],[647,689],[682,712],[724,730],[770,722],[810,707],[838,666],[852,614],[847,596]]
    const edge=[[308,342],...sealEdge,[1356,196],[1370,153]]
    const petals=[[307,340],[348,362],[388,370],[429,359],[459,337],[476,304],[504,299],[544,320],[589,268],[571,224],[530,211],[510,173],[563,163],[621,190],[672,167],[692,198],[737,189],[746,161],[821,151]]
    const flap=sheet([...petals,[1370,153],[1356,196],...sealEdge.slice().reverse()],{},6,hinge)
    const under=sheet(triangle,{},5,hinge,paperUV)
    // V-shaped pocket, including paper below the raised wax seal.
    sheet([[148,204],[733,678],[1366,188],[1366,865],[148,865]],{},3,parcel,paperUV)
    sheet([[0,690],[146,520],[308,342],...edge.slice(1),[1536,153],[1536,1024],[0,1024]],{},4)
    sheet([[0,0],[938,0],[938,152],...petals.slice().reverse(),[312,346],[150,527],[146,690],[0,690]],{},7)
    const stock=document.createElement('canvas')
    stock.width=1160;stock.height=670
    const ctx=stock.getContext('2d')
    ctx.fillStyle='#fff8ed';ctx.fillRect(0,0,1160,670)
    ctx.strokeStyle='#c49361'
    for(const d of [22,30]){
      ctx.lineWidth=d===22?3:1
      ctx.strokeRect(d,d,1160-2*d,670-2*d)
    }
    ctx.textAlign='center'
    ctx.fillStyle='#985263'
    ctx.font='76px Script, cursive'
    ctx.fillText('S & D',580,150)
    ctx.font='142px Script, cursive'
    ctx.fillText('You’re Invited',580,342,1020)
    ctx.font='46px SerifWedding, serif'
    ctx.fillText('JANUARY 9, 2027',580,467)
    ctx.fillStyle='#bf8653';ctx.font='38px serif';ctx.fillText('❦',580,567)
    const ink=new T.CanvasTexture(stock)
    ink.colorSpace=T.SRGBColorSpace
    const letter=sheet([[178,180],[1338,180],[1338,850],[178,850]],{map:ink},2,parcel,
      (x,y)=>[(x-178)*1536/1160,(y-180)*1024/670])
    const ramp=(t,a,b)=>{
      const v=Math.max(0,Math.min(1,(t-a)/(b-a)))
      return v*v*(3-2*v)
    }
    function draw(t){
      const turn=ramp(t,.05,1.05)
      const slide=ramp(t,.65,1.6)
      const tilt=Math.sin(turn*Math.PI)
      // The flap turns about its physical top crease, behind the card at 90°.
      hinge.rotation.x=-turn*Math.PI*.965
      const facing=hinge.rotation.x>-Math.PI/2
      flap.visible=under.visible=facing
      lining.visible=!facing
      flap.material.color.setScalar(1-.52*tilt)
      under.material.color.copy(flap.material.color)
      lining.material.color.setRGB(.9-.44*tilt,.64-.32*tilt,.56-.25*tilt)
      letter.position.y=slide*702
      letter.position.z=slide*65
      letter.material.color.setScalar(.69+.31*slide)
      parcel.position.y=-220*ramp(t,.08,1.36)
      parcel.rotation.x=.09*tilt
      parcel.position.z=130*ramp(t,0,.65)+170*ramp(t,1.52,2.12)
      renderer.render(world,camera)
    }
    function dispose(){
      parcel.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
      print.dispose();ink.dispose();renderer.dispose()
    }
    return {draw,dispose}
  }
  canvas.addEventListener('webglcontextlost',()=>{
    box.classList.remove('rendered')
    graphics=null
    if(opening) enter()
  })
  async function prepare(){
    if(!window.THREE || motion.matches)return
    try{
      await Promise.all([image.decode(),document.fonts.load('76px Script'),document.fonts.load('46px SerifWedding')])
      if(opening || motion.matches)return
      graphics=setup(window.THREE)
      graphics.draw(0)
      box.classList.add('rendered')
    }catch{
      graphics?.dispose()
      graphics=null
    }
  }
  prepare()
})()
