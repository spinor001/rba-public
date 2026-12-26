(async()=>{
 const $=id=>document.getElementById(id)
 const video=$('cubeVideo'),mode=$('mode'),rate=$('videoRate'),download=$('videoDownload')
 const host=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 const hands=document.querySelectorAll('[data-hand]')
 if(['#touch','#palmControl','#palmGpuSeries'].includes(location.hash))video.autoplay=false
 function setRate(){
   video.defaultPlaybackRate=video.playbackRate=Number(rate.value)
 }
 function switchVideo(){
   const key=mode.value,label=mode.selectedOptions[0].textContent
   for(const button of hands)button.setAttribute('aria-pressed',String(button.dataset.hand===key))
   if(video.dataset.hand===key)return
   $('tapMovie').pause()
   video.dataset.hand=key
   $('videoError').hidden=true
   const file='cube-'+key
   video.setAttribute('aria-label','测试 1 · '+label+'复原三阶魔方仿真回放')
   video.poster=host+file+'.jpg?v=feedback2'
   video.src=host+file+'.mp4?v=feedback2'
   download.href=video.src
   download.download=file+'.mp4?v=feedback2'
   download.querySelector('span').textContent='下载'+label+'视频'
   setRate()
   if(!['#touch','#palmControl','#palmGpuSeries'].includes(location.hash)||document.activeElement?.matches('[data-hand],#mode'))video.play().catch(()=>{})
 }
 video.muted=true
 video.addEventListener('error',()=>{$('videoError').hidden=false})
 video.addEventListener('loadedmetadata',setRate)
 rate.onchange=setRate
 mode.addEventListener('change',switchVideo)
 for(const button of hands)button.onclick=()=>{
   if(button.dataset.hand===mode.value)return
   mode.value=button.dataset.hand
   mode.dispatchEvent(new Event('change'))
 }
 const choice=new URLSearchParams(location.search).get('hand')
 if(['both','left','right'].includes(choice))mode.value=choice
 switchVideo()
 const [cube,tests,palm]=await Promise.all(['cube_eval','contact_results','palm-feedback'].map(async name=>{
   const response=await fetch(name+'.json',{cache:'no-store'})
   return response.json()
 }))
 $('status').hidden=true
 const colors={U:'#fff',D:'#ffdf34',R:'#f54a43',L:'#ff8a30',F:'#0ab37b',B:'#3688ef'}
 const test=$('case'),slider=$('slider')
 for(let i=0;i<10;i++)test.add(new Option('测试 '+(i+1),i))
 let item,timer
 function draw(){
   const i=Number(slider.value),s=item.frames[i],step=item.steps[i-1]
   $('net').innerHTML=[[2,1],[3,2],[2,2],[2,3],[1,2],[4,2]].map(([x,y],j)=>'<div style="grid-column:'+x+';grid-row:'+y+'">'+[...s.slice(9*j,9*j+9)].map(c=>'<i style="background:'+colors[c]+'"></i>').join('')+'</div>').join('')
   $('step').textContent=i===0?'初始状态 · 已打乱 20 步':i+' / '+item.steps.length+'　'+step[0]+'　实测 '+step[1].toFixed(2)+'°'+(step[2]?'':' · 转层异常')+(i===item.steps.length?(item.ok?' · 已复原':' · 未复原'):'')
   if(i===item.steps.length)stop()
 }
 function stop(){clearInterval(timer);timer=null;$('auto').textContent='播放'}
 function select(){
   stop()
   const m=cube.modes[$('mode').value]
   const trials=palm.test.filter(x=>x.mode===mode.value),r=trials[Number(test.value)]
   const original=m.cases[r.case]
   item={frames:original.frames.slice(0,r.moves+1),steps:r.angles.map((angle,i)=>[original.steps[i][0],angle,true]),ok:r.ok}
   $('accuracy').textContent='掌内复原 '+trials.filter(x=>x.ok).length+' / '+trials.length+' 组。本组转层 '+r.moves+' 次，翻面 '+r.rolls+' 次，模拟用时 '+r.duration.toFixed(2)+' 秒。完全脱离手部接触 '+r.lost+' 个仿真步。'
   slider.max=item.steps.length;slider.value=0;draw()
 }
 $('mode').onchange=test.onchange=select
 slider.oninput=()=>{stop();draw()}
 $('next').onclick=()=>{stop();slider.stepUp();draw()}
 $('prev').onclick=()=>{stop();slider.stepDown();draw()}
 $('auto').onclick=()=>{
   if(timer)return stop()
   if(slider.value===slider.max)slider.value=0
   $('auto').textContent='暂停';timer=setInterval(()=>{slider.stepUp();draw()},480)
 }
 select()
 const row=a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 Promise.resolve(palm).then(({stats})=>{
   const labels={left:'左手',right:'右手',both:'双手'}
   $('palmStats').innerHTML=Object.entries(labels).map(([key,label])=>{
     const {original:a,revised:b}=stats[key]
     return row([label,a.success+' → '+b.success,a.angle.toFixed(2)+'° → '+b.angle.toFixed(2)+'°',a.time.toFixed(1)+' → '+b.time.toFixed(1)+' 秒'])
   }).join('')
   function describe(){
     const s=stats[mode.value],a=s.original,b=s.revised
     $('stressNote').textContent=labels[mode.value]+'复原 '+b.success+' / 100 组。在两次均复原的 '+s.n+' 组里，平均转层误差下降 '+(100*(1-b.angle/a.angle)).toFixed(1)+'%，平均'+(a.time>b.time?'快':'慢')+' '+Math.abs(a.time-b.time).toFixed(2)+' 秒。'
     $('activeDuration').textContent='计时 '+b.time.toFixed(2)+' 秒'
     $('activeChange').textContent='比上一版节省 '+(100*(1-b.time/a.time)).toFixed(1)+'% 的时间'
     $('activeAngle').textContent=b.angle.toFixed(3)+'°'
   }
   mode.addEventListener('change',describe);describe();$('stress').hidden=false
 }).catch(()=>{$('stress').hidden=true})
 $('transfer').innerHTML=cube.ball.map((r,i)=>row([i?'魔方补偿':'原单指控制',r.fixed.success+' / 200',r.tuned.success+' / 200<br>'+r.tuned.delay_ms+' ms'])).join('')
 $('decision').textContent=cube.ball[1].tuned.success>cube.ball[0].tuned.success?'单指测试出现改善，需全身复核。':'本轮补偿未提升下拍成功率，篮球赛程保留原控制器。'
 function rank(){
   const dr=$('task').value==='dribble',pair=$('task').value==='pair'
   const list=tests[dr?'dribble':'pass'][$('noise').value].filter(x=>x.pair===pair)
   const a=list[0]
   $('summary').textContent='本组领先　'+a.name+'　'+a.hits+' / '+a.n+'（'+(100*a.hits/a.n).toFixed(1)+'%）'
   $('rows').innerHTML=list.map(r=>row([r.name,r.hits+' / '+r.n,r.error_m==null?'—':(100*r.error_m).toFixed(2)+' cm',r.duration==null?'—':(r.duration*1000).toFixed(1)+' ms',r.repeat])).join('')
   $('ranking').scrollTop=0
   $('method').textContent=(dr?'一次下拍后，球触地反弹至球心高 74 厘米时距中心小于 8 厘米。同成功数按用时排序。':'从出球区推向 2.5 米处，高 1.24 米的目标，中心偏差小于 15 厘米。同成功数按偏差排序。')+'平均数只统计成功样本。'
 }
 $('task').onchange=$('noise').onchange=rank;rank()
})().catch(e=>{document.getElementById('status').textContent='实验记录加载失败，请刷新。';console.error(e)})

