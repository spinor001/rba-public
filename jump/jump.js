'use strict'
const at=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel))
const v=at('vid'),plot=at('chart'),rate=at('rate'),bar=at('slider')
const m=(n,d=3)=>Number(n).toFixed(d)
const names={base:'前版空手',carry:'持球收腿',reach:'持球摸高',tuck:'空手收腿'}
const qs=new URLSearchParams(location.search)
const mediaRoot=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':'../'
let data,key,x,kind='z',cursor=0,marks=[],source='',blob='',job=null,version=0,seq=0,loop=0,lastVal='',didPlay=true
const series={z:[[1,'足底','#00796e'],[2,'质心','#335ed1'],[4,'球心','#d0551b']],f:[[3,'双脚竖向反力','#c35318']],k:[[5,'双膝平均屈角','#00796e']]}
const bound=t=>Math.min(x.media.duration,Math.max(x.fromS,t))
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
 const sec=cursor-x.fromS,duration=x.media.duration-x.fromS
 bar.value=cursor
 at('times').textContent=m(sec,2)+' / '+m(duration,2)
 at('counter').textContent=m(cursor,2)+' s'
 at('flag').textContent=cursor<x.take-.18?'屈膝蓄力':cursor<x.take?'蹬地':cursor<x.touch?(x.release&&cursor>=x.release?'离手后下降':cursor<x.apex?'腾空上升':'空中调整'):cursor<x.touch+.32?'屈膝缓冲':'落地回稳'
 for(const b of at('moments').children)b.setAttribute('aria-pressed',String(Math.abs(cursor-Number(b.dataset.time))<.025))
 graph()
}
function tick(){render(v.currentTime);if(!v.paused&&!v.ended)loop=requestAnimationFrame(tick)}
async function locate(time,restart=false){
 const own=version,id=++seq
 const t=bound(time)
 v.pause()
 if(!blob&&t>.005&&(!v.seekable.length||v.seekable.end(v.seekable.length-1)<t)){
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
   v.currentTime=t
   render(t)
   if(restart&&t<x.media.duration-.001)play()
 }
 if(own!==version||id!==seq)return
 if(v.readyState>=1)step()
 else v.addEventListener('loadedmetadata',step,{once:true})
}
function graph(){
 if(!x)return
 const ctx=plot.getContext('2d'),rate=Math.min(devicePixelRatio||1,2)
 const w=plot.clientWidth,h=plot.clientHeight,y0=12,b=h-28,l=w<410?45:55,r=w-13,span=x.media.duration-x.fromS
 if(w<105)return
 if(plot.width!==Math.round(w*rate)||plot.height!==Math.round(h*rate)){
   plot.width=Math.round(w*rate);plot.height=Math.round(h*rate)
 }
 ctx.setTransform(rate,0,0,rate,0,0);ctx.clearRect(0,0,w,h)
 const S=series[kind].filter(a=>a[0]!==4||!!x.ballPeak)
 const unit=kind==='z'?' m':kind==='k'?'°':' N'
 const peak=kind==='z'?(!!x.ballPeak?3:2):kind==='k'?160:Math.ceil(Math.max(x.force,x.loading)/1000)*1000
 const X=t=>l+(t-x.fromS)*(r-l)/span,Y=a=>b-a/peak*(b-y0)
 ctx.fillStyle='#e9f7f3'
 ctx.fillRect(X(x.take),y0,X(x.touch)-X(x.take),b-y0)
 ctx.font='12px system-ui';ctx.lineWidth=1;ctx.textAlign='right'
 for(let i=0;i<=4;i++){
   const val=peak*i/4,y=Y(val)
   ctx.strokeStyle='#dce6e8';ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke()
   ctx.fillStyle='#506679';ctx.fillText((kind==='z'?m(val,peak===3?2:1):String(val))+unit,l-7,y+4)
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
 for(const t of [x.take,x.apex,x.touch]){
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
 url.searchParams.set('mode',key)
 history.replaceState(null,'',url)
 for(const el of all('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===key))
 for(const tr of all('tr[data-row]'))tr.setAttribute('aria-current',String(tr.dataset.row===key))
 const held=!!x.ballPeak
 at('statTitle').textContent=held?'双手持球时的球心最高点':'身体最低点的最高净空'
 at('value').textContent=m(held?x.ballPeak:x.height)
 at('lead').textContent=held?'球底距 2.70 米篮圈还差 '+m(100*(2.7+x.radius-x.ballPeak),1)+' 厘米':key==='tuck'?'比前版高 '+m(100*(x.height-data.modes.base.height),1)+' 厘米':'同一模型的较早控制器'
 const stats=[['离地竖直速度',m(x.launchSpeed,2)+' m/s'],[held?'人球质心上升':'质心上升',m(x.comRise*100,1)+' 厘米'],['腾空时间',m(x.flight*1000,1)+' 毫秒'],['着地竖向峰值',m(x.force/1000,2)+' kN'],['着地合力峰值',m(x.resultant/1000,2)+' kN'],['触地后再次腾空',x.after+' 个采样']]
 if(held)stats.unshift(['持球期间身体净空',m(x.heldFoot,3)+' 米'])
 at('stats').innerHTML=stats.map(([k,n])=>'<div><dt>'+k+'</dt><dd>'+n+'</dd></div>').join('')
 at('notice').textContent=(held?'截取从 8.50 秒开始的起跳段。身体最大净空 '+m(x.height)+' 米出现在'+(x.heldAtMax?'双手仍持球时':'离手后')+'。未灌入。':'首脚触地后有 '+m(x.afterSingle*.5,1)+' 毫秒为单脚支撑。')+'全程有 '+x.saturated+' 个采样达到力矩上限，峰值正机械功率 '+m(x.powerW/1000,2)+' kW。'
 at('sampling').textContent='曲线按 10 毫秒取点，地面反力取区间峰值。回放每秒 '+x.media.fps+' 帧。关键时刻取自完整轨迹，与最近的视频帧有毫秒级时差。'
 at('sha').textContent='关节力矩 SHA-256　'+x.tauSHA256
 plot.setAttribute('aria-valuemin',x.fromS);plot.setAttribute('aria-valuemax',x.media.duration)
 marks=[['蓄力',x.take-.225],['离地',x.take],[held?'球最高':'净空最高',x.apex],['触地',x.touch],['回稳',x.media.duration-.115]]
 if(key==='carry')marks.push(['净空最高',x.bodyPeakTime])
 at('moments').replaceChildren(...marks.map(([s,t])=>{
    const b=document.createElement('button');b.innerHTML=s+'<span>'+m(t,3)+' s</span>';b.dataset.time=t;b.onclick=()=>locate(t);return b
 }))
 bar.min=x.fromS;bar.max=x.media.duration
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
function frame(step){locate(v.currentTime+step/x.media.fps)}
async function main(){
 const response=await fetch('measure.json',{cache:'no-cache'})
 if(!response.ok)throw Error('data')
 data=await response.json()
 const {base,tuck,carry}=data.modes
 at('analysis').textContent='双脚离地后，摆臂和收腿改变身体姿势。空手收腿时，质心上升 '+m(tuck.comRise,3)+' 米，身体最低点最高离地 '+m(tuck.height)+' 米。灌篮还需要双手把球送到足够高的位置。'
 at('attempts').textContent='按三套预先选定的动作，完整复算的净空分别为 '+data.trials.map(t=>m(t.result,4)).join('、')+' 米。三次均落稳。它们使用相同的初态，不能推断其他起点的成功率。'
 at('gap').textContent='球半径 11 厘米，球心至少需要高出篮圈这么多。'+carry.rims.map(r=>m(r,2)+' 米筐还差 '+m((r+carry.radius-carry.ballPeak)*100,1)+' 厘米').join('，')+'。达到高度后还要控制前移、放球和指端避让。'
 at('table').innerHTML=['carry','reach','tuck','base'].map(k=>{
    const p=data.modes[k]
    return '<tr data-row="'+k+'"><td>'+names[k]+'</td><td>'+m(p.height)+' m</td><td>'+m(p.comRise)+' m</td><td>'+(p.ballPeak?m(p.ballPeak)+' m':'—')+'</td><td>'+m(p.force/1000,2)+' kN</td></tr>'
 }).join('')
 for(const b of all('[data-mode]'))b.onclick=()=>choose(b.dataset.mode)
 for(const b of all('[data-line]'))b.onclick=()=>{
    kind=b.dataset.line
    for(const c of all('[data-line]'))c.setAttribute('aria-pressed',String(c===b))
    graph()
 }
 v.onplay=()=>{at('play').textContent='暂停'}
 v.onplaying=()=>{cancelAnimationFrame(loop);tick()}
 v.onpause=()=>{cancelAnimationFrame(loop);at('play').textContent='播放';render(v.currentTime)}
 v.onseeked=()=>render(v.currentTime)
 v.onerror=()=>say('视频暂时无法载入。仍可查看下方复算记录。')
 rate.onchange=()=>{v.playbackRate=Number(rate.value)}
 at('play').onclick=v.onclick=toggle
 at('prev').onclick=()=>frame(-1);at('next').onclick=()=>frame(1)
 bar.oninput=()=>locate(+bar.value)
 const pointed=e=>{
   const bounds=plot.getBoundingClientRect(),left=bounds.width<410?45:55
   const u=(e.clientX-bounds.left-left)/(bounds.width-13-left)
   locate(x.fromS+u*(x.media.duration-x.fromS))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);pointed(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))pointed(e)}
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();frame(e.key==='ArrowRight'?1:-1)}}
 at('fs').onclick=()=>{if(v.requestFullscreen)v.requestFullscreen().catch(()=>{});else v.webkitEnterFullscreen?.()}
 new ResizeObserver(graph).observe(plot)
 choose(Object.hasOwn(data.modes,qs.get('mode'))?qs.get('mode'):'tuck',!qs.has('pause'))
}
main().catch(e=>{console.error(e);say('读取轨迹失败，请刷新重试。')})
