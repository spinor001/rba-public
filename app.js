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
 '原地运球耐力赛限时 5 分钟。拍球区 2 × 2 米，触地后弹起至少 20 厘米并再次触手计 1 次。球底离地高度按接触间的实际轨迹复核。丢球、出界等会导致淘汰。',
 '移动三分球投篮限时 3 分钟。机器人可自行选择左侧 45°、正面 90° 或右侧 45° 投篮区，分别从该区的球架取球，每架暂定 5 球。站在三分线外投篮，双脚不得越过标记。每球命中得 3 分，从连续命中的第二球起每球再加 1 分。',
 '运球避障上篮不设硬性时限。自主取球后运球绕过两处障碍并在篮下出手。掉球时原地等待还球，计时继续。投进时停表，未进则须触板或触圈后落地。共 3 轮，按最短修正时间排名。实际秒数乘以模式、投进和换机系数。遥控乘 1.50，命中乘 0.85，获准换机乘 1.25，其余系数为 1。发布稿同时将通道长度和障碍间距标为 4 米，具体布置待确认。',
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
const bootParams=new URLSearchParams(location.search)
const hasOpening=!!document.getElementById('startup')&&(!location.hash||location.hash==='#startup')&&
  (bootParams.has('start')||!['show','shots','drill','pick'].some(k=>bootParams.has(k)))
let mode = 'full', current = keys.includes(bootParams.get('match'))?keys.indexOf(bootParams.get('match')):new URLSearchParams(location.search).has('shots')?3:new URLSearchParams(location.search).get('show')==='combo'?5:location.hash==='#ground'?4:new URLSearchParams(location.search).has('drill')?2:0, speed = 2, chosen = false, downloadURLs = []

