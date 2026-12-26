(async()=>{
 const $=id=>document.getElementById(id)
 const video=$('cubeVideo'),mode=$('mode'),rate=$('videoRate'),download=$('videoDownload')
 const host=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 const hands=document.querySelectorAll('[data-hand]')
 if(['#touch','#palmControl','#palmGpuSeries','#continuous','#materialStudy','#passBench'].includes(location.hash))video.autoplay=false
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
   if(!['#touch','#palmControl','#palmGpuSeries','#continuous','#materialStudy','#passBench'].includes(location.hash)||document.activeElement?.matches('[data-hand],#mode'))video.play().catch(()=>{})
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

;(async()=>{
  const $=id=>document.getElementById(id),box=$('continuous'),film=$('cycleMovie'),plot=$('cycleGraph')
  const base=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
  const request=await fetch('pad-continuous.json',{cache:'no-store'})
  if(!request.ok)return
  const series=await request.json()
  let mode='fifty',side='left',clip=null,src='',resource='',filmLoad=null,visible=false,token=0
  const data=series.phases,latest=data.at(-1)
  const legends={'bounce repetition':'重复触地','insufficient height':'高度不足','too soon':'回弹过早','touch repetition':'重复触球',descending:'下落中触球','height':'回弹过低','missed bounce':'两拍间未触地','invalid point':'接触位置异常',exit:'离手方向异常',interval:'间隔超时','missed ball':'未接到反弹球','lost laterally':'偏出掌面','return outside':'返回点超界',expired:'超时',contact:'接触异常',order:'时序错误'}
  const kinds={fifty:'常规 50 拍',hard:'较大扰动 50 拍',five:'5 分钟'}
  const display=k=>k==='left'?'左掌':'右掌'
  function table(){
    const header=$('cycleTitles')
    for(const title of ['项目','手','初始',...data.map((a,i)=>'第 '+(i+1)+' 版')]){
       const th=document.createElement('th');th.textContent=title;header.append(th)
    }
    for(const task of Object.keys(kinds)){
      for(const key of ['left','right']){
        const after=data.map(d=>d.tests[task][key].final)
        const first=data[0].tests[task][key].initial
        const row=$('cycleTotals').insertRow()
        row.insertCell().textContent=kinds[task];row.insertCell().textContent=display(key)
        for(const rec of [first,...after])row.insertCell().textContent=rec?rec.passed+' / '+rec.n:'未测'
        const bad=$('cycleFailures').insertRow()
        bad.insertCell().textContent=display(key)+' · '+kinds[task]
        bad.insertCell().textContent=Object.entries(after.at(-1).reasons).filter(([k])=>k!=='ok').map(([k,n])=>(legends[k]||k)+' '+n).join('，')||'无'
      }
    }
    $('setScope').textContent=data.map((g,i)=>'第 '+(i+1)+' 版训练 '+g.training.epochs+' 轮').join('，')+'。下表为完整通过组数 / 总组数。各版使用相同来球。'
    const a=latest.tests.five.left.final,b=latest.tests.five.right.final
    if(data.length>=2){
      const before=data[0].tests.five
      $('cycleTradeoff').textContent='第一版通过组的左、右掌中位数为 '+before.left.final.middle+' 和 '+before.right.final.middle+'。不同版本的通过组不完全相同。'
    }
    $('cycleNote').textContent='最新参数跑满 300 秒的组中，左掌循环次数中位数 '+a.middle+'，右掌 '+b.middle+'。通过且全程未触及驱动力上限的组数分别为 '+a.clean+' 和 '+b.clean+'。'
  }
  function chart(){
     if(!clip||!plot.clientWidth)return
     const c=plot.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1)
     const w=plot.clientWidth,h=120
     if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
       plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr)
     }
     c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
     const list=clip.sequence,until=list[0].t+300
     // Frames contain the state at the end of each 20 or 40 ms sampling bin.
     const fps=mode==='five'?25:50
     const t=Math.min(clip.duration,(Math.floor((film.currentTime||0)*fps+1e-6)+1)/fps)
     const index=list.findLastIndex(r=>r.t<=t),n=Math.max(0,index+1)
     const x=sec=>30+(w-47)*sec/clip.duration
     const scale=Math.max(40,Math.ceil(clip.lateral_max_mm/10)*10)
     const y=mm=>h-24-(h-39)*mm/scale
     c.font='11px system-ui,sans-serif';c.textAlign='right';c.fillStyle='#46646c'
     c.strokeStyle='#cfdfde';c.lineWidth=1
     for(const mm of [0,scale/2,scale]){
       c.beginPath();c.moveTo(30,y(mm));c.lineTo(w-17,y(mm));c.stroke()
       c.fillText(String(mm),23,y(mm)+3)
     }
     c.textAlign='center'
     for(const sec of mode==='five'?[0,100,200,300]:[0,5,10,15]){
        if(sec<=clip.duration)c.fillText(sec+' s',x(sec),h-7)
     }
     c.beginPath();c.strokeStyle='#027a70';c.lineWidth=1.55
     list.slice(1).forEach((r,i)=>i?c.lineTo(x(r.t),y(r.return_mm)):c.moveTo(x(r.t),y(r.return_mm)))
     c.stroke()
     c.beginPath();c.strokeStyle='#da621c';c.moveTo(x(t),5);c.lineTo(x(t),h-22);c.stroke()
     $('cycleCounter').textContent=t>until?'计时结束 · '+clip.counted+' 个循环':n+' / '+clip.contacts+' 拍'
     $('cycleFrame').textContent=t.toFixed(2)+' 秒　'+(n?'上一拍峰值 '+list[index].force_N.toFixed(1)+' N'+(index>0?'，偏差 '+list[index].return_mm.toFixed(1)+' mm':''):'等待首次触球')
  }
  async function showFresh(){
    const res=await fetch('cycle-fresh.json',{cache:'no-store'})
    if(!res.ok)return
    const data=await res.json()
    const titles={wide:'常规 50 拍',shift:'较大扰动 50 拍',outside:'加压 50 拍',endurance:'5 分钟'}
    function build(metric){
      const table=$('freshRows')
      table.replaceChildren()
      for(const [task,batch] of Object.entries(data.tests)){
        for(const hand of ['left','right']){
           const g=batch[hand],tr=table.insertRow()
           for(const value of [titles[task],display(hand),...['curve2','curve3'].map(id=>g.versions[id][metric]+' / '+g.n)])tr.insertCell().textContent=value
        }
      }
      for(const btn of box.querySelectorAll('[data-count]'))btn.setAttribute('aria-pressed',String(btn.dataset.count===metric))
      const h=data.tests.outside
      const fails=hand=>h[hand].n-h[hand].versions.curve3.passed
      $('freshLoss').textContent='第三版加压档仍有左手 '+fails('left')+' 组、右手 '+fails('right')+' 组中断。'+(data.tests.endurance?'5 分钟另用左右各 192 组新来球。':'')
    }
    for(const b of box.querySelectorAll('[data-count]'))b.onclick=()=>build(b.dataset.count)
    build('passed')
    $('freshBlock').hidden=false
  }
  showFresh().catch(e=>console.warn(e.message))
  async function ready(){
    if(!filmLoad){
       const url=src,rev=token
       filmLoad=fetch(url).then(r=>{if(!r.ok)throw Error('movie');return r.blob()}).then(file=>{
          if(rev!==token)return false
          resource=URL.createObjectURL(file)
          film.src=resource
          return new Promise((resolve,reject)=>{
             film.onloadedmetadata=()=>{rate();resolve(true)}
             film.onerror=()=>reject(Error('video'))
             film.load()
          })
       }).catch(()=>{if(rev===token){film.src=url;film.controls=true};return false})
    }
    return filmLoad
  }
  function rate(){film.defaultPlaybackRate=film.playbackRate=Number($('cycleRate').value)}
  async function choose(play){
    const rev=++token
    film.pause();filmLoad=null
    if(resource)URL.revokeObjectURL(resource)
    const key='cycle-'+mode+'-'+side
    clip=series.clips[key]
    const title=display(side)+(mode==='fifty'?' · 50 拍':' · 5 分钟')
    $('cycleName').textContent=title+' · 第 '+data.length+' 版第 1 组'
    for(const b of box.querySelectorAll('[data-cycle-side]'))b.setAttribute('aria-pressed',String(b.dataset.cycleSide===side))
    for(const b of box.querySelectorAll('[data-length]'))b.setAttribute('aria-pressed',String(b.dataset.length===mode))
    $('cycleDuration').hidden=!series.has_long_video
    $('cycleFacts').textContent='左画面为球路，右画面为同一时刻的掌面近景。完整片段 '+clip.duration.toFixed(2)+' 秒，扣除首拍和计时后的动作后共 '+clip.counted+' 个循环。接触高亮只在采样帧触球时出现。'
    $('cycleCompliance').textContent='掌面接触体横向移动最远 '+clip.lateral_travel_mm.toFixed(1)+' 毫米。软接触模型中球与掌面几何最多重叠 '+clip.max_compliance_mm.toFixed(1)+' 毫米。该值来自仿真近似，未测得真球的形变量。手指外壳只用于显示。'
    $('maxDrift').textContent='最大 '+clip.lateral_max_mm.toFixed(1)+' mm'
    src=base+key+'.mp4?v='+clip.command_hash.slice(0,10)
    $('cycleDownload').href=src
    film.poster=base+key+'.jpg?v='+clip.command_hash.slice(0,10)
    film.removeAttribute('src');film.load();chart()
    if(visible||play){
       const loaded=await ready()
       if(play&&rev===token&&loaded)film.play().catch(()=>{})
    }
  }
  async function seek(t){
     const rev=token
     if(await ready()&&token===rev){
       const fps=mode==='five'?25:50
       film.pause()
       film.currentTime=Math.min(film.duration-.002,Math.max(0,(Math.ceil(t*fps)-.75)/fps))
     }
  }
  for(const b of box.querySelectorAll('[data-cycle-side]'))b.onclick=()=>{side=b.dataset.cycleSide;choose(true)}
  for(const b of box.querySelectorAll('[data-length]'))b.onclick=()=>{mode=b.dataset.length;choose(true)}
  for(const b of box.querySelectorAll('[data-chapter]'))b.onclick=()=>seek(clip.sequence[Math.floor(Number(b.dataset.chapter)*(clip.contacts-1))].t+.005)
  plot.onclick=e=>seek((e.offsetX-30)*clip.duration/(plot.clientWidth-47))
  film.ontimeupdate=film.onseeked=chart
  document.addEventListener('play',e=>{
     if(e.target===film){document.querySelectorAll('video').forEach(a=>{if(a!==film)a.pause()})}
     else if(e.target instanceof HTMLVideoElement)film.pause()
  },true)
  $('cycleRate').onchange=rate
  new ResizeObserver(chart).observe(plot)
  const observer=new IntersectionObserver(rows=>{
    if(rows.some(x=>x.isIntersecting)){visible=true;ready();observer.disconnect()}
  },{rootMargin:'100px'})
  table();box.hidden=false
  choose(false)
  observer.observe(film)
  if(location.hash==='#continuous'){
     $('cubeVideo').pause()
     const align=()=>box.scrollIntoView()
     requestAnimationFrame(align)
     const track=new ResizeObserver(align)
     for(const section of document.querySelectorAll('section'))if(section!==box)track.observe(section)
     for(const evt of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(evt,()=>track.disconnect(),{once:true,passive:true})
     setTimeout(()=>track.disconnect(),4500)
  }
})().catch(e=>console.warn('连续控球试验暂不可用',e.message))

