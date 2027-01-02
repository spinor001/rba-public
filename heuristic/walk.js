'use strict'
const $=id=>document.getElementById(id), film=$('vid'),slider=$('slider'),rate=$('rate'),canvas=$('chart')
const fmt=(n,dp=2)=>n.toFixed(dp), remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/heuristic/':''
const url=new URL(location.href), pause=url.searchParams.has('pause')
for(const k of ['mode','batch','trial'])url.searchParams.delete(k)
history.replaceState(null,'',url)
let r,lines,current=0,loop,series='speed',seekID=0,download
const ink=['#007a6d','#db5c23'], mark=t=>Math.min(r.frames-1,Math.round(t*r.fps))
function warn(msg){$('warning').hidden=false;$('warning').textContent=msg}
function graph(){
 if(!lines)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(w<120||h<60)return
 const c=canvas.getContext('2d'),d=Math.min(devicePixelRatio,2),left=49,right=w-12,top=14,bottom=h-29
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
 const l=lines[series], X=t=>left+(right-left)*t/r.duration,Y=x=>bottom-(bottom-top)*(x-l.lo)/(l.hi-l.lo)
 c.fillStyle='#ecf8f4';c.fillRect(X(r.fromSeconds),top,right-X(r.fromSeconds),bottom-top)
 c.font='12px system-ui';c.lineWidth=1;c.textAlign='right'
 for(let i=0;i<=4;i++){
    const y=l.lo+(l.hi-l.lo)*i/4
    c.strokeStyle='#cfdddc';c.beginPath();c.moveTo(left,Y(y));c.lineTo(right,Y(y));c.stroke()
    c.fillStyle='#516476';c.fillText(Number(fmt(y)),left-7,Y(y)+4)
 }
 for(let t=0;t<=20;t+=w<410?5:2){
   c.textAlign=t===20?'right':'center';c.fillText(t+' s',X(t),bottom+20)
 }
 const idx=mark(current)
 c.lineJoin='round'
 for(const [j,row] of l.data.entries()){
    c.lineWidth=series==='force'?1.3:2
    c.strokeStyle=ink[j];c.beginPath()
    row.forEach((y,i)=>i?c.lineTo(X(i/r.fps),Y(y)):c.moveTo(X(0),Y(y)));c.stroke()
    c.fillStyle=ink[j];c.beginPath();c.arc(X(current),Y(row[idx]),4,0,Math.PI*2);c.fill()
 }
 c.lineWidth=1.2;c.strokeStyle='#13354c';c.beginPath();c.moveTo(X(current),top);c.lineTo(X(current),bottom);c.stroke()
 $('values').replaceChildren(...l.data.map((row,j)=>{
    const a=document.createElement('strong');a.style.setProperty('--paint',ink[j])
    a.textContent=l.name[j]+' '+fmt(row[idx],l.dp)+' '+l.unit;return a
 }))
 canvas.setAttribute('aria-valuenow',String(current))
}
function paint(t){
 current=Math.min(r.duration,Math.max(0,t))
 slider.value=current
 $('times').textContent=fmt(current)+' / '+fmt(r.duration)
 $('flag').textContent=current<r.fromSeconds?'起步加速':'直线跑动'
 $('counter').textContent=fmt(r.trace[mark(current)][0])+' m'
 for(const b of $('moments').children)b.setAttribute('aria-pressed',String(Math.abs(current-Number(b.dataset.t))<.015))
 graph()
}
function tick(){paint(film.currentTime);if(!film.paused&&!film.ended)loop=requestAnimationFrame(tick)}
function play(){
 film.defaultPlaybackRate=film.playbackRate=Number(rate.value)
 if(film.ended||film.currentTime>=r.duration-.001)film.currentTime=0
 film.play().catch(()=>{$('play').textContent='播放'})
}
async function seek(t){
 if(!r)return
 const own=++seekID
 film.pause();t=Math.max(0,Math.min(t,r.duration-1/r.fps))
 if(t>.01&&(!film.seekable.length||film.seekable.end(film.seekable.length-1)<t)){
    if(!download)download=fetch(film.src).then(res=>{if(!res.ok)throw Error('影片');return res.blob()}).then(blob=>new Promise((resolve,reject)=>{
      film.addEventListener('loadedmetadata',resolve,{once:true})
      film.addEventListener('error',reject,{once:true})
      film.src=URL.createObjectURL(blob);film.load()
    }))
    try{await download}catch{warn('回放加载失败，请稍后再试。');return}
 }
 if(own===seekID){film.currentTime=t;paint(t)}
}
async function main(){
 const response=await fetch('race.json',{cache:'no-cache'})
 if(!response.ok)throw Error('data')
 r=await response.json()
 const t=r.training
 if(!r.survived||!r.geometryClear||r.jointExcess||r.fps!==r.movie.fps||r.trace.length!==r.frames||r.movie.poseHash!==r.poseHash)throw Error('核验失败')
 $('value').textContent=fmt(r.speed,3)
 $('lead').textContent=fmt(r.duration,0)+' 秒前进 '+fmt(r.distance)+' 米，含起步均速 '+fmt(r.avgForward,3)+' 米/秒。'
 const facts=[['单步长度',fmt(r.stepLength*100,1)+' cm'],['同脚跨步',fmt(r.strideLength*100,1)+' cm'],['步频',fmt(r.cadence)+' 步/秒'],['全程落脚',r.stepCount+' 次'],['腾空时间占比',fmt(100*r.flightFraction,1)+'%'],['单脚压力峰值',fmt(r.peakFootN/1000)+' kN']]
 for(const [k,v]of facts){
    const box=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd')
    a.textContent=k;b.textContent=v;box.append(a,b);$('stats').append(box)
 }
 $('notice').textContent='实测第 '+r.fromSeconds+' 至 '+r.duration+' 秒。'+(r.flight?'双脚有腾空阶段，':'')+'全程未跌倒。'+r.clippedSteps.toLocaleString('zh-CN')+' 个采样达到力矩上限，累计足底滑移 '+fmt(r.totalSlipM)+' 米。'
 $('training').textContent=t.device+' 负责启发式搜索，共 '+t.epochs+' 轮、'+t.trials.toLocaleString()+' 组候选。CPU 使用 MuJoCo 逐步复算。'
 $('signals').textContent='单步长度按左右脚连续落地的前进距离计算，同脚跨步按同一只脚两次落地计算。每步最长连续腾空时长的中位数为 '+fmt(r.medianFlightMs,1)+' 毫秒。播放倍速只改变回放。'
 const high=r.trace.map(a=>a[2]),min=Math.min(...high),max=Math.max(...high)
 lines={
    speed:{data:[r.velocity],lo:Math.min(0,Math.floor(Math.min(...r.velocity)*2)/2),hi:Math.ceil(Math.max(...r.velocity)*2)/2,name:['前进速度'],unit:'m/s',dp:2},
    distance:{data:[r.trace.map(a=>a[0])],lo:0,hi:Math.ceil(r.distance/4)*4,name:['质心前移'],unit:'m',dp:2},
    force:{data:[0,1].map(j=>r.loads.map(a=>a[j])),lo:0,hi:Math.ceil(r.peakFootN/400)*400,name:['左脚','右脚'],unit:'N',dp:0},
    high:{data:[high],lo:Math.floor(min*20)/20,hi:Math.ceil(max*20)/20,name:['质心高度'],unit:'m',dp:3}
 }
 slider.max=r.duration;canvas.setAttribute('aria-valuemax',r.duration)
 const moments=[['起步',0],['加速',r.lands[1].time],['稳态',r.fromSeconds],['中段',10],['后段',16],['结束',r.duration-.04]]
 for(const [title,time] of moments){
    const b=document.createElement('button');b.dataset.t=time;b.textContent=title
    const label=document.createElement('span');label.textContent=fmt(time,2)+' s';b.append(label);b.onclick=()=>seek(time);$('moments').append(b)
 }
 const tabs=document.querySelectorAll('[data-line]')
 for(const b of tabs)b.onclick=()=>{
    series=b.dataset.line;for(const k of tabs)k.setAttribute('aria-pressed',String(k===b))
    graph()
 }
 const point=e=>{const rect=canvas.getBoundingClientRect();seek((e.clientX-rect.left-49)/(rect.width-61)*r.duration)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)}
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(current+(e.key==='ArrowLeft'?-1:1)/r.fps)}}
 slider.oninput=()=>seek(Number(slider.value))
 rate.onchange=()=>film.defaultPlaybackRate=film.playbackRate=Number(rate.value)
 $('play').onclick=film.onclick=()=>{seekID++;if(film.paused)play();else film.pause()}
 $('prev').onclick=()=>seek(current-1/r.fps)
 $('next').onclick=()=>seek(current+1/r.fps)
 $('fs').onclick=()=>{if(film.requestFullscreen)film.requestFullscreen().catch(()=>{});else film.webkitEnterFullscreen?.()}
 film.onpause=()=>{cancelAnimationFrame(loop);$('play').textContent='播放';paint(film.currentTime)}
 film.onseeked=()=>paint(film.currentTime)
 film.onplaying=()=>{cancelAnimationFrame(loop);$('play').textContent='暂停';tick()}
 film.onerror=()=>warn('仿真回放暂不可用。')
 film.poster=remote+'race.jpg?v='+r.movie.posterHash.slice(0,12)
 const lite=matchMedia('(max-width:860px)').matches
 film.src=remote+(lite?'lite-':'')+'race.mp4?v='+r.movie.sha.slice(0,12)
 film.muted=true;rate.onchange()
 new ResizeObserver(graph).observe(canvas)
 paint(0)
 if(!pause)play()
}
main().catch(err=>{console.error(err);warn('本轮数据尚未载入。')})