let showMode=bootParams.get('show')==='combo'?'combo':'measured'
const isCombo=()=>mode==='full'&&current===5&&showMode==='combo'
for(const button of document.querySelectorAll('[data-show]')){
 button.onclick=()=>{
    if(showMode===button.dataset.show)return
    showMode=button.dataset.show
    show(5)
 }
}
const sequence=[[0,'胯下连续换手'],[5.3,'转身控球'],[17.4,'收球投篮'],[21,'单人双球'],[42,'三机交叉传球'],[63,'反向转身组合'],[84,'三机六球'],[105,'轮投收尾']]
function showPreview(){
 $('.metrics').innerHTML=`
    <div><div class="row"><h2>花式篮球组合</h2><span class="tag">编排预演</span></div>
    <p style="margin:16px 0;font-weight:600;color:#006e69;font-size:18px">胯下换手　·　转身　·　投篮</p></div>
    <div class="stats"><div><span class="meta">视频时长</span><strong id="comboTime">读取中</strong></div>
      <div><span class="meta">比赛规定时长</span><strong>120–180 秒</strong></div></div>
    <div id="jumpCombo" style="display:grid;grid-template-columns:1fr 1fr;gap:6px"></div>
    <p class="note"><strong>仅用于检查动作衔接</strong>机器人通过逆运动学摆出姿态，篮球轨迹分段仿真。整套动作尚未通过全身动力学验证，不计入比赛成绩。</p>`
 for(const [t,label] of sequence){
   const b=document.createElement('button')
   b.textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' '+label
   b.style.cssText='background:#e9f4f2;color:#005d55;font-size:13px;padding:8px 3px;border-radius:7px'
   b.onclick=()=>selectShot(t)
   $('#jumpCombo').append(b)
 }
 $('#rules').textContent=rules[5]
 $('#limits').hidden=true
 $('#historytitle').textContent='花式篮球 · 全身实测记录'
 $('#hint').textContent='下表只统计全身仿真。切换到「全身实测」可查看对应的最新回放。'
}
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
 if(i===0&&a.collisionVerified){
    title=a.controller==='clock1'?'末球复测 · 本局得分':'本局得分'
    comparison='<span class="meta">'+a.n+' 球 + '+(a.score-a.n)+' 分连续接稳奖励</span>'
    stats.push(['双手稳持最短',seconds(a.minHold)],['末球放落',seconds(a.latest_drop)])
 }else if(i===5&&a.physicalReplay){
    title='单机自由基座 · 完成段数';unit='/ '+a.total+' 段'
    stats=[['表演时长',seconds(a.t)],['运球循环',a.cycles+' 次'],['手间切换',a.handoffs+' 次'],['收球',seconds(a.hold)],['投进',seconds(a.shot)]]
 }else if(i===0&&a.sourceVersion===11){
    title='历史判分 · 待复核'
    comparison='<span class="alert">存档几何复查发现前臂与躯干重叠</span>'
    warning=true
 }else if(i===3&&a.multiBallContinuous){
    title='移动三分 · '+(a.total===15&&a.score===59?'本赛制满分':'本局得分')
    comparison='<span class="meta">'+a.n*3+' 分命中得分 + '+(a.score-a.n*3)+' 分连中奖励</span>'
    stats.push(['最后一球',seconds(a.lastHit)],['分区命中',a.each.map((n,i)=>['左','中','右'][i]+' '+n).join('　')])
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
 if(i===0&&a.sourceVersion===11){
    $('.metrics .note').textContent='原规则判定 49 球接稳。用 25 帧/秒存档复查时，4,500 帧中有 4,087 帧骨架和 2,033 帧外壳出现重叠，不能认定为全程无干涉。'
 }
 if(i===1&&a.streak===a.total&&a.total===26){
    $('.metrics .note').append(' 最大过筐偏差 48.93 毫米，末球比终场早 0.373 秒。')
 }
 if(i===1&&a.streak===a.total&&a.total===25){
    $('.metrics .note').append(' 本场最大过筐偏差 48.8 毫米，末球比终场早 0.329 秒。')
 }
 if(i===1&&raceIndex.shot?.independent){
    const test=raceIndex.shot.independent
    $('#shotPanelNote').textContent+=' '+test.label+' 的另批复测中，仅改变补球序列通过 '+test.supply+' / '+test.supplyN+' 局。同步扰动起点、朝向和首球位置时通过 '+test.open+' / '+test.openN+' 局，两组都出现起步时双脚短暂卸载。'
 }
 if(i===3&&a.multiBallContinuous){
    $('.metrics .note').append(' 右踝峰值约 104.96 N·m，接近 105 N·m 上限，未验证实机余量。')
 }
 $('#rules').textContent = rules[i]
 $('#limits').textContent = d.limitations || ''
 $('#limits').hidden = !d.limitations
}
function legacyStats(i){
 const a=datasets.legacy.data[0][keys[i]]
 const stat=i===2?a.n:+(100*a.n/a.total).toFixed(1)
 $('.metrics').innerHTML='<div><div class="row"><h2>'+['双手接稳率','投篮命中率','有效交替拍球'][i]+'</h2><span class="meta">固定脚位</span></div><div class="big">'+stat+'<span> '+(i===2?'次':'%')+'</span></div><p>'+(i===2?'计时 '+seconds(a.t):a.n+' / '+a.total+' 球')+'</p></div><p class="note">'+escapeHTML(a.details)+'</p>'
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
 if(!full){
    const a=data[0][keys[i]]
    $('#history thead').innerHTML='<tr><th>版本</th><th>时间</th><th>专项结果</th><th>记录</th></tr>'
    $('#history tbody').innerHTML='<tr><td>'+ver(data[0].version)+'</td><td>'+time(data[0])+'</td><td>'+(i===2?a.n+' 次':a.n+' / '+a.total+' 球')+'</td><td><a href="'+fileURL(a)+'" download="fixed-'+keys[i]+'.json">下载明细</a></td></tr>'
    return
 }
 const heads=full?['版本','时间',['得分','得分','有效拍球','得分','最佳修正时间','完成动作'][i],['接稳 / 来球','命中 / 投篮','拍击总数','命中 / 投篮','有效 / 总轮次','时长判定'][i],'时长','最大倾角','结束原因','数据']:['版本','时间','接稳率','命中率','有效拍球','拍球时长','数据']
 $('#history thead').innerHTML='<tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr>'
 $('#history tbody').innerHTML=data.map((d,k)=>{
   const a=d[keys[i]], v=ver(full?d.version:data.length-k)
   if(full&&!a)return ''
   if(full&&a.invalid)return ''; // '<tr><td>'+v+'</td><td>'+time(d)+'</td><td class="alert" colspan="4">已撤销，不计成绩</td><td><details><summary>'+escapeHTML(a.reason)+'</summary><p>'+escapeHTML(a.details)+'</p></details></td><td><a class="download" href="'+fileURL(d)+'" download="RBA-'+v+'.json" aria-label="下载 '+v+'">JSON</a></td></tr>'
   const aggregate=i===2?a.n+' 次':i===4?(a.score>0?seconds(a.score):'未完赛'):i===5?a.n+' / '+a.total:a.score+' 分'
   const secondary=i===2?a.total+' 次':i===5?(a.t>=120&&a.t<=180?'符合要求':'超出范围'):a.n+' / '+a.total
   const values=full?[aggregate,secondary,seconds(a.t),angle(a.tilt),
    '<details><summary>'+escapeHTML(a.reason)+'</summary><p>'+escapeHTML(a.details)+'</p></details>']:
    [pct(d.catch)+'%',pct(d.shot)+'%',d.dribble[0].n+' 次',seconds(d.dribble[0].t)]
   return '<tr>'+[v,time(d),...values,'<a class="download" href="'+fileURL(d)+'" download="RBA-'+v+'.json" aria-label="下载 '+v+'">JSON</a>'].map(item=>'<td>'+item+'</td>').join('')+'</tr>'
 }).join('')
}
function setRate(){
 video.playbackRate=speed
 $('#rate').value=String(speed)
}
const shownValue=(e,i)=>i===2?e.n+' 次':i===4?e.score.toFixed(3)+' 秒':i===5?e.n+' / '+e.total+' 段':e.score+' 分'
function overview(rec){
 const board=$('#scoreOverview')
 if(board.dataset.version==rec.version)return
 board.dataset.version=rec.version
 const short=['人机传接','定点罚球','原地运球','移动三分','避障上篮','花式篮球']
 board.replaceChildren(...keys.map((k,i)=>{
   const a=rec[k],link=document.createElement('a')
   link.href='?match='+k+'#match';link.setAttribute('aria-label',titles[i]+'，'+shownValue(a,i)+'，查看回放')
   const texts=[short[i],shownValue(a,i),i===0&&a.sourceVersion===11?'历史 · 复查中':i===5?'裁判待评分':i===4?a.n+' / '+a.total+' 轮完成':i===2?'自取 · 300 秒':a.n+' / '+a.total+' 球'+(i===3&&a.score===59?' · 满分':'')]
   for(const [j,t]of texts.entries()){
      const n=document.createElement(['span','strong','small'][j]);n.textContent=t;link.append(n)
   }
   return link
 }))
 board.hidden=false
}
let sectionType=null,chapterKey=-1,directFilm=null
function chapterList(rec,entry){
 const box=$('#chapters'),list=$('#pieceRows')
 chapterKey=-1;sectionType=null;directFilm=null;box.hidden=true
 if(mode!=='full'||isCombo()||!rec)return
 const info=raceIndex.reviews?.[keys[current]]
 if(!info||info.version!==rec.sourceVersion)return
 directFilm={media:info.film,lite:info.lite}
 const pass=current===0
 sectionType=pass?'passes':'festival'
 box.hidden=false;box.dataset.style=sectionType
 $('#pieceName').textContent=pass?'逐球看传接':'表演段落'
 $('#pieceFocus').textContent=''
 $('#pieceHint').textContent=pass?'P1 正面　P2 左 45°　P3 右 45°　P4 正面击地。点击球号从发球前回看。':'点选段落回看对应动作。24 个编排段共用一颗物理球，开场取球单列。'
 const sequence=pass?rec.records:[rec.opening,...rec.records]
 list.replaceChildren(...sequence.map((r,j)=>{
    const btn=document.createElement('button')
    btn.type='button';btn.dataset.p=pass?'P'+r.p:String(j)
    btn.textContent=pass?r.ball_number+' · P'+r.p:r.name
    const start=pass?Math.max(0,r.launch-.37):r.start
    btn.dataset.t=start
    btn.setAttribute('aria-label',pass?'第 '+r.ball_number+' 球，'+r.point+'，稳持 '+seconds(r.hold):r.name+'，'+seconds(r.start))
    btn.addEventListener('click',()=>selectShot(start))
    return btn
 }))
 let text=''
 if(pass){
    const trials=info.trials,ind=trials.fresh5,vs=trials.paired5,recent=trials.fresh6
    text='本局与另一个基准起点各完成 '+rec.n+' 球。另测相同供球条件，整局通过从 '+trials.checkpoint4.clean+' / '+vs.rounds+' 提高到 '+vs.clean+' / '+vs.rounds+'。再换 '+ind.rounds+' 个新种子，'+ind.clean+' 局全程通过，'+ind.passed+' / '+ind.attempts+' 个已发球有效。'+(ind.failures?'一记偏高击地球导致关节力矩到限，已计入失败。':'')+'另有 '+ind.unissued_before_horn+' 次因余时不足未发球。'
    if(recent)text='两个基准场次各接稳 50 球。冻结修正版后再跑 '+recent.rounds+' 场，'+recent.clean+' 场全部通过，已发 '+recent.attempts+' 球中有效 '+recent.passed+' 球。一次在终场前来不及放球。另有 '+recent.unissued_before_horn+' 次因余时不足未发，均未计分。此前版本在另外 '+ind.rounds+' 场中有 '+ind.clean+' 场完整通过。'
    if(info.recovery){
       const c=trials.clock,fix=info.recovery,attempt=fix.decision
       text='回放是原来超时的场次。供球员在同一位置准备时省下 '+seconds(fix.credit)+'，第 '+attempt.number+' 球于 '+seconds(attempt.launch)+' 发出，'+seconds(attempt.drop)+' 落地，完成 '+rec.score+' 分。独立测试换了 '+c.rounds+' 个新种子，'+c.clean+' 局全部完成，'+c.passed+' / '+c.attempts+' 球有效，每局 '+c.points.mean+' 分。另有 '+c.unissued_before_horn+' 次准备时余时不够，未发球。最高关节力矩达到上限的 '+(100*info.worstTorque).toFixed(4)+'%，最低单脚载荷 '+info.minSupport.toFixed(4)+' N，不能保证实机稳定。'
    }
 }else{
    text='球底最低反弹 '+(info.minRebound*100).toFixed(1)+' 厘米，站定后足部最大漂移 '+(info.shift*1000).toFixed(2)+' 毫米。全程 '+rec.steps.toLocaleString('zh-CN')+' 步，复核未发现身体干涉。裁判从技术、难度、创意、艺术和稳定性评分，这里只列动作与实测数据。'
 }
 $('#pieceStats').textContent=text
}
function markChapter(t){
 if(!sectionType)return
 const match=datasets.full.data[0][keys[current]]
 const passes=sectionType==='passes'
 const rows=passes?match.records:[match.opening,...match.records]
 let j=0
 while(j+1<rows.length&&(passes?rows[j].drop_t:rows[j].end)<=t)j++
 const e=rows[j]
 const n=passes?(t>=e.drop_t?j+1:j):0
 const blurb=passes?(t<e.launch?'供球准备':t<e.hold_start?'接球':t<e.hold_end?'稳持':t<e.drop_t?'放落':'放落完成'):e.name
 $('.badge').textContent=passes?'P'+e.p+' '+blurb+' · '+(n?rows[n-1].points:0)+' 分':blurb
 if(j===chapterKey)return
 chapterKey=j
 $('#pieceFocus').textContent=passes?'第 '+(j+1)+' 球 · '+e.point+' · 稳持 '+seconds(e.hold):e.name+' · '+seconds(e.end-e.start)
 for(const [z,btn]of Array.from($('#pieceRows').children).entries())btn.setAttribute('aria-pressed',String(z===j))
}
function updateClock(){
 seek.max=video.duration||1
 seek.value=video.currentTime
 if(isCombo()){
    $('#clock').textContent=video.currentTime.toFixed(1)+'s'
    $('.badge').textContent='预演  /  '+sequence.filter(x=>video.currentTime>=x[0]).at(-1)[1]
    return
 }
 if(eventMovie&&(current===1||current===3)){
    const shots=datasets.full.data[0][keys[current]].records
    let n=0,score=0
    for(const x of shots)if(x.hit<=video.currentTime){n++;score=x.points}
    $('.badge').textContent=(current===1?'罚球':(shots[Math.min(n,shots.length-1)].position+' · 三分'))+'  /  '+n+' 中 · '+score+' 分'
    const part=Math.min(n+1,shots.length)
    $('#shotFocus').textContent='第 '+part+' 球 · '+seconds(shots[part-1].hit)+' 命中'
    for(const b of $('#shotMoments').children)b.setAttribute('aria-pressed',String(Number(b.textContent)===part))
 }
 if(liveMotion){
    $('#clock').textContent=video.currentTime.toFixed(1)+'s'
    $('.badge').textContent=liveMotion.title
    return
 }
 if(eventMovie&&current===4){$('.badge').textContent='避障上篮  /  第 '+(1+raceIndex.layup.rounds.indexOf(eventMovie))+' 轮';$('#clock').textContent=Math.min(eventMovie.time,video.currentTime).toFixed(1)+'s';return}
 const prelude=datasets[mode].data[0]?.[keys[current]]?.prelude_s||0;$('#clock').textContent=video.currentTime<prelude?'预备':Math.min(video.currentTime-prelude,datasets[mode].data[0]?.[keys[current]]?.t||Infinity).toFixed(1)+'s'
 if(!eventMovie)$('.badge').textContent=current===2&&selectedHand!=='both'?(handSet?.fast?.[selectedHand]?.label || (selectedHand==='left'?'左手单拍':'右手单拍')):mode==='full'?'全身仿真  /  '+titles[current]:
   ['固定脚位  /  P'+Math.min(4,1+Math.floor(video.currentTime*4/(video.duration||1))),'定点投篮  /  标准动作','固定脚位  /  左右交替'][current]
 const active=selectedHand.startsWith('fast')?handSet?.fast?.[selectedHand]:handSet?.single?.[selectedHand]
 if(current===2&&mode==='full'&&selectedHand==='both'){
    const trial=datasets.full.data[0]?.dribble
    if(trial?.freePickup) $('.badge').textContent='左右交替 · '+Math.max(0,countAt(trial.records.map(r=>r.t),video.currentTime)-1)+' / '+trial.n+' 次'
 }
 markChapter(video.currentTime)
 if(current===2&&mode==='full'&&active?.events){
    const h=active,clock=video.currentTime-(h.prelude_s||0)
    $('.badge').textContent=clock<0?h.label+' · 准备':'有效拍球　'+countAt(h.events,clock)+' / '+h.n
 }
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
const initialDrill=new URLSearchParams(location.search).get('drill')
let selectedHand='both',handSet=null,handChanged=false
const detail=$('#palmDetail')
detail.onplay=()=>{video.pause();$('#groundClip').pause()}
video.addEventListener('play',()=>{if(!video.paused)detail.pause()})
function countAt(list,t){
 let a=0,b=list.length
 while(a<b){const c=(a+b)>>1;if(list[c]<=t)a=c+1;else b=c}
 return a
}
fetch('hands.json',{cache:'no-store'}).then(r=>r.json()).then(o=>{handSet=o
 if(!handChanged&&['left','right','leftHeld','rightHeld','fastLeft','fastBoth'].includes(initialDrill)){
    selectedHand=initialDrill
    if(current===2&&datasets[mode].data.length)show(2)
 }else if(current===2)updateHands()})
for(const btn of document.querySelectorAll('[data-side]'))btn.onclick=()=>{
 handChanged=true;selectedHand=btn.dataset.side
 for(const b of document.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(b===btn))
 show(2)
}
function updateHands(){
 const full=mode==='full'
 const visible=current===2&&!!handSet
 $('#handPicks').hidden=!visible
 detail.pause()
 $('#detailStage').hidden=!full||!visible||selectedHand!=='fastLeft'||!handSet?.fast?.fastLeft?.inspect
 if(!$('#detailStage').hidden){
    const best=handSet.fast.fastLeft
    const path=(location.hostname.endsWith('.chatgpt.site')?origin:'')+best.file+'-detail'
    if(detail.dataset.file!==path){
        detail.dataset.file=path;detail.poster=path+'.jpg';detail.src=path+'.mp4'
    }
    $('#sprintCheck').textContent='本段含 '+best.inspect.touches+' 次触掌。同批全程测试 '+best.counts.join('、')+' 次。复跑逐拍记录一致，实测球底最低回弹 '+(best.min_rebound_m*100).toFixed(1)+' 厘米。'
    if(best.perturbations?.length)$('#sprintCheck').textContent+='开场球位前后各 1 厘米及侧向 1 厘米复测，分别为 '+best.perturbations.map(x=>x.count+' 次').join('、')+'。'
 }
 $('#boost').hidden=!visible||!full||!handSet?.fast
 if(!$('#boost').hidden){
    const {fastLeft:l,fastBoth:b}=handSet.fast
    const best=Math.max(l.n,b.n),gap=best-1766
    const verdict=gap>0?'超出翻倍目标 '+gap+' 次':gap===0?'达到翻倍目标':'距离翻倍目标还差 '+(-gap)+' 次'
    $('#boostStats').textContent='左手 '+l.n+' 次，交替 '+b.n+' 次。相比原交替纪录 883 次，最快方案提升 '+((best/883-1)*100).toFixed(1)+'%，'+verdict+'。'
 }
 if((!full||!handSet?.fast)&&selectedHand.startsWith('fast')||!full&&selectedHand.endsWith('Held'))selectedHand='both'
 for(const btn of document.querySelectorAll('[data-side]')){
    if(['left','right'].includes(btn.dataset.side)){
        const h=handSet?.single?.[btn.dataset.side]
        btn.textContent=full&&(h?.held||h?.freePickup)?h.label:(btn.dataset.side==='left'?'左手单拍':'右手单拍')
    }
    btn.hidden=btn.dataset.side.startsWith('fast')&&(!full||!handSet?.fast)||btn.dataset.side.endsWith('Held')&&(!full||!handSet?.single?.[btn.dataset.side])
    btn.setAttribute('aria-pressed',String(btn.dataset.side===selectedHand))
 }
}
const pickPref=new URLSearchParams(location.search).get('pick')
const narrowKeys=['endurance','circle','support','vision','vision50','visionlong'],wideKeys=['long','link','lift']
let pickMode=[...narrowKeys,...wideKeys].includes(pickPref)?pickPref:'visionlong'
$('#widthPick').onchange=()=>{
 const k=pickMode==='visionlong'?0:pickMode==='vision50'?1:Math.max(wideKeys.indexOf(pickMode),narrowKeys.indexOf(pickMode))
 pickMode=($('#widthPick').value==='small'?narrowKeys:wideKeys)[Math.min(k,2)]
 choosePickup();$('#groundClip').play().catch(()=>{})
}
const pickLogs={}
$('#groundRate').onchange=()=>{$('#groundClip').playbackRate=Number($('#groundRate').value)}
function choosePickup(){
 const ground=$('#groundClip'),vision=pickMode.startsWith('vision'),combo=!['lift','support','vision'].includes(pickMode)
 $('#visionFacts').hidden=$('#cameraStudy').hidden=!vision
 $('#visionFlow').hidden=!(vision&&combo)
 $('#visionWindow').hidden=$('#visionConditions').hidden=pickMode!=='visionlong'
 if(vision)loadCameraStudy()
 const circle=narrowKeys.includes(pickMode),single=pickMode==='support'
 $('#widthPick').value=circle?'small':'wide'
 for(const b of document.querySelectorAll('[data-pick]'))b.hidden=narrowKeys.includes(b.dataset.pick)!==circle
 const clip={vision:'vision',vision50:'vision-50',visionlong:'vision-long',circle:'ground-circle',support:'circle-pickup',endurance:'circle-long',long:'ground-endurance',link:'ground-dribble',lift:'ground-free'}[pickMode]
 const root=location.hostname.endsWith('.chatgpt.site')?origin:''
 if(ground.dataset.key!==clip){
    ground.dataset.key=clip
    ground.defaultPlaybackRate=Number($('#groundRate').value)
    ground.onloadedmetadata=$('#groundRate').onchange
    ground.poster=root+clip+'.jpg';ground.src=root+clip+'.mp4'
    $('#downloadGround').href=ground.src
    $('#groundReport').href=clip+'.json'
    $('#groundReport').textContent=combo?'下载逐拍记录':'下载复测记录'
 }
 if(combo){
    const present=d=>{
       if(ground.dataset.key!==clip||!vision)return
       const long=d.duration>300
       $('#visionFlowTitle').textContent=long?'300 秒 · '+d.cycles300+' 个循环':d.done+' 拍 · '+d.cycles300+' 个循环'
       if(long){
          const total=d.sequence.filter(x=>x.t<=d.sequence[0].t+300).length
          $('#visionWindow').textContent='计时内下拍 '+total+' 次，首拍不计循环。全片 '+d.done+' 拍，包含超时后的 '+(d.done-total)+' 拍。最长拍间隔 '+d.max_rest.toFixed(3)+' 秒，关节峰值力矩达到仿真限值的 '+(d.max_fraction*100).toFixed(2)+'%。'
       }
       $('#visionFlowStats').textContent='第 '+d.release.toFixed(2)+' 秒松手，首拍在 '+d.sequence[0].t.toFixed(2)+' 秒。最大脚底漂移 '+(d.drift_m*1000).toFixed(2)+' 毫米，最小反弹高度 '+(d.min_height*100).toFixed(1)+' 厘米。'
    }
    if(pickLogs[clip])present(pickLogs[clip].data)
    else{
       if(vision){$('#visionFlowTitle').textContent='读取逐拍记录中';$('#visionFlowStats').textContent=''}
       fetch(clip+'.json',{cache:'no-store'}).then(r=>r.json()).then(d=>{
          pickLogs[clip]={times:d.sequence.map(x=>x.t),data:d}
          present(d)
       }).catch(()=>{if(vision&&ground.dataset.key===clip)$('#visionFlowTitle').textContent='逐拍记录暂时无法加载'})
    }
 }
 $('#tightLong').hidden=pickMode!=='endurance';$('#tightPickup').hidden=pickMode!=='support'
 $('#circleFacts').hidden=pickMode!=='circle'
 $('#linkedFacts').hidden=pickMode!=='link';$('#freeEndurance').hidden=pickMode!=='long';$('#liftFacts').hidden=pickMode!=='lift'
 for(const b of document.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(pickMode===b.dataset.pick))
 ground.ontimeupdate=()=>{
    const t=ground.currentTime
    let info=t<.3?'准备取球':t<(single?4.9115:circle?4.627:4.486)?'屈髋俯身':t<(single?5.1045:circle?4.844:4.7005)?'双手合拢':t<(single?7.786:circle?7.47:7.21)?'起身抬球':'保持平衡'
    if(vision)info=t<.4?'相机定位':t<4.905?'屈髋俯身':t<5.098?'双手合拢':t<7.786?'起身抬球':'保持平衡'
    if(combo&&t>=(pickLogs[clip]?.data.release??(vision?10.027:circle?9.7055:9.445))){
        const linkLog=pickLogs[clip]?.times
        const n=linkLog?countAt(linkLog,t):0
        info=!linkLog?'左右交替':!n?'松手落球':(n%2?'左手':'右手')+' · '+n+' / '+linkLog.length
        if(pickMode==='visionlong'&&linkLog&&n>0){
           info=t>linkLog[0]+300?'计时结束 · 收尾':(n%2?'左手':'右手')+' · '+(n-1)+' 个循环'
        }
    }
    $('#pickState').textContent=t.toFixed(2)+' 秒　'+info
 }
}
for(const b of document.querySelectorAll('[data-pick]'))b.onclick=()=>{
 pickMode=b.dataset.pick;choosePickup()
 $('#groundClip').play().catch(()=>{})
}
let raceIndex={},liveMotion=null
const raceModes={}
let eventMovie=null,roundFetch=null,roundBlob='',roundSequence=0,roundSeek=0
function stopRound(){
 roundSequence++;roundSeek++
 if(roundFetch)roundFetch.controller.abort()
 if(roundBlob)URL.revokeObjectURL(roundBlob)
 roundFetch=null;roundBlob=''
}
async function selectShot(t,resume=true){
 const seq=++roundSeek,id=roundSequence
 video.pause()
 const jump=()=>{if(seq===roundSeek&&id===roundSequence){video.currentTime=t;setRate();if(resume)play()}}
 if(!roundBlob&&(!video.seekable.length||video.seekable.end(video.seekable.length-1)<t)){
    $('#shotFocus').textContent='正在定位…'
    if(!roundFetch){
        const url=new URL(video.src);url.searchParams.set('part','all')
        const controller=new AbortController()
        const ready=fetch(url,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(data=>{
             if(id!==roundSequence)return
             roundBlob=URL.createObjectURL(data);video.src=roundBlob;video.load()
        })
        roundFetch={controller,ready}
    }
    try{await roundFetch.ready}catch{
        if(id===roundSequence){roundFetch=null;$('#shotFocus').textContent='暂时无法定位，请重试'}
        return
    }
 }
 if(seq!==roundSeek||id!==roundSequence)return
 if(video.readyState>=1)jump()
 else video.addEventListener('loadedmetadata',jump,{once:true})
}
function shotsTimeline(data){
 const panel=$('#shotTimeline'),holder=$('#shotMoments')
 panel.classList.toggle('arcShots',current===3)
 $('#shotCaption').textContent=current===3?'移动三分 · 逐球回看':'罚球逐球回看'
 $('#shotPanelNote').textContent=current===3?'第 1–5 球在左区，6–10 球在中区，11–15 球在右区。点选球号回看出手。':'点选球号从出手前回看。每个数字对应同一场连续仿真。'
 panel.hidden=!data
 holder.replaceChildren()
 if(!data)return
 for(const rec of data.records){
    const b=document.createElement('button')
    b.type='button';b.dataset.goal=rec.hit
    b.textContent=rec.ball??rec.number
    b.setAttribute('aria-label',(rec.position||'')+'第 '+(rec.ball??rec.number)+' 球，'+seconds(rec.hit)+' 命中')
    b.onclick=()=>selectShot(Math.max(0,rec.release-.87))
    holder.append(b)
 }
}

const racePanel=$('#raceReplay')
for(const button of racePanel.querySelectorAll('button')){
 button.onclick=()=>{
    raceModes[current]=button.dataset.race
    chosen=true;show(current)
 }
}
function raceDetail(m){
 $('.metrics').innerHTML='<div class="row"><h2>'+escapeHTML(m.title)+'</h2><b class="ok">全身仿真</b></div>'+
   '<div class="big">'+escapeHTML(m.value)+'</div><p class="meta">'+escapeHTML(m.key)+'</p>'+
   '<div class="stats">'+m.stats.map(([name,value])=>'<div><span class="meta">'+escapeHTML(name)+'</span><strong>'+escapeHTML(value)+'</strong></div>').join('')+'</div>'+
   '<p class="note">'+escapeHTML(m.note)+'</p>'
 $('#version').textContent='最新动作'
 $('#date').textContent=raceIndex.revision.slice(0,10)+' 更新'
 $('#currentResults').textContent=[1,3].includes(current)?'全身赛程 · 当前成绩':'历史整场 · 独立计分'
 $('#historytitle').textContent=titles[current]+' · 历史整场'
 if([1,3].includes(current))$('#hint').textContent='上方为同一场的首球示范。切换“180 秒整场”查看逐球定位。'
 else $('#hint').textContent='当前播放最新动作，下表保留此前整场数据。选择“历史整场”可核对原回放。'
}
async function refreshRaceIndex(){
 try{
    const res=await fetch('startup-events.json',{cache:'no-cache',signal:AbortSignal.timeout(15000)})
    if(!res.ok)return
    const index=await res.json()
    if(!index.revision||index.revision<=raceIndex.revision)return
    const k=keys[current]
    const reload=mode==='full'&&((index[k]&&!raceIndex[k])||(index.reviews?.[k]?.version!==raceIndex.reviews?.[k]?.version))
    raceIndex=index
    if(reload&&datasets.full.data.length)show(current)
 }catch{}
}
function show(i){
 const {data,src}=datasets[mode],full=mode==='full'
 const d=data[0]
 tabs.forEach((btn,j)=>btn.hidden=j>=3&&(!full||!d?.[keys[j]]))
 $('nav').classList.toggle('expanded',tabs.slice(3).some(btn=>!btn.hidden))
 if(tabs[i].hidden)i=0
 current=i
 const entry=full&&raceIndex[keys[i]]
 racePanel.hidden=!entry
 stopRound()
 const isRound=entry?.round&&entry.version===d?.[keys[i]]?.sourceVersion
 const series=entry?.rounds&&entry.version===d?.[keys[i]]?.sourceVersion?entry.rounds:null
 liveMotion=entry&&(raceModes[i]||(isRound?'history':'latest'))==='latest'?entry:null
 eventMovie=isRound&&!liveMotion?{media:entry.round,lite:entry.roundLite}:null
 $('#runComparison').hidden=!series
 if(series){
    if(!raceModes[i])raceModes[i]=['latest','history','third'][entry.default||0]
    liveMotion=null
    eventMovie=series[({latest:0,history:1,third:2})[raceModes[i]]??0]
 }
 shotsTimeline(eventMovie&&[1,3].includes(current)?d[keys[current]]:null)
 racePanel.querySelector('[data-race="third"]').hidden=!series
 racePanel.querySelector('[data-race="latest"]').textContent=series?'第一轮 · 最快':isRound?'首球分解':'最新动作'
 racePanel.querySelector('[data-race="history"]').textContent=series?'第二轮 · 减冲':isRound?'180 秒整场':'历史整场'
 if(entry){
   $('#raceInfo').href='?start='+keys[i]+(series?'&variant='+eventMovie.variant:'')+'#startup'
   for(const b of racePanel.querySelectorAll('button'))b.setAttribute('aria-pressed',String(series?b.dataset.race===(raceModes[i]||'latest'):(b.dataset.race==='latest')===!!liveMotion))
 }
 const combo=isCombo()
 const ground=$('#groundClip')
 $('#ground').hidden=!full||![2,4].includes(i)
 if(!$('#ground').hidden){
    choosePickup()
    $('#groundMethod').textContent=i===4&&(liveMotion||series)?'上方已接入地面自主取球，以下为独立方案对照。':i===4?'上方历史赛程采用假设的 1 米供球台。本专项采用取球区中心地面球，尚未计入赛程成绩。':'上方原地运球的开场托球杆是模拟供球装置。此处单独演示无需供球装置的取球动作。'
    if(location.hash==='#ground'&&!ground.dataset.visited){
       ground.dataset.visited='1'
       requestAnimationFrame(()=>{$('#ground').scrollIntoView();video.pause();ground.play().catch(()=>{})})
    }
 }
 ground.pause()
 $('#showPicks').hidden=i!==5||!full
 for(const btn of document.querySelectorAll('[data-show]'))btn.setAttribute('aria-pressed',String(btn.dataset.show===showMode))
 updateHands()
 $('#relay').hidden=i!==0||!full
 $('#official').href=i===5?'https://rba.gdppnet.com/#/match/news/138':'https://rba.gdppnet.com/#/match/event/detail/'+[3,1,4,2,1881][i]
 $('#spacing').hidden=i!==2||!full
 $('#fifty').hidden=i!==3||!full
 if(i!==3||!full)$('#attempts').pause()
 else if(!$('#attempts').src)loadFifty()
 $('#styleBox').hidden=i!==1||!full
 if(i!==1||!full)$('#formVideo').pause()
 if(i!==0||!full)$('#chain').pause()
 tabs.forEach((btn,j)=>btn.setAttribute('aria-selected',i===j))
 for(const key of ['full','legacy']){
    $('#'+key).setAttribute('aria-pressed',key===mode)
    $('#'+key).disabled=!datasets[key].data.length
 }
 if(!d)return
 if(full)overview(d)
 chapterList(d[keys[i]],entry)
 $('#training').hidden=combo
 $('#currentResults').textContent=(full?'全身赛程':'固定脚位')+' · 当前成绩'
 $('#latestCards').innerHTML=keys.flatMap((k,j)=>{
    const a=d[k];if(!a)return []
    const value=a.invalid?'已撤销':j===2?a.n+' 次':j===4?(a.score?seconds(a.score):'未完赛'):j===5?a.n+' / '+a.total+' 段':full?a.score+' 分':a.n+' / '+a.total+' 球'
    const label=a.invalid?'不计分':full&&j===0&&a.sourceVersion===11?'历史记录 · 几何待修正':full&&j===3&&a.score===59?'15 / 15 球 · 满分':j===2?seconds(a.t)+(a.failures?.length?' · 有淘汰':''):j===4?'完赛 '+a.n+' / '+a.total+' 轮':j===5?'未计裁判分':full?a.n+' / '+a.total+' 球':'独立扰动测试'
    return '<div><span>'+titles[j]+'</span><b class="'+(a.invalid||full&&j===0&&a.sourceVersion===11||j===4&&a.n<a.total?'alert':'ok')+'">'+value+'</b><i>'+label+'</i></div>'
 }).join('')
 $('#date').textContent=combo?'不计入实测成绩':time(d)+' 更新'
 $('#version').textContent=combo?'动作编排':'迭代 '+ver(d.version)
 $('.grid').hidden=$('#history').hidden=false
 $('#legacyinfo').hidden=full
 $('#fullinfo').hidden=!full
 historyTable(i)
 if(combo)showPreview();else if(full)fullStats(i);else legacyStats(i)
 if(liveMotion)raceDetail(liveMotion)
 if(series){
    const lead=document.createElement('div')
    lead.className='raceSummary'
    lead.textContent=['第一轮','第二轮','第三轮'][series.indexOf(eventMovie)]+' · '+seconds(eventMovie.time)+' 命中 · '+eventMovie.taps+' 拍 · 折算 '+seconds(eventMovie.adjusted)
    $('.metrics').prepend(lead)
    const controls=$('#runChoices')
    controls.replaceChildren()
    for(const [j,row]of series.entries()){
        const b=document.createElement('button')
        b.type='button';b.className='trialCols';b.setAttribute('aria-pressed',String(row===eventMovie))
        b.setAttribute('aria-label','第 '+(j+1)+' 轮，'+seconds(row.time)+'，推进峰值 '+Math.round(row.peak)+' 牛，手球峰值 '+Math.round(row.hand)+' 牛，落地峰值 '+Math.round(row.landing)+' 牛')
        for(const v of ['第'+(j+1)+'轮',String(Math.round((row.time+1.e-9)*1000)/1000),Math.round(row.peak),Math.round(row.hand),Math.round(row.landing)]){
            const cell=document.createElement('span');cell.textContent=v;b.append(cell)
        }
        b.onclick=()=>{raceModes[i]=['latest','history','third'][j];chosen=true;show(i);video.scrollIntoView({block:'center'})}
        controls.append(b)
    }
    $('#runExplain').textContent='表中力值均为峰值。默认回放第二轮，较最快一轮多用 '+Math.round((series[1].time-series[0].time)*1000)+' 毫秒，推进峰值降低 '+Math.round(series[0].peak-series[1].peak)+' N。当前轮有 '+eventMovie.capped+' 个 0.5 毫秒积分步触及力矩上限，未在实机验证。'
    $('#hint').textContent='同场地、同一初始球位，三个筛选方案各跑一轮。下表按三轮中最快修正时间比较。'
 }
 $('#relay').hidden=i!==0||!full
 $('#official').href=i===5?'https://rba.gdppnet.com/#/match/news/138':'https://rba.gdppnet.com/#/match/event/detail/'+[3,1,4,2,1881][i]
 $('#spacing').hidden=i!==2||!full
 $('#fifty').hidden=i!==3||!full
 if(i!==3||!full)$('#attempts').pause()
 else if(!$('#attempts').src)loadFifty()
 $('#styleBox').hidden=i!==1||!full
 if(i!==1||!full)$('#formVideo').pause()
 if(i!==0||!full)$('#chain').pause()
 const a=d[keys[i]], invalid=Boolean(!liveMotion&&!combo&&full&&a.invalid)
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
 const single=i===2&&selectedHand!=='both'&&handSet
 const fast=single&&selectedHand.startsWith('fast')
 const folder=fast?'fast':full?'single':'fixed_single'
 const mediaBase=location.hostname.endsWith('.chatgpt.site')?origin:src
 const singleData=single?handSet[folder][selectedHand]:null
 const mediaPath=combo?mediaBase+'combo':single?mediaBase+(singleData.file||folder+'-'+selectedHand):mediaBase+(full?'full-':'fixed-')+keys[i], stamp='?v='+encodeURIComponent(d.date)
 if(single){
    const m=singleData,tag=(fast||m.held||m.freePickup)?m.label:selectedHand==='left'?'左手':'右手'
    if(m.verified_at){$('#version').textContent='专项复测';$('#date').textContent=m.verified_at.slice(0,16).replace('T',' ')+' 更新'}
    $('.metrics').innerHTML='<div><div class="row"><h2>'+tag+(fast?' · 单机测试':' · 单手拍球')+'</h2><span class="meta">300 秒</span></div><div class="big">'+m.n+'<span> 次</span></div><div class="delta">每秒 '+(m.n/300).toFixed(2)+' 次有效拍球</div></div><div class="stats"><div>触球 '+m.total+' 次</div><div>反弹高度下界 '+(m.rebound.minimum_lower_bound_m*100).toFixed(1)+' cm</div><div>躯干最大倾角 '+m.tilt+'°</div></div><p class="note">'+escapeHTML(m.details)+'</p>'
    $('#historytitle').textContent=tag+'专项记录'
    $('#history thead').innerHTML='<tr><th>用手</th><th>有效次数</th><th>比赛时间</th><th>数据</th></tr>'
    $('#history tbody').innerHTML='<tr><td>'+tag+'</td><td>'+m.n+'</td><td>300 秒</td><td><a download="hand.json" href="'+fileURL(m)+'">下载</a></td></tr>'
    $('#export').href=m.held?'held-'+selectedHand.replace('Held','')+'.json':fileURL(m)
    if(m.held){
        const stats=m.info
        const note=document.createElement('div')
        note.className='meta'
        note.style.marginTop='10px'
        note.textContent='开场双脚在直径 50 厘米的圈内。双手在松开前已经持球，此段不含自主捡球。最大膝屈曲 '+stats.peak_knee.toFixed(1)+'°，脚漂 '+(stats.slip*1000).toFixed(2)+' 毫米。'
        $('.metrics').append(note)
        $('#history tbody a').href=$('#export').href
        $('#groundMethod').textContent='上方从双手持球开始，无辅助杆。下方从双脚预先就位、球在地面开始。'
    }
    $('#hint').textContent='各模式单独计数。当前成绩总览保留交替运球纪录。'
 }
 const feed=liveMotion||eventMovie||directFilm
 const compact=feed?.lite&&(matchMedia('(max-width: 860px)').matches||navigator.connection?.saveData)
 const fresh=feed&&mediaBase+feed.media.src
 video.poster=feed?fresh+'.jpg?v='+feed.media.sha:mediaPath+'.jpg'+stamp
 $('#view').hidden=i>=3
 if(i<3)img.src=keys[i]+'-court.jpg'
 video.src=feed?(compact?mediaBase+'lite/'+feed.media.src+'.mp4?v='+feed.lite.digest:fresh+'.mp4?v='+feed.media.sha):mediaPath+'.mp4'+stamp
 if(i===5)$('#showDownload').href=video.src
 video.setAttribute('aria-label',liveMotion?liveMotion.title:titles[i]+(combo?'组合预演':'仿真回放'))
 updateClock()
 viewCourt(false)
 setRate()
 if((location.hash!=="#ground"||ground.hidden)&&(location.hash!=="#fullReturn"||current!==0)&&(chosen||!hasOpening))play()
}
tabs.forEach((b,i)=>{
 b.onclick=()=>{chosen=true;show(i)}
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
$('#groundClip').onplay=()=>{video.pause();detail.pause()}
video.addEventListener('play',()=>{if(!video.paused)$('#groundClip').pause()})
video.onplay=()=>$('#play').textContent='Ⅱ'
video.onpause=()=>$('#play').textContent='▶'
video.onloadedmetadata=()=>{
 setRate();updateClock()
 if(isCombo())$('#comboTime').textContent=seconds(video.duration)
}
video.onerror=()=>{
 const feed=liveMotion||eventMovie||directFilm
 if(feed&&video.src.includes('/lite/')){
   const active=!video.paused
   video.src=video.src.replace('/lite/','/').split('?')[0]+'?v='+feed.media.sha
   if(active)play()
   return
 }
 $('.msg').hidden=video.hidden
}
video.ontimeupdate=updateClock
let resumeSeek=null
seek.oninput=()=>{
 const t=+seek.value
 if(resumeSeek===null)resumeSeek=!video.paused
 selectShot(t,resumeSeek)
}
seek.onchange=()=>{resumeSeek=null}
$('#rate').onchange=()=>{speed=Number($('#rate').value);setRate()}
$('#view').onclick=()=>{viewCourt(img.hidden);if(!video.hidden)play()}
$('#fs').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen()
 else if($('.screen').requestFullscreen)$('.screen').requestFullscreen().catch(()=>{})
 else video.webkitEnterFullscreen?.()
}

function valid(d,type){
 if(!d||typeof d.date!=='string'||!/^[-T+:0-9.Z]+$/.test(d.date)||!Number.isFinite(Date.parse(d.date)))return false
 if(type==='legacy')return basic.every(k=>d[k]&&Number.isFinite(d[k].n)&&Number.isFinite(d[k].total)&&d[k].reason)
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
  const response=await fetch(src+(type==='full'?'full':'fixed')+'.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!response.ok)return
  const rows=(await response.json()).filter(r=>r.version>=7)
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
refreshRaceIndex()
refresh().then(()=>{if(remote)refresh(remote)})
setInterval(()=>{refresh(remote);refreshRaceIndex();window.dispatchEvent(new Event('rba-refresh'))},60000)


let gaitCount=0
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
 }catch{}
}
loadTraining()
if(remote)loadTraining(remote)
setInterval(()=>loadTraining(remote),30000)

// Experiment data stays on this device. Never replace a published replay.
;(()=>{
 const storageKey='rba.physics.v1', root=$('#physics'), msg=$('#snapshot')
 const groupButtons=Array.from(root.querySelectorAll('#fieldGroups button'))
 const defaults=[
  ['ball_diameter_m','球直径','m'],['ball_mass_kg','球质量','kg'],['gravity_z_m_s2','竖直重力','m/s²'],
  ['rim_height_m','上沿高度','m'],['rim_inner_diameter_m','篮圈内径','m']]
 const friction=[['滑动系数',''],['扭转系数','m'],['滚动系数','m']]
 const contact=[['时间常数','s'],['阻尼比','']]
 const vec=(k,label)=>[label,(k.endsWith('friction')?friction:contact).map(([name,unit],i)=>[k,name,unit,i])]
 const groups=[
  [['篮球与重力',defaults.slice(0,3)],['篮圈几何',defaults.slice(3)]],
  [vec('ball_friction','篮球摩擦'),vec('floor_friction','地面摩擦'),vec('ball_floor_solref','球与地面接触')],
  [vec('sole_friction','脚底摩擦'),vec('sole_solref','脚底接触'),vec('palm_friction','掌面摩擦'),vec('palm_solref','掌面接触'),vec('dribble_solref','原地运球左掌接触')]]
 const notes=['球直径需小于篮圈内径。竖直方向向上为正，重力取负值。','滑动、扭转、滚动系数均须非负。改变扭转或滚动系数后，球地摩擦采用六维接触。时间常数至少 0.001 秒，阻尼比须大于零。','这 12 项可编辑、保存和导出，用于本地整机仿真。网页中的三项实验没有机器人，修改此组不会改变试投结果。部分抓握动作单独设置摩擦。']
 const fields=[]
 let base, saved, running=false, resultKey='',revision=0,active=0
 const val=(p,f)=>f.i==null?p[f.k]:p[f.k][f.i]
 const normal=p=>JSON.stringify(p,null,2)
 const say=(text,error=false)=>{msg.textContent=text;msg.classList.toggle('labError',error)}
 const choose=i=>{
  active=i
  groupButtons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));$('#labGroup'+j).hidden=i!==j})
 }
 function build(){
  const block=$('#physicalValues')
  groups.forEach((sets,g)=>{
   const el=document.createElement('div')
   el.id='labGroup'+g
   for(const [title,controls] of sets){
    const box=document.createElement('fieldset')
    box.innerHTML='<legend>'+title+'</legend><div class="labInputs"></div>'
    for(const [k,name,unit,i] of controls){
     const label=document.createElement('label'),input=document.createElement('input')
     input.type='number';input.step='any';input.required=true
     input.name=k+(i==null?'':'_'+i)
     input.setAttribute('aria-label',title+' '+name+(unit?' '+unit:''))
     label.textContent=name+(unit?' · '+unit:'')
     label.append(input);box.lastElementChild.append(label)
     fields.push({k,i,input,g,name:title+' · '+name})
    }
    el.append(box)
   }
   const note=document.createElement('small');note.textContent=notes[g];el.append(note)
   block.append(el)
   groupButtons[g].onclick=()=>choose(g)
  })
  choose(active)
 }
 function validate(p){
  if(!p||typeof p!=='object'||Array.isArray(p))throw Error('请选择完整的 JSON 参数文件。')
  const keys=[...new Set(fields.map(f=>f.k))]
  if(Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k)))throw Error('配置字段与当前版本不符，请从导出的 JSON 文件开始编辑。')
  for(const f of fields){
   const a=p[f.k]
   if(f.i!=null&&(!Array.isArray(a)||a.length!==(f.k.endsWith('solref')?2:3)))throw Error(f.name+' 的向量长度不正确。')
   const v=val(p,f)
   let rule=''
   if(!Number.isFinite(v))rule='请填写有限数值'
   else if(f.k.endsWith('friction')&&v<0)rule='不得为负数'
   else if(f.k.endsWith('solref')&&f.i===0&&v<.001)rule='至少为 0.001 秒'
   else if(f.k.endsWith('solref')&&f.i===1&&v<=0)rule='必须大于零'
   else if(f.k==='gravity_z_m_s2'&&v>=0)rule='需为负值'
   else if(['ball_mass_kg','ball_diameter_m'].includes(f.k)&&v<=0)rule='必须大于零'
   else if(f.k==='rim_height_m'&&v<=.5)rule='需高于 0.5 米'
   else if(f.k==='rim_inner_diameter_m'&&(v>=1.2||v<=p.ball_diameter_m))rule='须大于球径且小于 1.2 米'
   if(rule)throw Object.assign(Error(f.name+'，'+rule+'。'),{field:f})
  }
  return p
 }
 function read(){
  const p={}
  for(const f of fields){
   const v=f.input.valueAsNumber
   if(f.i==null)p[f.k]=v
   else (p[f.k]??=[])[f.i]=v
  }
  return p
 }
 function changed(){
  revision++
  const p=read()
  let n=0
  for(const f of fields){
   const diff=val(p,f)!==val(base,f)
   f.input.classList.toggle('changed',diff);f.input.removeAttribute('aria-invalid')
   if(diff)n++
  }
  $('#draftInfo').textContent=(n?'已改 '+n+' 项':'当前基准')+(normal(p)===saved?' · 已保存':'')
  if(resultKey&&normal(p)!==resultKey)clearResult()
  try{validate(p);say(n?'草稿已更改。点击运行查看本地结果。':'当前为发布基准值。')}
  catch(e){e.field?.input.setAttribute('aria-invalid','true');say(e.message,true)}
 }
 function fill(p){validate(p);fields.forEach(f=>{f.input.value=val(p,f)});changed()}
 function checked(){
  try{return validate(read())}
  catch(e){say(e.message,true);if(e.field){choose(e.field.g);e.field.input.focus()}return null}
 }
 function clearResult(){
  resultKey='';$('#labChart').innerHTML='<p>参数已更改，重新运行后显示新的试投轨迹。</p>'
  $('#labReadings').replaceChildren();$('#labMode').textContent='待更新'
 }
 function graph(p,r){
  const xs=r.trajectory.map(a=>a[0]),lo=Math.min(-.3,...xs),hi=Math.max(3.85,...xs)
  const top=Math.max(2,r.peak+.3,p.rim_height_m+.85)
  const X=x=>40+390*(x-lo)/(hi-lo),Y=y=>225-208*y/top
  const h=p.rim_height_m,d=p.rim_inner_diameter_m
  const xy=r.trajectory.map(([x,y])=>X(x).toFixed(2)+','+Y(y).toFixed(2)).join(' ')
  const grid=[0,.5,1].map(t=>'<path d="M40 '+Y(top*t)+'H430" stroke="#476177" stroke-dasharray="3 4"/><text x="34" y="'+(Y(top*t)+5)+'" text-anchor="end">'+(top*t).toFixed(1)+'</text>').join('')
  const markers=[0,3].map(x=>'<text x="'+X(x)+'" y="247" text-anchor="middle">'+x+' m</text>').join('')
  $('#labChart').innerHTML='<svg viewBox="0 0 448 262" role="img" aria-label="球心试投轨迹，横轴为水平距离，纵轴为高度，单位米"><g font-size="14" fill="#d1e0ec">'+grid+markers+'</g><polyline points="'+xy+'" stroke="#ff9251" stroke-width="3.5" fill="none"/><path stroke="#d3e8f5" stroke-width="5" d="M'+X(3+.395+d/2-.225)+' '+Y(h+.75)+'V'+Y(h-.15)+'"/><path stroke="#53dcc2" stroke-width="4" d="M'+X(3-d/2)+' '+Y(h)+'H'+X(3+d/2)+'"/><circle cx="'+X(0)+'" cy="'+Y(1.55)+'" r="6" fill="#ff9251"/></svg>'
  const metric=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>'
  const hits=[r.rim?'篮圈':'',r.board?'篮板':'',r.mount?'支架':''].filter(Boolean).join('、')
  $('#labReadings').innerHTML='<dl>'+metric('反弹高度',r.rebound.toFixed(3)+' m')+metric('水平位移',r.slide.toFixed(3)+' m')+metric('试投结果',r.made?'命中':'未命中')+metric('水平末速',r.slideSpeed.toFixed(2)+' m/s')+metric('球心最高点',r.peak.toFixed(2)+' m')+metric('试投至落地',r.time.toFixed(2)+' s')+'</dl><p>橙线为球心轨迹，绿色为篮圈。'+(hits?'试投触及'+hits+'。':'试投未触及篮架。')+'</p>'
 }
 async function run(){
  const p=checked();if(!p||running)return
  const rev=revision
  running=true;$('#runPhysics').disabled=true;$('#labMode').textContent='MuJoCo 计算中…'
  say('正在加载本地物理引擎并计算，请稍候。')
  try{
   const {simulate}=await import('./lab.js')
   const result=await simulate(p)
   if(rev!==revision){clearResult();return}
   graph(p,result);resultKey=normal(p)
   $('#labMode').textContent=resultKey===normal(base)?'基准 · 本机实算':'草稿 · 本机实算'
   say('三项实验已完成。编辑参数后请重新运行。')
  }catch(e){clearResult();say('仿真失败。'+e.message,true);$('#labMode').textContent='计算失败';$('#labChart').innerHTML='<p>请检查参数和网络连接，再点击运行。</p>'}
  finally{running=false;$('#runPhysics').disabled=false}
 }
 $('#physicalValues').oninput=changed
 $('#runPhysics').onclick=run
 $('#savePhysics').onclick=()=>{
  const p=checked();if(!p)return
  try{localStorage.setItem(storageKey,normal(p));saved=normal(p);changed();say('已保存到本机。下次在此浏览器打开时将载入。')}
  catch{say('浏览器禁止本地存储，请改用导出 JSON。',true)}
 }
 $('#resetPhysics').onclick=()=>{
  fill(base);say('已恢复基准草稿。点击保存可替换本机记录。')
 }
 $('#config').onclick=()=>{
  const p=checked();if(!p)return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([normal(p)],{type:'application/json'}))
  link.download='physics.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 }
 $('#importPhysics').onclick=()=>$('#physicsFile').click()
 $('#physicsFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
   if(file.size>65536)throw Error('文件超过 64 KB。')
   fill(JSON.parse(await file.text()));say('已载入本机草稿。点击保存可保留本次导入。')
  }catch(err){say('导入失败，已保留当前参数。'+(err instanceof SyntaxError?'JSON 格式有误。':err.message),true)}
 }
 async function loadBaseline(){
  try{
   const res=await fetch('physics.json',{cache:'no-store'})
   if(!res.ok)throw Error()
   base=validate(await res.json());fill(base);$('#labEditor').hidden=false
   try{
    const data=localStorage.getItem(storageKey)
    if(data){fill(JSON.parse(data));saved=normal(read());changed();say('已载入本机保存的配置。')}
   }catch{say('本机配置无法读取，已载入发布基准。')}
  }catch{say('基准文件暂时无法读取，将自动重试。',true);setTimeout(loadBaseline,15000)}
 }
 build();loadBaseline()
 if(location.hash==='#physics')root.open=true
})()

