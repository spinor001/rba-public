/* Read-only playback of audited opening motions. Chart samples use simulation time. */
;(async()=>{
 const get=id=>document.getElementById(id)
 const host=get('startup')
 if(!host)return
 const params=new URLSearchParams(location.search)
 if((location.hash&&location.hash!=='#startup')||([...params.keys()].some(k=>['show','shots','drill','pick'].includes(k))&&!params.has('start')))return
 const res=await fetch('startup.json?v=20.4',{cache:'no-cache'})
 if(!res.ok)throw Error('startup data unavailable')
 const data=await res.json(), remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 host.innerHTML=`<div class="stHead"><h2>步态与自主取球</h2><span class="stTag">全身仿真</span><a download href="startup.json">下载训练记录</a></div>
 <div id="startPicks" class="stBar" role="group" aria-label="开场动作"></div>
 <div class="stPickVersion" id="startRevisions" hidden><span>转向方式</span><button data-revision="quick" type="button">快速对准</button><button data-revision="first" type="button">原方案</button><span id="startTimeGain"></span></div>
 <div class="stLayout">
 <div><div class="stVideo" id="startStage">
 <video id="startFilm" playsinline muted loop preload="metadata" aria-label="自主取球回放"></video>
 <div class="stBadges"><span id="startA"></span><span id="startB"></span></div>
 </div>
 <div class="stTransport">
 <button type="button" id="startToggle" aria-label="播放">播放</button>
 <input id="startScrub" type="range" aria-label="开场回放进度" min="0" max="1" step=".02" value="0">
 <span id="startReadout">0.00 / 0.00</span>
 <button type="button" id="startFull" aria-label="全屏播放"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button>
 </div>
 <div class="stControls"><div id="startCues" class="stMarkers" role="group" aria-label="动作时刻"></div>
 <label>播放速度<select id="startRate" aria-label="开场播放速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1">1×</option><option value="2" selected>2×</option><option value="3">3×</option><option value="4">4×</option></select></label></div>
 <p class="stNote" id="startNote"></p></div>
 <div class="stReport"><div class="stRead"><span id="startTitle"></span><span id="startTime"></span></div>
 <div class="stValue"><b id="startValue"></b><small id="startUnit"></small></div>
 <dl id="startMetrics" class="stData"></dl>
 <div class="stGraph"><label><span>左右膝屈曲角</span><output id="startClock"></output></label>
 <canvas id="startPlot" tabindex="0" role="slider" aria-label="拖动膝关节角度曲线定位回放" aria-valuemin="0"></canvas>
 <div class="stKeys"><b id="startLeft"></b><b id="startRight"></b></div></div>
 <p class="stFine" id="startFine"></p></div></div>
 <div id="startVision" hidden><img src="ground-raise-input.png" loading="lazy" alt="机器人头部彩色相机看到地面篮球的开场画面">
 <div><b>头部相机 · 640 × 480</b><p id="visionResults"></p><p id="visionLimits"></p></div></div>
 <details id="startMethods"><summary>训练方法与适用范围</summary>
 <p>每段从空手站立开始，使用 27 个受限关节力矩，基座和篮球自由运动。RTX 5070 负责候选搜索和参数更新，球台抓取另用 MuJoCo Warp 在显卡上模拟接触。整段用 CPU MuJoCo 每秒 2,000 步独立复算，检查双脚受力、关节限位和非预期碰撞。</p>
 <p id="startRounds"></p>
 <p>步态对照采用同一机位、同一仿真时钟，从第 0.04 秒播放。旧版为存档的 25 帧/秒轨迹，新版每秒 50 帧。比较数值均以 25 Hz 采样，截取从起点前进 1.40 至 4.05 米的路段。膝角为双膝样本中位数，摆幅为左右肩俯仰角极差的平均值。点击曲线或时刻可暂停回看，图中为新版角度。</p>
 <p>除相机专项外，捡球规划预先知道静球位置。手掌和指端采用简化接触模型。站位和球架尺寸含工程假设，旁边的备用球仅供示意。取球不计比赛得分，实机动作与安全性仍需另行验证。人机协同项目由人传来球，继续按接球规则训练。</p>
 <p>公开演示用于观察脚跟着地、后脚蹬离、交替摆臂和转向节奏。控制器用本机模型重新求解，未导入厂商控制程序。</p>
 <div class="stSources"><a target="_blank" rel="noopener" href="https://www.engineai.com.cn/product-se01">众擎 SE01</a><a target="_blank" rel="noopener" href="https://www.agibot.com.cn/products/X2">智元 X2</a><a target="_blank" rel="noopener" href="https://www.unitree.com/g1/">宇树 G1</a></div></details>`
 const vid=get('startFilm'),rate=get('startRate'),canvas=get('startPlot'),graph=canvas.getContext('2d'),bar=get('startPicks')
 const fm=(v,n=1)=>(Math.round((Number(v)+1e-10)*10**n)/10**n).toFixed(n),mm=v=>fm(v*1000,2)+' 毫米',degree=x=>fm(x)+'°',secs=x=>fm(x,3)+' 秒'
 const slots={pair:'步态对照',walk:'走近球台',feet:'脚步近景',shot:'罚球首球',three:'三分首球',layup:'避障上篮',stepIn:'迈步深蹲',deep:'原地深蹲',raise270:'起跳 2.70 米',raise260:'起跳 2.60 米'}
 const labels=[['起步',.95],['行进',2.84],['换步',4.18],['收步',6.52]]
 const stageOrder=k=>k==='pair'?0.04:0
 const button=(label,callback)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=callback;return b}
 const first=data.firstPossessions
 const fast=Object.fromEntries(['shot','three'].map(k=>[k,{rack:data.rack[k],shot:data.shots[k],media:data.media[k],trace:data.traces[k]}]))
 let revision='quick'
 let key='',points=[],cues=[],limit=1,blob='',token=0,promise,seekToken=0
 const title=(name,value,unit,rows,note,fine)=>{
    get('startTitle').textContent=name;get('startValue').textContent=value;get('startUnit').textContent=unit
    get('startNote').textContent=note;get('startFine').textContent=fine
    const list=get('startMetrics');list.replaceChildren()
    for(const [label,actual,previous]of rows){
        const d=document.createElement('div'),l=document.createElement('dt'),r=document.createElement('dd')
        l.textContent=label
        if(previous){const a=document.createElement('em');a.textContent='旧 '+previous;r.append(a)}
        r.append(document.createTextNode(actual));d.append(l,r);list.append(d)
    }
 }
 function describe(){
   const w=data.walking.long,now=data.compare.current,old=data.compare.earlier
   const fmt=a=>a.map(d=>fm(d,1)+'°').join(' / ')
   points=data.traces[key]||data.traces[key.startsWith('raise')?'raise':'walk']
   cues=labels.map(([n,t])=>[n,t-stageOrder(key)])
   get('startVision').hidden=!key.startsWith('raise')
   if(key==='stepIn'){
     const a=data.stepIn
     cues=[['迈步',.52],['下蹲',a.walkTime+1.05],['双手触球',a.paired],['起身',a.off+.60]]
     title('起始圈内 · 空手至持稳',fm(a.duration,3),'秒',
       [['触球时屈膝',degree(a.kneeAtContact)],['骨盆升降',fm(a.pelvisTravel*100)+' 厘米'],['球离地',secs(a.off)],['捡球时脚漂',mm(a.footDrift)]],
       '正面与侧面同步回放。双脚从直径 50 厘米的圈内各迈一步，打开至 51 厘米站距，再屈髋、屈膝，双手夹球起立。',
       '该段只验证开场。捡球期间双脚持续承重，起身后球心高 '+fm(a.end[2],3)+' 米。长时间维持相同手型时有滑球风险。')
   }else if(key==='deep'){
     const a=data.deep
     cues=[['下蹲',1.1],['触球',a.paired],['离地',a.off],['起身',3.73]]
     title('宽站距 · 触球时屈膝',degree(a.kneeAtContact),'双膝平均',
         [['骨盆升降',fm(a.pelvisTravel*100)+' 厘米'],['最大前倾',degree(a.leanPeak)],['球离地',secs(a.off)],['双脚最大漂移',mm(a.footDrift)]],
         '正面与侧面来自同一条轨迹。双脚预先分开 '+fm(a.span*100,0)+' 厘米，脚尖向外。屈髋、屈膝和伸手同步进行，指端夹住球后蹬地起身。',
         '本段从宽站距开始，验证到球心高 '+fm(a.end[2],3)+' 米，未计入比赛。原地保持更久时球会下滑，接下一动作仍需验证。')
   }else if(key==='pair'){
     title('中段膝屈角中位数',degree(now.knee),'新版',
       [['旧版膝屈角',degree(old.knee)],['骨盆高度',fm(now.pelvis*100)+' 厘米',fm(old.pelvis*100)],['肩部摆幅',degree(now.arm),degree(old.arm)],['中段速度',fm(now.midSpeed,2)+' m/s',fm(old.midSpeed,2)]],
       '左右按同一时钟播放。留意新版前脚跟先触地、后脚跟抬起，左腿向前时右臂前摆。选 1× 查看实际节奏。','旧版存档在走完后供球。新版开场时球已静置在台面。下方保留历次完整赛程。')
   }else if(key==='walk'||key==='feet'){
     title('5.45 米空手走近',fm(w.values.time,3),'秒',
       [['左右落脚',w.footsteps.join(' / ')+' 步'],['峰值速度',fm(w.values.velocity,2)+' m/s'],['停位偏差',mm(w.residual)],['单脚最大支撑力',fm(w.pressure,0)+' N']],
       '从静止开始，步幅先增大再缩小。靠近球台后双脚收稳，手臂回到体侧。选择罚球取球可继续查看转身和拿球。','初始足底接触建立后逐步检查，行进中双脚同时无载 '+w.noSupport+' 步，力矩截断 '+w.values.clipped+' 步。')
   }else if(key==='shot'||key==='three'){
     const a=data.rack[key],p=a.phases_s,c=a.current_25hz,b=a.original_25hz
     const finish=data.shots[key]
     cues=[['走近',.15],['下沉',p.reach+.33],['双手接触',a.both_s],['起身',a.lifted_s+.3],['出手',finish.release_s],['入筐',finish.hoop_cross_s]]
     title((key==='shot'?'罚球':'移动三分')+' · 空手至命中',fm(finish.score_s,3),'秒',
       [['双膝活动范围',fmt(c.knee)],['骨盆升降',fm(c.hip_m*100)+' 厘米'],['双手触球',secs(a.both_s)],['入筐中心偏差',mm(finish.hoop_error_m)],['落地反力峰值',fm(finish.foot_peak_after,0)+' N']],
       '从空手走近到屈膝取球、起身转向、出手命中，连续使用同一颗球。'+(key==='three'?'右脚支撑，左脚前移 '+fm(a.marked_step_m*100)+' 厘米。':'双脚留在投篮区。')+'按相同的 1.6 秒取球窗口复测，旧版双膝活动范围 '+b.knee.map(x=>fm(x,2)+'°').join(' / ')+'。',
       '单球示范，未折算整场成绩。出手后腾空 '+fm(finish.flight_ms,1)+' 毫秒，落地后未再次腾空。全段 '+finish.saturated_steps+' 步触及力矩上限。无实体篮网，球在命中后 '+fm(finish.court_contacts_after_score.first_s-finish.score_s,3)+' 秒碰到底座护垫。')
   }else if(key==='layup'){
     const a=data.layup,r=data.drive,p=r.phases
     cues=[['走近',.15],['捡球',a.both],['左手拍球',r.taps[0].contact],['过障碍',p.passed_2],['收球',r.gather],['入筐',r.timing]]
     title('避障上篮 · 单轮命中',fm(r.timing,3),'秒',
       [['双手取稳',secs(a.duration)],['左右交替',r.pushCount+' 拍'],['平均每拍前进',fm(100*r.avgAdvance)+' 厘米'],['平均横移',fm(100*r.avgLateral)+' 厘米'],['收球后换步',r.extraSteps[0]+r.extraSteps[1]+' 次']],
       '空手走近地面球，弯腰拿起再起身。同一颗球连续向前推进，绕过两个障碍后收球、转身和出手。按当前仿真规则，单轮修正用时 '+secs(r.corrected)+'。',
       '触球时双膝约弯曲 '+degree(Math.min(...a.kneeAtFirstDeg))+'。收球峰值力 '+fm(r.peakGrip,0)+' N，全程有 '+r.torqueLimitSteps.toLocaleString('zh-CN')+' 步触及力矩上限，未替换三轮赛程成绩。')
   }else{
     const a=data.raise[key],v=data.vision
     const test=v.tests.find(x=>x.height===a.height)
     const value=n=>fm(n.error_mm.median,3)+' 毫米'
     get('visionResults').textContent='同一批 '+test.n+' 组球位下，固定坐标捡起 '+v.fixed.picked+' 组，利用彩色图识别捡起 '+v.before.picked+' 组，校正后捡起 '+test.picked+' 组。定位误差中位数从 '+value(v.before)+' 降到 '+value(test)+'。'
     get('visionLimits').textContent='该档 '+test.steady_after+' 组落地后站稳，'+test.dunk+' 组灌入。起跳前 '+(test.n-test.zero_pre_unload)+' 组出现过短暂双脚无载。两档复用同一批位置与相机扰动，不能合并统计。离手后预演耗时中位数 '+secs(test.planning_s.median)+'，未计入仿真时钟。'
     cues=[['捡球',a.contact_t],['举球',a.raise_t],['起跳',a.take],['落地',a.touch]]
     title(fm(a.height,2)+' 米筐 · 未灌入',fm(a.held,3),'米持球峰值',
        [['球离地',secs(a.lift_t)],['举至头顶',secs(a.raise_t)],['落地反力峰值',fm(a.peak_impact/1000,2)+' kN'],['手指与篮圈最小间距',fm(a.finger_gap*100)+' 厘米']],
        '使用头部相机单帧定位篮球，从地面捡起、站稳、举过头顶，再起跳和缓冲。持球峰值按双手与篮球同时有接触力的球心高度计算。',
        '双手取球和落地通过本次仿真检查。触球时膝屈约 '+degree(a.knee_contact_deg)+'，起跳前有 '+a.pre_unload_steps+' 个无载步，全程 '+a.saturation_steps+' 步触及力矩上限。')
   }
   get('startTime').textContent='50 帧/秒 · '+fm(data.media[key].duration,2)+' 秒'
   limit=Math.ceil(Math.max(...points.map(x=>Math.max(x[1],x[2])))/15)*15
   const markers=get('startCues');markers.replaceChildren()
   for(const [label,t]of cues){
     const item=button(label,()=>jump(t));item.title=secs(t);item.dataset.sec=t;markers.append(item)
   }
   const together=key==='pair';get('startStage').classList.toggle('pair',together)
   get('startStage').classList.toggle('stDual',key==='deep'||key==='stepIn')
   get('startCues').classList.toggle('stLong',cues.length>4)
   get('startA').textContent=together?'原步态':['deep','stepIn'].includes(key)?'正面':slots[key]
   get('startB').textContent=together?'新步态':['deep','stepIn'].includes(key)?'侧面':''
   canvas.setAttribute('aria-valuemax',data.media[key].duration)
 }
 function plot(){
   if(!points.length||host.hidden)return
   const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio||1)
   if(!w||!h)return
   if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
   }
   graph.setTransform(ratio,0,0,ratio,0,0);graph.clearRect(0,0,w,h)
   const seconds=vid.currentTime||0,n=points.length
   const i=Math.min(n-1,Math.round((seconds+stageOrder(key))*50)),point=points[i]
   const tx=t=>4+(w-8)*(t-stageOrder(key))/data.media[key].duration,ty=v=>h-7-(h-19)*v/limit
   graph.lineWidth=1;graph.strokeStyle='#d1dce2'
   for(const v of [0,.5*limit,limit]){graph.beginPath();graph.moveTo(4,ty(v));graph.lineTo(w-4,ty(v));graph.stroke()}
   const x=tx(i/50)
   const colors=['#007f71','#de6229']
   for(const col of [1,2]){
      graph.strokeStyle=colors[col-1];graph.lineWidth=2;graph.beginPath()
      for(let j=0;j<n;j++){const xj=tx(j/50);if(!j)graph.moveTo(xj,ty(points[j][col]));else graph.lineTo(xj,ty(points[j][col]))}
      graph.stroke()
   }
   graph.beginPath();graph.moveTo(x,3);graph.lineTo(x,h-3);graph.strokeStyle='#18344c';graph.lineWidth=1.2;graph.stroke()
   for(const col of [1,2]){
      graph.beginPath();graph.arc(x,ty(point[col]),4,0,Math.PI*2);graph.fillStyle=colors[col-1];graph.fill();graph.strokeStyle='#fff';graph.stroke()
   }
   get('startLeft').textContent='左膝 '+degree(point[1]);get('startRight').textContent='右膝 '+degree(point[2])
   get('startClock').textContent=seconds.toFixed(2)+' 秒'
   const scrub=get('startScrub')
   if(!scrub.matches(':active'))scrub.value=seconds
   get('startReadout').textContent=fm(seconds,2)+' / '+fm(data.media[key].duration,2)
   canvas.setAttribute('aria-valuenow',seconds.toFixed(2))
   const j=cues.findLastIndex(c=>c[1]<=seconds+.012)
   ;[...get('startCues').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)))
   if(!['pair','deep','stepIn'].includes(key))get('startB').textContent=seconds<.05?'空手开场':seconds.toFixed(2)+' 秒'
 }
 function pace(){vid.defaultPlaybackRate=vid.playbackRate=Number(rate.value)}
 function pauseOthers(){for(const v of document.querySelectorAll('video'))if(v!==vid&&!v.paused)v.pause()}
 async function jump(sec){
    const seq=++seekToken,local=token,at=Math.max(0,Math.min(data.media[key].duration-.021,sec))
    vid.pause()
    if(!blob&&!promise){
       const src=vid.src
       promise=fetch(src).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(x=>{
          if(local!==token)return
          blob=URL.createObjectURL(x);vid.src=blob;vid.preload='auto';vid.load()
       }).catch(()=>{if(local===token){vid.preload='auto';vid.load()}})
    }
    if(promise)await promise
    if(local!==token||seq!==seekToken)return
    const set=()=>{if(local!==token||seq!==seekToken)return;vid.pause();vid.currentTime=at;pace();plot()}
    if(vid.readyState>=1)set()
    else vid.addEventListener('loadedmetadata',set,{once:true})
 }
 function choose(next,play=true){
   key=next;token++;seekToken++;vid.pause()
   const pick=key==='shot'||key==='three'
   get('startRevisions').hidden=!pick
   if(pick){
     const option=(revision==='quick'?fast:first)[key]
     data.shots[key]=option.shot;data.rack[key]=option.rack;data.media[key]=option.media;data.traces[key]=option.trace
     for(const b of get('startRevisions').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.revision===revision))
     get('startTimeGain').textContent='快速版首球用时缩短 '+secs(first[key].shot.score_s-fast[key].shot.score_s)
   }
   if(blob)URL.revokeObjectURL(blob)
   promise=null;blob=''
   const m=data.media[key]
   for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.clip===key))
   get('startScrub').max=m.duration
   vid.poster=m.src+'.jpg?v='+m.sha
   vid.src=remote+m.src+'.mp4?v='+m.sha
   vid.setAttribute('aria-label',slots[key]+' · 全身模拟')
   vid.load();pace();describe();plot()
   if(play){pauseOthers();vid.play().catch(()=>{})}
 }
 for(const b of get('startRevisions').querySelectorAll('button'))b.onclick=()=>{revision=b.dataset.revision;choose(key)}
 for(const [k,label]of Object.entries(slots)){
    if(!data.media[k])continue
    const b=button(label,()=>{choose(k);const url=new URL(location.href);url.searchParams.set('start',k);url.hash='startup';history.replaceState(null,'',url)})
    b.dataset.clip=k;bar.append(b)
 }
 const cohort=data.pickupTests.posterior2
 const load=document.createElement('p')
 load.textContent='宽站距捡球以 1,050 组几何姿态为起点，通过 '+data.deep.training.rounds+' 轮显卡搜索优化握力。走近捡球另用新种子测试 50 组，其中 3 组标称、47 组加入球位与站位扰动。采用状态前瞻后通过 '+cohort.passed+' 组，平均 '+fm(cohort.duration[1],3)+' 秒取稳，未计入预演计算时间。'
 get('startRounds').after(load)
 const runs=data.training.reduce((sum,x)=>sum+x.epochs,0)
 get('startRounds').textContent='步态搜索累计 '+runs+' 轮，涵盖直行、停步和关节反馈。球台及球架抓取搜索 '+data.rack.shot.training.epochs+' 轮，地面行进取球 '+data.layup.epochs+' 轮。记录保留未通过的候选数，当前视频各为一条验收样本。'
 rate.onchange=pace;vid.onloadedmetadata=()=>{pace();plot()}
 vid.ontimeupdate=vid.onseeked=plot
 const toggle=get('startToggle')
 function transport(){
    toggle.textContent=vid.paused?'播放':'暂停'
    toggle.setAttribute('aria-label',toggle.textContent)
 }
 vid.onplay=()=>{pauseOthers();pace();transport()}
 vid.onpause=transport
 vid.onclick=toggle.onclick=()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause()}
 get('startScrub').oninput=e=>jump(Number(e.target.value))
 get('startFull').onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(vid.requestFullscreen)await vid.requestFullscreen().catch(()=>{})
    else if(vid.webkitEnterFullscreen)vid.webkitEnterFullscreen()
 }
 document.addEventListener('fullscreenchange',()=>{vid.controls=document.fullscreenElement===vid})
 vid.onerror=()=>{if(vid.error)get('startNote').textContent='回放暂时未能加载，请切换片段或重新加载。'}
 for(const v of document.querySelectorAll('video'))if(v!==vid)v.addEventListener('play',()=>vid.pause())
 let raf
 vid.addEventListener('playing',()=>{cancelAnimationFrame(raf);const loop=()=>{plot();if(!vid.paused&&!vid.ended)raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)})
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);jump((e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth*data.media[key].duration)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))jump((e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth*data.media[key].duration)}
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(vid.currentTime+(e.key==='ArrowRight'?.02:-.02))}}
 new ResizeObserver(plot).observe(canvas)
 host.hidden=false
 choose(Object.hasOwn(slots,params.get('start'))?params.get('start'):'pair',true)
 if(location.hash==='#startup')requestAnimationFrame(()=>host.scrollIntoView({block:'start'}))
})().catch(e=>console.warn('开场项目暂不可用',e))
