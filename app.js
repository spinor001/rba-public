'use strict'
const $ = s => document.querySelector(s)
const video = $('video'), img = $('.screen img'), seek = $('input')
const tabs = Array.from(document.querySelectorAll('nav button'))
const keys = ['catch','shot','dribble','three','layup','show']
const basic = keys.slice(0,3)
const titles = tabs.map(t => t.textContent.trim())
const limits = [180,180,300,180,null,180]
const rules = [
 '人机协同传接球限时 3 分钟。传球点距离 2.5 米，依次为正面、左侧 45°、右侧 45° 和正面击地。接稳至少 1 秒后放球。每次成功得 1 分，连续成功从第二球起每球多得 1 分。',
 '定点罚球投篮限时 3 分钟。机器人从出发区自主到取球区拿球，在投篮区投篮，随后继续取球。每球命中得 2 分，连续命中从第二球起每球多得 1 分。',
 '原地运球耐力赛限时 5 分钟。拍球区 2 × 2 米，球从手下落、触地、回弹并再次被拍击计 1 次。丢球、出界等会导致淘汰。',
 '移动三分球投篮限时 3 分钟。机器人可自行选择左侧 45°、正面 90° 或右侧 45° 投篮区，分别从该区的球架取球，每架暂定 5 球。站在三分线外投篮，双脚不得越过标记。每球命中得 3 分，从连续命中的第二球起每球再加 1 分。',
 '运球避障上篮不设硬性时限。自主取球后带球绕过两处障碍并在篮下出手。掉球时原地等待还球，计时继续。投进时停表，未进则须触板或触圈后落地。共 3 轮，按最短修正时间排名。实际秒数乘以模式、投进和换机系数。遥控乘 1.50，命中乘 0.85，获准换机乘 1.25，其余系数为 1。发布稿同时将通道长度和障碍间距标为 4 米，具体布置待确认。',
 '花式篮球表演赛允许单机或多机，自选动作和路线。表演应持续 120 至 180 秒。技术完成度占 40 分，难度与丰富度占 25 分，编排和艺术观感各占 15 分，稳定容错占 5 分。失误、时长不符等另行扣分。此处只记录预设动作的完成情况，不代替裁判评分。'
]
const count = list => list.filter(x => x.ok).length
const pct = list => +(count(list)*100/list.length).toFixed(1)
const ver = n => 'V' + String(n).padStart(2,'0')
const time = d => d.date.slice(0,16).replace('T',' ')
const escapeHTML = text => String(text??'').replace(/[&<>"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const seconds = t => (Number.isFinite(t) ? +t.toFixed(3)+' 秒' : '—')
const angle = t => (Number.isFinite(t) ? +t.toFixed(2)+'°' : '—')
const origin = 'https://rba.spinor4d.com/'
const datasets = {full:{data:[],src:''},legacy:{data:[],src:''}}
let mode = 'full', current = 0, speed = 1, chosen = false, downloadURLs = []

function deltaText(delta,unit,lowerBetter=false){
 if(delta == null)return '<span class="meta">本模式首轮</span>'
 const signed = (delta>0?'+':'') + Number(delta.toFixed(2))
 return '<span class="delta '+((lowerBetter?delta>0:delta<0)?'alert':'')+'">'+(delta===0?'与上轮持平':'较上轮 '+signed+' '+unit)+'</span>'
}
function fullStats(i){
 const [d,last] = datasets.full.data
 const key = keys[i], a = d[key], previous=last?.[key]
 if(a.invalid){
    $('.metrics').innerHTML=`<div class="row"><h2>本局成绩</h2><span class="meta">${ver(d.version)}</span></div>
      <div class="big small alert">已撤销</div>
      <p class="note"><strong class="alert">${escapeHTML(a.reason)}</strong>${escapeHTML(a.details)}</p>`
    $('#rules').textContent=rules[i]
    $('#limits').textContent=d.limitations||''
    $('#limits').hidden=!d.limitations
    return
 }
 const dribble=key==='dribble', layup=key==='layup', showtime=key==='show'
 let title='本局得分', value=a.score, unit='分'
 let progress=a.t, maximum=limits[i], label='赛程计时', progressUnit='秒'
 let warning=a.t<limits[i]-.001
 let comparison=deltaText(previous?a.score-previous.score:null,unit)
 let stats=[]
 if(layup){
    title='最佳修正时间'
    value=a.score>0?+a.score.toFixed(3):'未完赛'
    unit=a.score>0?'秒':''
    label='有效完赛'; progress=a.n; maximum=a.total; progressUnit='轮'
    warning=a.score<=0
    comparison=a.score>0&&previous?.score>0?deltaText(a.score-previous.score,'秒',true):'<span class="meta">三轮取最短时间</span>'
    stats=[['仿真时长',seconds(a.t)],['未完成',Math.max(a.total-a.n,0)+' 轮']]
 }else if(showtime){
    title='动作完成情况';value=a.n;unit='/ '+a.total+' 项'
    warning=a.t<120||a.t>180
    label='表演时长'
    comparison='<span class="meta">裁判尚未评分</span>'
    stats=[['规定时长','120–180 秒'],['时长判定',warning?'超出范围':'符合要求'],['未完成动作',Math.max(a.total-a.n,0)+' 项']]
 }else if(dribble){
    title='有效拍球';value=a.n;unit='次'
    comparison=deltaText(previous?a.n-previous.n:null,unit)
    stats=[['触球拍击',a.total+' 次'],['平均频率',a.t?(a.n/a.t).toFixed(2)+' 次/秒':'—'],['持续时间',seconds(a.t)]]
 }else{
    stats=[[i?'投篮命中':'成功接稳',a.n+' / '+a.total+' 球'],[i?'最长连中':'最长连续',a.streak+' 球'],[i?'未命中':'未接稳',Math.max(a.total-a.n,0)+' 球']]
 }
 stats.push(['躯干最大倾角',angle(a.tilt)])
 $('.metrics').innerHTML = `
   <div><div class="row"><h2>${title}</h2>
     <span class="meta">${ver(d.version)}</span></div>
     <div class="big${layup&&warning?' small alert':''}">${value}<span> ${unit}</span></div>
     ${comparison}
   </div>
   <div class="meter"><div class="row meta"><span>${label}</span><b>${+progress.toFixed(3)} / ${maximum} ${progressUnit}</b></div>
     <div class="track"><i style="width:${Math.min(100,100*progress/(maximum||1))}%"></i></div></div>
   <div class="stats">${stats.map(([name,n])=>'<div><span class="meta">'+name+'</span><strong>'+n+'</strong></div>').join('')}</div>
   <p class="note"><strong class="${warning?'alert':''}">${escapeHTML(a.reason)}</strong>${escapeHTML(a.details)}</p>`
 $('#rules').textContent = rules[i]
 $('#limits').textContent = d.limitations || ''
 $('#limits').hidden = !d.limitations
}
function legacyStats(i){
 const [d,last] = datasets.legacy.data
 const key=keys[i], a=d[key], main=a[0]
 const value = row=>i===2?row[key][0].n:pct(row[key])
 const delta = last?value(d)-value(last):null
 const bar=(name,n,total,suffix)=>'<div class="bar"><span>'+name+'</span><div><i style="width:'+Math.min(100,n/(total||1)*100)+'%"></i></div><b>'+n+suffix+'</b></div>'
 let bars=''
 if(i===0)bars=['正面','左侧 45°','右侧 45°','击地'].map((s,k)=>{const b=a.filter(o=>o.p===k+1);return bar('P'+(k+1)+'　'+s,count(b),b.length,' / '+b.length)}).join('')
 if(i===1)bars=['命中','偏出或过短','未达到圈高'].map((s,k)=>bar(s,a.filter(o=>k===0?o.ok:k===1?!o.ok&&o.error:!o.error).length,a.length,' / '+a.length)).join('')
 if(i===2)bars=a.map(o=>bar(o.offset===0?'中心起球':(o.offset>0?'+':'')+Math.round(o.offset*100)+' cm 偏移',o.t,o.offset===0?300:20,' s')).join('')
 const notes=[
   '来球距离 2.5 米。手掌触球后，球速低于 0.15 米/秒且连续稳定至少 1 秒。击地球还须先反弹一次。',
   '从篮圈中心水平距离 3 米处站定，预置持球。按球心下降穿越圈高时的偏差估算命中，未含自主取球。',
   '2 × 2 米拍球区。每次拍球落地反弹后再次触手计 1 次。中心试验限时 300 秒，偏移试验各 20 秒。'
 ]
 $('.metrics').innerHTML=`
 <div><div class="row"><h2>${['接稳率','投篮命中率','有效拍球'][i]}</h2>
 <span class="meta">${i===2?seconds(main.t):count(a)+' / '+a.length+' 球'}</span></div>
 <div class="big">${value(d)}<span> ${i===2?'次':'%'}</span></div>${deltaText(delta,i===2?'次':'个百分点')}</div>
 <div class="bars">${bars}</div><p class="note">${notes[i]}</p>`
 $('#bounce').textContent=d.bounce
}

function fileURL(json){
 const url = URL.createObjectURL(new Blob([JSON.stringify(json,null,2)],{type:'application/json'}))
 downloadURLs.push(url)
 return url
}
function historyTable(i){
 const full = mode==='full', data=datasets[mode].data
 downloadURLs.forEach(link=>URL.revokeObjectURL(link))
 downloadURLs=[]
 $('#export').href=fileURL(data)
 $('#export').download='RBA-'+mode+'.json'
 $('#historytitle').textContent=full?titles[i]+'记录':'固定脚位记录'
 $('#hint').textContent=full?'点开结束原因可查看该轮详情。只保留最新版回放。':'专项扰动测试，独立于全身赛程。'
 const heads=full?['版本','时间',['得分','得分','有效拍球','得分','最佳修正时间','完成动作'][i],['接稳 / 来球','命中 / 投篮','拍击总数','命中 / 投篮','有效 / 总轮次','时长判定'][i],'时长','最大倾角','结束原因','数据']:['版本','时间','接稳率','命中率','有效拍球','拍球时长','数据']
 $('#history thead').innerHTML='<tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr>'
 $('#history tbody').innerHTML=data.map((d,k)=>{
   const a=d[keys[i]], v=ver(full?d.version:data.length-k)
   if(full&&!a)return ''
   if(full&&a.invalid)return '<tr><td>'+v+'</td><td>'+time(d)+'</td><td class="alert" colspan="4">已撤销，不计成绩</td><td><details><summary>'+escapeHTML(a.reason)+'</summary><p>'+escapeHTML(a.details)+'</p></details></td><td><a class="download" href="'+fileURL(d)+'" download="RBA-'+v+'.json" aria-label="下载 '+v+'">JSON</a></td></tr>'
   const aggregate=i===2?a.n+' 次':i===4?(a.score>0?seconds(a.score):'未完赛'):i===5?a.n+' / '+a.total:a.score+' 分'
   const secondary=i===2?a.total+' 次':i===5?(a.t>=120&&a.t<=180?'符合要求':'超出范围'):a.n+' / '+a.total
   const values=full?[aggregate,secondary,seconds(a.t),angle(a.tilt),
    '<details><summary>'+escapeHTML(a.reason)+'</summary><p>'+escapeHTML(a.details)+'</p></details>']:
    [pct(d.catch)+'%',pct(d.shot)+'%',d.dribble[0].n+' 次',seconds(d.dribble[0].t)]
   return '<tr>'+[v,time(d),...values,'<a class="download" href="'+fileURL(d)+'" download="RBA-'+v+'.json" aria-label="下载 '+v+'">JSON</a>'].map(item=>'<td>'+item+'</td>').join('')+'</tr>'
 }).join('')
}
function setRate(){
 video.playbackRate=speed*(mode==='full'?1:2)
 $('#rate').value=String(speed)
}
function updateClock(){
 seek.max=video.duration||1
 seek.value=video.currentTime
 $('#clock').textContent=(video.currentTime/(mode==='full'?1:2)).toFixed(1)+'s'
 $('.badge').textContent=mode==='full'?'全身仿真  /  '+titles[current]:
   ['标准来球  /  P'+Math.min(4,1+Math.floor(video.currentTime*4/(video.duration||1))),'定点投篮  /  标准动作','运球回放  /  前 5 秒'][current]
}
function play(){ video.play().catch(()=>{}) }
function viewCourt(active){
 video.hidden=active
 img.hidden=!active
 $('.badge').hidden=active
 $('.msg').hidden=active||!video.error
 $('#view').textContent=active?'动作回放':'场地俯视'
 $('#rate').disabled=seek.disabled=active
 if(active)video.pause()
}
function show(i){
 const {data,src}=datasets[mode],full=mode==='full'
 const d=data[0]
 tabs.forEach((btn,j)=>btn.hidden=j>=3&&(!full||!d?.[keys[j]]))
 $('nav').classList.toggle('expanded',tabs.slice(3).some(btn=>!btn.hidden))
 if(tabs[i].hidden)i=0
 current=i
 tabs.forEach((btn,j)=>btn.setAttribute('aria-selected',i===j))
 for(const key of ['full','legacy']){
    $('#'+key).setAttribute('aria-pressed',key===mode)
    $('#'+key).disabled=!datasets[key].data.length
 }
 if(!d)return
 $('#date').textContent=time(d)+' 更新'
 $('#version').textContent='迭代 '+ver(full?d.version:data.length)
 $('.grid').hidden=$('#history').hidden=false
 $('#legacyinfo').hidden=full
 $('#fullinfo').hidden=!full
 if(full)fullStats(i);else legacyStats(i)
 historyTable(i)
 const a=d[keys[i]], invalid=Boolean(full&&a.invalid)
 $('#withdrawn').hidden=!invalid
 $('.ctrl').hidden=invalid
 if(invalid){
    video.pause()
    video.hidden=img.hidden=$('.badge').hidden=$('.msg').hidden=true
    video.removeAttribute('src')
    video.removeAttribute('poster')
    video.load()
    $('#withdrawn span').textContent=(i===4?'抱球走步，原回放已下架。':'原回放已下架。')
    $('#hint').textContent='已撤销的回合不参与成绩比较。点开结束原因查看详情。'
    return
 }
 const mediaPath=src+(full?'full-':'')+keys[i], stamp='?v='+encodeURIComponent(d.date)
 video.poster=mediaPath+'.jpg'+stamp
 $('#view').hidden=i>=3
 if(i<3)img.src=keys[i]+'-court.jpg'
 video.src=mediaPath+'.mp4'+stamp
 video.setAttribute('aria-label',titles[i]+'仿真回放')
 updateClock()
 viewCourt(false)
 setRate()
 play()
}
tabs.forEach((b,i)=>{
 b.onclick=()=>show(i)
 b.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const enabled=tabs.filter(btn=>!btn.hidden)
    const target=enabled[(enabled.indexOf(b)+(e.key==='ArrowRight'?1:enabled.length-1))%enabled.length]
    target.focus();target.click()
  }
 }
})
for(const key of ['full','legacy'])$('#'+key).onclick=()=>{
 if(!datasets[key].data.length||key===mode)return
 mode=key;chosen=true
 show(current)
}
$('#play').onclick=video.onclick=()=>{
 if(!img.hidden)$('#view').click()
 else if(video.paused)play()
 else video.pause()
}
video.onplay=()=>$('#play').textContent='Ⅱ'
video.onpause=()=>$('#play').textContent='▶'
video.onloadedmetadata=()=>{setRate();updateClock()}
video.onerror=()=>$('.msg').hidden=video.hidden
video.ontimeupdate=updateClock
seek.oninput=()=>video.currentTime=+seek.value
$('#rate').onchange=()=>{speed=Number($('#rate').value);setRate()}
$('#view').onclick=()=>{viewCourt(img.hidden);if(!video.hidden)play()}
$('#fs').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen()
 else if($('.screen').requestFullscreen)$('.screen').requestFullscreen().catch(()=>{})
 else video.webkitEnterFullscreen?.()
}