const chain=$('#chain')
const directNote=$('#passDescription').textContent
$('#chainType').onchange=()=>{
 const bounce=$('#chainType').value==='bounce'
 const media=(location.hostname.endsWith('.chatgpt.site')?origin:'')+(bounce?'bounce':'full-relay')
 chain.poster=media+'.jpg';chain.src=media+'.mp4';chainSpeed()
 $('#passDescription').textContent=bounce?'三机连续配合。A 向下拍传，6.949 秒球触地，B 双手接稳后直传 C。三台分别稳接 1.49、1.16、1.27 秒。回传到目标面时高 1.24 米，速度 4.96 米/秒。此为协调训练，未认证比赛合法性。':directNote
 video.pause();chain.play().catch(()=>{})
}
function chainSpeed(){chain.playbackRate=Number($('#chainRate').value)}
chain.onloadedmetadata=chainSpeed;chainSpeed();$('#chainRate').onchange=chainSpeed
chain.onplay=()=>video.pause()
video.addEventListener('play',()=>{if(!video.paused)chain.pause()})
fetch('angles.json').then(r=>r.json()).then(data=>{
 const nearest=(key,v,arr)=>arr.reduce((a,b)=>Math.abs(b[key]-v)<Math.abs(a[key]-v)?b:a)
 function aim(){
   const v=Number($('#direction').value),rad=v*Math.PI/180
   const x=220+122*Math.sin(rad),y=139-122*Math.cos(rad)
   for(const [sel,u,w] of [['#dot','cx','cy'],['#ray','x2','y2']]){$(sel).setAttribute(u,x);$(sel).setAttribute(w,y)}
   const a=nearest('deg',v,data.incoming.records),b=nearest('angle',v,data.outgoing)
   $('#degree').textContent='方向 '+v.toFixed(1)+'°'
   $('#probe').textContent='最近接球样本 '+a.deg+'°，双手持稳 '+a.hold.toFixed(3)+' 秒。最近回传样本 '+b.angle+'°，高度 '+b.height.toFixed(2)+' 米，横向偏差 '+Math.abs(100*b.lateral).toFixed(1)+' 厘米。'
 }
 $('#direction').oninput=aim;aim()
})

