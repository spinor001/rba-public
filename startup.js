/* Read-only playback of audited opening motions. Chart samples use simulation time. */
;(async()=>{
 const get=id=>document.getElementById(id)
 const host=get('startup')
 if(!host)return
 const params=new URLSearchParams(location.search)
 if((location.hash&&location.hash!=='#startup')||([...params.keys()].some(k=>['show','shots','drill','pick'].includes(k))&&!params.has('start')))return
 // Both legacy basket heights now open one verified training replay.
 if(['raise','raise260','raise270'].includes(params.get('start'))){
   const url=new URL(location.href)
   url.searchParams.delete('start');url.searchParams.delete('variant')
   url.searchParams.set('view','jump');url.hash='dunk'
   history.replaceState(null,'',url)
   const jump=document.getElementById('dunk')
   if(jump&&!jump.hidden)jump.scrollIntoView()
   return
 }
 const oldKey=params.get('start')
 const route={pair:'tall',walk:'tall',feet:'tall',stepIn:'carry',deep:'carry',landing:'raise'}[oldKey]
 if(route==='raise'){location.replace('./?view=jump#dunk');return}
 if(route||params.has('variant')){
   const url=new URL(location.href)
   if(route)url.searchParams.set('start',route)
   url.searchParams.delete('variant')
   params.delete('variant')
   if(route)params.set('start',route)
   history.replaceState(null,'',url)
 }
 const pickupRequest=fetch('meter-pickup.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)
 const res=await fetch('startup-view.json?v=20.22',{cache:'no-cache'})
 if(!res.ok)throw Error('startup data unavailable')
 const data=await res.json(), remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 const pickup=await pickupRequest
 if(pickup){
   data.media.carry=pickup.media
   data.mobile??={}
   data.mobile[pickup.media.src]=pickup.lite
 }
 host.innerHTML=`<div class="stHead"><h2>步态与自主取球</h2><span class="stTag">全身仿真</span><button type="button" id="startLatest" hidden>有新结果，点此更新</button><a id="startDownload" download href="startup.json">下载训练记录</a></div>
 <div id="startPicks" class="stBar" role="group" aria-label="开场动作"></div>
 <div class="stPickVersion" id="startRevisions" hidden><a id="startMatch" href="?match=shot#match">查看整场回放 ↗</a></div>
 <div class="stPickVersion" id="startPattern" hidden role="group" aria-label="运球手选择">
 <span>拍球方式</span><button type="button" data-stroke="LR">左右交替</button><button type="button" data-stroke="L">左手</button><button type="button" data-stroke="R">右手</button>
 <label id="startLongWrap"><input type="checkbox" id="startLong">五分钟全程</label></div>
 <div class="stPickVersion" id="startCadence" hidden role="group" aria-label="下拍节奏">
 <span>下拍节奏</span><button type="button" data-cadence="fast">低位提速</button><button type="button" data-cadence="medium">中位节奏</button><button type="button" data-cadence="stable">强化支撑</button><button type="button" data-cadence="light">轻拍</button><span id="speedDelta"></span></div>
 <div id="startVariants" class="stPickVersion" hidden role="group" aria-label="动作版本"></div>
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
 <label id="startQualityControl">画质<select id="startQuality" aria-label="回放画质"><option value="auto">自动</option><option value="lite">省流</option><option value="full">原画</option></select></label>
 <label>播放速度<select id="startRate" aria-label="开场播放速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1">1×</option><option value="2" selected>2×</option><option value="3">3×</option><option value="4">4×</option></select></label></div>
 <p class="stNote" id="startNote"></p></div>
 <div class="stReport"><div class="stRead"><span id="startTitle"></span><span id="startTime"></span></div>
 <div class="stValue"><b id="startValue"></b><small id="startUnit"></small></div>
 <dl id="startMetrics" class="stData"></dl>
 <div class="stGraph"><div id="startChannels" hidden role="group" aria-label="曲线选择"><button type="button" data-channel="left">左手与右脚</button><button type="button" data-channel="right">右手与左脚</button><button type="button" data-channel="knee">双膝</button><button type="button" data-channel="force">足底力</button></div><label><span id="startChannel">左右膝屈曲角</span><output id="startClock"></output></label>
 <canvas id="startPlot" tabindex="0" role="slider" aria-label="拖动膝关节角度曲线定位回放" aria-valuemin="0"></canvas>
 <div class="stKeys"><b id="startLeft"></b><b id="startRight"></b></div>
 <div class="stKeys" id="startBallKey" hidden><b>球心高度</b><span id="startRange"></span></div></div>
 <p class="stFine" id="startLoadNote" hidden></p>
 <p class="stFine" id="startFine"></p></div></div>
 <div id="startVision" hidden><div class="stViews"><figure id="startingFrame" hidden><img id="startingImage" alt="开始行走前的相机输入" loading="lazy"><figcaption>起步前 · 判断球位</figcaption></figure><figure><img id="startEye" src="ground-raise-input.png" loading="lazy" alt="机器人头部彩色相机看到地面篮球的开场画面"><figcaption hidden id="eyeArrive">走近后 · 修正手位</figcaption></figure></div>
 <div><b>头部相机 · 640 × 480</b><p id="visionResults"></p><p id="visionLimits"></p></div></div>
 <div id="startCohort" hidden><b id="startScope"></b><div id="startStages" hidden role="group" aria-label="按阶段查看主片"></div><p id="startTesting"></p></div>
 <details id="startMethods"><summary>训练方法与适用范围</summary>
 <p>每段从空手站立开始，使用 27 个受限关节力矩，基座和篮球自由运动。RTX 5070 负责候选搜索和参数更新，球台抓取另用 MuJoCo Warp 在显卡上模拟接触。整段用 CPU MuJoCo 每秒 2,000 步独立复算，检查双脚受力、关节限位和非预期碰撞。</p>
 <p id="startRounds"></p>
 <div class="stSources"></div></details>`
 const vid=get('startFilm'),rate=get('startRate'),canvas=get('startPlot'),graph=canvas.getContext('2d'),bar=get('startPicks')
 const fm=(v,n=1)=>(Math.round((Number(v)+1e-10)*10**n)/10**n).toFixed(n),mm=v=>fm(v*1000,2)+' 毫米',degree=x=>fm(x)+'°',secs=x=>fm(x,3)+' 秒'
 const slots={tall:'走近球台',carry:'走近捡球',dribble:'起步运球',shot:'罚球首球',three:'三分首球',layup:'避障上篮',raise:'灌篮起跳'}
 const labels=[['起步',.95],['行进',2.84],['换步',4.18],['收步',6.52]]
 if(!pickup)delete slots.carry
 const stageOrder=()=>0
 const button=(label,callback)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=callback;return b}
 const first=data.firstPossessions
 const fast={shot:data.paceShot,three:{rack:data.rack.three,shot:data.shots.three,media:data.priorArc,trace:data.traces.three}}
 const clips={tall:{side:'全身'},carry:{target:'视觉取球'},layup:{second:'避障上篮'}}
 const activeChoice=Object.fromEntries(Object.entries(clips).map(([name,c])=>[name,Object.keys(c)[0]]))
 activeChoice.layup='second'
 const isWalk=()=>['pair','walk','tall','feet'].includes(key)
 const walkingTap=()=>false
 const taps=()=>key==='dribble'||walkingTap()
 let channel='left',signed=false
 const usesArms=()=>isWalk()&&['left','right'].includes(channel)
 const feetView=()=>isWalk()&&channel==='force'
 const walkSignals=()=>data.pressure[key==='tall'||(key==='pair'&&activeChoice.pair==='relaxed')?'relaxed':'fast']
 const shotModes={shot:'flow',three:'arc'}
 let revision=shotModes.shot, side=['L','R','LR'].includes(params.get('hand'))?params.get('hand'):'LR'
 const handName={L:'左手',R:'右手',LR:'左右交替'}
 let cadence=['medium','stable','light'].includes(params.get('tempo'))?params.get('tempo'):'fast'
 const selectedDrill=()=>cadence==='medium'?data.mediumDrills[side]:cadence==='former'?data.formerDrills[side]:cadence==='light'?data.softDrills[side]:cadence==='stable'&&side==='LR'?data.stableDrills.LR:data.drills[side]
 const quality=get('startQuality')
 if(['full','lite'].includes(params.get('quality')))quality.value=params.get('quality')
 let sourceTicket,decoderWait,preferLite=false,alternate=false,intent=false,targetTime=0
 const full=get('startLong')
 full.checked=params.get('length')==='full'&&!!selectedDrill().full
 const isLong=()=>key==='dribble'&&full.checked&&!!selectedDrill().full
 const evidence=()=>walkingTap()?data.walkDribble.proof:selectedDrill()[isLong()?'full':'example']
 const chartRate=()=>key==='landing'?data.cushion.trace.playback/data.cushion.trace.step:isLong()?25:50
 const chartSpan=()=>taps()?8:data.media[key].duration
 let chartStart=0,dragStart=null
 const test=(name,summary)=>{
   get('startCohort').hidden=!name
   get('startStages').hidden=true
   get('startScope').textContent=name
   get('startTesting').textContent=summary
 }
 const phases=(total,rows)=>{
   const list=get('startStages')
   list.replaceChildren()
   for(const [title,n,t] of rows){
     const cell=button('',()=>{jump(t);get('startStage').scrollIntoView({block:'center',behavior:'smooth'})})
     const head=document.createElement('span'),count=document.createElement('strong')
     head.textContent=title
     count.textContent=n+' / '+total
     cell.setAttribute('aria-label',title+' '+n+' / '+total+'，查看主片第 '+fm(t,2)+' 秒')
     cell.title='查看主片 · '+fm(t,2)+' 秒'
     cell.dataset.sec=String(t)
     cell.style.setProperty('--portion',Math.round(1000*n/total)/10+'%')
     cell.append(head,count)
     list.append(cell)
   }
   list.hidden=false
 }
 let key='',points=[],cues=[],limit=1,blob='',token=0,promise,seekToken=0
 const title=(name,value,unit,rows,note,fine)=>{
    get('startTitle').textContent=name;get('startValue').textContent=value;get('startUnit').textContent=unit
    get('startNote').textContent=note;get('startFine').textContent=fine
    const list=get('startMetrics');list.replaceChildren()
    for(const [label,actual,previous]of rows){
        const d=document.createElement('div'),l=document.createElement('dt'),r=document.createElement('dd')
        l.textContent=label
        r.append(document.createTextNode(actual));d.append(l,r);list.append(d)
    }
 }
 function describe(){
   const now=data.tall.comparison
   const fmt=a=>a.map(d=>fm(d,1)+'°').join(' / ')
   points=data.traces[key]||data.traces[key.startsWith('raise')?'raise':'walk']
   cues=labels.map(([n,t])=>[n,t-stageOrder(key)])
   const useCamera=key==='carry'
   get('startDownload').href=useCamera?'meter-pickup.json':'startup.json'
   get('startingFrame').hidden=get('eyeArrive').hidden=!useCamera
   get('startVision').classList.toggle('stTwoFrames',useCamera)
   get('startVision').hidden=!useCamera
   if(useCamera){
     get('startingImage').src='meter-pickup-start.png?v='+pickup.camera[0].sha.slice(0,12)
     get('startEye').src='meter-pickup-near.png?v='+pickup.camera[1].sha.slice(0,12)
     get('eyeArrive').textContent='走近后 · 核对球位'
   }
   get('startChannels').hidden=!isWalk()
   get('startLoadNote').hidden=!feetView()
   signed=usesArms()
   for(const el of get('startChannels').children)el.setAttribute('aria-pressed',String(channel===el.dataset.channel))
   get('startBallKey').hidden=!taps()
   test('','')
   get('startChannel').textContent=key==='landing'?'双脚合计竖向反力':feetView()?'足底承重 · 牛':taps()?'双膝屈角':signed?'前后位移 · 厘米':'左右膝屈曲角'
   canvas.setAttribute('aria-label','拖动'+get('startChannel').textContent+'曲线定位回放')
   if(key==='tall'){
     const r=data.tall,c=r.comparison
     cues=[['起步',.86],['落脚',2.34],['摆臂',3.87],['停稳',r.values.time-.10]]
     title('舒展步态 · 中段膝屈角',degree(c.knee),'双膝中位数',
       [['骨盆高度',fm(c.pelvis*100)+' 厘米',fm(now.pelvis*100)],['肩部摆幅',degree(c.arm),degree(now.arm)],['中段速度',fm(c.midSpeed,2)+' m/s',fm(now.midSpeed,2)],['停位偏差',mm(r.residual)]],
       '观察支撑腿在身体经过脚掌上方时伸展、摆动腿屈膝，以及对侧手臂的前摆。此段以 1× 播放可查看实际步频。',
       '同一段 5.45 米通道走了 '+r.footsteps.reduce((x,y)=>x+y,0)+' 步，用时 '+secs(r.values.time)+'。首次建立接触后双脚同时无载 '+r.values.air+' 步，力矩截断 '+r.values.clipped+' 步。')
   }else if(key==='carry'){
     const p=pickup
     points=p.trace
     cues=[['起步',0],['走近',p.walk],['调整脚位',p.shift],['双手触球',p.paired],['球离地',p.lift],['持稳',p.end-.14]]
     title('走近捡球 · 起身持稳',fm(p.end,3),'秒',
       [['两脚前后差',fm(p.stagger*100)+' 厘米'],['横向脚距',fm(p.width*100)+' 厘米'],
        ['触球时左膝 / 右膝',degree(p.knees[0])+' / '+degree(p.knees[1])],
        ['躯干最大前倾',degree(p.pitchMax)],['骨盆下降',fm(p.bodyTravel*100)+' 厘米'],
        ['起身后球心高度',fm(p.endBall,3)+' 米']],
       '从距地面球 '+fm(p.initialDistance,3)+' 米处空手起步。走近后左脚在前，右脚在后，双膝屈曲，双手从两侧夹球起身。',
       '脚位仍偏宽，双膝弯曲较深。关节角度最小余量 '+degree(180*p.limitMargin/Math.PI)+'，本次只验证了固定球位下的捡球和持稳。')
     get('visionResults').textContent='相机在起步和走近后分别核对球位，两帧的平面定位误差为 '+fm(p.camera[0].errorMM,2)+' 和 '+fm(p.camera[1].errorMM,2)+' 毫米。'
     get('visionLimits').textContent='用画面里的球轮廓估计位置。本次按预设落脚点取球，未测试球位改变后的自动纠偏。'
     test('完整动作复算',p.steps.toLocaleString()+' 个物理步连续复算。'+fm(p.paired,4)+' 秒双手触球，'+fm(p.lift,4)+' 秒球离地，'+fm(p.above12cm,3)+' 秒球心超过 12 厘米。取球阶段双脚持续承重，握稳后未脱手，足底最大滑移 '+mm(p.driftM)+'。')
   }else if(key==='dribble'){
     const m=selectedDrill(),a=evidence(),run=m.full,rapid=data.rapid
     points=isLong()?m.fullTrace:m.trace
     cues=[['开步',.5],['触球',a.grasp],['球离地',a.lift],['松手',a.release],['第一拍',a.first],['第 50 拍',a.events[49].t]]
     if(isLong())cues.push(['1 分钟',60],['3 分钟',180],['5 分钟',300])
     const oldRun=data.mediumDrills[side].full,compare=cadence==='fast'?oldRun:data.drills[side].full
     const delta=run.cycles300-compare.cycles300
     get('speedDelta').textContent=(cadence==='fast'?'比中位多 ':'比低位少 ')+Math.abs(delta)+' 次'
     title(handName[side]+' · 起步计时 300 秒',run.cycles300,'个完整循环',
       [['第一拍',secs(a.first)],['最低反弹高度',fm(run.minBounceHeight*100)+' 厘米'],['手球接触峰值',fm(run.peakForce,0)+' N'],['单脚最小支撑力',fm(run.minFoot,1)+' N'],['拍球阶段脚漂',mm(run.footDrift)]],
       '从直径 50 厘米的圈内迈开，屈髋屈膝，双手捡球起立，放球后单手下拍。'+(m.dribbleOnly?.peakKneeDeg?'运球时髋部逐步降低 14 厘米，拍球阶段最大屈膝 '+degree(m.dribbleOnly.peakKneeDeg)+'，取球阶段屈膝更深。':'')+(isLong()?'完整片段包含 300 秒以后的延长复核。':'短片展示前 50 拍、49 个循环。可勾选五分钟全程。'),
       '按手触球、球落地、再触球计一次。比赛计时包含取球。若从第一拍另计 300 秒，则为 '+run.cyclesFromFirst+' 个循环。反弹高度量到球底，最小支撑力只统计拍球阶段。')
     test('同一起步 · '+run.steps.toLocaleString('zh-CN')+' 步复算',
         (m.power?'前 300 秒关节正机械功率平均 '+fm(m.power.positiveMeanW,1)+' W，峰值 '+fm(m.power.positivePeakW,1)+' W。':'')+'当前动作最长触球 '+fm(run.longestTouch*1000)+' 毫秒，最大拍间隔 '+secs(run.maxInterval)+'。含预演的计算耗时 '+fm(run.seconds,1)+' 秒，未计入模拟赛钟。每种模式各一条标称轨迹。')
   }else if(key==='three'&&revision==='arc'){
     const trial=data.arcRound,x=trial.shots[0],t=trial.summary.approach
     points=trial.trace
     cues=[['起步',.5],['到左区',t.t],['触球',x.both],['离架',x.lift],['出手',x.release],['命中',x.hit]]
     title('移动三分 · 左侧 45°',fm(x.hit,3),'秒首球命中',
       [['空手走近',secs(t.t)],['中段屈膝',degree(t.knee)],['双手触球',secs(x.both)],['前脚步幅',fm(x.advance_m*100,2)+' 厘米'],['轴心脚位移',fm(x.pivot_shift_mm,3)+' 毫米'],['整场成绩',trial.summary.score+' 分']],
       '从边线中部出发，走到左侧球架，双手取球后转向篮筐投篮。这里播放同一场 180 秒仿真的前 16.2 秒。',
       '左、中、右三架各 5 颗球，全程分别计算球的运动。球架采用分层托盘，篮下设回收箱。')
     test('两次同起点 · 均为 15 投 15 中','两次模拟的最后一球分别在 '+trial.results.map(y=>secs(y.last)).join('、')+' 命中。读角时机有所不同，尚未在多组新起点验证。首场关节力矩最高达到上限的 '+fm(trial.constraints.actuator_fraction*100,3)+'%，未验证实机余量。')
   }else if(key==='shot'||key==='three'){
     const a=data.rack[key],p=a.phases_s,c=a.current_25hz,b=a.original_25hz
     const finish=data.shots[key],orig=data.preCushion[key],stress=data.rackStress[key]
     const blind=data.rackRobust.blind[key].summary.checked
     if(revision!=='first'){
       const result=data.pairedShots.independent[key].summary,pre=result.preflight01
       const label=revision==='flow'?'舒展版整场 '+data.flowRound.n+' 投全中，得 '+data.flowRound.score+' 分。这里的偏移组使用先前的接近动作。':key==='shot'&&revision==='quick'?'本片采用更快的走近方案，仅验证标称单球。下列测试采用前版走近方案。':'本片为标称单球。'
       test('另批偏移测试 · 空手至命中并站稳 '+pre.passed+' / '+pre.total+' 组',
            label+'单测取球 '+blind.passed+' / '+blind.total+' 组通过。再用 '+pre.total+' 个新起点测试完整首球，加入出手预演后严格通过数从 '+result.frozen.passed+' 增至 '+pre.passed+'。'+(pre.passed<pre.total?'有一球虽投进，但蓄力时脚底曾短暂失去承重。':'')+'另用备用补偿方案测试 '+data.reserveShots[key].summary.total+' 个新起点，通过 '+data.reserveShots[key].summary.passed+' 个，单独计数。未计入预演计算时间。')
     }else{
       test('原方案取球 · 开发样本','同一批 '+stress.base.total+' 组扰动有 '+stress.base.retained+' 组取稳。再检查夹稳与离架先后、持续支撑和关节限制，'+stress.base.passed+' 组严格通过。上方可切换到新方案。')
     }
     cues=[['走近',.15],['下沉',p.reach+.33],['双手接触',a.both_s],['起身',a.lifted_s+.3],['出手',finish.release_s],['入筐',finish.hoop_cross_s]]
     title((key==='shot'?'罚球':'移动三分')+' · 空手至命中',fm(finish.score_s,3),'秒',
       [['双膝活动范围',fmt(c.knee)],['骨盆升降',fm(c.hip_m*100)+' 厘米'],['双手触球',secs(a.both_s)],['入筐中心偏差',mm(finish.hoop_error_m)],['落地反力峰值',fm(finish.foot_peak_after,0)+' N',revision==='quick'?fm(orig.foot_peak_after,0)+' N':'']],
       '从空手走近到屈膝取球、起身转向、出手命中，连续使用同一颗球。',
       '单球示范，未折算整场成绩。出手后腾空 '+fm(finish.flight_ms,1)+' 毫秒，落地后未再次腾空。全段 '+finish.saturated_steps+' 步触及力矩上限。无实体篮网，球在命中后 '+fm(finish.court_contacts_after_score.first_s-finish.score_s,3)+' 秒碰到底座护垫。')
   }else if(key==='layup'){
     const run=data.routes[activeChoice.layup],a=data.layup,r=run.drive,p=r.phases
     points=run.trace
     if(r.newEntry){
       const a=r.newEntry,c=a.reference,s=run.loads
       cues=[['走近',1.32],['屈髋',p.contact-.56],['双手触球',p.contact],['松手',r.floorRelease],['首拍',r.taps[0].contact],['首次抬脚',a.firstStepS],['过第一桶',p.passed_1],['过第二桶',p.passed_2],['收球',r.gather],['入筐',r.timing]]
       title('避障上篮 · 入筐',fm(r.timing,3),'秒',
         [['折算用时',secs(r.corrected)],['脚距',fm(a.stanceWidthM*100)+' 厘米','51.0'],['走近中段屈膝',degree(c.kneeWalk)],['运球中段屈膝',degree(s.knee),'51.2°'],['左右交替',r.pushCount+' 拍'],['收球后换步',r.extraSteps[0]+r.extraSteps[1]+' 次'],['推进反力峰值',fm(s.driveSupportN,0)+' N'],['落地反力峰值',fm(s.landingN,0)+' N']],
         '走 '+c.stepsWalk+' 步直接到球前。'+secs(p.contact)+' 双手触球，'+secs(r.taps[0].contact)+' 完成首拍，'+secs(a.firstStepS)+' 才迈步。收球后原地起跳投篮。',
         '取球位置按取球区中心建模，距起点 1.389 米。球由仿真放置，未使用视觉定位。')
       const stress=data.motionIndependent
       const bank=data.unseenRoutes
       test('独立起点 · 全程 '+stress.passes+' / '+stress.n+' 组','换一批起点前先固定动作选择规则。离线先试算 '+bank.forecasts+' 条路线，排除 '+bank.planning.rejectedBeforeIssue+' 条，'+bank.planning.firstForecastPasses+' 组首选路线可行。穿筐时间中位数 '+secs(bank.score.timing.median)+'。这批记录另行统计，主片仍为标称位置。')
       get('startTesting').append(document.createElement('br'),document.createTextNode('单例路线规划和复演用时中位数 '+fm(bank.cost.examplesS.median,1)+' 秒。控制器读取模型状态，尚未实时运行。推进峰值最高 '+fm(bank.loads.driveSupportN.maximum,0)+' N，双脚同时无载最长 '+fm(bank.loads.longestAirTicks.maximum*data.dt*1000,1)+' 毫秒，落地后未再次腾空。'))
       phases(stress.n,[['取球后回弹',stress.start,r.firstBounce],['到收球区',stress.drive,r.arrival],['全程通过',stress.passes,r.timing]])
       get('startTesting').append(document.createElement('br'),document.createTextNode('本轮手球峰值 '+fm(s.driveContactN,0)+' N，推进峰值 '+fm(s.driveSupportN,0)+' N。推进时双脚同时无载最长 '+fm(s.longestAirTicks*data.dt*1000,1)+' 毫秒，'+r.torqueLimitSteps+' 个积分步触及力矩上限。两套几何各检查 '+r.steps.toLocaleString('en-US')+' 步，未发现干涉。'))
     }
   }
   get('startTime').textContent=data.media[key].fps+' 帧/秒 · '+fm(data.media[key].duration,2)+' 秒'
   if(signed){
     const frames=data.coordination['tall']
     points=frames.map(z=>channel==='left'?[0,z[0],z[3]]:[0,z[1],z[2]])
   }
   if(feetView()){
     const sample=walkSignals(),shift=stageOrder(key)
     points=sample.signal.map(x=>[0,x[0],x[1]])
     const step=sample.steps[6],opposite=sample.steps[7]
     cues=[['左脚离地',step.off-shift],['左脚着地',step.on-shift],['右脚离地',opposite.off-shift],['右脚着地',opposite.on-shift]]
     get('startLoadNote').textContent='每分钟约 '+fm(sample.cadence,0)+' 步。左右脚按 2,000 Hz 复算，曲线按 50 Hz 取点。点击着地时刻会定位到最近的视频帧。'
   }
   const step=key==='landing'?500:feetView()?100:signed?5:15
   limit=Math.ceil(Math.max(...points.map(x=>Math.max(Math.abs(x[1]),Math.abs(x[2]))))/step)*step
   const markers=get('startCues');markers.replaceChildren()
   for(const [label,t]of cues){
     const item=button(label,()=>jump(t));item.title=secs(t);item.dataset.sec=t;markers.append(item)
   }
   get('startCues').classList.toggle('stLong',cues.length>4)
   get('startA').textContent=slots[key]
   get('startB').textContent=''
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
   const hz=chartRate()
   const i=Math.min(n-1,Math.round((seconds+stageOrder(key))*hz)),point=points[i]
   const span=chartSpan(),hzOffset=stageOrder(key)
   chartStart=dragStart??(taps()?Math.max(0,Math.min(data.media[key].duration-span,seconds-4)):0)
   const begin=Math.max(0,Math.floor((chartStart+hzOffset)*hz))
   const end=Math.min(n,Math.ceil((chartStart+span+hzOffset)*hz)+1)
   const tx=t=>4+(w-8)*(t-hzOffset-chartStart)/span,ty=v=>h-7-(h-19)*(signed?(v/limit+1)/2:v/limit)
   graph.lineWidth=1;graph.strokeStyle='#d1dce2'
   for(const v of (signed?[-limit,0,limit]:[0,.5*limit,limit])){graph.beginPath();graph.moveTo(4,ty(v));graph.lineTo(w-4,ty(v));graph.stroke()}
   const x=tx(i/hz)
   const colors={1:'#007f71',2:'#de6229',5:'#5b52be'}
   const channels=taps()?[1,2,5]:[1,2]
   for(const col of channels){
      graph.strokeStyle=colors[col];graph.lineWidth=col===5?1.3:2;graph.beginPath()
      for(let j=begin;j<end;j++){const xj=tx(j/hz);if(j===begin)graph.moveTo(xj,ty(points[j][col]));else graph.lineTo(xj,ty(points[j][col]))}
      graph.stroke()
   }
   graph.beginPath();graph.moveTo(x,3);graph.lineTo(x,h-3);graph.strokeStyle='#18344c';graph.lineWidth=1.2;graph.stroke()
   for(const col of channels){
      graph.beginPath();graph.arc(x,ty(point[col]),4,0,Math.PI*2);graph.fillStyle=colors[col];graph.fill();graph.strokeStyle='#fff';graph.stroke()
   }
   get('startLeft').textContent=key==='landing'?'原动作 '+fm(point[1],0)+' N':'左膝 '+degree(point[1])
   get('startRight').textContent=key==='landing'?'缓冲版 '+fm(point[2],0)+' N':'右膝 '+degree(point[2])
   if(signed){
      get('startLeft').textContent=(channel==='left'?'左腕 ':'右腕 ')+fm(point[1])
      get('startRight').textContent=(channel==='left'?'右脚 ':'左脚 ')+fm(point[2])
   }
   if(feetView()){
     get('startLeft').textContent='左脚 '+fm(point[1],0)+' N'
     get('startRight').textContent='右脚 '+fm(point[2],0)+' N'
   }
   get('startClock').textContent=seconds.toFixed(2)+' 秒'
   const scrub=get('startScrub')
   if(!scrub.matches(':active'))scrub.value=seconds
   get('startReadout').textContent=fm(seconds,2)+' / '+fm(data.media[key].duration,2)
   canvas.setAttribute('aria-valuenow',seconds.toFixed(2))
   const j=cues.findLastIndex(c=>c[1]<=seconds+.012)
   ;[...get('startCues').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)))
   if(taps()){
     const a=evidence()
     let lo=0,hi=a.events.length
     while(lo<hi){const j=(lo+hi)>>1;if(a.events[j].t<=Math.min(seconds,300))lo=j+1;else hi=j}
     get('startClock').textContent='球高 '+fm(point[5],0)+' cm'
     get('startRange').textContent=fm(chartStart,1)+'–'+fm(chartStart+span,1)+' 秒'
     get('startA').textContent=(walkingTap()?'走近运球':handName[side])+' · '+Math.max(0,lo-1)+' 次'
     get('startB').textContent=seconds<.01?'空手开场':seconds>300?'延长复核':seconds.toFixed(2)+' 秒'
   }else if(!['pair','landing'].includes(key))get('startB').textContent=seconds<.05?'空手开场':seconds.toFixed(2)+' 秒'
 }
 function pace(){vid.defaultPlaybackRate=vid.playbackRate=Number(rate.value)}
 function pauseOthers(){for(const v of document.querySelectorAll('video'))if(v!==vid&&!v.paused)v.pause()}
 function clearPending(){
    clearTimeout(decoderWait)
    if(sourceTicket)sourceTicket.abort()
    sourceTicket=null
    if(blob)URL.revokeObjectURL(blob)
    blob='';promise=null
 }
 function frameSource(m,useLite){
    const small=data.mobile?.[m.src]
    preferLite=!!(useLite&&small)
    const actual=preferLite?'省流':'原画'
    quality.options[0].textContent='自动 · '+actual
    get('startQualityControl').hidden=!small
    vid.dataset.quality=preferLite?'lite':'full'
    vid.src=remote+(preferLite?'lite/':'')+m.src+'.mp4?v='+(preferLite?small.digest:m.sha)
    vid.preload='auto';vid.load();pace()
    const ticket=token
    clearTimeout(decoderWait)
    decoderWait=setTimeout(()=>{
      if(ticket===token&&vid.readyState<2&&!document.hidden&&intent&&!alternate)retryFrame()
    },12000)
 }
 function retryFrame(){
    if(!key)return
    const m=data.media[key]
    if(alternate||!data.mobile?.[m.src]){
       if(vid.error)get('startNote').textContent='回放暂时未能加载，可重新选择片段或切换画质。'
       return
    }
    alternate=true
    const t=vid.currentTime||targetTime,play=intent&&!document.hidden
    token++;seekToken++;clearPending()
    frameSource(m,!preferLite)
    if(quality.value!=='auto')quality.value=preferLite?'lite':'full'
    if(t>.01)jump(t,play);else if(play)vid.play().catch(()=>{})
    get('startNote').textContent='当前画质加载较慢，已切换为'+(preferLite?'省流':'原画')+'。'+get('startNote').textContent
 }
 async function jump(sec,resume=false){
    const seq=++seekToken,local=token,at=Math.max(0,Math.min(data.media[key].duration-.021,sec))
    targetTime=at;intent=resume
    vid.pause()
    // A paused media stream can keep an identical HTTP request pending.
    // Prefer range seeks. Use a separate request for servers without ranges.
    const native=vid.seekable.length&&vid.seekable.end(vid.seekable.length-1)>=at
    if(!native&&!blob&&!promise){
       const src=new URL(vid.src)
       src.searchParams.set('seek','1')
       sourceTicket=new AbortController()
       promise=fetch(src,{signal:sourceTicket.signal}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(x=>{
          if(local!==token)return
          blob=URL.createObjectURL(x);vid.src=blob;vid.preload='auto';vid.load()
       }).catch(()=>{if(local===token){vid.preload='auto';vid.load()}})
    }
    if(promise)await promise
    if(local!==token||seq!==seekToken)return
    const set=()=>{if(local!==token||seq!==seekToken)return;vid.pause();vid.currentTime=at;pace();plot();if(resume)vid.play().catch(()=>{})}
    if(vid.readyState>=1)set()
    else vid.addEventListener('loadedmetadata',set,{once:true})
 }
 function choose(next,play=true){
   key=next;token++;seekToken++;dragStart=null;intent=play;targetTime=0;alternate=false;vid.pause()
   clearPending()
   const pick=key==='shot'||key==='three'
   const choices=get('startVariants');choices.replaceChildren()
   choices.hidden=true
   if(clips[key]){
     const opt=activeChoice[key]
     if(key==='tall')data.media.tall=data.relaxedClips[opt]
     if(key==='layup')data.media.layup=data.routes[opt].media
   }
   get('startPattern').hidden=key!=='dribble'
   get('startCadence').hidden=key!=='dribble'
   if(key==='dribble'){
     if(side!=='LR'&&cadence==='stable')cadence='fast'
     const pack=selectedDrill()
     for(const b of get('startCadence').querySelectorAll('button')){
       b.hidden=b.dataset.cadence==='stable'&&side!=='LR'
       b.setAttribute('aria-pressed',String(b.dataset.cadence===cadence))
     }
     get('startLongWrap').hidden=!pack.full
     data.media.dribble=isLong()?pack.fullMedia:pack.media
     for(const b of get('startPattern').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.stroke===side))
   }
   get('startRevisions').hidden=!pick
   if(pick){
     revision=shotModes[key]
     const option=revision==='arc'?{media:data.arcRound.first,trace:data.arcRound.trace}:revision==='flow'?data.flowShot:revision==='guarded'?data.guardedShot:(revision==='quick'?fast:first)[key]
     if(revision!=='arc'){data.shots[key]=option.shot;data.rack[key]=option.rack}
     data.media[key]=option.media;data.traces[key]=option.trace
     get('startMatch').hidden=false;get('startMatch').href='?match='+key+'#match'
   }
   const m=data.media[key]
   for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.clip===key))
   get('startScrub').max=m.duration
   vid.poster=remote+m.src+'.jpg?v='+m.sha
   const compact=quality.value==='lite'||quality.value==='auto'&&
     (matchMedia('(max-width: 860px)').matches||navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType))
   frameSource(m,compact)
   vid.setAttribute('aria-label',slots[key]+' · 全身模拟')
   describe();plot()
   if(play){pauseOthers();vid.play().catch(()=>{})}
 }
 for(const b of get('startChannels').children)b.onclick=()=>{channel=b.dataset.channel;describe();plot()}
 function navigate(k,same=false){
   const before=vid.currentTime,playing=!vid.paused
   choose(k,!same)
   if(same)jump(before,playing)
   const url=new URL(location.href)
   url.searchParams.set('start',k)
   url.searchParams.delete('variant')
   if(k==='dribble')url.searchParams.set('hand',side);else url.searchParams.delete('hand')
   if(k==='dribble'&&cadence!=='fast')url.searchParams.set('tempo',cadence);else url.searchParams.delete('tempo')
   if(isLong())url.searchParams.set('length','full');else url.searchParams.delete('length')
   if(quality.value==='auto')url.searchParams.delete('quality');else url.searchParams.set('quality',quality.value)
   url.hash='startup';history.replaceState(null,'',url)
 }
 quality.onchange=()=>navigate(key,true)
 full.onchange=()=>navigate('dribble')
 for(const b of get('startCadence').querySelectorAll('button'))b.onclick=()=>{cadence=b.dataset.cadence;navigate('dribble')}
 for(const b of get('startPattern').querySelectorAll('button'))b.onclick=()=>{side=b.dataset.stroke;navigate('dribble')}
 for(const [k,label]of Object.entries(slots)){
    if(k==='raise'){
      const b=button(label,()=>location.assign('./?view=jump#dunk'))
      b.dataset.clip=k;bar.append(b);continue
    }
    if(!data.media[k])continue
    const b=button(label,()=>navigate(k))
    b.dataset.clip=k;bar.append(b)
 }
 const rules=document.createElement('a')
 rules.textContent='原地运球规则 · 9 月 29 日发布稿'
 rules.href='https://www.gdppnet.com/upload/file/20260929/1790647688638.pdf#page=16'
 rules.target='_blank';rules.rel='noopener'
 host.querySelector('.stSources').append(rules)
 get('startRounds').textContent='按实际仿真时间统计。训练中保留失败样本，画面只显示各动作的当前回放。'
 rate.onchange=pace;vid.onloadedmetadata=()=>{pace();plot()}
 vid.ontimeupdate=vid.onseeked=plot
 const toggle=get('startToggle')
 function transport(){
    toggle.textContent=vid.paused?'播放':'暂停'
    toggle.setAttribute('aria-label',toggle.textContent)
 }
 vid.onplay=()=>{intent=true;pauseOthers();pace();transport()}
 vid.onpause=transport
 vid.onclick=toggle.onclick=()=>{intent=vid.paused;if(intent)vid.play().catch(()=>{});else vid.pause()}
 get('startScrub').oninput=e=>jump(Number(e.target.value))
 get('startFull').onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(vid.requestFullscreen)await vid.requestFullscreen().catch(()=>{})
    else if(vid.webkitEnterFullscreen)vid.webkitEnterFullscreen()
 }
 document.addEventListener('fullscreenchange',()=>{vid.controls=document.fullscreenElement===vid})
 vid.onerror=()=>{if(vid.error)retryFrame()}
 vid.onloadeddata=()=>clearTimeout(decoderWait)
 for(const v of document.querySelectorAll('video'))if(v!==vid)v.addEventListener('play',()=>{intent=false;vid.pause()})
 let raf
 vid.addEventListener('playing',()=>{cancelAnimationFrame(raf);const loop=()=>{plot();if(!vid.paused&&!vid.ended)raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)})
 const scrubChart=e=>jump((dragStart??chartStart)+Math.min(1,Math.max(0,(e.clientX-canvas.getBoundingClientRect().left-4)/(canvas.clientWidth-8)))*chartSpan())
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);dragStart=chartStart;scrubChart(e)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))scrubChart(e)}
 canvas.onlostpointercapture=()=>{dragStart=null;plot()}
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(vid.currentTime+(e.key==='ArrowRight'?.02:-.02))}}
 new ResizeObserver(plot).observe(canvas)
 const latest=get('startLatest')
 latest.onclick=()=>location.reload()
 let refreshing=false
 async function checkUpdate(){
   if(document.hidden||refreshing)return
   refreshing=true
   try{
     const r=await fetch('startup-version.json',{cache:'no-store'})
     if(r.ok&&(await r.json()).revision>data.revision)latest.hidden=false
   }catch{}finally{refreshing=false}
 }
 window.addEventListener('rba-refresh',checkUpdate)
 document.addEventListener('visibilitychange',checkUpdate)
 host.hidden=false
 choose(Object.hasOwn(slots,params.get('start'))?params.get('start'):'tall',true)
 if(location.hash==='#startup')requestAnimationFrame(()=>host.scrollIntoView({block:'start'}))
})().catch(e=>console.warn('开场项目暂不可用',e))