;(async()=>{
  'use strict'
  const $=id=>document.getElementById(id)
  const page=$('touch'),movie=$('tapMovie'),cube=$('cubeVideo')
  const host=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
  const res=await fetch('pad-study.json',{cache:'no-store'})
  if(!res.ok)throw Error('试验记录暂不可用')
  const data=await res.json()
  const labels={fixed:'固定指位',cube:'沿用魔方反馈',shared:'统一调整',bias:'只调偏移',specific:'分手型调整'}
  let hand='left',suite='wide',mask=data.demo,view='specific',key='',handle,serial=0,blobURL
  const sideText=()=>hand==='left'?'左手':'右手'
  const pretty=e=>e===null?'—':(100*e).toFixed(2)+' cm'
  const tableRow=(body,values)=>{
     const tr=body.insertRow()
     for(const v of values){
       const cell=tr.insertCell()
       if(v instanceof Node)cell.append(v)
       else cell.textContent=v
     }
     return tr
  }
  function updateRows(){
    const incoming=data.suites[suite][hand],cards=incoming.rows
    const ordered=[...cards].sort((a,b)=>b.scores.specific.ok-a.scores.specific.ok||
      (a.scores.specific.error??Infinity)-(b.scores.specific.error??Infinity)||a.mask-b.mask)
    const table=$('padRank');table.replaceChildren()
    for(const card of ordered){
       const d=card.scores.specific
       const btn=document.createElement('button');btn.textContent=card.name
       btn.onclick=()=>{mask=card.mask;updateChoice();$('tapSelectors').scrollIntoView({block:'center'})}
       tableRow(table,[btn,d.ok+' / '+incoming.n,pretty(d.error),Math.round(d.peak)+' N'])
    }
    $('allPads').scrollTop=0
    const pick=cards[data.preselected-1],demo=cards[data.demo-1]
    $('tapPreset').textContent='训练后按校验集预选的组合是'+pick.name+'。在本组新来球中通过 '+pick.scores.specific.ok+' / '+incoming.n+' 次。此前重点观察的'+demo.name+'通过 '+demo.scores.specific.ok+' 次。复测结果无法保证其他来球或真实硬件的成功率。'
    updateChoice()
  }
  function updateChoice(){
     const sample=data.suites[suite][hand],card=sample.rows[mask-1],d=card.scores.specific
     for(const b of page.querySelectorAll('[data-bit]')){
        const code=Number(b.dataset.bit)
        b.setAttribute('aria-pressed',String((mask&code)>0));b.disabled=code===mask
     }
     for(const b of page.querySelectorAll('[data-palm]'))b.setAttribute('aria-pressed',String(b.dataset.palm===hand))
     for(const b of page.querySelectorAll('[data-shift]'))b.setAttribute('aria-pressed',String(b.dataset.shift===suite))
     $('padPick').value=[21,5,31,32,63].includes(mask)?String(mask):''
     $('padTitle').textContent=sideText()+' · '+(suite==='wide'?'常规扰动':'较大扰动')+' · '+card.name
     $('padScore').textContent=d.ok+' / '+sample.n
     $('padContrast').textContent='分手型调整后，原先未通过的来球有 '+card.recovered+' 次转为通过，另有 '+card.lost+' 次从通过变为未通过。'
     const rows=$('tapRows'),chart=$('padBars')
     rows.replaceChildren();chart.replaceChildren()
     for(const k of data.levels){
       const z=card.scores[k],tr=tableRow(rows,[labels[k],z.ok,pretty(z.error),Math.round(z.peak)+' N',z.repeat])
       tr.title='返回测量高度 '+z.reached+' 次，偏差第 95 百分位 '+pretty(z.p95)
       const div=document.createElement('div'),bar=document.createElement('i'),fill=document.createElement('b')
       const name=document.createElement('span'),number=document.createElement('span')
       name.textContent=labels[k];number.textContent=z.ok;fill.style.width=(100*z.ok/sample.n)+'%'
       bar.append(fill);div.append(name,bar,number);chart.append(div)
     }
     $('tapLimits').textContent='分手型调整后，全部选中部位实际触球 '+d.all_engaged+' 次。'+d.cap+' 次下拍触及单个接触点每轴 12 牛的横向驱动力上限，'+d.wrist_cap+' 次触及腕部上限。被动支撑产生的法向反力另计。'
  }
  function speeds(){
    movie.defaultPlaybackRate=movie.playbackRate=Number($('tapRate').value)
  }
  function showFrame(){
    const meta=data.clips[key]
    if(!meta)return
    const i=Math.min(meta.frames-1,Math.max(0,Math.floor(movie.currentTime*meta.fps+1e-5)))
    const phase=i<meta.first?'来球':i<=meta.last?'下拍':i<meta.switch?'离手':'反弹跟踪'
    $('tapPhase').textContent=phase+' · '+meta.times[i].toFixed(1)+' ms'
    for(const [el,label,j]of [['fThumb','拇指',0],['fMiddle','中指',2],['fLittle','小指',4]]){
       const f=meta.forces[i][j]
       $(el).textContent=label+' '+f.toFixed(1)+' N'
       $(el).classList.toggle('contact',f>0)
    }
  }
  const updateMovie=()=>{
    if(!movie.seeking)showFrame()
    if(!movie.paused&&movie.requestVideoFrameCallback)handle=movie.requestVideoFrameCallback(updateMovie)
  }
  async function film(autoplay=false){
      const next='touch-'+hand+'-'+view
      if(next===key)return
      movie.pause();key=next
      const rev=++serial
      for(const b of page.querySelectorAll('[data-tap-movie]'))b.setAttribute('aria-pressed',String(b.dataset.tapMovie===view))
      const clip=data.clips[key],out=clip.result
      $('tapSideTitle').textContent=sideText()+' · 拇指、中指和小指下拍'
      $('filmResult').textContent=labels[view]+'，这一次接触 '+(1000*out.contact).toFixed(1)+' 毫秒，离手时球向下 '+(-out.velocity).toFixed(2)+' 米/秒，回弹偏差 '+pretty(out.error)+'。'
      movie.poster=host+key+'.jpg';$('tapDownload').href=host+key+'.mp4'
      $('tapPhase').textContent='载入回放…'
      const url=host+key+'.mp4'
      try{
        const res=await fetch(url)
        if(!res.ok)throw Error('视频暂不可用')
        const body=await res.blob()
        if(rev!==serial)return
        if(blobURL)URL.revokeObjectURL(blobURL)
        blobURL=URL.createObjectURL(body)
        movie.src=blobURL
      }catch{
        if(rev!==serial)return
        movie.src=url
      }
      speeds();showFrame()
      if(autoplay)movie.play().catch(()=>{})
  }
  movie.addEventListener('play',()=>{
     cube.pause()
     if(handle&&movie.cancelVideoFrameCallback)movie.cancelVideoFrameCallback(handle)
     updateMovie()
  })
  cube.addEventListener('play',()=>movie.pause())
  movie.addEventListener('timeupdate',()=>{if(!movie.seeking)showFrame()})
  movie.addEventListener('seeked',showFrame)
  movie.addEventListener('loadedmetadata',speeds)
  $('tapRate').onchange=speeds
  $('padPick').onchange=e=>{mask=Number(e.target.value)||21;updateChoice()}
  for(const b of page.querySelectorAll('[data-bit]'))b.onclick=()=>{mask=(mask^Number(b.dataset.bit))||mask;updateChoice()}
  for(const b of page.querySelectorAll('[data-palm]'))b.onclick=()=>{hand=b.dataset.palm;updateRows();film(!movie.paused)}
  for(const b of page.querySelectorAll('[data-shift]'))b.onclick=()=>{suite=b.dataset.shift;updateRows()}
  for(const b of page.querySelectorAll('[data-tap-movie]'))b.onclick=()=>{view=b.dataset.tapMovie;film(true)}
  $('touchStatus').hidden=true
  $('touchBody').hidden=false
  updateRows()
  const observer=new IntersectionObserver(entries=>{
     if(entries.some(r=>r.isIntersecting)){film();observer.disconnect()}
  },{rootMargin:'240px'})
  observer.observe(movie)
  if(location.hash==='#touch'){cube.pause();page.scrollIntoView()}
})().catch(e=>{
  document.getElementById('touchStatus').hidden=false
  document.getElementById('touchStatus').textContent='手型对照记录暂时无法读取，请刷新页面。'
  console.error(e)
})