const form=$('#formVideo')
function stylePlay(){form.playbackRate=Number($('#formRate').value)}
function styleSelect(){
 let i=Number($('#formChoice').value)
 $('#styleText').textContent=['屈膝约 1.2 厘米，连续举球。','转向后先停稳再举球，停顿约 0.12 秒。','低位取球，屈膝下沉后蹬伸出手。','缩短举球幅度，肘部贴近身体。'][i]+' 180 秒仿真 13 投 13 中，38 分。'
 form.src=(location.hostname.endsWith('.chatgpt.site')?origin:'')+'form-'+i+'.mp4'
 stylePlay()
}
form.onloadedmetadata=stylePlay
form.onplay=()=>video.pause()
video.addEventListener('play',()=>form.pause())
$('#formRate').onchange=stylePlay
$('#formChoice').onchange=()=>{styleSelect();form.play().catch(()=>{})}
styleSelect()

fetch('widths.json').then(r=>r.json()).then(data=>{
 const grid=data.filter(x=>!x.adaptive), long=data.filter(x=>x.adaptive&&x.ok).sort((a,b)=>b.n-a.n)
 for(const [key,id] of [['width','#stance'],['span','#spread']]){
    $(id).innerHTML=[...new Set(grid.map(x=>x[key]))].sort().map(x=>'<option value="'+x+'">'+ +(x*100).toFixed(1)+' cm</option>').join('')
    $(id).value=key==='width'?'0.19':'0.29'
    $(id).onchange=quick
 }
 function quick(){
    const row=grid.find(x=>x.width===Number($('#stance').value)&&x.span===Number($('#spread').value))
    $('#quickRun').textContent='该组合 '+row.t+' 秒内有效拍球 '+row.n+' 次，实测平均换手跨度 '+(row.observed*100).toFixed(1)+' cm，起始脚位距圆边 '+(row.initial*1000).toFixed(1)+' mm。'
 }
 quick()
 $('#widthRows').innerHTML=long.slice(0,6).map(x=>'<tr><td>'+ +(100*x.width).toFixed(1)+' cm</td><td>'+(x.goal_min*100).toFixed(1)+'–'+(x.goal_max*100).toFixed(1)+' cm</td><td>'+x.n+' 次</td><td>'+x.t+' 秒</td></tr>').join('')
 $('#wideFailures').textContent='共 '+data.length+' 组。'+data.filter(x=>!x.ok).map(x=>x.tag+' 在 '+x.t+' 秒停止（'+(x.reason==='ball_boundary'?'球出界':x.reason)+'）').join('；')
})

