'use strict'
const el=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q))
const v=el('film'),bar=el('scrub'),rate=el('rate'),canvas=el('plot'),ctx=canvas.getContext('2d')
const remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/heuristic/':''
const fmt=(a,n=2)=>Number(a).toFixed(n),int=n=>Math.round(n).toLocaleString('en-US')
const config={
 reserve:{caption:'撤力预演',lead:'撤力后恢复支撑'},
 fast:{caption:'快步抗扰',lead:'快步走近与首球'},
 shot:{caption:'取球提速',lead:'从起步到首球'},
 eco:{caption:'省力取球',lead:'省力步态对照'},
 court:{caption:'侧推后投篮',lead:'走近时受侧推'},
 steady:{name:'直行对照',caption:'0.4 m/s',lead:'九参数 · 直行',sub:'同一初始姿态，目标速度 0.4 m/s。右侧仅调整了九个控制参数。'},
 slow:{name:'减冲对照',caption:'低冲击版',lead:'九参数 · 减小触地冲击',sub:'优先降低触地时单脚法向力峰值，目标速度 0.4 m/s。'},
 tempo:{caption:'0.5 m/s',lead:'九参数 · 速度提升',sub:'两侧目标均为 0.5 m/s，观察 20 秒直行。新参数针对脚底接触时刻做了细调。'},
 shove:{name:'连续侧推',caption:'周期侧推',lead:'九参数 · 强扰动',sub:'目标速度 0.4 m/s。每 3 秒向骨盆侧推 0.1 秒，方向左右交替。每次推力 260 N。'},
 pace:{name:'提速挑战',caption:'1.0 m/s',lead:'九参数 · 提速',sub:'两边速度指令同为 1.0 m/s。右侧使用另一套针对速度搜索的参数。'},
}
const params=new URLSearchParams(location.search)
const controllers={steady:'抗扰版',slow:'低冲击版',shove:'抗扰版',pace:'提速版',tempo:'平地加速版'}
let data,mode,meta,records,labels,src,blob='',pending=null,sequence=0,seekID=0,drawID=0,kind='side',pausedAtDrag=false,scale=1,cursor=0,ready=false
let sampleMode='',sampleIndex=-1
function set(id,txt){let e=el(id);if(e.textContent!==txt)e.textContent=txt}
function button(txt,run){
 const b=document.createElement('button');b.type='button';b.textContent=txt;b.addEventListener('click',run);return b
}
function tabs(id,choices,key,onselect){
 el(id).replaceChildren(...Object.entries(choices).map(([value,caption])=>{
   const b=button(caption,()=>onselect(value))
   b.dataset.key=value;b.setAttribute('aria-pressed',String(key===value));return b
 }))
}
function highlight(id,key){for(const b of el(id).children)b.setAttribute('aria-pressed',String(key===b.dataset.key))}
function stats(pairs){
 const table=el('metrics')
 table.replaceChildren()
 for(const [i,row] of pairs.entries()){
   const line=document.createElement('div')
   if(i===0)line.className='hd'
   for(const [j,item] of row.entries()){
     const cell=document.createElement(j===2?'b':'span')
     cell.textContent=item
     if(i===0&&j>0)cell.className=j===1?'oldval':'newval'
     line.append(cell)
   }
   table.append(line)
 }
}
function bench(){
 const [a,b]=records
 const signed=Math.round((1-b.peakFootN/a.peakFootN)*1000)/10
 const clean=b.passesContactChecks
 set('name',config[mode].lead)
 const badge=el('status')
 badge.hidden=false;badge.classList.toggle('fail',!clean)
 set('status',clean?'20 秒通过':'未通过检查')
 set('highlight',fmt(b.displacedX,3));set('unit','米 · 调参后前移')
 set('intro',config[mode].sub)
 stats([
    ['测量项',...labels],
    ['质心前移',...records.map(x=>fmt(x.displacedX,3)+' m')],
    ['最大横偏',...records.map(x=>fmt(100*x.maxCrossTrackCOM,1)+' cm')],
    ['单脚峰值',...records.map(x=>int(x.peakFootN)+' N')],
    ['无载采样',...records.map(x=>int(x.unloadedTicks)+' 次')],
    ['触限采样',...records.map(x=>int(x.clippedSteps)+' 次')],
    ['几何干涉¹',...records.map(x=>int(x.shell)+' 帧')]
 ])
 const note=mode==='pace'?'左侧跌倒后停在最后一帧。右侧走完了 20 秒，仍有触限和双脚无载。':
   mode==='tempo'?'相同参数延长到 60 秒，首次失载出现在 '+fmt(data.durationTest.continuousFromStart,4)+' 秒。共失载 '+data.durationTest.unloadedTicks+' 次，60 秒检查未通过。':
   mode==='shove'?'两版都走满 20 秒，均检出触限、关节越界和几何干涉。':
   '单脚峰值降低 '+fmt(signed,1)+'%，但脚底最高仅离地 '+fmt(1000*b.maxVerticalClearance,1)+' 毫米。'
 set('note',note+' ¹ 表中为外壳复查，完整检查还包括骨架。')
 el('gainRows').replaceChildren()
 const meanings=['质心速度反馈','姿态回正','摆动脚落点','接触速度阻尼','抬脚高度','关节权重','支撑力惩罚','横向步宽','接触权重']
 for(let i=0;i<9;i++){
   const tr=document.createElement('tr')
   for(const x of [data.bench.gains[i]+'　'+meanings[i],...records.map(r=>Number(r.params[i].toPrecision(6)).toString())]){
      const td=document.createElement('td');td.textContent=x;tr.append(td)
   }
   el('gainRows').append(tr)
 }
 el('constants').hidden=false
}
function courtStats(){
 const [a,b]=records,fast=!!data.series[mode],eco=mode==='eco',react=mode==='fast'
 set('name',config[mode].lead)
 const badge=el('status')
 badge.hidden=false;badge.classList.toggle('fail',!b.passed)
 set('status',fast?'无外力':'同一侧推')
 el('constants').hidden=true
 if(mode==='reserve'){
   set('status','第 15 组复测')
   set('highlight',fmt(b.scoreSeconds,3));set('unit','秒 · 首球入筐')
   set('intro','两边都投中了。撤去 '+fmt(meta.force,1)+' 牛的推力后，右侧预演接下来 300 毫秒，发现失稳风险后换用备选参数。')
   stats([
     ['测量项',...labels],
     ['走近用时',...records.map(x=>fmt(x.walkSeconds,3)+' s')],
     ['双脚无载',...records.map(x=>fmt(x.airSteps*.5,1)+' ms')],
     ['触限采样',...records.map(x=>x.capSteps+' 次')],
     ['最大力矩占比',...records.map(x=>fmt(x.peakTorque*100,3)+'%')],
     ['单脚峰值',...records.map(x=>int(x.footPeak)+' N')],
     ['停位误差',...records.map(x=>fmt(x.stopMM,2)+' mm')]
   ])
   set('note','本组参与了预演调试。失载只持续了两个采样点，视频难以分辨，详见下方 2,000 Hz 支撑力曲线。')
   return
 }
 set('highlight',react?fmt(b.scoreSeconds,3):fast?fmt(a.scoreSeconds-b.scoreSeconds,3):fmt(b.stopMM,2))
 set('unit',react?'秒 · 首球入筐':fast?'秒 · 首球提前':'毫米 · 停位误差')
 set('intro',react?'两侧同时受推 '+fmt(meta.force,1)+' 牛，持续 0.10 秒。右侧在外力改变后重新计算支撑，走稳后从球台取球、转身投中。':eco?'走近时正机械功降低 '+fmt((1-b.positiveJ/a.positiveJ)*100,1)+'%，但停位距 14 毫米上限仅剩 '+fmt(14-b.stopMM,2)+' 毫米。':fast?'同一段 5.45 米直道，调整步长和节拍。两版都从静止起步，转身取球后投中。':
    '第 3 秒向骨盆侧推 52 牛，持续 0.10 秒。两边均进球，原步态在走近时失载并触及力矩上限。')
 const common=[
    ['测量项',...labels],
    ['走近用时',...records.map(x=>fmt(x.walkSeconds,3)+' s')],
    ['停位误差',...records.map(x=>fmt(x.stopMM,2)+' mm')],
    ['走近单脚峰值',...records.map(x=>int(x.footPeak)+' N')],
 ]
 if(fast)common.push(['正机械功',...records.map(x=>int(x.positiveJ)+' J')],['双手接触球',...records.map(x=>fmt(x.times.both,3)+' s')])
 else common.push(['无载采样',...records.map(x=>x.airSteps+' 次')],['最大力矩占比',...records.map(x=>fmt(x.peakTorque*100,2)+'%')])
 common.push(['首球入筐',...records.map(x=>fmt(x.scoreSeconds,4)+' s')])
 stats(common)
 set('note',react?'视频选自快步复测第 4 组。左侧也进球了，但走近时失载并触及力矩上限。下方可查看全部试次。':fast?(eco?'正机械功只统计关节做功，未测电池能耗。':'走近段正机械功增加 '+fmt(100*(b.positiveJ/a.positiveJ-1),1)+'%。')+'两版在 180 秒内均为 26 投 26 中、77 分。右侧完成首球后停帧。':
    '演示用固定侧推。画面下方显示骨盆偏离原计划的水平距离。下方另有 50 组随机侧推的完整结果。')
}
function series(){
 const chain=data.series[mode]
 set('seriesTop',chain.total+' 秒　·　'+chain.rows.length+' 投 '+chain.rows.length+' 中　·　'+chain.score+' 分')
 set('seriesExpl','两版使用同一组供球位置。第 '+chain.firstSync+' 球结束时，两版首次回到同一节奏。整场正机械功从 '+int(chain.originalJ)+' J 变为 '+int(chain.updatedJ)+' J。点击序号可对照入筐时间。')
 set('seriesBound','按当前动作库中最快的回转、取球和投篮组合，第 27 球至少要到 '+fmt(chain.earliest27,3)+' 秒才能完成。这一估算仅适用于现有动作库。')
 const which=j=>{
    const ball=chain.rows[j]
    for(const [i,b]of Array.from(el('shots').children).entries())b.setAttribute('aria-pressed',String(i===j))
    const gap=ball.leadMS
    const desc=gap===0?'同时入筐':labels[1]+(gap>0?'提前 ':'晚了 ')+fmt(Math.abs(gap),1)+' 毫秒'
    set('shotDetail','第 '+ball.ball+' 球，原步态 '+fmt(ball.old,4)+' 秒，'+labels[1]+' '+fmt(ball.new,4)+' 秒。'+desc+'。')
 }
 el('shots').replaceChildren(...chain.rows.map((row,i)=>{
    const b=button(row.ball,()=>which(i));b.setAttribute('aria-label','查看第 '+row.ball+' 球');return b
 }))
 which(0)
}
const plots={side:{caption:'横向偏移',index:1,factor:100,unit:'cm',digits:1},
  force:{caption:'单脚受力',index:3,factor:1,unit:'N',digits:0},
  dist:{caption:'前进距离',index:0,factor:1,unit:'m',digits:2},
  high:{caption:'质心高度',index:2,factor:100,unit:'cm',digits:1}}
