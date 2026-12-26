/* Full-body return is an engineering test, independent of match scoring. */
;(async function showReturns(){
  const get=id=>document.getElementById(id)
  const panel=get('fullReturn')
  if(!panel)return
  const query='return-study.json?v=19.1'
  const response=await fetch(query,{cache:'no-cache'})
  if(!response.ok)throw Error('Missing return study')
  const data=await response.json()
  const film=get('returnFilm'),rate=get('returnRate'),chooser=get('returnClip')
  const select=get('returnScores'),map=get('returnMap')
  const onMirror=location.hostname.endsWith('.chatgpt.site')
  const root=onMirror?'https://rba.spinor4d.com/':''
  const display=(ok,total)=>ok+' / '+total
  const pct=n=>Number(n.toFixed(1)).toString()
  const sets=data.caseSets
  const events={first:'接球',stable:'双手稳接',release:'回传',crossing:'到达目标面'}
  const names={front:'正面直传',side:'左右换向',across:'跨向 180°',bank:'击地跨向 180°',bounce:'击地转身'}
  const tests=[['anchors','固定方向'],['direct','直传扰动'],['floor','击地扰动']]
  const limits={both:'稳接不足',no_body:'非手部接触',bounces:'反弹次数',no_drop:'接触中断或二次触球',limits:'关节超限',feet:'单脚卸载',
     preparation_support:'准备阶段支撑',standing:'站姿',zone:'移位超限',released:'释放时序',return_hit:'回传偏离目标',still:'收势晃动',shell:'外壳干涉',coarse:'骨架干涉'}
  const held=!!data.holdout
  if(held){tests.push(['freshDirect','新样本直传'],['freshFloor','新样本击地'])}
  if(data.degreeSweep){tests.push(['rangeDirect','逐度直传'],['rangeFloor','逐度击地'])}
  function group(key){return sets[key]||data.holdout?.[key]||data.degreeSweep?.[key]}
  get('returnSubtitle').textContent='提前给定来球方向与类型，发球后 260 毫秒再次测量球的位置和速度。机器人用双手接住同一颗球，转向另一目标后回传。点击下方各组查看落点。'
  const grid=get('returnScores')
  if(tests.length>3)grid.classList.add('expanded')
  function drawPlot(key,title){
    const row=group(key)
    for(const b of select.children)b.setAttribute('aria-pressed',String(b.dataset.set===key))
    get('returnPlotTitle').textContent=title+' · '+display(row.ok,row.total)
    const parts=['<path d="M29 118H313 M171 7V229" stroke="#c4d3dc" stroke-dasharray="4 4"/>']
    for(const d of [15,10,5])parts.push('<circle cx="171" cy="118" r="'+(d*6)+'" stroke="'+(d===15?'#12887e':'#ccdae2')+'" fill="'+(d===15?'#b4e4d82d':'none')+'"/>')
    parts.push('<g font-size="12" fill="#566e82" text-anchor="middle"><text x="171" y="18">高 15</text><text x="171" y="225">低 15</text><text x="54" y="122">左 15</text><text x="288" y="122">右 15</text></g>')
    let other=0,none=0,worst=0
    for(const a of [...row.rows].sort((a,b)=>Number(b.ok)-Number(a.ok))){
      if(!a.point){none++;continue}
      worst=Math.max(worst,a.error)
      let x=171-600*a.point[1],y=118-600*(a.point[2]-data.aim[2])
      if(x<8||x>334||y<6||y>233){other++;continue}
      parts.push('<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="'+(a.ok?3.2:4.1)+'" fill="'+(a.ok?'#077e73':'#d8682e')+'" fill-opacity=".68" stroke="white" stroke-width=".65"><title>第 '+(a.id+1)+' 组，偏差 '+(a.error*100).toFixed(2)+' 厘米</title></circle>')
    }
    parts.push('<text x="171" y="249" text-anchor="middle" font-size="12" fill="#576d7f">绿色为全程通过，橙色为未通过</text>')
    map.innerHTML=parts.join('')
    let note=(key.startsWith('range')?'来球与回传角度相反，−90° 至 90° 每度一组。':'')+'最大落点偏差 '+(worst*100).toFixed(1)+' 厘米。'
    if(other||none)note+='图外 '+other+' 球，未到目标面 '+none+' 球。'
    if(row.ok!==row.total){
      const reasons=Object.entries(row.failures).map(([k,n])=>(limits[k]||k)+' '+n+' 次')
      note+=reasons.join('，')+'。同一球可有多个原因。'
    }else note+='每球双手稳接至少 '+Math.min(...row.rows.map(r=>r.hold)).toFixed(2)+' 秒。'
    get('returnDetail').textContent=note
  }
  for(const [key,title]of tests){
    const row=group(key),b=document.createElement('button')
    b.type='button';b.dataset.set=key
    b.append(document.createTextNode(title))
    const score=document.createElement('strong');score.textContent=display(row.ok,row.total);b.append(score)
    const note=document.createElement('span')
    note.textContent=(key.startsWith('fresh')?'独立复测':key.startsWith('range')?'相反方向':key==='anchors'?'标准来球':'开发样本')+' · '+pct(row.ok/row.total*100)+'%'
    b.append(note);b.onclick=()=>drawPlot(key,title);select.append(b)
  }
  drawPlot(...tests.find(([k])=>k===(held?'freshFloor':'floor')))
  for(const item of data.comparisons){
    const tr=document.createElement('tr')
    for(const s of [item.title,display(item.anchors,17),display(item.direct,64),display(item.floor,64),Math.round(item.directPeak)+' N']){
      const td=document.createElement('td');td.textContent=s;tr.append(td)
    }
    get('returnHistory').append(tr)
  }
  get('returnProof').textContent='RTX 5070 搜索接球和出手参数，CPU 以 2,000 Hz 完成整机复测。录像按每秒 50 帧抽取验证轨迹，五段共复算 '+data.torqueReplays.toLocaleString('zh-CN')+' 个仿真步。仅输入关节力矩和一次初始来球状态。固定方向与两组开发样本用于调参，均不代表现实成功率。'+(held?'新样本在冻结参数后测试，与开发样本使用不同的随机种子。':'')
  for(const clip of data.clips)chooser.add(new Option(names[clip.key],clip.key))
  let clip,seq=0,objectURL=null,pending=null
  const main=document.querySelector('.screen video'),chain=get('chain')
  function syncRate(){film.defaultPlaybackRate=film.playbackRate=Number(rate.value)}
  function phase(){
    if(!clip)return
    if(film.paused&&film.currentTime===0){get('returnPhase').textContent=names[clip.key];return}
    let label=film.currentTime<clip.launch?'准备':'来球'
    for(const [key,name]of Object.entries(events))if(film.currentTime>=clip[key]-.0001)label=name
    get('returnPhase').textContent=label+' · '+film.currentTime.toFixed(2)+' 秒'
  }
  function selectFilm(autoplay=false){
    const id=++seq
    film.pause()
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
    clip=data.clips.find(c=>c.key===chooser.value)
    const source=root+clip.file+'.mp4?v='+clip.torqueHash.slice(0,10)
    film.poster=clip.file+'.jpg?v='+clip.torqueHash.slice(0,10)
    film.src=source
    film.load()
    syncRate();phase();pending=null
    get('returnReadout').textContent='录像为固定方向样本。来球 '+clip.arrival+'° → 回传 '+clip.target+'°，双手稳接 '+clip.hold.toFixed(3)+' 秒，落点偏差 '+(clip.error*100).toFixed(2)+' 厘米，速度 '+clip.speed.toFixed(2)+' 米/秒。'
    if(autoplay)film.play().catch(()=>{})
    film.onloadedmetadata=()=>{if(id===seq)syncRate()}
  }
  async function jump(cue){
    const id=seq,at=Math.round(clip[cue]*clip.frameRate)/clip.frameRate
    const current=()=>{
      if(id!==seq)return
      film.pause();film.currentTime=at;syncRate();phase()
      get('returnPhase').textContent=events[cue]+' · '+clip[cue].toFixed(3)+' 秒'
    }
    film.pause()
    // A CDN without byte ranges still supports frame navigation via a local blob.
    if(!objectURL&&!pending){
      const src=film.src
      pending=fetch(src).then(r=>{if(!r.ok)throw Error('video unavailable');return r.blob()}).then(b=>{
        if(id!==seq)return
        objectURL=URL.createObjectURL(b)
        film.src=objectURL;film.preload='auto';film.load()
      }).catch(()=>{if(id===seq){film.preload='auto';film.load()}})
    }
    if(pending)await pending
    if(id!==seq)return
    if(film.readyState>=1)current()
    else film.addEventListener('loadedmetadata',current,{once:true})
  }
  rate.onchange=syncRate;chooser.onchange=()=>selectFilm(true)
  film.onplay=()=>{main?.pause();chain?.pause();syncRate()}
  for(const v of [main,chain])v?.addEventListener('play',()=>film.pause())
  film.ontimeupdate=phase
  get('returnSeek').addEventListener('click',e=>{if(e.target.dataset.cue)jump(e.target.dataset.cue)})
  new MutationObserver(()=>{if(get('relay').hidden)film.pause()}).observe(get('relay'),{attributes:true,attributeFilter:['hidden']})
  chooser.value='bank'
  selectFilm()
  panel.hidden=false
  const scroll=()=>{if(location.hash==='#fullReturn'&&!get('relay').hidden){main?.pause();panel.scrollIntoView({block:'start'})}}
  requestAnimationFrame(scroll)
  if(document.readyState!=='complete')window.addEventListener('load',scroll,{once:true})
})().catch(e=>{console.warn('全身回传数据暂不可用',e)})