;(async()=>{
  const $=s=>document.getElementById(s)
  const read=async file=>{
    const r=await fetch(file+'.json',{cache:'no-store'})
    if(!r.ok)throw Error(file)
    return r.json()
  }
  const [a,g]=await Promise.all([read('pad-velocity'),read('pad-gpu')])
  const wrap=$('palmControl')
  const names={previous:'原掌面方案',aim:'仅改瞄准',wrist:'仅改手腕',combined:'预测与缓冲'}
  const side=k=>k==='left'?'左手':'右手'
  const pretty=x=>(x*1000).toFixed(2)+' mm'
  let band='shift'
  function update(){
    for(const b of wrap.querySelectorAll('[data-band]'))b.setAttribute('aria-pressed',String(b.dataset.band===band))
    const k=$('padPair').value
    const groups=a.rows.filter(x=>x.condition===band)
    const compare=$('palmResult'),table=$('palmGrid')
    compare.replaceChildren()
    table.replaceChildren()
    let missed=0,limits=0
    for(const x of groups){
       const z=x.table[k],prior=x.table.previous
       const div=document.createElement('div')
       const s=document.createElement('span'),h=document.createElement('strong'),p=document.createElement('p')
       s.textContent=side(x.side)+' · '+names[k]
       h.textContent=z.ok.toLocaleString('en-US')+' / 10,000'
       p.textContent='回弹偏差 '+pretty(z.error)+'，第 95 百分位 '+pretty(z.p95)+'。驱动力触顶 '+z.at_limit+' 次。'
       if(k!=='previous')p.textContent+=' 原方案触顶 '+prior.at_limit+' 次。'
       div.append(s,h,p);compare.append(div)
       missed+=a.n-z.ok;limits+=z.at_limit
    }
    for(const id of ['previous','wrist','aim','combined']){
       for(const x of groups){
          const row=table.insertRow(),z=x.table[id]
          for(const value of [names[id],side(x.side),z.ok,z.at_limit,pretty(z.error)])row.insertCell().textContent=value
       }
    }
    $('palmExplanation').textContent='本档左右手合计 '+missed+' 次未通过，'+limits+' 次驱动力触顶。两类记录可能重合。此处不推算耐力赛成绩。'
    const gpu=g.rows.filter(x=>x.condition===band)
    const changed=gpu.reduce((s,x)=>s+x.decisions_changed,0)
    const maximum=Math.max(...gpu.map(x=>x.errors_mm[2]))
    $('palmGpu').textContent='对“预测与缓冲”方案，RTX 5070 使用 MuJoCo Warp 并行积分，左右手各 10,000 次，每次 1,140 步。和 CPU 独立复算相比，本档有 '+changed+' 次通过判定不同。水平偏差读数最大相差 '+maximum.toFixed(2)+' 毫米。'
  }
  wrap.querySelectorAll('[data-band]').forEach(b=>b.onclick=()=>{band=b.dataset.band;update()})
  $('padPair').onchange=update
  update()
  wrap.hidden=false
  if(location.hash==='#palmControl')wrap.scrollIntoView()
})().catch(()=>{document.getElementById('palmControl').hidden=true})