const colors=['#cf5a21','#007568']
const pathTime=(x,k)=>Math.min(x.duration,k/meta.fps)
function pick(r,t){
 const i=Math.max(0,Math.min(r.trace.length-1,Math.floor(t*meta.fps+.00001)))
 return r.trace[i]
}
function domains(){
 const k=plots[kind],low=kind==='high'
 let hi=0,lo=low?Infinity:0
 for(const r of records)for(const p of r.trace){
    const x=p[k.index]*k.factor
    lo=Math.min(x,lo);hi=Math.max(x,hi)
 }
 let a=(hi-lo)/4
 if(a<.00001)a=.1
 const u=10**Math.floor(Math.log10(a)),nice=[1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*u>=a)||10,step=nice*u
 lo=low?Math.floor(lo/step)*step:Math.floor((lo+1e-9)/step)*step
 hi=lo+Math.ceil((hi-lo)/step)*step
 if(hi===lo)hi+=step
 return {lo,hi,step}
}
function graph(){
 if(!meta)return
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(W<82||H<70)return
 const r=Math.min(2,window.devicePixelRatio||1)
 if(canvas.width!==Math.round(W*r)||canvas.height!==Math.round(H*r)){
    canvas.width=Math.round(W*r);canvas.height=Math.round(H*r)
 }
 const l=W<430?54:66,b=H-25,top=12,right=W-8,dt=meta.seconds
 const line=plots[kind],{lo,hi,step}=scale
 const X=t=>l+(right-l)*t/dt,Y=v=>b-(v-lo)/(hi-lo)*(b-top)
 ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,W,H)
 ctx.font='12px system-ui';ctx.lineWidth=1
 for(const t of meta.shoves||[]){
    ctx.fillStyle='#e1eeff';ctx.fillRect(X(t),top,Math.max(3,X(meta.shoveSpan||.1)-l),b-top)
 }
 ctx.fillStyle='#526679';ctx.textAlign='right'
 for(let i=0;i<=Math.round((hi-lo)/step);i++){
    const value=lo+step*i,y=Y(value)
    ctx.strokeStyle=Math.abs(value)<1e-6?'#a1b7c3':'#e1e8ec';ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(right,y);ctx.stroke()
    ctx.fillText(Number(value.toFixed(2))+' '+line.unit,l-7,y+4)
 }
 const ticks=W<460?4:8
 for(let k=0;k<=ticks;k++){
    const t=dt*k/ticks
    ctx.textAlign=k===ticks?'right':k===0?'left':'center';ctx.fillText(Number(t.toFixed(2))+' s',X(t),b+20)
 }
 ctx.lineJoin='round'
 ctx.save();ctx.beginPath();ctx.rect(l-3,top-5,right-l+6,b-top+10);ctx.clip()
 for(let i=0;i<records.length;i++){
    const rec=records[i]
    ctx.strokeStyle=colors[i];ctx.lineWidth=kind==='force'?1.15:2.1
    ctx.beginPath()
    rec.trace.forEach((point,j)=>ctx.lineTo(X(pathTime(rec,j)),Y(point[line.index]*line.factor)))
    ctx.stroke()
 }
 ctx.strokeStyle='#192f42';ctx.lineWidth=1.35
 ctx.beginPath();ctx.moveTo(X(cursor),top);ctx.lineTo(X(cursor),b);ctx.stroke()
 for(const [i,rec]of records.entries()){
    const out=cursor>rec.duration+.00001
    const val=pick(rec,cursor)[line.index]*line.factor
    const legend=el('legend').children[i],text=labels[i]+'　'+(out?'已停止':(kind==='force'?int(val):fmt(val,line.digits))+' '+line.unit)
    if(legend.textContent!==text)legend.textContent=text
    if(!out){
       ctx.beginPath();ctx.fillStyle=colors[i];ctx.arc(X(cursor),Y(val),3.9,0,2*Math.PI);ctx.fill()
    }
 }
 ctx.restore()
 canvas.setAttribute('aria-valuenow',fmt(cursor,3))
}
function showLine(key){
 kind=key
 highlight('lines',key);scale=domains()
 const extra=meta.shoves?.length?' 蓝色区间表示外力作用时间。':''
 const note=key==='force'?'每 20 毫秒取左右单脚中较大的法向力峰值，完整统计每 0.5 毫秒一步。':key==='side'?
   '曲线按质心相对开场位置的横向位移绘制。正负值表示偏移方向。':key==='high'?'纵轴从当前动作的最低高度附近起算。':'曲线表示质心沿行进方向的净位移。'
 set('axisNote',note+extra+' 拖动曲线可定位回放。')
 graph()
}
function paint(t){
 if(!meta)return
 cursor=Math.min(Math.max(0,t),meta.seconds)
 bar.value=cursor;set('time',fmt(cursor,2)+' / '+fmt(meta.seconds,2)+' s')
 const fell=mode==='pace'&&cursor>records[0].duration+.001
 const finished=!!data.series[mode]&&cursor>=records[1].duration
 const freeze=el('frozen')
 freeze.hidden=!fell&&!finished
 freeze.classList.toggle('right',finished)
 if(fell||finished){
   set('fellTitle',fell?'原版已停止':'首球完成')
   set('fellInfo',fell?fmt(records[0].duration,3)+' s 触发跌倒判据':fmt(records[1].scoreSeconds,3)+' s 入筐')
 }
 const push=(meta.shoves||[]).find(t=>t<=cursor&&t+(meta.shoveSpan||.1)>cursor)
 el('push').hidden=push===undefined
 for(const [i,num]of ['lDist','rDist'].entries()){
    const r=records[i]
    let text=fmt(pick(r,cursor)[0],2)+' m'
    if(meta.court){
       if(cursor<r.walkSeconds){
          if(r.planDeviationMM)text='偏移 '+fmt(r.planDeviationMM[Math.min(r.planDeviationMM.length-1,Math.floor(cursor*meta.fps))],1)+' mm'
       }else{
          const ev=r.times
          text=cursor>=ev.score?'入筐':cursor>=ev.land?'落地':cursor>=ev.release?'出手':cursor>=ev.lifted?'持球转身':cursor>=ev.both?'双手取球':'对准球台'
       }
    }
    set(num,text)
 }
 for(const b of el('moments').children)b.setAttribute('aria-pressed',String(Math.abs(cursor-Number(b.dataset.t))<.066))
 graph()
}
function tick(){paint(v.currentTime);if(!v.ended&&!v.paused)drawID=requestAnimationFrame(tick)}
function message(msg=''){set('failure',msg);el('failure').hidden=!msg}
function play(){
 if(!ready)return
 if(v.ended||v.currentTime>=meta.seconds-.005){jump(0,true);return}
 v.playbackRate=v.defaultPlaybackRate=Number(rate.value)
 v.play().catch(e=>{if(e.name!=='AbortError'&&!v.error)el('play').setAttribute('aria-label','播放')})
}
function toggle(){if(v.paused)play();else v.pause()}
async function jump(t,keep=false){
 if(!meta)return
 const own=sequence,id=++seekID,at=Math.max(0,Math.min(t,meta.seconds-.001))
 v.pause();paint(at)
 if(!blob&&at>.001&&(!v.seekable.length||v.seekable.end(v.seekable.length-1)<at)){
    if(!pending){
       const ctrl=new AbortController()
       pending={ctrl,task:fetch(src,{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error('video');return r.blob()}).then(buf=>{
          if(own!==sequence)return
          blob=URL.createObjectURL(buf);v.src=blob;v.load()
       })}
    }
    try{await pending.task}catch{if(own===sequence){pending=null;message('视频载入失败，请重新选择动作。')}return}
 }
 if(own!==sequence||id!==seekID)return
 const step=()=>{
   if(own!==sequence||id!==seekID)return
   message();v.currentTime=at
   paint(at)
   if(keep)play()
 }
 if(v.readyState>=1)step()
 else v.addEventListener('loadedmetadata',step,{once:true})
}
function select(id,autoplay=true,resume=null){
 const example=data.bench.clips[id]
 if(!example)return
 v.pause();sequence++;seekID++
 if(pending)pending.ctrl.abort()
 if(blob)URL.revokeObjectURL(blob)
 blob='';pending=null;message()
 const start=sequence
 mode=id;meta=example
 records=example.controllers.map(k=>data.bench.models[k]);labels=['原参数',controllers[id]]
 if(meta.court)labels=meta.labels
 if(id==='shove')meta.shoves=[3,6,9,12,15,18]
 highlight('modes',id)
 const url=new URL(location.href);url.searchParams.set('mode',id);history.replaceState(null,'',url)
 el('media').classList.add('dual')
 set('lName',labels[0]);set('rName',labels[1])
 el('legend').replaceChildren(...labels.map((label,i)=>{const node=document.createElement('span');node.style.setProperty('--dot',colors[i]);return node}))
 el('series').hidden=!data.series?.[id]
 if(!el('series').hidden)series()
 el('micro').hidden=!(data.pressure&&['fast','court','reserve'].includes(id))
 el('latest').hidden=id!=='reserve'
 if(!el('micro').hidden)micro(id==='court'?'regular':id)
 if(meta.court)courtStats();else bench()
 let cues=meta.moments||[['起步',.6],['落脚',2.76],['中段',8.12],['末段',16.85],['结束',19.92]]
 if(id==='pace')cues=[['提速',1.3],['失衡',3.68],['跌倒判据',5.65],['继续直行',11.86],['结束',19.92]]
 if(id==='shove')cues=meta.shoves.map((t,i)=>['第 '+(i+1)+' 次侧推',t+.04])
 el('moments').replaceChildren(...cues.map(([label,t])=>{
    const b=button(label,()=>jump(t));b.dataset.t=t;const val=document.createElement('span');val.textContent=fmt(t)+' s';val.className='stamp';b.append(val);return b
 }))
 bar.max=meta.seconds;bar.value=0;canvas.setAttribute('aria-valuemax',meta.seconds)
 ready=false
 const lite=el('quality').value==='lite'&&meta.lite
 const asset=lite||meta
 src=(lite?'':remote)+asset.stem+'.mp4?v='+asset.sha.slice(0,12)
 v.poster=meta.stem+'.jpg'
 v.src=src;v.muted=true;v.defaultPlaybackRate=v.playbackRate=Number(rate.value)
 v.addEventListener('loadedmetadata',()=>{
    if(start!==sequence)return
    ready=true
    if(resume!==null)jump(resume,autoplay)
    else if(autoplay)play()
 },{once:true})
 v.load()
 cursor=0;showLine(kind);paint(0)
 if(resume===null&&data.panels&&Object.keys(data.panels).length){
    const key=id==='reserve'?'rescue':id==='fast'&&data.panels.fastFresh?'fastFresh':(id==='shot'||id==='eco')?'transfer':meta.court?data.preferredPanel||'light':'literal'
    sample(data.panels[key]?key:'literal')
 }
}
function flags(){
 const playing=!v.paused&&!v.ended
 el('playSvg').toggleAttribute('hidden',playing);el('pauseSvg').toggleAttribute('hidden',!playing)
 el('play').setAttribute('aria-label',playing?'暂停':'播放')
}
function sample(id){
 const current=data.panels[id]
 const strengths=el('strengths')
 strengths.hidden=!current.forces
 strengths.replaceChildren()
 if(current.forces){
    const t=document.createElement('table')
    const line=(cells,heading=false)=>{
       const row=t.insertRow()
       for(const name of cells){
          const cell=document.createElement(heading?'th':'td')
          cell.textContent=name
          row.append(cell)
       }
    }
    line(['施力水平',...current.names],true)
    for(const x of current.forces)line([x.newtons+' N',...x.passed.map(v=>v+' / '+x.count)])
    line(['通过组单脚峰值',...current.totals.map(v=>int(v.maxPeakPassed)+' N')])
    line(['全部单脚峰值',...current.worstN.map(v=>int(v)+' N')])
    strengths.append(t)
 }
 sampleMode=id
 el('sample').hidden=false
 if(!el('samplePicker').options.length){
   for(const [k,p]of Object.entries(data.panels))el('samplePicker').add(new Option(p.label,k))
   el('samplePicker').onchange=e=>sample(e.target.value)
 }
 el('samplePicker').value=id
 highlight('sampleModes',id)
 highlight('resultsNav',id)
 set('sampleTitle',current.title)
 set('conditions',current.before)
 set('trialNote',current.note)
 const best=current.totals.at(-1)
 set('capacity',current.court&&best?.maxPeakPassed!=null?'通过的走近段里，'+current.names.at(-1)+'单脚最高受力 '+int(best.maxPeakPassed)+' N，最高关节力矩占限值 '+fmt(best.maxRatioPassed*100,4)+'%。':'')
 el('summaries').replaceChildren(...current.totals.map((group,i)=>{
    const n=document.createElement('section'),h=document.createElement('span'),v=document.createElement('strong'),note=document.createElement('p')
    h.textContent=current.names[i]
    v.textContent=group.passed+' / '+group.n
    const caption=document.createElement('small')
    caption.textContent=group.made!=null?'全程通过':'通过'
    v.append(caption)
    note.textContent=group.made!=null?'入筐 '+group.made+' / '+group.n:group.note||('单脚峰值中位数 '+int(group.peak)+' N')
    n.append(h,v,note)
    return n
 }))
 function trial(i){
    sampleIndex=i
    const a=current.rows[i],last=a.scores.at(-1)
    for(const [j,b]of Array.from(el('matrix').children).entries())b.setAttribute('aria-pressed',String(i===j))
    if(current.court){
       set('trial',a.details)
       return
    }
    const summary=a.scores.map((r,j)=>current.names[j]+' '+(r.passed?'通过':'未通过')+'、前移 '+fmt(r.displacedX,2)+' m').join('。')
    set('trial','第 '+a.id+' 组，首次侧推 '+(a.pulse>0?'+':'')+fmt(a.pulse,4)+' m/s。'+summary+'。'+(last.unloadedTicks?'抗扰版双脚同时无载 '+int(last.unloadedTicks)+' 步，最长 '+fmt(last.longestUnloadedMS,1)+' 毫秒。':''))
 }
 el('matrix').replaceChildren(...current.rows.map((a,j)=>{
    const ok=a.scores.at(-1).passed,b=button(a.id,()=>trial(j))
    b.classList.toggle('bad',!ok)
    b.setAttribute('aria-label','第 '+a.id+' 组，'+current.names.at(-1)+(ok?'通过':'未通过'))
    return b
 }))
 const first=current.rows.findIndex(row=>!row.scores.at(-1).passed)
 trial(id==='rescue'?14:id==='repair'?33:id==='impact'?3:first<0?0:first)
}
async function start(){
 const resp=await fetch('player.json',{cache:'no-cache'})
 if(!resp.ok)throw Error('read')
 data=await resp.json()
 set('stamp','更新于 '+new Date(data.timestamp).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'（北京时间）')
 const menu=Object.fromEntries(Object.keys(config).filter(k=>data.bench.clips[k]).map(k=>[k,config[k].caption]))
 tabs('sampleModes',Object.fromEntries(Object.entries(data.panels).map(([k,p])=>[k,p.label])),'',sample)
 overview()
 tabs('modes',menu,'',select)
 tabs('lines',Object.fromEntries(Object.entries(plots).map(([k,o])=>[k,o.caption])),kind,showLine)
 el('reference').href=data.bench.source.repository+'/tree/'+data.bench.source.commit
 const liteDefault=matchMedia('(max-width:760px)').matches||navigator.connection?.saveData||remote
 el('quality').value=liteDefault?'lite':'hd'
 el('quality').onchange=()=>select(mode,!v.paused,v.currentTime)
 el('play').onclick=v.onclick=toggle
 el('back').onclick=()=>jump(v.currentTime-1/meta.fps)
 el('forward').onclick=()=>jump(v.currentTime+1/meta.fps)
 v.onplay=flags;v.onpause=()=>{cancelAnimationFrame(drawID);flags();paint(v.currentTime)}
 v.onplaying=()=>{cancelAnimationFrame(drawID);tick()};v.onseeked=()=>paint(v.currentTime)
 v.onended=()=>{flags();paint(meta.seconds)}
 v.onerror=()=>message('回放暂时无法载入，测量与对照数据仍可查看。')
 rate.onchange=()=>{v.playbackRate=v.defaultPlaybackRate=Number(rate.value)}
 bar.onpointerdown=()=>{pausedAtDrag=!v.paused}
 bar.oninput=()=>jump(Number(bar.value),pausedAtDrag)
 bar.onchange=()=>{pausedAtDrag=false}
 el('full').onclick=()=>{
   if(document.fullscreenElement)document.exitFullscreen()
   else if(el('box').requestFullscreen)el('box').requestFullscreen().catch(()=>{})
   else v.webkitEnterFullscreen?.()
 }
 const seekAt=e=>{
    const box=canvas.getBoundingClientRect(),left=box.width<430?54:66
    jump(meta.seconds*(e.clientX-box.left-left)/(box.width-left-8))
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);seekAt(e)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))seekAt(e)}
 canvas.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();jump(cursor+(e.key==='ArrowLeft'?-1:1)/meta.fps)}
 }
 new ResizeObserver(graph).observe(canvas)
 const mobile=matchMedia('(max-width:1060px)')
 function placeTimeline(){
    const container=mobile.matches?el('box'):el('box').parentNode
    container.after(el('moments'))
 }
 mobile.addEventListener('change',placeTimeline)
 placeTimeline()
 select(Object.hasOwn(menu,params.get('mode'))?params.get('mode'):Object.keys(menu)[0],!params.has('pause'))
 const batch=params.get('batch')
 if(Object.hasOwn(data.panels,batch))sample(batch)
}
start().catch(e=>{console.error(e);message('实验数据暂时无法读取，请刷新页面。')})