;(async()=>{
  const byId=id=>document.getElementById(id)
  const res=await fetch('pad-material.json',{cache:'no-store'})
  if(!res.ok)return
  const {settings:sets}=await res.json()
  const picker=byId('physicalPick'),pane=byId('materialResults'),matrix=byId('weightMatrix')
  const base=sets[0],col={sole:'地面与球滑动摩擦系数',grip:'掌面滑动摩擦系数',pad_time:'掌球接触时间常数',floor_damp:'球地接触阻尼比',spring:'掌面法向弹簧刚度'}
  for(const [i,row]of sets.entries()){
    const p=row.spec
    let title='基准 · 球直径 22 cm，485 g，掌球接触时间常数 8 ms'
    if(row.label.startsWith('size-')){
       title='换球 · 周长 '+p.cm+' cm，质量 '+p.grams+' g'
       const tr=matrix.insertRow()
       for(const cell of [p.cm+' cm',p.grams+' g',row.left.passed+row.right.passed,row.left.no_limit+row.right.no_limit,Math.round(row.left.peak_median)+' N'])tr.insertCell().textContent=cell
    }else if(i){
       const key=row.label.split('-')[0]
       title=col[key]+' '+(key==='pad_time'?1000*p[key]+' ms':p[key]+(key==='spring'?' N/m':''))
    }
    picker.add(new Option(title,String(i)))
  }
  function showTest(){
    const selected=sets[Number(picker.value)]
    pane.replaceChildren()
    for(const s of ['left','right']){
       const a=selected[s],card=document.createElement('div'),title=document.createElement('span')
       const n=document.createElement('strong'),body=document.createElement('p')
       title.textContent=(s==='left'?'左掌':'右掌')+' · 通过组数'
       n.textContent=a.passed+' / '+a.n
       body.textContent='通过且未触顶 '+a.no_limit+' 组，掌面峰值反力 '+Math.round(a.peak_median)+' 牛，模型最大重叠 '+a.overlap_median_mm.toFixed(1)+' 毫米。'
       card.append(title,n,body)
       pane.append(card)
    }
    const delta=selected.left.peak_median-base.left.peak_median
    byId('impactChange').textContent=selected===base?'基准设定采用篮球直径 22 厘米和重力加速度 9.81 米/秒²。':'相对基准，左掌峰值反力中位数变化 '+(delta>0?'+':'')+delta.toFixed(1)+' 牛。右掌有 '+selected.right.drive_cap+' 组腕部触顶、'+selected.right.tangent_cap+' 组横向驱动力触顶。两项可能重合。'
  }
  picker.onchange=showTest
  showTest();byId('materialStudy').hidden=false
  if(location.hash==='#materialStudy'){
     const target=byId('materialStudy')
     const scroll=()=>target.scrollIntoView()
     requestAnimationFrame(scroll)
     const align=new ResizeObserver(scroll)
     align.observe(byId('continuous'))
     setTimeout(()=>align.disconnect(),4000)
     for(const evt of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(evt,()=>align.disconnect(),{once:true,passive:true})
  }
})().catch(e=>console.warn('换球复测数据暂不可用',e.message))

;(async()=>{
  const $=id=>document.getElementById(id)
  const box=$('passBench'),v=$('passVideo'),chart=$('passScatter')
  const remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
  const res=await fetch('release-study.json',{cache:'no-store'})
  if(!res.ok)throw Error('传球数据暂不可用')
  const d=await res.json()
  let mode='both',latest=0,activeURL,loading,visible=false,reqFrame=0
  const releaseData={}
  let version='original'
  const currentClip=()=>version==='refined'&&releaseData.friction?releaseData.friction.hands[mode].replay:d.hands[mode].replay
  function refinedRows(){
    if(!releaseData.friction)return
    const band=$('releaseBatch').value,setting=$('releaseForce').value
    const study=releaseData[band],entry=study.hands[mode].conditions[setting]
    const names={original:'原手型',gap:'间距调整',selected:band==='gap'?'间距调整':'回弹阻尼'}
    const table=$('refineRows')
    table.replaceChildren()
    for(const k of study.labels){
      const item=entry[k]
      drawRow('refineRows',[names[k],num(item.hits),num(item.clean),num(item.repeated),unit(item.median_error)],k==='selected')
    }
    const group=entry.selected
    const label=modes[mode]+' · '+captions[setting]
    $('refineData').href='release-'+band+'.json'
    $('releaseFinding').textContent=label+'。'+names.selected+'方案未通过 '+num(group.n-group.hits)+' 次，其中起点已有接触 '+group.initial+' 次。前一方案的通过数为 '+num((entry.gap||entry.original).hits)+'。通过数与限幅并列展示。'
    if(mode==='both'&&band==='friction'&&setting==='stress')$('releaseFinding').textContent+=' 本档以通过数优先时，保留间距调整方案。'
    const errors=study.sample_checks.filter(x=>x.gpu!==x.cpu)
    $('releaseReview').textContent='CPU 另核对本批 '+study.sample_checks.length+' 个样本，与 GPU 有 '+errors.length+' 个判定不同。'+(errors.length?'其中右手较大扰动组第 1,749 球在 GPU 上有两段接触，CPU 上为一段。此处保留 GPU 未通过记录。':'')
  }
  const modes={left:'左手',right:'右手',both:'双手'}
  const variants={tuned:'预对齐并训练',aligned:'只预对齐',initial:'固定起点'}
  const captions={wide:'常规',hard:'较大扰动',stress:'加压'}
  const num=x=>x.toLocaleString('en-US')
  const unit=x=>x===null?'—':(x*1000).toFixed(1)+' mm'
  const drawRow=(el,vals,highlight=false)=>{
    const row=$(el).insertRow()
    if(highlight)row.className='chosen'
    for(const val of vals)row.insertCell().textContent=String(val)
  }
  function grid(){
    const a=d.hands[mode]
    if(!chart.clientWidth)return
    const key=$('passVariant').value,g=a.suites[$('passNoise').value][key],z=g.data[a.preselected-1]
    const factor=Math.min(2,devicePixelRatio||1),w=chart.clientWidth,h=202
    chart.width=Math.round(w*factor);chart.height=Math.round(h*factor)
    const ctx=chart.getContext('2d')
    ctx.scale(factor,factor)
    const scale=(h-20)/440,mid=w/2,cy=h/2
    ctx.lineWidth=1;ctx.strokeStyle='#ccdeda'
    for(let j=-4;j<=4;j++){
       const t=j*50*scale
       ctx.beginPath();ctx.moveTo(mid-220*scale,cy+t);ctx.lineTo(mid+220*scale,cy+t)
       ctx.moveTo(mid+t,cy-220*scale);ctx.lineTo(mid+t,cy+220*scale);ctx.stroke()
    }
    ctx.beginPath();ctx.arc(mid,cy,150*scale,0,Math.PI*2)
    ctx.fillStyle='#d9f1e9';ctx.fill();ctx.strokeStyle='#148678';ctx.lineWidth=1.8;ctx.stroke()
    let cropped=0
    for(const [i,xy] of g.plane.entries()){
      if(!xy)continue
      const ok=(parseInt(z.points.slice(2*(i>>3),2*(i>>3)+2),16)>>(7-i%8))&1
      const [y,zpos]=xy
      if(Math.abs(y)>220||Math.abs(zpos)>220){cropped++;continue}
      ctx.fillStyle=ok?'rgba(0,110,106,.43)':'rgba(199,68,25,.55)'
      ctx.beginPath();ctx.arc(mid-y*scale,cy-zpos*scale,ok?1.5:1.85,0,Math.PI*2);ctx.fill()
    }
    ctx.strokeStyle='#16334b';ctx.lineWidth=1.6
    ctx.beginPath();ctx.moveTo(mid-6,cy);ctx.lineTo(mid+6,cy);ctx.moveTo(mid,cy-6);ctx.lineTo(mid,cy+6);ctx.stroke()
    $('passLegend').textContent='绿点通过，橙点未通过。视窗外 '+cropped+' 球，未到目标平面 '+(z.n-z.reached)+' 球。'
  }
  function show(){
    const a=d.hands[mode],mask=a.preselected,tag=$('passVariant').value
    const r=a.suites[$('passNoise').value],b=r[tag],z=b.data[mask-1]
    for(const button of box.querySelectorAll('[data-release]'))button.setAttribute('aria-pressed',String(button.dataset.release===mode))
    $('passLayout').textContent=modes[mode]+' · '+z.name+(mode==='both'?'（每只手）':'')
    $('passHits').textContent=z.hits+' / '+b.n+' 通过'
    $('passSummary').textContent='落点偏差 '+unit(z.median_error)+'，峰值反力中位数 '+Math.round(z.force_median)+' N。'
    $('releaseRows').replaceChildren()
    for(const k of d.methods){
       const s=r[k].data[mask-1]
       drawRow('releaseRows',[variants[k],s.hits,s.clean,unit(s.median_error)],k===tag)
    }
    $('releaseRepeat').replaceChildren()
    for(const [key,label]of Object.entries(captions)){
       const s=a.validation_new[key].methods[tag]
       drawRow('releaseRepeat',[label,num(s.hits),num(s.clean),unit(s.median_error)])
    }
    const h=a.validation_new.stress.methods[tag]
    $('passNote').textContent=variants[tag]+'的加压复测有 '+num(h.n-h.hits)+' 次未通过，其中起点已有接触 '+num(h.initial)+' 次。该档的球位、初速度和读数误差范围分别再扩大 35%、50% 和 100%。'
    $('releaseAll').replaceChildren()
    for(const k of b.rank){
       const row=b.data[k-1]
       drawRow('releaseAll',[row.name,row.hits,row.clean,unit(row.median_error),Math.round(row.force_median)+' N',row.repeated,row.initial],row.mask===mask)
    }
    refinedRows()
    const x=currentClip()
    $('passReplay').textContent=(version==='original'?'原动作 · ':'回弹阻尼 · ')+modes[mode]+'传球 · 首次接触 '+x.first_ms.toFixed(1)+' ms，离手 '+x.end_ms.toFixed(1)+' ms。'+(mode==='both'?'两手共同接触 '+x.simultaneous_ms.toFixed(1)+' ms。':'')+'本球落点偏差 '+unit(x.metrics.radial)+'。'
    grid()
  }
  function rate(){
     v.defaultPlaybackRate=v.playbackRate=Number($('passRate').value)
  }
  function update(){
     const meta=currentClip()
     const i=Math.min(meta.time_ms.length-1,Math.floor((v.currentTime||0)*meta.fps))
     const ms=meta.time_ms[i]
     const pressure=meta.signals[i].flat().reduce((p,x)=>p+x,0)
     $('passClock').textContent=ms.toFixed(1)+' ms　'+(pressure>0?'触球 '+Math.round(pressure)+' N':ms<meta.first_ms?'接近球':'已离手')
  }
  function frame(){
     if(!v.seeking)update()
     if(v.requestVideoFrameCallback&&!v.paused)reqFrame=v.requestVideoFrameCallback(frame)
  }
  async function footage(play=false){
     const generation=++latest
     const key=(version==='original'?'release-':'return-')+mode
     const path=remote+key+'.mp4'
     v.pause()
     if(activeURL){URL.revokeObjectURL(activeURL);activeURL=''}
     v.removeAttribute('src')
     v.poster=remote+key+'.jpg';$('passDownload').href=path
     v.load()
     if(!visible&&!play)return
     loading=fetch(path).then(r=>{if(!r.ok)throw Error('未加载视频');return r.blob()}).then(blob=>{
       if(generation!==latest)return false
       activeURL=URL.createObjectURL(blob)
       return new Promise((resolve,reject)=>{
          v.onloadedmetadata=()=>{rate();resolve(true)}
          v.onerror=()=>reject(Error('视频格式'))
          v.src=activeURL;v.load()
       })
     }).catch(()=>{if(generation===latest)v.src=path;return false})
     const ready=await loading
     if(generation===latest&&ready){
       update()
       if(play)v.play().catch(()=>{})
     }
  }
  const n=d.checks.reduce((a,b)=>a+b.n,0),changed=d.checks.reduce((a,b)=>a+b.changed,0)
  $('releaseChecked').textContent='每手有 63 个非空组合。展示的三种手型先通过 32 球校验选定，再进入各批复测。CPU 独立抽查 '+n+' 次，通过判定与显卡不同的有 '+changed+' 次。'
  for(const b of box.querySelectorAll('[data-release]'))b.onclick=()=>{if(mode===b.dataset.release)return;mode=b.dataset.release;show();footage(true)}
  for(const b of box.querySelectorAll('[data-event]'))b.onclick=async()=>{
     if(!loading){visible=true;footage()}
     const k=latest
     if(!await loading||latest!==k)return
     const meta=currentClip(),step=b.dataset.event
     const i=step==='target'?meta.time_ms.length-1:meta.time_ms.findIndex(t=>t>=(step==='first'?meta.first_ms:meta.end_ms))
     v.pause();v.currentTime=(i+.25)/meta.fps
  }
  $('passNoise').onchange=$('passVariant').onchange=show
  $('passRate').onchange=rate
  v.addEventListener('timeupdate',()=>{if(!v.seeking)update()});v.addEventListener('seeked',update)
  document.addEventListener('play',e=>{
     if(e.target===v){
       document.querySelectorAll('video').forEach(a=>{if(a!==v)a.pause()})
       if(v.cancelVideoFrameCallback&&reqFrame)v.cancelVideoFrameCallback(reqFrame)
       frame()
     }else if(e.target instanceof HTMLVideoElement)v.pause()
  },true)
  new ResizeObserver(grid).observe(chart)
  box.hidden=false
  show();footage()
  const watch=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){visible=true;footage();watch.disconnect()}},{rootMargin:'140px'})
  watch.observe(v)
  ;(async()=>{
     await Promise.all(['gap','friction'].map(async k=>{
       const res=await fetch('release-'+k+'.json',{cache:'no-store'})
       if(!res.ok)throw Error(k)
       releaseData[k]=await res.json()
     }))
     $('passSources').hidden=false
     $('releaseExtra').hidden=false
     $('releaseBatch').onchange=$('releaseForce').onchange=refinedRows
     for(const btn of box.querySelectorAll('[data-clip-type]'))btn.onclick=()=>{
        version=btn.dataset.clipType
        for(const b of box.querySelectorAll('[data-clip-type]'))b.setAttribute('aria-pressed',String(b.dataset.clipType===version))
        show();footage(true)
     }
     refinedRows()
  })().catch(e=>console.warn('离手复测没有加载',e.message))
  if(location.hash==='#passBench'){
    $('cubeVideo').pause()
    const align=()=>box.scrollIntoView()
    requestAnimationFrame(align)
    const fix=new ResizeObserver(align)
    for(const s of document.querySelectorAll('section'))if(s!==box)fix.observe(s)
    for(const e of ['pointerdown','wheel','touchstart','keydown'])window.addEventListener(e,()=>fix.disconnect(),{once:true,passive:true})
    setTimeout(()=>fix.disconnect(),4000)
  }
})().catch(e=>console.warn('传球试验未能加载',e.message))
