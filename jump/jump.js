'use strict'
const at=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel))
const v=at('vid'),plot=at('chart'),rate=at('rate'),bar=at('slider')
const m=(n,d=3)=>Number(n).toFixed(d)
const names={reach:'原地持球起跳',long:'远距持球助跑起跳'}
const qs=new URLSearchParams(location.search)
const mediaRoot=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':'../'
let data,key,x,kind='z',cursor=0,marks=[],source='',blob='',job=null,version=0,seq=0,loop=0,lastVal='',didPlay=true
const series={z:[[1,'足底','#00796e'],[2,'质心','#335ed1'],[4,'球心','#d0551b']],f:[[3,'双脚竖向反力','#c35318']],k:[[5,'双膝平均屈角','#00796e']]}
const startTime=()=>x.videoStartS||0, endTime=()=>startTime()+x.media.duration
const bound=t=>Math.min(endTime(),Math.max(x.fromS,t))
function say(msg){at('warning').hidden=!msg;at('warning').textContent=msg}
function play(){
 v.defaultPlaybackRate=v.playbackRate=Number(rate.value)
 if(v.ended||v.currentTime>=x.media.duration-.001)return locate(x.fromS,true)
 const run=v.play()
 if(run)run.catch(()=>{if(v.paused&&!v.error)at('play').textContent='播放'})
}
function render(time){
 if(!x)return
 cursor=bound(time)
 const sec=cursor-x.fromS,duration=endTime()-x.fromS
 bar.value=cursor
 at('times').textContent=m(sec,2)+' / '+m(duration,2)
 at('counter').textContent=m(cursor,2)+' s'
 at('flag').textContent=x.liftS&&cursor<x.liftS?'接近取球':x.runS&&cursor<x.runS?'持球调整':x.runS&&cursor<x.take-.25?'持球助跑':cursor<x.take-.18?'屈膝蓄力':cursor<x.take?'蹬地':cursor<x.touch?(x.release&&cursor>=x.release?'离手后':cursor<x.robotApexS?'腾空上升':'空中调整'):cursor<x.touch+.32?'屈膝缓冲':'落地回稳'
 for(const b of at('moments').children)b.setAttribute('aria-pressed',String(Math.abs(cursor-Number(b.dataset.time))<.025))
 graph()
}
function tick(){render(v.currentTime+startTime());if(!v.paused&&!v.ended)loop=requestAnimationFrame(tick)}
async function locate(time,restart=false){
 const own=version,id=++seq
 const t=bound(time)
 v.pause()
 if(!blob&&t-startTime()>.005&&(!v.seekable.length||v.seekable.end(v.seekable.length-1)<t-startTime())){
   if(!job){
     const ctrl=new AbortController()
     job={ctrl,promise:fetch(source,{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error('media');return r.blob()}).then(q=>{
       if(own!==version)return
       blob=URL.createObjectURL(q);v.src=blob;v.load()
     })}
   }
   try{await job.promise}catch{if(own===version){say('暂时无法读取回放，点播放重试');job=null}return}
 }
 function step(){
   if(own!==version||id!==seq)return
   say('')
   v.currentTime=t-startTime()
   render(t)
   if(restart&&t<endTime()-.001)play()
 }
 if(own!==version||id!==seq)return
 if(v.readyState>=1)step()
 else v.addEventListener('loadedmetadata',step,{once:true})
}
function graph(){
 if(!x)return
 const ctx=plot.getContext('2d'),rate=Math.min(devicePixelRatio||1,2)
 const w=plot.clientWidth,h=plot.clientHeight,y0=12,b=h-28,l=w<410?45:55,r=w-13,span=endTime()-x.fromS
 if(w<105)return
 if(plot.width!==Math.round(w*rate)||plot.height!==Math.round(h*rate)){
   plot.width=Math.round(w*rate);plot.height=Math.round(h*rate)
 }
 ctx.setTransform(rate,0,0,rate,0,0);ctx.clearRect(0,0,w,h)
 const S=series[kind].filter(a=>a[0]!==4||!!x.ballPeak)
 const unit=kind==='z'?' m':kind==='k'?'°':' N'
 const peak=kind==='z'?Math.max(3.2,Math.ceil((x.ballPeak+.1)*5)/5):kind==='k'?160:Math.ceil(Math.max(x.force,x.loading)/1000)*1000
 const X=t=>l+(t-x.fromS)*(r-l)/span,Y=a=>b-a/peak*(b-y0)
 ctx.fillStyle='#e9f7f3'
 ctx.fillRect(X(x.take),y0,X(x.touch)-X(x.take),b-y0)
 ctx.font='12px system-ui';ctx.lineWidth=1;ctx.textAlign='right'
 for(let i=0;i<=4;i++){
   const val=peak*i/4,y=Y(val)
   ctx.strokeStyle='#dce6e8';ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke()
   ctx.fillStyle='#506679';ctx.fillText((kind==='z'?m(val,2):String(val))+unit,l-7,y+4)
 }
 const n=w<430?4:8
 for(let i=0;i<=n;i++){
    const t=x.fromS+i*span/n
    ctx.textAlign=i===n?'right':i===0?'left':'center';ctx.fillText(m(t,2)+'s',X(t),b+21)
 }
 const row=x.trace[Math.max(0,Math.min(x.trace.length-1,Math.round((cursor-x.fromS)/x.curveStep)-1))]
 ctx.textAlign='center';ctx.fillStyle='#326e62'
 if(X(x.touch)-X(x.take)>36)ctx.fillText('腾空',X((x.touch+x.take)/2),y0+13)
 ctx.save();ctx.beginPath();ctx.rect(l-2,y0-3,r-l+5,b-y0+6);ctx.clip()
 if(kind==='z'){
   const height=x.rims[0]
   ctx.strokeStyle='#b15019';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(l,Y(height));ctx.lineTo(w-r,Y(height));ctx.stroke();ctx.setLineDash([])
   ctx.textAlign='left';ctx.fillStyle='#8e3f14';ctx.fillText('篮圈 '+m(height,2)+' m',l+6,Y(height)-5)
 }
 for(const t of [x.take,x.robotApexS,x.touch]){
   ctx.strokeStyle='#82a4a3';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(X(t),y0);ctx.lineTo(X(t),b);ctx.stroke()
 }
 ctx.setLineDash([])
 for(const [i,,color]of S){
    ctx.lineWidth=2;ctx.strokeStyle=color
    ctx.beginPath();ctx.moveTo(l,Y(x.trace[0][i]))
    for(const p of x.trace)ctx.lineTo(X(p[0]),Y(p[i]))
    ctx.stroke()
 }
 ctx.lineWidth=1.4;ctx.strokeStyle='#13283b'
 ctx.beginPath();ctx.moveTo(X(cursor),y0);ctx.lineTo(X(cursor),b);ctx.stroke()
 for(const [i,,color]of S){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(cursor),Y(row[i]),4,0,2*Math.PI);ctx.fill()
 }
 ctx.restore()
 const value=S.map(([i,name,color])=>'<strong style="--paint:'+color+'">'+name+' '+m(row[i],kind==='z'?3:kind==='k'?1:0)+unit+'</strong>').join('')
 if(value!==lastVal){at('values').innerHTML=value;lastVal=value}
 plot.setAttribute('aria-valuenow',m(cursor))
}
function choose(next,auto=true){
 key=next;x=data.modes[key]
 version++;seq++
 v.pause()
 if(job)job.ctrl.abort()
 job=null
 if(blob)URL.revokeObjectURL(blob)
 blob='';say('')
 const url=new URL(location.href)
 url.searchParams.delete('mode')
 history.replaceState(null,'',url)
 for(const el of all('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===key))
 for(const tr of all('tr[data-row]'))tr.setAttribute('aria-current',String(tr.dataset.row===key))
 at('statTitle').textContent='双手持球时的球心最高点'
 at('value').textContent=m(x.ballPeak)
 const gap=x.rims[0]+x.radius-x.ballPeak
 at('lead').textContent=gap>0?'球底距篮圈还差 '+m(100*gap,1)+' 厘米':'球底已越过篮圈高度'
 const stats=[['起跳距圈心',m(x.standoffM)+' 米'],[x.approach?'质心前移':'腾空前移',m(x.travelM)+' 米'],['机器人质心升幅',m(x.robotRise)+' 米'],['机器人质心最高点',m(x.robotApex)+' 米'],['身体最高时的球心',m(x.ballAtRobotApex)+' 米'],['离地竖直速度',m(x.robotVz,2)+' m/s'],['腾空时间',m(x.flight*1000,1)+' 毫秒'],['落地竖向峰值',m(x.force/1000,2)+' kN']]
 if(x.approach)stats.push(['离地前向速度',m(x.robotVx,2)+' m/s'],['最后 0.6 秒均速',m(x.approach.averageForwardMps,2)+' m/s'])
 at('stats').innerHTML=stats.map(([k,n])=>'<div><dt>'+k+'</dt><dd>'+n+'</dd></div>').join('')
 at('notice').textContent=(x.after?'落地后再次腾空。':'触地后未再腾空。')+'全程有 '+x.saturated+' 个采样达到力矩上限，峰值正机械功率 '+m(x.powerW/1000,2)+' kW。'
 at('sampling').textContent='曲线按 10 毫秒取点，地面反力取区间峰值。回放每秒 '+x.media.fps+' 帧。关键时刻取自完整轨迹，与最近的视频帧有毫秒级时差。'
 at('sha').textContent='关节力矩 SHA-256　'+x.tauSHA256
 plot.setAttribute('aria-valuemin',x.fromS);plot.setAttribute('aria-valuemax',endTime())
 marks=[x.runS?['助跑',x.runS]:['蓄力',x.take-.225],['离地',x.take],['身体最高',x.robotApexS],['持球最高',x.apex],['触地',x.touch],['回稳',endTime()-.115]]
 at('moments').replaceChildren(...marks.map(([s,t])=>{
    const b=document.createElement('button');b.innerHTML=s+'<span>'+m(t,3)+' s</span>';b.dataset.time=t;b.onclick=()=>locate(t);return b
 }))
 bar.min=x.fromS;bar.max=endTime()
 const useLite=x.lite&&matchMedia('(max-width:860px)').matches
 const prefix=mediaRoot+(useLite?'lite/':'')+x.media.src
 source=prefix+'.mp4?v='+(useLite?x.lite.digest:x.media.sha)
 v.poster=mediaRoot+x.media.src+'.jpg?v='+x.media.sha
 v.src=source;v.defaultPlaybackRate=v.playbackRate=Number(rate.value)
 const owned=version
 v.addEventListener('loadedmetadata',()=>{if(owned===version)locate(x.fromS,auto)},{once:true})
 v.load();render(x.fromS)
}
function toggle(){if(v.paused)play();else v.pause()}
function frame(step){locate(v.currentTime+startTime()+step/x.media.fps)}
async function main(){
 const response=await fetch('measure.json',{cache:'no-cache'})
 if(!response.ok)throw Error('data')
 data=await response.json()
 const selection=qs.get('takeoff')==='long'?'long':'reach'
 const p=data.modes[selection]
 document.querySelector('h1').textContent=names[selection]+'与落地'
 document.title=names[selection]+' · Linxai 灵锶篮球队'
 at('returnDunk').href=selection==='long'?'../?view=jump&takeoff=long#dunk':'../#dunk'
 at('analysis').textContent='质心从离地时的 '+m(p.robotAtTakeoff)+' 米升到 '+m(p.robotApex)+' 米。身体到达最高点时，'+(p.holdingAtRobotApex?'双手仍在托球，':'球已离手，')+'球心高 '+m(p.ballAtRobotApex)+' 米。身体与持球峰值相隔 '+m(Math.abs(p.apex-p.robotApexS)*1000,1)+' 毫秒。'
 at('attempts').textContent='球心最低目标为 '+m(p.minimumHeldM,2)+' 米，挑战 '+m(p.challengeHeldM,2)+' 米。双手同时受力才能计入持球高度。机器人的质心升幅目标为 1.5 米。'
 at('gap').textContent='球半径为 11 厘米。整球越过圈高需要球心超过 '+m(p.rims[0]+p.radius,2)+' 米。放球时球心距篮圈中心的水平距离为 '+m(p.releaseGapM*100,1)+' 厘米。'+(p.passed?'完成灌篮。':'尚未完成控球下压入筐。')
 for(const b of all('[data-line]'))b.onclick=()=>{
    kind=b.dataset.line
    for(const c of all('[data-line]'))c.setAttribute('aria-pressed',String(c===b))
    graph()
 }
 v.onplay=()=>{at('play').textContent='暂停'}
 v.onplaying=()=>{cancelAnimationFrame(loop);tick()}
 v.onpause=()=>{cancelAnimationFrame(loop);at('play').textContent='播放';render(v.currentTime+startTime())}
 v.onseeked=()=>render(v.currentTime+startTime())
 v.onerror=()=>say('视频暂时无法载入。仍可查看下方复算记录。')
 rate.onchange=()=>{v.playbackRate=Number(rate.value)}
 at('play').onclick=v.onclick=toggle
 at('prev').onclick=()=>frame(-1);at('next').onclick=()=>frame(1)
 bar.oninput=()=>locate(+bar.value)
 const pointed=e=>{
   const bounds=plot.getBoundingClientRect(),left=bounds.width<410?45:55
   const u=(e.clientX-bounds.left-left)/(bounds.width-13-left)
   locate(x.fromS+u*(endTime()-x.fromS))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);pointed(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))pointed(e)}
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();frame(e.key==='ArrowRight'?1:-1)}}
 at('fs').onclick=()=>{if(v.requestFullscreen)v.requestFullscreen().catch(()=>{});else v.webkitEnterFullscreen?.()}
 new ResizeObserver(graph).observe(plot)
 choose(selection,!qs.has('pause'))
}
main().catch(e=>{console.error(e);say('读取轨迹失败，请刷新重试。')})