;(async()=>{
  const box=document.getElementById('palmGpuSeries')
  const elem=id=>document.getElementById(id)
  const batch=elem('gpuBatch')
  const names={'observer':'原方案','cuda-cycle1':'准度优先','cuda-cycle2':'限力优先',longer:'只提早跟踪',refit:'只改反馈',early:'提早并调整'}
  let profile='outside'
  const options=['aligned','matched']
  const tables={}
  const format=x=>x.toLocaleString('en-US')
  for(const key of options){
     const file='pad-'+key+'.json'
     const res=await fetch(file,{cache:'no-store'})
     if(!res.ok)continue
     const test=await res.json()
     if(test.groups.length!==6)continue
     tables[key]=test
     batch.add(new Option('每组 '+format(test.count)+' 次',key))
  }
  if(!batch.options.length)return
  batch.hidden=batch.options.length<2
  function update(){
     const key=batch.value,report=tables[key]
     const eligible=report.groups.filter(x=>x.suite===profile)
     for(const b of box.querySelectorAll('[data-pair-key]'))b.setAttribute('aria-pressed',String(b.dataset.pairKey===profile))
     elem('parallelSave').href='pad-'+key+'.json'
     elem('gpuTrials').textContent='每只手、每档、每种方案各测 '+format(report.count)+' 次。MuJoCo Warp 在显卡上独立积分，每组输入相同。'
     const panel=elem('preControl')
     panel.hidden=elem('preExplanation').hidden=key!=='aligned'
     panel.replaceChildren()
     if(key==='aligned'){
       for(const e of eligible){
         const row=e.cases.early
         const card=document.createElement('div'),h=document.createElement('strong'),heading=document.createElement('span'),detail=document.createElement('p')
         heading.textContent=(e.side==='left'?'左掌':'右掌')+' · 提早并调整'
         h.textContent=format(row.hits)+' / '+format(row.n)
         detail.textContent='回弹偏差 '+row.median_mm.toFixed(2)+' 毫米，驱动力触顶 '+format(row.overload)+' 次。'
         card.append(heading,h,detail);panel.append(card)
       }
       elem('preExplanation').textContent='跟踪起点从预计触球前 50 毫秒提前到 98 毫秒，可用读数从 11 个增加到 23 个。下拍与反弹为一次试验，手腕只沿竖向运动。接续运球与全身耐力另测。'
     }
     const body=elem('cudaTable')
     body.replaceChildren()
     const result=[]
     for(const k of report.models){
        let missed=0,limited=0
        for(const item of eligible){
           const m=item.cases[k],tr=body.insertRow()
           if(item.side==='left')tr.className='pairBegin'
           for(const n of [(item.side==='left'?'左 · ':'右 · ')+names[k],format(m.n-m.hits),format(m.overload),m.median_mm.toFixed(1)+' mm',format(m.clean)])tr.insertCell().textContent=n
           missed+=m.n-m.hits;limited+=m.overload
        }
        result.push({name:names[k],missed,limited})
     }
     const best=column=>{
        const v=Math.min(...result.map(r=>r[column]))
        const tied=result.filter(r=>r[column]===v)
        return (tied.length===result.length?'全部方案':tied.map(x=>x.name).join('、'))+'（'+format(v)+' 次）'
     }
     elem('gpuAdvantage').textContent='左右手合计，失误最少的是'+best('missed')+'，触顶最少的是'+best('limited')+'。'
     const checks=report.groups.flatMap(g=>Object.values(g.cases).map(x=>x.audit))
     const n=checks.reduce((n,x)=>n+x.n,0),disagree=checks.reduce((n,x)=>n+x.cpu_diff_indices.length,0)
     let note='本批中另取 '+format(n)+' 条记录用 CPU 核对，覆盖全部 GPU 失误、临界球以及随机样本。共 '+format(disagree)+' 次通过判定不同，保留 GPU 原判。'
     if(key==='matched')note+=' 其中原方案左手加压档的第 9,344 球，CPU 测得 79.994 毫米，GPU 测得 80.003 毫米。按严格小于 80 毫米的门槛，本表记作失误。'
     elem('gpuCheck').textContent=note
  }
  for(const b of box.querySelectorAll('[data-pair-key]'))b.onclick=()=>{profile=b.dataset.pairKey;update()}
  batch.onchange=update
  update();box.hidden=false
  if(location.hash==='#palmGpuSeries'){
    document.getElementById('cubeVideo').pause()
    requestAnimationFrame(()=>box.scrollIntoView())
    const viewportWatcher=new ResizeObserver(()=>{
      if(location.hash==='#palmGpuSeries')box.scrollIntoView()
    })
    viewportWatcher.observe(document.getElementById('touch'))
    viewportWatcher.observe(document.getElementById('palmControl'))
    setTimeout(()=>viewportWatcher.disconnect(),4000)
    for(const evt of ['wheel','keydown','touchstart','pointerdown'])window.addEventListener(evt,()=>viewportWatcher.disconnect(),{once:true,passive:true})
  }
})().catch(e=>console.warn('GPU 复测记录无法载入',e.message))