function valid(d,type){
 if(!d||typeof d.date!=='string'||!/^[-T+:0-9.Z]+$/.test(d.date)||!Number.isFinite(Date.parse(d.date)))return false
 if(type==='legacy')return basic.every(k=>Array.isArray(d[k])&&d[k].length&&d[k].every(o=>o&&typeof o==='object'))&&
    d.dribble.every(o=>Number.isFinite(o.n)&&Number.isFinite(o.t))
 return Number.isInteger(d.version)&&keys.every(k=>{
   const a=d[k]
   if(!a)return !basic.includes(k)
   const required=['n','t','total']
   if(k!=='dribble'&&k!=='show')required.push('score')
   if(['catch','shot','three'].includes(k))required.push('streak')
   return required.every(name=>Number.isFinite(a[name]))
 })
}
async function load(type,src=''){
 try{
  const response=await fetch(src+(type==='full'?'full':'runs')+'.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!response.ok)return
  const rows=await response.json()
  if(!Array.isArray(rows)||!rows.length||!rows.every(d=>valid(d,type)))return
  const prior=datasets[type].data[0]
  if(prior&&Date.parse(rows[0].date)<=Date.parse(prior.date)){
    const revoked=type==='full'&&rows[0].date===prior.date&&keys.some(k=>rows[0][k]?.invalid&&!prior[k]?.invalid)
    if(!revoked)return
  }
  datasets[type]={data:rows,src}
  $('#'+type).disabled=false
  if(!chosen&&type==='full'){mode='full'}
  if(mode===type)show(current)
 }catch{}
}
async function refresh(src=''){
 await Promise.all([load('full',src),load('legacy',src)])
 const noFull=!datasets.full.data.length
 if(noFull&&datasets.legacy.data.length&&mode==='full'){
    mode='legacy';show(current)
 }
 $('#notice').hidden=!noFull
 if(noFull)$('#notice').textContent=datasets.legacy.data.length?'全身赛程数据暂未载入，当前显示固定脚位测试。':'赛程数据尚未载入，下次更新后自动显示。'
}
const remote=location.hostname.endsWith('.chatgpt.site')||location.hostname.endsWith('.github.io')?origin:''
$('#date').textContent='正在读取训练记录…'
refresh().then(()=>{if(remote)refresh(remote)})
setInterval(()=>refresh(remote),60000)


let gaitCount=0,trainingLength=0, gpuCount=0, trainingLink
function trainingStatus(o){
 return o?.ok===true?'<b class="ok">通过</b>':o?.ok===false?'<b class="alert">未通过</b>':'待测'
}
async function loadTraining(src=''){
 try{
  const response=await fetch(src+'training.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!response.ok)return
  const data=await response.json()
  if(!Array.isArray(data))return
  const gs=data.map(o=>o.nba).filter(g=>g&&Array.isArray(g.obs)&&g.obs.every(Number.isFinite))
  if(gs.length>gaitCount){
    gaitCount=gs.length
    $('#athlete').hidden=false
    $('#gaitround').textContent='RTX 5070 · '+gs.length+' / 50 轮'
    const valid=gs.filter(({obs:o})=>o[7]&&Math.hypot(o[0]-5.45,o[5])<.08&&o[6]<.1).sort((a,b)=>b.obs[0]/b.obs[4]-a.obs[0]/a.obs[4])
    if(valid.length){
      const o=valid[0].obs, speed=o[0]/o[4]
      $('#gaitstats').textContent='筛选均速 '+speed.toFixed(3)+' m/s　 /　目标 2.00 m/s　 ·　同次峰值 '+o[1].toFixed(2)+' m/s'
      $('#speedmeter').style.width=Math.min(100,50*speed)+'%'
      $('#gaitdetail').textContent='第 '+valid[0].epoch+' 轮 · 净前进 '+o[0].toFixed(2)+' 米 · 用时 '+o[4].toFixed(2)+' 秒 · 终点偏差 '+(100*Math.hypot(o[0]-5.45,o[5])).toFixed(1)+' 厘米。倍速播放不会改变这些数值。'
    }else $('#gaitstats').textContent='尚无通过站稳检查的候选'
  }
  if((data.length<trainingLength||data.length===trainingLength&&data.filter(o=>o.gpu).length<=gpuCount&&gs.length===0)||!data.every(o=>Number.isInteger(o.round)))return
  const last=data[data.length-1]
  trainingLength=data.length
  const epochs=data.filter(o=>Number.isFinite(o.gpu?.loss)).map(o=>o.gpu)
  gpuCount=epochs.length
  if(gpuCount){
    $('#cuda').hidden=false
    const ys=epochs.map(o=>o.loss),lo=Math.min(...ys),hi=Math.max(...ys)
    const pts=ys.map((l,i)=>[2+796*i/Math.max(1,ys.length-1),8+58*(hi-l)/(hi-lo||1)].join(',')).join(' ')
    $('#loss').innerHTML='<polyline fill="none" stroke="#097b75" stroke-width="3" points="'+pts+'"/>'
    $('#epoch').textContent=epochs.at(-1).epoch+' 个周期 · '+(10*epochs.at(-1).epoch)+' 次梯度更新'
    $('#lossnote').textContent='训练损失从 '+ys[0].toFixed(4)+' 到 '+ys.at(-1).toFixed(4)+'。显卡依据已测轨迹学习各赛项参数排序，MuJoCo 在 CPU 上执行物理积分。损失不能换算成命中率。'
  }
  $('#training').hidden=false
  $('#round').textContent=last.round+' 轮'
  $('#trainbar').style.width=Math.min(100,last.round*2)+'%'
  $('#trainsummary').textContent='本轮通过 '+keys.filter(key=>last[key]?.ok===true&&(key!=='layup'||last[key].dribbleVerified)).length+' / 6 项。下列结果来自分段参数测试，完整赛程单独统计。'
  $('#training .steps').innerHTML=keys.map((key,i)=>'<div><span>'+titles[i]+'</span>'+(key==='layup'&&!last[key]?.dribbleVerified?'旧动作作废':trainingStatus(last[key]))+'<i>累计通过 '+data.filter(o=>o[key]?.ok===true&&(key!=='layup'||o[key].dribbleVerified)).length+' 轮</i></div>').join('')
  $('#training thead').innerHTML='<tr><th>轮次</th>'+titles.map(t=>'<th>'+t+'</th>').join('')+'</tr>'
  $('#training tbody').innerHTML=data.slice().reverse().map(o=>'<tr><td>'+o.round+'</td>'+keys.map(key=>'<td>'+(key==='layup'&&!o[key]?.dribbleVerified?'作废':trainingStatus(o[key]))+'</td>').join('')+'</tr>').join('')
  if(trainingLink)URL.revokeObjectURL(trainingLink)
  trainingLink=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  $('#trainfile').href=trainingLink
 }catch{}
}
loadTraining()
if(remote)loadTraining(remote)
setInterval(()=>loadTraining(remote),30000)

// Intentionally local to this deployment. The field set is the current simulation
// baseline, never inferred backwards from an old replay or from competition rules.
let configURL,configText
async function readPhysics(){
 try{
   const response=await fetch('physics.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
   if(!response.ok)throw new Error('not available')
   const p=await response.json()
   const text=JSON.stringify(p,null,2)
   if(configText===text)return
   const blocks=[]
   const card=(label,value,unit)=>'<div><dt>'+label+'</dt><dd>'+value+' <span>'+unit+'</span></dd></div>'
   const group=(name,rows)=>{
     if(rows.length)blocks.push('<h3>'+name+'</h3><dl>'+rows.join('')+'</dl>')
   }
   function fields(name,spec){
     const rows=spec.filter(([k])=>Number.isFinite(p[k])).map(([k,label,unit])=>card(label,p[k],unit))
     group(name,rows)
   }
   fields('篮球与重力',[
      ['ball_diameter_m','球直径','m'],['ball_mass_kg','球质量','kg'],['gravity_z_m_s2','竖直重力加速度','m/s²']
   ])
   fields('篮圈',[
      ['rim_height_m','上沿高度','m'],['rim_inner_diameter_m','内径','m']
   ])
   const sets=[
      ['ball','篮球'],['floor','地面'],['sole','脚底'],['palm','常规掌面'],['grip','抓握掌面'],
      ['ball_floor','球与地面'],['dribble','原地运球左掌']
   ]
   const vectors=(suffix,spec)=>{
     const cards=[]
     for(const [key,label] of sets){
       const values=p[key+'_'+suffix]
       if(!Array.isArray(values)||values.length!==spec.length||!values.every(Number.isFinite))continue
       const units=spec.map(([desc,unit],i)=>card(desc,values[i],unit)).join('')
       cards.push('<h4>'+label+'</h4><dl>'+units+'</dl>')
     }
     return cards.join('')
   }
   const friction=vectors('friction',[['滑动系数','无量纲'],['扭转系数','m'],['滚动系数','m']])
   const solref=vectors('solref',[['时间常数','s'],['阻尼比','无量纲']])
   if(!blocks.length)throw new Error('unknown configuration')
   if(friction)blocks.push('<h3>摩擦参数</h3><small>球与地面默认按三维接触计算，只使用滑动摩擦。修改扭转或滚动参数后，对应实验使用六维接触。部分抓握动作会覆盖常规掌面的设置。</small>'+friction)
   if(solref)blocks.push('<h3>接触响应 · solref</h3><small>时间常数和阻尼比控制 MuJoCo 求解器的接触响应。两者不能直接换算成篮球气压或地面材料硬度。</small>'+solref)
   $('#physicalValues').innerHTML=blocks.join('')
   $('#snapshot').textContent='数据来自本轮发布的物理配置。球体、场地和机器人分别使用下列参数。'
   if(configURL)URL.revokeObjectURL(configURL)
   configURL=URL.createObjectURL(new Blob([text],{type:'application/json'}))
   configText=text
   $('#config').href=configURL
   $('#config').hidden=false
 }catch{
   if(!configURL)$('#snapshot').textContent='参数文件暂时无法读取，页面将自动重试。'
 }
}
readPhysics()
setInterval(readPhysics,60000)