let selected50=0,list50=[]
const shots50=$('#attempts')
function rate50(){shots50.playbackRate=Number($('#speed50').value)}
$('#speed50').onchange=shots50.onloadedmetadata=rate50
function position50(){
 const o=list50[Math.min(49,Math.floor(shots50.currentTime/2.6))]
 if(!o)return
 $('#num50').textContent='第 '+o.number+' 球 · '+(o.ok?'命中':'未中')
 document.querySelectorAll('#slots button').forEach((btn,i)=>btn.classList.toggle('now',i+1===o.number))
}
shots50.ontimeupdate=position50
let loading50=null
async function loadFifty(target){
 if(loading50&&loading50.h===$('#height50').value&&!target)return
 if(loading50)loading50.abort()
 const ctl=new AbortController();loading50=ctl
 ctl.h=$('#height50').value
 try{
 const h=$('#height50').value,id=++selected50
 const path=(location.hostname.endsWith('.chatgpt.site')?origin:'')+'three-'+h
 const notes={
 newA:'快速决策 A · 50 球共试算 105 个候选，平均 48.94 毫秒，最慢 179.63 毫秒。',
 newB:'快速决策 B · 50 球共试算 102 个候选，平均 57.24 毫秒，最慢 129.64 毫秒。',
 fresh1:'独立新测 A · 50 球共评估 190 个动作候选。',
 fresh2:'独立新测 B · 50 球共评估 193 个动作候选。',
 check:'修正前 · 第 43 球未中。此后该批用于校准，未计入两批新测。',
 calibration:'修正后 · 相同的 50 个球位重新测试，第 43 球经转腰微调命中。',
 '270':'训练批次 · 同环境旧方案重跑命中 48 球，新动作库命中 50 球。',
 '260':'2.60 米篮筐保留旧版独立 50 球测试。'
 }
 $('#splitNote').textContent=notes[h]
 shots50.pause()
 const r=await fetch(path+'.json',{cache:'no-store',signal:ctl.signal})
 if(!r.ok)throw Error('shots data')
 const data=await r.json()
 if(id!==selected50)return
 list50=data.flatMap(g=>g.trials)
 $('#hit50').textContent='命中 '+count(list50)+' / 50 球　·　'+pct(list50)+'%'
 $('#bar50').innerHTML=[45,0,-45].map((a,i)=>{const b=list50.filter(x=>x.angle===a);return '<div class="bar"><span>'+['左侧 45°','正中','右侧 45°'][i]+'</span><div><i style="width:'+pct(b)+'%"></i></div><b>'+count(b)+' / '+b.length+'</b></div>'}).join('')
 $('#slots').replaceChildren(...list50.map(o=>{
   const btn=document.createElement('button');btn.className=o.ok?'':'missed';btn.textContent=o.number
   btn.title=o.ok?'命中':'未中';btn.onclick=()=>{const seekShot=()=>{if(id!==selected50)return;shots50.currentTime=o.video_start+.001;position50();shots50.play().catch(()=>{})};if(shots50.dataset.h===h&&shots50.readyState>=1)seekShot();else shots50.addEventListener('loadedmetadata',seekShot,{once:true})};return btn
 }))
 $('#json50').href=path+'.json';shots50.poster=path+'.jpg';const old=shots50.src
 const film=await fetch(path+'.mp4',{signal:ctl.signal})
 if(!film.ok)throw Error('shots film')
 const blob=await film.blob()
 if(id!==selected50)return
 shots50.src=URL.createObjectURL(blob)
 shots50.dataset.h=h
 if(old.startsWith('blob:'))URL.revokeObjectURL(old)
 rate50();position50()
 if(Number.isInteger(target))$('#slots').children[target-1]?.click()
 }catch(e){
    if(e.name!=='AbortError'&&loading50===ctl)$('#splitNote').textContent='无法读取本批视频，请重新选择批次。'
 }finally{if(loading50===ctl)loading50=null}
}
const shotBatch=new URLSearchParams(location.search).get('shots')
if([...$('#height50').options].some(o=>o.value===shotBatch))$('#height50').value=shotBatch
$('#height50').onchange=()=>loadFifty()
for(const btn of document.querySelectorAll('[data-compare]'))btn.onclick=()=>{
 $('#height50').value=btn.dataset.compare
 if(shots50.dataset.h===btn.dataset.compare&&!loading50)$('#slots').children[42].click()
 else loadFifty(43)
 shots50.scrollIntoView({block:'center'})
}