function overview(){
 const links=el('resultsNav'),defs=[
   ['confirm','快步 · 独立确认','两版均全程通过'],
   ['rescue','快步 · 失败复测','预演后修复 1 组'],
   ['impact','强推 · 新场景','原方案 2 组通过'],
   ['impactPrior','强推 · 原场景','原方案 7 组通过']
 ]
 links.replaceChildren()
 for(const [key,title,caption] of defs){
   const group=data.panels[key]?.totals.at(-1)
   if(!group)continue
   const b=button('',()=>{
     sample(key)
     el('sample').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
     el('sampleTitle').tabIndex=-1;el('sampleTitle').focus({preventScroll:true})
   })
   b.dataset.key=key
   const h=document.createElement('span'),num=document.createElement('b'),small=document.createElement('small')
   h.textContent=title;num.textContent=group.passed+' / '+group.n;small.textContent=caption
   b.append(h,num,small);links.append(b)
 }
 links.hidden=links.children.length<2
}
function micro(id){
 const trace=data.pressure[id],rows=trace.readings
 const axis=el('zoomChart'),range=el('zoomStep')
 const reserve=id==='reserve',zero=rows.findIndex(r=>r[0]===0)
 tabs('micros',{'reserve':'撤力预演','fast':'快步复测','regular':'常规步态'},id,micro)
 const titles=reserve?['只调参数','加预演']:['原支撑预判','卸力后重算']
 titles.forEach((t,i)=>{el('microKey').children[i].textContent=t})
 const stamps=el('zoomTicks').children
 stamps[0].textContent=rows[0][0]+' ms'
 stamps[1].style.left=100*zero/(rows.length-1)+'%'
 stamps[2].textContent='+'+rows.at(-1)[0]+' ms'
 set('microIntro',trace.name+'。撤力 '+trace.firstDeltaMS+' 毫秒后，两个版本的关节指令首次出现差异。'+(reserve?'只调参数的一侧在撤力后 '+trace.allGapsMS.join(' 和 ')+' 毫秒各失载一次。加预演的一侧始终有支撑。':'第 '+trace.lossMS+' 毫秒，原版支撑力降到零，重算后仍有 '+fmt(trace.atLossN,1)+' 牛。'))
 el('gapTimes').replaceChildren(...(trace.allGapsMS||[]).map(t=>button('撤力后 '+t+' ms',()=>{
   range.value=rows.findIndex(a=>a[0]===t);range.dispatchEvent(new Event('input'))
 })))
 el('gapTimes').hidden=!reserve
 axis.replaceChildren()
 const max=Math.ceil(Math.max(...rows.map(a=>Math.max(a[2],a[3])))/100)*100
 const X=i=>760*i/(rows.length-1),Y=y=>154-143*y/max
 const svg=(name,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',name)
    for(const [k,x]of Object.entries(attrs))node.setAttribute(k,x)
    axis.append(node);return node
 }
 svg('rect',{x:0,y:0,width:X(zero),height:155,fill:'#e1eeff'})
 for(let y=0;y<=max;y+=max/4)svg('path',{d:'M0 '+Y(y)+'H760',fill:'none',stroke:'#d6e1e7','vector-effect':'non-scaling-stroke'})
 const line=(x,color,width=1)=>svg('path',{d:'M'+X(x)+' 0V155',fill:'none',stroke:color,'stroke-width':width,'vector-effect':'non-scaling-stroke'})
 line(zero,'#557099')
 for(const [i,color] of colors.entries()){
    const pts=rows.map((row,n)=>X(n)+','+Y(row[2+i])).join(' ')
    svg('polyline',{points:pts,'stroke-width':2,fill:'none',stroke:color,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'})
 }
 const bar=line(0,'#122a3f',1.5)
 const marks=colors.map(c=>svg('circle',{cx:0,cy:0,r:4.7,fill:c,stroke:'#fff','stroke-width':1,'vector-effect':'non-scaling-stroke'}))
 set('zoomUnit',max+' N')
 range.max=rows.length-1;range.value=rows.findIndex(a=>a[0]===trace.lossMS)
 const render=()=>{
   const i=Number(range.value),r=rows[i]
   bar.setAttribute('d','M'+X(i)+' 0V155')
   marks.forEach((m,k)=>{m.setAttribute('cx',X(i));m.setAttribute('cy',Y(r[k+2]))})
   const text=[(r[0]>0?'+':'')+fmt(r[0],1)+' ms',(reserve?'只调参数 ':'原版 ')+fmt(r[2],1)+' N',(reserve?'预演 ':'重算 ')+fmt(r[3],1)+' N','最大力矩差 '+fmt(r[4],2)+' N·m']
   range.setAttribute('aria-valuetext',text.join('，'))
   el('zoomValues').replaceChildren(...text.map(t=>{const s=document.createElement('span');s.textContent=t;return s}))
 }
 const pointer=e=>{
    const rect=axis.getBoundingClientRect()
    range.value=Math.round((e.clientX-rect.left)/rect.width*(rows.length-1));render()
 }
 range.oninput=render
 axis.onpointerdown=e=>{axis.setPointerCapture(e.pointerId);pointer(e)}
 axis.onpointermove=e=>{if(axis.hasPointerCapture(e.pointerId))pointer(e)}
 render()
}
