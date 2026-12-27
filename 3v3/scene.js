import * as T from './three.min.js'
const up=new T.Vector3(0,0,1),v=(...p)=>new T.Vector3(...p),twopi=Math.PI*2
const mix=(x,y,t)=>x+(y-x)*t,clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const teal='#00a89c',orange='#f56936',tags=['#19d2b8','#ff8554']
const normal=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.64,metalness:.09,...opts})
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d');draw(ctx,w,h)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6;return tex
}
function logo(ctx,x,y,scale,angle=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,-scale)
 ctx.fillStyle='#132944';ctx.textAlign='center';ctx.font='italic 900 82px system-ui, sans-serif'
 ctx.fillText('Linxai',0,0);ctx.font='650 27px system-ui,sans-serif';ctx.fillText('灵 锶 智 能',0,44);ctx.restore()
}
function floorMap(){
 return texture(2560,2048,(c,W,H)=>{
   let seed=9324
   function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
   c.translate(W/2,H/2);c.scale(W/20,-H/16);c.translate(0,-5.5)
   c.fillStyle='#0f354a';c.fillRect(-10,-3,20,17)
   for(let x=-7.5;x<7.498;x+=.1875){
     let y=-rnd()*2.5
     for(;y<11;){
        const h=1.7+1.5*rnd(),base=Math.floor(rnd()*12)
        c.fillStyle='rgb('+(219+base)+','+(166+base)+','+(108+base)+')'
        c.fillRect(x,Math.max(0,y),.188,Math.min(y+h,11)-Math.max(0,y))
        c.strokeStyle='#764b281e';c.lineWidth=.005;c.strokeRect(x,Math.max(0,y),.1875,Math.min(y+h,11)-Math.max(0,y))
        c.lineWidth=.0025
        for(let a=0;a<15;a++){
            const dx=x+.185*rnd(),y1=Math.max(0,y),y2=Math.min(y+h,11)
            c.strokeStyle=rnd()<.5?'#8b572c23':'#fbe6d22b';c.beginPath();c.moveTo(dx,y1)
            c.bezierCurveTo(dx+.024*rnd(),y1+.24,dx-.019*rnd(),y2-.29,dx,y2);c.stroke()
        }
        y+=h
     }
   }
   const line=(x,y,x2,y2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
   function arc(x,y,r,s=0,e=twopi,fill=false){c.beginPath();c.arc(x,y,r,s,e);if(fill)c.fill();else c.stroke()}
   c.fillStyle='#fff7d626'
   for(let x=-8.5;x<7.5;x+=4.3){
     c.save();c.beginPath();c.rect(-7.47,.04,14.94,10.96);c.clip()
     c.transform(1,0,-.5,1,0,0);c.fillRect(x+1,.04,2.2,11);c.restore()
   }
   c.fillStyle='#0b7777';c.fillRect(-2.45,0,4.9,5.8)
   c.fillStyle='#155770';arc(0,5.8,1.8,0,twopi,true)
   c.fillStyle='#0e445b';arc(0,1.575,1.25,0,Math.PI,true);c.fillRect(-1.25,1.18,2.5,.4)
   c.strokeStyle='#fffefa';c.lineWidth=.055;c.lineJoin='round'
   c.strokeRect(-7.5,0,15,11);c.strokeRect(-2.45,0,4.9,5.8)
   arc(0,5.8,1.8,0,Math.PI);c.setLineDash([.23,.16]);arc(0,5.8,1.8,Math.PI,twopi);c.setLineDash([])
   arc(0,1.575,1.25,0,Math.PI)
   const a=Math.acos(6.6/6.75),stop=1.575+6.75*Math.sin(a)
   arc(0,1.575,6.75,a,Math.PI-a)
   for(const side of [1,-1]){
     line(side*6.6,0,side*6.6,stop);line(side*1.25,1.575,side*1.25,1.18)
     for(const y of [1.75,2.6,3.5,4.4,5.3])line(2.45*side,y,2.61*side,y)
   }
   logo(c,0,9.69,.011,Math.PI)
   for(let side of [1,-1]){
      c.save();c.translate(side*5.64,6.91);c.rotate(Math.PI);c.scale(.013,-.013)
      c.fillStyle='#0c3345cf';c.font='italic 1000 67px system-ui,sans-serif';c.textAlign='center';c.fillText('3×3',0,10);c.restore()
   }
   c.fillStyle='#0ab49c';c.fillRect(-7.5,11.45,7.5,.075);c.fillStyle='#ff7541';c.fillRect(0,11.45,7.5,.075)
   c.fillStyle='#f7f8ff';c.font='bold .40px sans-serif'
 })
}
function surface(w,h,art){
 const tex=texture(w,h,art)
 return new T.MeshBasicMaterial({map:tex,transparent:false,toneMapped:false,side:T.DoubleSide})
}
function stadium(scene){
 const obs=new T.Group();scene.add(obs)
 const floor=new T.Mesh(new T.PlaneGeometry(20,16),normal(0xffffff,{map:floorMap(),metalness:0,roughness:.55}))
 floor.position.set(0,5.5,0);floor.receiveShadow=true;scene.add(floor)
 function mount(geo,mat,pos,shadow=false,parent=obs){
   const p=new T.Mesh(geo,mat);p.position.copy(pos);p.castShadow=shadow;p.receiveShadow=shadow;parent.add(p);return p
 }
 function box(x,y,z,w,d,h,mat,shadow=false){return mount(new T.BoxGeometry(w,d,h),mat,v(x,y,z),shadow)}
 function segment(a,b,r,mat){
   const sh=mount(new T.CylinderGeometry(r,r,a.distanceTo(b),9),mat,a.clone().lerp(b,.5),true)
   sh.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());return sh
 }
 const wall=normal('#112e43'),base=normal('#163b51'),rails=normal('#274761'),sign=surface(1536,136,(c,w,h)=>{
    c.fillStyle='#102f44';c.fillRect(0,0,w,h);c.font='italic 850 74px system-ui,sans-serif'
    c.textAlign='center';c.fillStyle='#ecfcff';c.fillText('Linxai',228,92)
    c.fillStyle='#27e3c0';c.font='bold 56px system-ui,sans-serif';c.fillText('灵 锶 智 能',641,89)
    c.font='italic 850 57px system-ui,sans-serif';c.fillStyle='#fff';c.fillText('3×3    /    HALF COURT',1160,89)
    c.fillStyle='#2fd7b4';c.fillRect(0,3,w/2,5);c.fillStyle='#ff7844';c.fillRect(w/2,3,w/2,5)
 })
 const trim=new T.MeshBasicMaterial({color:'#3c788c'})
 box(0,4,-.16,56,48,.26,normal('#142d3e'))
 box(0,-4.42,3.2,49,.26,7.2,wall)
 for(let i=-6;i<=6;i++)box(i*2.7,-4.2,3,.16,.12,7,base)
 const sit=normal('#1e4660'),back=normal('#153449')
 for(let i=0;i<5;i++){
   box(0,-1.75-i*.54,.26+i*.36,26,.67,.65,i%2?base:rails)
   for(let j=-17;j<=17;j++){
     if(Math.abs(j)%8===0||Math.abs(j)<=1)continue
     box(j*.58,-1.99-i*.54,.67+.36*i,.5,.105,.41,(j+i)%3?back:sit)
     box(j*.58,-1.82-i*.54,.57+.36*i,.5,.25,.11,sit)
   }
 }
 box(0,-.95,.45,22,.16,.95,base)
 for(const x of [-5.7,5.7]){
    const flag=box(x,-.853,.49,8.7,.018,.77,sign)
    flag.rotation.y=Math.PI
 }
 for(const s of [-1,1]){
   box(10.6*s,5,.55,.19,19,1.18,wall)
   box(10.59*s,5,1.13,.25,19,.04,trim)
 }
 for(const z of [2.15,5.9])box(0,-4.13,z,32,.03,.036,trim)
 const seats=new T.Group()
 scene.add(seats)
 for(const object of [...obs.children])if(object.position.y<=-.8)seats.add(object)
 const frameStart=obs.children.length
 const dark=normal('#0a293a'),iron=normal('#4a6e7d',{metalness:.68}),white=normal('#f2f6fc')
 box(0,-.95,.26,1.45,2.45,.52,dark,true);box(0,-1.29,1.84,.27,.28,3.55,iron,true)
 box(0,-.84,1.12,.83,.49,2.07,dark,true)
 for(let s of [-1,1]){
    segment(v(0,-1.26,2.15),v(s*.47,1.14,3.29),.05,iron);segment(v(0,-1.26,3.55),v(s*.65,1.14,3.56),.044,iron)
 }
 const posts=obs.children.slice(frameStart)
 box(0,1.175,3.475,1.8,.05,1.05,normal('#cee9f9',{transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}))
 for(const z of [2.95,4])box(0,1.195,z,1.84,.057,.036,white)
 for(const x of [-.9,.9])box(x,1.195,3.475,.036,.057,1.05,white)
 for(const z of [3.05,3.5])box(0,1.208,z,.59,.013,.024,white)
 for(const x of [-.295,.295])box(x,1.208,3.275,.024,.013,.45,white)
 box(0,1.278,3.027,.19,.16,.033,normal('#f85b20'))
 mount(new T.TorusGeometry(.233,.011,10,56),normal('#ff5721'),v(0,1.575,3.05),true)
 const vertices=[]
 function netp(i,k){const a=(i+(k%2)*.5)*twopi/14,r=.22-.085*Math.min(1,k*.25);return [Math.cos(a)*r,1.575+Math.sin(a)*r,3.05-.069*k]}
 for(let i=0;i<14;i++)for(let k=0;k<6;k++)for(const shift of [0,k%2?1:-1])vertices.push(...netp(i,k),...netp(i+shift,k+1))
 const net=new T.BufferGeometry();net.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const netMesh=new T.LineSegments(net,new T.LineBasicMaterial({color:0xf1ffff,transparent:true,opacity:.67}));scene.add(netMesh)
 // Static geometry has no player-dependent motion.
 obs.updateMatrixWorld(true);obs.traverse(it=>{it.matrixAutoUpdate=false})
 return {net:netMesh,seats,posts}
}
const forward=v(1,0,0),cross=v(0,1,0)
function ballMesh(scene){
 const group=new T.Group();scene.add(group)
 const mesh=new T.Mesh(new T.SphereGeometry(.116,30,20),normal('#ff6d1f',{roughness:.82}))
 mesh.castShadow=true;group.add(mesh)
 for(let k=0;k<4;k++){
    const line=new T.Mesh(new T.TorusGeometry(.116,.0025,6,50),normal('#442716'))
    if(k===0)line.rotation.x=Math.PI/2
    if(k===1)line.rotation.y=Math.PI/2
    if(k===2||k===3){line.scale.x=line.scale.y=.908;line.position.z=(k===2?1:-1)*.049}
    group.add(line)
 }
 return group
}
function sticker(n,team){
 return texture(144,144,(c,w,h)=>{
    c.lineWidth=7;c.fillStyle='#10283c';c.strokeStyle=tags[team];c.beginPath();c.arc(72,72,61,0,twopi);c.fill();c.stroke()
    c.fillStyle='white';c.font='bold 73px system-ui,sans-serif';c.textAlign='center';c.fillText(String(n),72,97)
 })
}
function shapes(scene){
 const ball=new T.SphereGeometry(1,15,11)
 const shaft=new T.CylinderGeometry(1,.88,1,10);shaft.rotateX(Math.PI/2)
 const shell=new T.SphereGeometry(1,18,13)
 const shoe=new T.BoxGeometry(1,1,1)
 const ringGeo=new T.RingGeometry(.31,.335,40)
 const cap=new T.SphereGeometry(1,18,10,0,twopi,0,Math.PI*.66);cap.rotateX(Math.PI/2)
 const sphere={round:ball,link:shaft,skin:shell,foot:shoe,band:ringGeo,cap}
 const palette={porcelain:normal('#f3f4f4'),chrome:normal('#adc0cf',{metalness:.48}),black:normal('#182734'),visor:normal('#071021',{roughness:.15}),a:normal(teal),b:normal(orange),rose:normal('#eaa4b1'),glow:new T.MeshBasicMaterial({color:'#bbfff7'}),hairline:normal('#8e4f6d')}
 const buckets={},scratch=new T.Object3D()
 function stamp(geo,shade,loc,size,quat){
    const k=geo+shade
    if(!buckets[k]){
       const obj=new T.InstancedMesh(sphere[geo],palette[shade],190)
       obj.frustumCulled=false;obj.castShadow=geo!=='band';obj.receiveShadow=geo!=='band'
       obj.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(obj);buckets[k]=obj
    }
    const obj=buckets[k]
    if(obj.count===190)obj.count=0
    scratch.position.copy(loc);scratch.scale.copy(size)
    if(quat)scratch.quaternion.copy(quat);else scratch.quaternion.identity()
    scratch.updateMatrix();obj.setMatrixAt(obj.count++,scratch.matrix)
 }
 function rod(a,b,r,paint,geo='link'){
    const delta=b.clone().sub(a),len=delta.length()
    if(len<.0001)return
    const q=new T.Quaternion().setFromUnitVectors(up,delta.multiplyScalar(1/len))
    stamp(geo,paint,a.clone().lerp(b,.5),v(r,r,len*(geo==='skin'?.57:1)),q)
 }
 function shellBone(a,b,r,paint,acc){
    rod(a,b,r*.67,'black')
    rod(a.clone().lerp(b,.1),a.clone().lerp(b,.89),r,paint,'skin')
    rod(a.clone().lerp(b,.18),a.clone().lerp(b,.34),r*.99,acc)
 }
 return {stamp,shellBone,rod,start(){for(const b of Object.values(buckets))b.count=0},done(){for(const b of Object.values(buckets))b.instanceMatrix.needsUpdate=true}}
}
function hinge(a,b,guide,upper,lower){
 const D=b.clone().sub(a),len=Math.max(.0001,D.length());D.multiplyScalar(1/len)
 const above=Math.max(.015,Math.min(len-.025,(upper*upper-lower*lower+len*len)/(2*len)))
 const across=Math.sqrt(Math.max(.002,upper*upper-above*above))
 let p=guide.clone().addScaledVector(D,-D.dot(guide))
 if(p.lengthSq()<.00001)p=v(1,0,0)
 return a.clone().addScaledVector(D,above).addScaledVector(p.normalize(),across)
}
function actor(id,row,bank,mark,ball,owner){
 const p=id*17,read=(j)=>row[p+j]
 const pos=v(read(0),read(1),0),yaw=read(3),c=Math.cos(yaw),s=Math.sin(yaw)
 const F=v(c,s,0),L=v(-s,c,0),Q=new T.Quaternion().setFromAxisAngle(up,yaw)
 const color=id<3?'a':'b'
 const xyz=(x,y,z)=>pos.clone().addScaledVector(F,x).addScaledVector(L,y).addScaledVector(up,z)
 const feet=[v(read(11),read(12),read(13)),v(read(14),read(15),read(16))]
 const hands=[v(read(4),read(5),read(6)),v(read(7),read(8),read(9))]
 const stance=Math.min(feet[0].z,feet[1].z)
 let height=.768+read(2)
 for(let k=0;k<2;k++){
    const diff=feet[k].clone().sub(xyz(0,k?-.142:.142,0));diff.z=0
    const high=feet[k].z+.085+Math.sqrt(Math.max(.045,.718**2-diff.lengthSq()))
    height=Math.min(high,height)
 }
 pos.z=Math.max(.428+stance,height)
 const hip=pos.clone(),low=clamp(-read(2)*2,0,.7)
 const bend=.05+low+(Math.round(read(10))===1?.07:0.)
 const pitchQ=Q.clone().multiply(new T.Quaternion().setFromAxisAngle(cross,bend))
 const core=(x,y,z)=>v(x,y,z).applyQuaternion(pitchQ).add(hip)
 const ballAim=ball.clone().sub(hip)
 const glance=clamp(Math.atan2(ballAim.dot(L),Math.max(.1,ballAim.dot(F))),-.45,.45)
 const headQ=pitchQ.clone().multiply(new T.Quaternion().setFromAxisAngle(up,.7*glance))
 const {stamp,shellBone,rod}=bank
 // Torso, waist mesh, collar and curved team bib.
 stamp('skin','black',core(0,0,.002),v(.124,.185,.102),Q)
 stamp('link','chrome',core(0,0,.138),v(.092,.109,.222),pitchQ)
 stamp('skin','porcelain',core(-.025,0,.277),v(.123,.155,.169),pitchQ)
 stamp('skin',color,core(0,0,.412),v(.143,.206,.17),pitchQ)
 stamp('skin','porcelain',core(.01,0,.37),v(.148,.18,.115),pitchQ)
 stamp('skin',color,core(.052,0,.365),v(.116,.122,.092),pitchQ)
 stamp('round','black',core(0,0,.557),v(.066,.074,.08),pitchQ)
 const head=core(.012,0,.693)
 const at=(x,y,z)=>head.clone().add(v(x,y,z).applyQuaternion(headQ))
 stamp('skin','rose',head,v(.142,.143,.16),headQ)
 stamp('skin','visor',at(.078,0,-.012),v(.089,.129,.112),headQ)
 stamp('cap','rose',at(-.011,0,.055),v(.149,.15,.109),headQ)
 for(let k=0;k<2;k++){
    const sign=k?-1:1
    stamp('round','black',at(-.013,sign*.145,-.007),v(.05,.018,.056),headQ)
    stamp('round',color,at(-.013,sign*.159,-.007),v(.035,.011,.039),headQ)
    stamp('round','glow',at(.161,sign*.036,-.012),v(.008,.023,.009),headQ)
    const socket=xyz(0,sign*.142,0),foot=feet[k],ankle=foot.clone().add(v(0,0,.085))
    const knee=hinge(socket,ankle,F.clone().addScaledVector(L,.085*sign),.358,.36)
    stamp('round','black',socket,v(.072,.077,.073),Q)
    shellBone(socket,knee,.084,'porcelain',color)
    stamp('round','black',knee,v(.063,.076,.064),Q)
    stamp('round','chrome',knee.clone().addScaledVector(L,.059*sign),v(.043,.018,.043),Q)
    shellBone(knee,ankle,.066,'porcelain','chrome')
    stamp('round','black',ankle,v(.054,.054,.052),Q)
    stamp('foot','black',foot.clone().add(v(0,0,.018)),v(.27,.117,.036),Q)
    stamp('skin','porcelain',foot.clone().add(v(0,0,.055)).addScaledVector(F,.015),v(.143,.065,.049),Q)
    const shoulder=core(0,sign*.201,.489),palm=hands[k]
    const guide=L.clone().multiplyScalar(sign*.54).addScaledVector(F,-.85).addScaledVector(up,-.91)
    const elbow=hinge(shoulder,palm,guide,.229,.315)
    const wrist=elbow.clone().lerp(palm,.74)
    stamp('round','black',shoulder,v(.083,.08,.082),pitchQ)
    stamp('round',color,shoulder.clone().addScaledVector(L,sign*.035),v(.079,.065,.085),pitchQ)
    shellBone(shoulder,elbow,.058,'porcelain','chrome')
    stamp('round','black',elbow,v(.052,.056,.055))
    shellBone(elbow,wrist,.055,'porcelain','black')
    stamp('round','black',wrist,v(.039,.041,.039))
    const hdir=palm.clone().sub(wrist).normalize()
    const sep=palm.distanceTo(ball)
    const base=sep<.23?palm.clone().addScaledVector(palm.clone().sub(ball).normalize(),.024):palm
    rod(wrist,base,.032,'black')
    stamp('round','black',base,v(.039,.042,.047),Q)
    for(const finger of [-1,0,1]){
        const a=base.clone().addScaledVector(L,finger*.018)
        let end=a.clone().addScaledVector(hdir,.063)
        if(sep<.23){
           const normal=palm.clone().sub(ball).normalize()
           const along=F.clone().addScaledVector(normal,-F.dot(normal)).normalize()
           end=ball.clone().addScaledVector(normal,.132).addScaledVector(along,.038).addScaledVector(L,.012*finger)
        }
        rod(a,end,.009,'black')
    }
 }
 const markZ=at(0,0,.295)
 mark.position.copy(markZ);mark.scale.setScalar(id===owner?.34:.28)
 stamp('band',color,v(hip.x,hip.y,.009),v(1,1,1))
 return hip
}
function shadowMap(){
 const t=texture(72,72,c=>{
   const grad=c.createRadialGradient(36,36,2,36,36,36)
   grad.addColorStop(0,'#0013258c');grad.addColorStop(.52,'#0013254d');grad.addColorStop(1,'#00132500')
   c.fillStyle=grad;c.fillRect(0,0,72,72)
 })
 return new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})
}
function halo(scene,m,scale){
 const x=new T.Mesh(new T.PlaneGeometry(scale,scale),m)
 x.position.z=.006;scene.add(x);return x
}
function track(canvas,setManual){
 const base={x:0,y:0,zoom:1},points=new Map()
 let distance=0
 canvas.addEventListener('pointerdown',e=>{
    points.set(e.pointerId,[e.clientX,e.clientY])
    try{canvas.setPointerCapture(e.pointerId)}catch{}
    distance=0
 })
 const leave=e=>{points.delete(e.pointerId);distance=0}
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,leave)
 canvas.addEventListener('pointermove',e=>{
    const pt=points.get(e.pointerId);if(!pt)return
    const dx=e.clientX-pt[0],dy=e.clientY-pt[1]
    points.set(e.pointerId,[e.clientX,e.clientY])
    if(points.size===2){
       const [a,b]=Array.from(points.values()),d=Math.hypot(a[0]-b[0],a[1]-b[1])
       if(distance>8&&d>8)base.zoom=clamp(base.zoom*distance/d,.5,1.65)
       distance=d
    }else{base.x-=dx*.009;base.y=clamp(base.y+dy*.006,-.76,1.12)}
    setManual()
 })
 canvas.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&!e.metaKey)return
   e.preventDefault();base.zoom=clamp(base.zoom*Math.exp(e.deltaY*.0025),.48,1.95);setManual()
 },{passive:false})
 return base
}
export function arena(canvas,invalid){
 const scene=new T.Scene()
 scene.background=new T.Color('#142d3e')
 scene.fog=new T.FogExp2(0x162d42,.009)
 const camera=new T.PerspectiveCamera(44,1,.08,110)
 camera.up.copy(up)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const width=innerWidth
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,width<680?1.9:1.55))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.outputColorSpace=T.SRGBColorSpace
 const hemi=new T.HemisphereLight(0xebf5ff,0xffe4d3,1.82)
 hemi.position.set(0,0,15);scene.add(hemi)
 const light=new T.DirectionalLight('#fff6e5',2.13)
 light.position.set(-5,11,15)
 light.target.position.set(0,5,0)
 light.castShadow=true;light.shadow.mapSize.setScalar(width<640?1024:2048)
 Object.assign(light.shadow.camera,{left:-11,right:11,bottom:-9,top:9,near:.1,far:40})
 light.shadow.bias=-.00024;light.shadow.normalBias=.016
 scene.add(light,light.target)
 const edge=new T.DirectionalLight('#c4e6ff',1.12);edge.position.set(3,-4,5);scene.add(edge)
 const {net,seats,posts}=stadium(scene),ball=ballMesh(scene),bank=shapes(scene)
 const spot=shadowMap(),ballShade=halo(scene,spot,.46)
 const indicators=[],ground=[]
 for(let i=0;i<6;i++){
    const symbol=new T.Sprite(new T.SpriteMaterial({map:sticker(i%3+1,i<3?0:1),depthWrite:false,toneMapped:false}))
    symbol.renderOrder=5;indicators.push(symbol);scene.add(symbol)
    ground.push(halo(scene,spot,1.21))
 }
 const target=v(),cameraDirection=v()
 const manual=track(canvas,invalid)
 let mode='sideline',marks=true
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(w<2||h<2)return
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalid()
 }
 new ResizeObserver(resize).observe(canvas)
 resize()
 function render(row,st,at,aim,made){
    const ballPos=v(row[102],row[103],row[104])
    ball.position.copy(ballPos)
    ball.rotation.set(at*2.6+ballPos.y*1.3,.37,ballPos.x*1.4+at*1.5)
    ballShade.position.set(ballPos.x,ballPos.y,.012)
    ballShade.scale.setScalar(clamp(1+ballPos.z*.16,1,1.8))
    bank.start()
    for(let i=0;i<6;i++){
        const p=actor(i,row,bank,indicators[i],ballPos,st.owner)
        ground[i].position.set(p.x,p.y,.005)
        indicators[i].visible=marks
        indicators[i].material.opacity=i===st.owner?1:.84
    }
    bank.done()
    if(made>=-.1&&made<.45){
        const a=(made+.1)*Math.PI/.55
        net.scale.z=1+.14*Math.sin(a)
        net.position.z=3.05*(1-net.scale.z)
    }else{net.scale.z=1;net.position.z=0}
    const portrait=camera.aspect<1.15
    let az=portrait?.19:.64,elev=portrait?.73:.48,dist=portrait?20:18.8
    let fov=portrait?52:41
    target.set(0,5.54,.63)
    if(mode==='sideline'){
        let x=0,y=0
        for(let i=0;i<6;i++){x+=row[i*17]/6;y+=row[i*17+1]/6}
        target.set(.58*x+.26*aim[0],.53*y+.22*aim[1]+.77,1.3+.15*aim[2])
    }else if(mode==='action'){
        target.set(aim[0]*.8,aim[1]*.89+.34,Math.min(2.40,.79+.4*aim[2]))
        az=-.73+.21*aim[0]/5;elev=.40;dist=portrait?8.43:8.13;fov=portrait?53:42
    }else if(mode==='baseline'){
        target.set(aim[0]*.4,2.3+aim[1]*.33,1.28)
        az=2.66;elev=.32;dist=portrait?10.8:10.4;fov=portrait?55:47
    }else if(mode==='top'){elev=1.56;az=0;dist=portrait?18:20;fov=portrait?52:39}
    if(mode==='top'){
        // Fit all four corners, including the far baseline. Keep safe
        // room for the raised players and the ball on every aspect ratio.
        const R=Math.tan(fov*Math.PI/360),W=R*camera.aspect
        dist=0
        for(const x of [-7.72,7.72])for(const y of [-.8,11.28])for(const z of [0,2.2]){
          const depth=x*Math.sin(az)+(y-target.y)*Math.cos(az)
          const side=x*Math.cos(az)-(y-target.y)*Math.sin(az)
          const vertical=(z-target.z)*Math.cos(elev)-depth*Math.sin(elev)
          const along=depth*Math.cos(elev)+(z-target.z)*Math.sin(elev)
          dist=Math.max(dist,along+Math.abs(side)/W*1.045,along+Math.abs(vertical)/R*1.04)
        }
    }
    if(mode!=='top'){
       const pts=[ballPos.clone().addScaledVector(up,.2),ballPos.clone().addScaledVector(up,-.2)]
       if(mode==='sideline'){
          // Fit all six players and the rim in the broadcast camera.
          for(let i=0;i<6;i++){
             const offset=i*17,x=row[offset],y=row[offset+1]
             pts.push(v(x,y,0),v(x,y,1.99+row[offset+2]))
          }
          pts.push(v(0,1.2,4.03))
          dist=portrait?11.9:12.3
       }
       const c=Math.cos(az),s=Math.sin(az),u=Math.sin(elev),a=Math.cos(elev),slope=Math.tan(fov*Math.PI/360)
       const sideSafe=mode==='sideline'?.83:.76
       for(const pt of pts){
          const x=pt.x-target.x,y=pt.y-target.y,z=pt.z-target.z
          const depth=s*x+c*y,side=c*x-s*y
          const vertical=z*a-depth*u,along=depth*a+z*u
          dist=Math.max(dist,along+Math.abs(side)/(slope*camera.aspect*sideSafe),along+Math.abs(vertical)/(slope*(vertical>0?.765:.87)))
       }
    }
    az+=manual.x;elev=clamp(elev+manual.y,.18,1.565)
    cameraDirection.set(Math.sin(az)*Math.cos(elev),Math.cos(az)*Math.cos(elev),Math.sin(elev))
    dist*=manual.zoom
    camera.position.copy(target).addScaledVector(cameraDirection,dist)
    seats.visible=camera.position.y>-.3
    // Behind the board the support is between the lens and the ball.
    // Fade the stanchion only for that camera, keeping the actual rim visible.
    for(const post of posts){
        const translucent=mode==='baseline'||camera.position.y<-.3
        const mat=post.material
        if(mat.transparent!==translucent){
            mat.transparent=translucent;mat.depthWrite=!translucent
            mat.opacity=translucent ? .09 : 1;mat.needsUpdate=true
        }
    }
    camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(target)
    renderer.render(scene,camera)
 }
 return {
    render,resize,marks(m){marks=m;invalid()},
    view(s){mode=s;manual.x=manual.y=0;manual.zoom=1;invalid()},
    renderer
 }
}
// Devices without WebGL still see the exact same timeline, possessions and
// coordinates via an explicitly labelled tactical overhead view.
export function diagram(canvas,invalid){
 const gfx=canvas.getContext('2d'),map=floorMap().image
 let marks=true
 function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=canvas.clientWidth*dpr;canvas.height=canvas.clientHeight*dpr;invalid()}
 new ResizeObserver(resize).observe(canvas);resize()
 function render(row,st){
    const a=canvas.width,b=canvas.height,f=Math.min(a/16.25,b/12.4),text=Math.max(11,f*.26)
    gfx.fillStyle='#102939';gfx.fillRect(0,0,a,b)
    gfx.save();gfx.translate(a,b);gfx.rotate(Math.PI);gfx.drawImage(map,(a-f*20)/2,(b-f*16)/2,f*20,f*16);gfx.restore()
    const disc=(x,y,r,color,stroke)=>{gfx.beginPath();gfx.arc(x,y,r,0,twopi);gfx.fillStyle=color;gfx.fill();gfx.lineWidth=.05*f;gfx.strokeStyle=stroke;gfx.stroke()}
    for(let i=0;i<6;i++){
       const j=i*17,x=a/2-row[j]*f,y=b/2+(row[j+1]-5.5)*f
       disc(x,y,.337*f,i<3?'#087875':'#c24718',st.owner===i?'#ffffa2':'white')
       gfx.fillStyle='white';gfx.font='bold '+text+'px system-ui';gfx.textAlign='center';gfx.textBaseline='middle'
       if(marks)gfx.fillText(i%3+1,x,y)
    }
    disc(a/2,b/2+(1.575-5.5)*f,.23*f,'#492d25','#ff8a42')
    disc(a/2-f*row[102],b/2+(row[103]-5.5)*f,.16*f,'#ff8c22','#473321')
 }
 return {render,view(){},resize,marks(a){marks=a;invalid()}}
}