;(()=>{
 const load=$('#loadDetail')
 load.ontoggle=async()=>{
    if(!load.open||load.dataset.ready)return
    try{
        const response=await fetch('dribble-load.json',{cache:'no-store'})
        const audit=await response.json()
        if(!audit.contact_match||audit.n!==handSet?.fast?.fastLeft?.n)throw Error('different run')
        const tbody=$('#loadRows');tbody.replaceChildren()
        for(const part of audit.sections){
            const tr=document.createElement('tr')
            for(const val of [part.begin+'–'+(part.begin+10)+' 秒',part.n+' 次',part.limit_percent.toFixed(2)+'%',part.foot_unloaded_ms+' ms',part.peak_hand_N.toFixed(0)+' N']){
                const cell=document.createElement('td');cell.textContent=val;tr.append(cell)
            }
            tbody.append(tr)
        }
        load.dataset.ready='1'
    }catch(e){$('#loadRows').innerHTML='<tr><td colspan="5">未能加载同一回放的记录，请刷新页面。</td></tr>'}
 }
})()

async function loadCameraStudy(){
 const img=$('#sensorPreview')
 if(img.dataset.loaded)return
 img.src='vision-input.png'
 try{
    const r=await fetch('vision.json',{cache:'no-store'})
    if(!r.ok)throw Error('vision')
    const a=await r.json()
    const t=a.demo
    const fmt=x=>x.toFixed(2)
    $('#sensorOffset').textContent='本段取自较大偏差组第一例。修正前误差 '+fmt(t.raw.error_mm)+' 毫米，修正后 '+fmt(t.corrected.error_mm)+' 毫米。机器人将球心抬升至 '+a.clip.end_height.toFixed(3)+' 米。'
    $('#rgbTable').replaceChildren()
    const names={aligned:'无偏移',nominal:'轻微',shifted:'较大'}
    for(const p of a.profiles){
        const tr=document.createElement('tr')
        for(const val of [names[p.profile],p.baseline.ok+' → '+p.revised.ok,fmt(p.baseline.error_mm[1])+' → '+fmt(p.revised.error_mm[1])+' mm']){
           const td=document.createElement('td')
           td.style.padding='8px 5px';td.textContent=val;tr.append(td)
        }
        $('#rgbTable').append(tr)
    }
    img.dataset.loaded='1'
    loadSizeStudy()
 }catch(e){$('#sensorOffset').textContent='配对记录暂时无法加载。'}
}

async function loadSizeStudy(){
 const blurb=$('#stressDescription')
 try{
   const res=await fetch('vision-size.json',{cache:'no-store'})
   if(!res.ok)throw Error('weight')
   const {matrix}=await res.json()
   const total=matrix.reduce((a,b)=>a+b.n,0)
   const passed=matrix.reduce((a,b)=>a+b.passed,0)
   const forces=matrix.map(x=>x.grip_max_N)
   blurb.textContent='在较大标定偏差下，9 种球共通过 '+passed+' / '+total+' 次取球。各组合双手接触法向力之和的峰值为 '+Math.min(...forces).toFixed(1)+' 至 '+Math.max(...forces).toFixed(1)+' 牛。'
   const body=$('#weightTable')
   body.replaceChildren()
   for(const cm of [69,70,71]){
      const row=body.insertRow()
      for(const value of [cm+' 厘米',...[470,485,500].map(g=>{
          const t=matrix.find(x=>x.cm===cm&&x.grams===g)
          return t.passed+' / '+t.n
      })]){
          const cell=row.insertCell();cell.style.padding='8px 5px';cell.textContent=value
      }
   }
 }catch(e){blurb.textContent='球规格测试记录暂时无法加载。'}
}
