/* Read-only playback of audited opening motions. Chart samples use simulation time. */
;(async()=>{
 const get=id=>document.getElementById(id)
 const host=get('startup')
 if(!host)return
 const params=new URLSearchParams(location.search)
 if((location.hash&&location.hash!=='#startup')||([...params.keys()].some(k=>['show','shots','drill','pick'].includes(k))&&!params.has('start')))return
 const res=await fetch('startup-view.json?v=20.22',{cache:'no-cache'})
 if(!res.ok)throw Error('startup data unavailable')
 const data=await res.json(), remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 host.innerHTML=`<div class="stHead"><h2>步态与自主取球</h2><span class="stTag">全身仿真</span><button type="button" id="startLatest" hidden>有新结果，点此更新</button><a download href="startup.json">下载训练记录</a></div>
 <div id="startPicks" class="stBar" role="group" aria-label="开场动作"></div>
 <div class="stPickVersion" id="startRevisions" hidden><span>取球与出手</span><button data-revision="arc" type="button">整场首球</button><button data-revision="flow" type="button">舒展步态</button><button data-revision="quick" type="button">新版</button><button data-revision="guarded" type="button">预压取球</button><button data-revision="first" type="button">原方案</button><a id="startMatch" href="?match=shot#match">看 180 秒整场 ↗</a><span id="startTimeGain"></span></div>
 <div class="stPickVersion" id="startPattern" hidden role="group" aria-label="运球手选择">
 <span>拍球方式</span><button type="button" data-stroke="LR">左右交替</button><button type="button" data-stroke="L">左手</button><button type="button" data-stroke="R">右手</button>
 <label id="startLongWrap"><input type="checkbox" id="startLong">五分钟全程</label></div>
 <div class="stPickVersion" id="startCadence" hidden role="group" aria-label="下拍节奏">
 <span>下拍节奏</span><button type="button" data-cadence="fast">低位提速</button><button type="button" data-cadence="medium">中位节奏</button><button type="button" data-cadence="former">前版提频</button><button type="button" data-cadence="stable">强化支撑</button><button type="button" data-cadence="light">轻拍</button><span id="speedDelta"></span></div>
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
 <p>步态对照采用同一机位、同一仿真时钟，从第 0.04 秒播放。旧版为存档的 25 帧/秒轨迹，新版每秒 50 帧。比较数值均以 25 Hz 采样，截取从起点前进 1.40 至 4.05 米的路段。膝角为双膝样本中位数，摆幅为左右肩俯仰角极差的平均值。点击曲线或时刻可暂停回看，图中为新版角度。</p>
 <p>除相机专项外，捡球规划预先知道静球位置。手掌和指端采用简化接触模型。站位和球架尺寸含工程假设，移动三分整场使用 15 颗独立仿真球，其余分解动作中旁边的备用球仅供示意。取球不计比赛得分，实机动作与安全性仍需另行验证。人机协同项目由人传来球，继续按接球规则训练。</p>
 <p>公开演示用于观察脚跟着地、后脚蹬离、交替摆臂和转向节奏。控制器用本机模型重新求解，未导入厂商控制程序。</p>
 <div class="stSources"><a target="_blank" rel="noopener" href="https://www.sportplan.net/drills/Basketball/Passing-Technique/Pick-up-ball-and-Bounce-Pass-Basket102.jsp">地滚球取球练习</a><a target="_blank" rel="noopener" href="https://www.engineai.com.cn/product-se01">众擎 SE01</a><a target="_blank" rel="noopener" href="https://www.agibot.com.cn/products/X2">智元 X2</a><a target="_blank" rel="noopener" href="https://www.unitree.com/g1/">宇树 G1</a></div></details>`
 const vid=get('startFilm'),rate=get('startRate'),canvas=get('startPlot'),graph=canvas.getContext('2d'),bar=get('startPicks')
 const fm=(v,n=1)=>(Math.round((Number(v)+1e-10)*10**n)/10**n).toFixed(n),mm=v=>fm(v*1000,2)+' 毫米',degree=x=>fm(x)+'°',secs=x=>fm(x,3)+' 秒'
 const slots={pair:'步态对照',tall:'舒展步态',walk:'走近球台',feet:'脚步近景',carry:'走近捡球',stepIn:'宽站对照',deep:'原地对照',dribble:'起步运球',shot:'罚球首球',three:'三分首球',layup:'避障上篮',raise270:'起跳 2.70 米',raise260:'起跳 2.60 米',landing:'落地缓冲'}
 const labels=[['起步',.95],['行进',2.84],['换步',4.18],['收步',6.52]]
 const stageOrder=k=>k==='pair'?0.04:0
 const button=(label,callback)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=callback;return b}
 const first=data.firstPossessions
 const fast={shot:data.paceShot,three:{rack:data.rack.three,shot:data.shots.three,media:data.priorArc,trace:data.traces.three}}
 const clips={pair:{relaxed:'舒展步态',fast:'快速走近'},tall:{side:'侧面全身',steps:'足部细节'},carry:{target:'视觉取球',direct:'球位已知',roll:'单手拨近',drill:'宽站后运球',camera:'宽站视觉',pov:'第一视角',reclose:'收脚平衡'},layup:{athletic:'第一轮 · 最快',second:'第二轮 · 减冲',third:'第三轮',squat:'宽站对照',soft:'缓冲落地',swing:'配合摆臂',reference:'前版对照'}}
 clips.raise270=clips.raise260={firm8:'持球最高',brace:'前版持球',quiet:'低冲击对照',upright:'前版起跳',height:'收腿最高',cushion:'减冲落地',steps:'原版走近',close:'近球对照',optical:'相机取球'}
 const activeChoice=Object.fromEntries(Object.entries(clips).map(([name,c])=>[name,Object.keys(c)[0]]))
 activeChoice.layup='second'
 const requested=params.get('start'),version=params.get('variant')
 if(clips[requested]&&Object.hasOwn(clips[requested],version))activeChoice[requested]=version
 const isWalk=()=>['pair','walk','tall','feet'].includes(key)
 const walkingTap=()=>key==='carry'&&activeChoice.carry==='drill'
 const taps=()=>key==='dribble'||walkingTap()
 let channel='left',signed=false
 const usesArms=()=>isWalk()&&['left','right'].includes(channel)
 const feetView=()=>isWalk()&&channel==='force'
 const walkSignals=()=>data.pressure[key==='tall'||(key==='pair'&&activeChoice.pair==='relaxed')?'relaxed':'fast']
 const shotModes={shot:requested==='shot'&&['quick','first','guarded'].includes(version)?version:'flow',three:requested==='three'&&['first','quick'].includes(version)?version:'arc'}
 let revision=shotModes.shot, side=['L','R','LR'].includes(params.get('hand'))?params.get('hand'):'LR'
 const handName={L:'左手',R:'右手',LR:'左右交替'}
 let cadence=['medium','former','stable','light'].includes(params.get('tempo'))?params.get('tempo'):'fast'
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
        if(previous){const a=document.createElement('em');a.textContent='旧 '+previous;r.append(a)}
        r.append(document.createTextNode(actual));d.append(l,r);list.append(d)
    }
 }
 function describe(){
   const relaxed=key==='pair'&&activeChoice.pair==='relaxed'
   const w=data.pace,now=(relaxed?data.tall:w).comparison,old=data.compare.earlier
   const fmt=a=>a.map(d=>fm(d,1)+'°').join(' / ')
   points=data.traces[key]||data.traces[key.startsWith('raise')?'raise':'walk']
   cues=labels.map(([n,t])=>[n,t-stageOrder(key)])
   const target=key==='carry'&&activeChoice[key]==='target'
   const useCamera=key==='carry'&&['target','camera','pov'].includes(activeChoice[key])
   get('startingFrame').hidden=get('eyeArrive').hidden=!useCamera
   get('startVision').classList.toggle('stTwoFrames',useCamera)
   get('startStage').classList.toggle('stPov',useCamera&&activeChoice[key]==='pov')
   if(useCamera)get('startingImage').src=target?'start-target-initial.png?v='+data.targetTest.measured.first.slice(0,10):'start-eye-origin.png?v='+data.eyeTest.sample.estimate.startup.input.slice(0,10)
   get('startVision').hidden=!(useCamera||(key.startsWith('raise')&&activeChoice[key]==='optical'))
   if(!get('startVision').hidden)get('startEye').src=target?'start-target-close.png?v='+data.targetTest.measured.second.slice(0,10):useCamera?'start-eye-input.png?v='+data.eyeTest.sample.frame.slice(0,10):'ground-raise-input.png'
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
       [['前版膝屈角',degree(now.knee)],['骨盆高度',fm(c.pelvis*100)+' 厘米',fm(now.pelvis*100)],['肩部摆幅',degree(c.arm),degree(now.arm)],['中段速度',fm(c.midSpeed,2)+' m/s',fm(now.midSpeed,2)],['停位偏差',mm(r.residual)]],
       '观察支撑腿在身体经过脚掌上方时伸展、摆动腿屈膝，以及对侧手臂的前摆。此段以 1× 播放可查看实际步频。',
       '同一段 5.45 米通道走了 '+r.footsteps.reduce((x,y)=>x+y,0)+' 步，用时 '+secs(r.values.time)+'。首次建立接触后双脚同时无载 '+r.values.air+' 步，力矩截断 '+r.values.clipped+' 步。')
     test('步态实验','与走近球台片段相比，步态更直立，用时多 '+secs(r.values.time-w.values.time)+'，单脚支撑峰值由 '+fm(w.pressure,0)+' 增至 '+fm(r.pressure,0)+' N。罚球整场开局沿用此处的舒展步态。')
   }else if(key==='carry'&&activeChoice.carry==='roll'){
     const a=data.guide.report,t=a.stages
     points=data.guide.trace
     cues=[['走近',1.25],['俯身',t.approach],['单手拨球',t.contact],['双手接稳',t.grip],['离地',t.lift],['站起',t.pickup-.05]]
     title('单手拨近 · 双手捡起',fm(Math.abs(a.gripTravelXY[0])*100,2),'厘米回拨距离',
       [['两脚间距',fm(a.width*100)+' 厘米'],['初触时屈膝',degree(a.kneeAtTouch[0])],['初触时躯干倾角',degree(a.angle1)],['双手合握',secs(t.grip)],['双手合握时倾角',degree(a.angle2)],['手球接触峰值',fm(a.maxGripN,0)+' N']],
       '四步走近，屈膝俯身，左手轻拨让球沿地面滚向自己。双手在球两侧接稳，再伸髋、伸膝起身。',
       '球位已知，单独练习。在双手接稳时仍然弯腰较深，整套动作比直接取球慢，暂未用于比赛。')
     test('地面接触与身体干涉检查','从左手触球到双手接稳，球始终接触地面。原始结构和外观模型分别复核 '+a.steps.toLocaleString('en-US')+' 步，均未检出干涉。')
   }else if(target){
     const a=data.targetTest,t=a.stages,g=a.holdout,prior=a.sameCases
     points=a.trace
     cues=[['初始画面',0],['再定位',t.approach],['夹起',t.contact],['离地',t.lift],['起身',t.lift+.65],['首次反弹',t.first_bounce]]
     title('视觉取球至首次回弹',g.accepted+' / '+g.n,'组通过',
       [['双手时差 ≤ 0.5 毫秒',g.withinOneStep+' 组'],['双手时差最大值',fm(g.peakDelayMS)+' 毫秒'],['近距定位误差中位数',fm(g.medianErrorMM,3)+' 毫米'],['站定后足底最大位移',fm(g.maxDriftMM,3)+' 毫米'],['最低单脚支撑力',fm(g.minNormalN)+' N']],
       '第一帧确认目标，四步走近，'+secs(t.approach)+' 再拍一帧修正手位。双脚间距约 34 厘米。画面为新测试的第一组。',
       '本项只检查起步、握持、起身、松手和首次回弹。避障三轮采用固定球位，单独计分。')
     get('visionResults').textContent='机器人起点左右随机偏移最多 1 毫米，篮球前后和左右各偏移最多 4 毫米。'
     get('visionLimits').textContent='相机内外参、光照和球面朝向固定。误差只适用于这个模拟视野，尚未验证现场测量精度。'
     test('开发组与独立复测','同一组 '+prior[0].n+' 次测试，从固定动作到修正起点、加足底反馈、按图像调整手位、优化合掌，各阶段分别通过 '+prior.map(x=>x.passed).join('、')+' 次。固定参数后另测 '+g.n+' 组，逐步重算 '+g.steps.toLocaleString('zh-CN')+' 步并复核碰撞。')
   }else if(key==='carry'&&activeChoice.carry==='direct'){
     const shot=data.narrow.proof,a=shot.entryAudit,d=shot.stages
     points=data.narrow.trace
     cues=[['起步',.87],['到位',d.approach],['屈髋',d.contact-.75],['触球',d.contact],['举起',d.lift+.6],['松手',d.release],['回弹',d.first_bounce]]
     title('地面取球 · 双脚间距',fm(a.widthM*100),'厘米',
       [['到位步数',a.stepsWalk+' 步','6 步'],['走近用时',secs(d.approach),secs(data.stepIn.split*data.dt)],['走近中段屈膝',degree(a.kneeWalk)],['俯身阶段最大屈膝',degree(a.kneeMax)],['首次同时触球',secs(d.contact)],['双脚最小承重',fm(a.minFoot,0)+' N']],
       '最后两步直接落在球前，双脚基本朝前。屈髋下探，双手夹起地面球，起身再放球。选“避障上篮”继续看同一条轨迹。',
       '球放在取球区中心，距起点 1.389 米，沿用早期工程布置。实际球位由仿真设定。本片从空手直到第一次反弹，未使用视觉定位。')
     test('动作仍在调整','首次触球时双膝约 '+degree(a.contactKnee[0])+'，躯干前倾 '+degree(a.contactPitch)+'。持球阶段脚底位移小于 '+mm(a.driftM+.000005)+'。模型腰部只可转向，仍在试验侧身取球。')
   }else if(walkingTap()){
     const c=data.carry,a=data.walkDribble.proof
     points=data.walkDribble.trace
     cues=[['走近',1.4],['下蹲',4.96],['捡球',a.grasp],['球离地',a.lift],['第一拍',a.first],['第 50 拍',a.events[49].t]]
     title('走近捡球 · 首次回弹后下拍',fm(a.first,3),'秒',
       [['双手触球',secs(a.grasp)],['触球时屈膝',degree(c.kneeAtContact[0])],['起身后松手',secs(a.release)],['左右交替',a.impulses+' 拍'],['完整循环',a.cycles+' 次']],
       '从距球 1.295 米处空手启动。四步接近，两步打开站距，屈髋屈膝、伸手夹球再站起。脚留在原处，松手后左右交替下拍。',
       '这段包含额外 1 米接近，单独训练动作衔接。原地耐力赛从中心圈启动，见「起步运球」。')
     test('全程同一颗球 · '+a.steps.toLocaleString('zh-CN')+' 步复算','捡球时骨盆升降 '+fm(c.pelvisTravel*100)+' 厘米。拍球阶段脚底最大漂移 '+mm(a.footDrift)+'，最长触球 '+fm(a.longestTouch*1000)+' 毫秒。仅验证标称球位。')
   }else if(useCamera){
     const eye=data.eyeTest,s=eye.sample,p=eye.holdout,gate=eye.acquisition
     const counts=p.names.map(name=>eye.groups.find(g=>g.tag===name).passed)
     points=eye.trace
     cues=[['起步前',0],['近处定位',s.cameraTime],['夹球',s.contact],['起身',s.off+.6]]
     title('相机引导取球 · 通过检查',p.passed+' / '+p.n,'组',
       [['识别并捡起',p.raised+' 组'],['近距误差中位数',fm(p.error_mm.median,2)+' 毫米'],['触球时间差中位数',fm(p.contactGap_ms.median)+' 毫秒'],['相差不超过 0.5 毫秒且通过',p.synchronized+' 组']],
       '机器人先判断球是否处在前方可达区域，再沿预设路线走近 1 米。第 '+fm(s.cameraTime,3)+' 秒重新定位，用估计球位修正手臂，用受力反馈保持支撑。切换相机取球与第一视角可看同一时刻。',
       '画面来自第一批的第 1 组。控制器只在起步前和走近后使用两帧彩色图。其余第一视角画面用同一安装位置回放，预演用时未计入模拟时钟。')
     get('visionResults').textContent='两次定位的误差中位数分别为 '+fm(gate.error_mm.median,2)+' 和 '+fm(p.error_mm.median,2)+' 毫米。第一帧中球的上缘超出画面，检测器用可见轮廓估计球心。'
     get('visionLimits').textContent='另测 '+gate.rejected+' 个看不到球或球位不合适的画面，均未触发走近。对其中 '+gate.stops.length+' 种不同物理初态各复算 2 秒，双脚持续承重。相机与接触均为仿真。'
     test('两批独立测试 · '+counts.map(x=>x+' / 100').join('、'),
       '两批共 '+p.steps.toLocaleString('zh-CN')+' 个物理步。'+(p.misses.length?'第二批有一组短暂单脚卸载 0.5 毫秒，按未通过计。':'')+'必须满足双手持续夹持、捡球阶段双脚承重、无干涉及关节合规。另列双手触球相差不超过 0.5 毫秒的子集。统计到起身持球为止。另用较小的力矩修正量测试 '+eye.alternate.n+' 组，通过 '+eye.alternate.passed+' 组。')
   }else if(key==='carry'){
     const c=data.carry
     cues=[['走近',1.45],['迈开',3.51],['双手捡球',c.first],['起身',c.off+.65],['收脚',c.footsteps.at(-1).start+.18],['站稳',c.duration-.5]]
     title('走近捡球 · 起身持球',fm(c.reclose*c.dt,3),'秒',
        [['双手触球',secs(c.first)],['触球时屈膝',degree(c.kneeAtContact[0])],['骨盆升降',fm(c.pelvisTravel*100)+' 厘米'],['站距变化',fm(c.openSpan*100)+' → '+fm(c.finalSpan*100)+' 厘米'],['末 0.8 秒球高波动',mm(c.holdVariation)]],
        '空手走近 1 米，双脚迈开，屈髋屈膝并用双手夹起地面球。随后右脚、左脚依次收回，球心最终高 '+fm(c.end[2],2)+' 米。',
        '收脚是平衡练习，含持球换脚，不计比赛成绩。按比赛动作查看捡球后先放球，再单手拍球，请选「起步运球」。')
     test('同一颗球连续复算 '+c.steps.toLocaleString('zh-CN')+' 步','首次建立足底支撑后，双脚同时无载 '+c.bothUnloaded+' 步。捡球时双脚持续承重，脚底最大漂移 '+mm(c.footDrift)+'。两手夹稳后至片尾未脱手。关节力矩最高使用上限的 '+fm(100*c.maxEffort)+'%，只验证本段时长。')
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
         (m.power?'前 300 秒关节正机械功率平均 '+fm(m.power.positiveMeanW,1)+' W，峰值 '+fm(m.power.positivePeakW,1)+' W。':'')+(cadence==='fast'?'中位节奏':'低位提速')+'为 '+compare.cycles300+' 次，手球接触峰值 '+fm(compare.peakForce,0)+' N。当前动作最长触球 '+fm(run.longestTouch*1000)+' 毫秒，最大拍间隔 '+secs(run.maxInterval)+'。含预演的计算耗时 '+fm(run.seconds,1)+' 秒，未计入模拟赛钟。每种模式各一条标称轨迹。')
   }else if(key==='landing'){
     const a=data.cushion,t=a.trace,v=a.paired
     const old=Math.max(...t.old),now=Math.max(...t.new)
     const peak=t.new.indexOf(now)/chartRate()
     points=t.new.map((y,i)=>[0,t.old[i],y])
     cues=[['腾空',.5],['接地',t.impact],['反力峰值',peak],['缓冲',2.5]]
     title('落地竖向峰值 · 100 组均值',fm(v.mean_vertical_after/1000,2),'kN',
      [['原方案均值',fm(v.mean_vertical_before/1000,2)+' kN'],['首组峰值',fm(now,0)+' N',fm(old,0)],
       ['逐组降低',v.vertical_lower+' / '+v.comparable],['力矩触顶步数中位增量','+'+v.median_extra_saturated_steps+' 步']],
      '左侧为原动作，右侧为缓冲动作。双脚接地附近的 0.60 秒放慢 8 倍，画面用 400 帧/秒的姿态采样，受力按仿真每秒 2,000 步记录。',
      '视频本身为八分之一速。曲线显示首组，落地峰值统计采用 100 组相同球位、相同相机估计的逐对比较。')
     test('使用范围','只比较起跳后的着地。各组的竖向峰值和合力峰值都降低，力矩触顶步数有所增加。起跳前仍有短暂双脚无载，尚不能据此判定实机安全。')
   }else if(key==='stepIn'){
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
         '本段从宽站距开始，验证到球心高 '+fm(a.end[2],3)+' 米，未计入比赛。延长静止保持时球会下滑，可切到起步运球查看松手与反弹。')
   }else if(key==='pair'){
     const sync=data.coordination.versions
     if(relaxed)points=data.traces.tall
     test('手脚配合 · 同一路段','新版左腕和右脚、右腕和左脚前后运动的相关系数分别为 '+(relaxed?sync.extended:sync.current).correlations.map(x=>fm(x,3)).join(' 和 ')+'。旧版为 '+sync.old.correlations.map(x=>fm(x,3)).join(' 和 ')+'。切换曲线可以逐步比较。')
     title('中段膝屈角中位数',degree(now.knee),'新版',
       [['旧版膝屈角',degree(old.knee)],['骨盆高度',fm(now.pelvis*100)+' 厘米',fm(old.pelvis*100)],['肩部摆幅',degree(now.arm),degree(old.arm)],['中段速度',fm(now.midSpeed,2)+' m/s',fm(old.midSpeed,2)]],
       '左右按同一时钟播放。留意新版前脚跟先触地、后脚跟抬起，左腿向前时右臂前摆。选 1× 查看实际节奏。','旧版存档在走完后供球。新版开场时球已静置在台面。下方保留历次完整赛程。')
   }else if(key==='walk'||key==='feet'){
     const prev=data.walking.long
     test('实测变化','5.45 米用时由 '+secs(prev.values.time)+' 降到 '+secs(w.values.time)+'，单脚支撑峰值从 '+fm(prev.pressure,0)+' 降到 '+fm(w.pressure,0)+' N。停位误差从 '+mm(prev.residual)+' 降到 '+mm(w.residual)+'。')
     title('5.45 米空手走近',fm(w.values.time,3),'秒',
       [['左右落脚',w.footsteps.join(' / ')+' 步'],['峰值速度',fm(w.values.velocity,2)+' m/s'],['停位偏差',mm(w.residual)],['单脚最大支撑力',fm(w.pressure,0)+' N']],
       '从静止开始，步幅先增大再缩小。靠近球台后双脚收稳，手臂回到体侧。选择罚球首球可继续查看转身和拿球。','初始足底接触建立后逐步检查，行进中双脚同时无载 '+w.values.air+' 步，力矩截断 '+w.values.clipped+' 步。')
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
       (revision==='flow'?'前 '+data.flowShot.prefixTicks.toLocaleString('en-US')+' 个物理步与舒展步态逐步一致。中段屈膝 '+degree(data.tall.comparison.knee)+'，随后从固定球台取球、转身投篮。':'从空手走近到屈膝取球、起身转向、出手命中，连续使用同一颗球。')+(key==='three'?'右脚支撑，左脚前移 '+fm(a.marked_step_m*100)+' 厘米。':'双脚留在投篮区。')+'按相同的 1.6 秒取球窗口复测，旧版双膝活动范围 '+b.knee.map(x=>fm(x,2)+'°').join(' / ')+'。',
       '单球示范，未折算整场成绩。出手后腾空 '+fm(finish.flight_ms,1)+' 毫秒，落地后未再次腾空。全段 '+finish.saturated_steps+' 步触及力矩上限。无实体篮网，球在命中后 '+fm(finish.court_contacts_after_score.first_s-finish.score_s,3)+' 秒碰到底座护垫。')
   }else if(key==='layup'){
     const run=data.routes[activeChoice.layup],a=data.layup,r=run.drive,p=r.phases
     points=run.trace
     if(r.newEntry){
       const a=r.newEntry,c=a.reference,s=run.loads
       cues=[['走近',1.32],['屈髋',p.contact-.56],['双手触球',p.contact],['松手',r.floorRelease],['首拍',r.taps[0].contact],['首次抬脚',a.firstStepS],['过第一桶',p.passed_1],['过第二桶',p.passed_2],['收球',r.gather],['入筐',r.timing]]
       title('避障上篮 · 第 '+(1+['athletic','second','third'].indexOf(activeChoice.layup))+' 轮命中',fm(r.timing,3),'秒',
         [['折算用时',secs(r.corrected)],['脚距',fm(a.stanceWidthM*100)+' 厘米','51.0'],['走近中段屈膝',degree(c.kneeWalk)],['运球中段屈膝',degree(s.knee),'51.2°'],['左右交替',r.pushCount+' 拍'],['收球后换步',r.extraSteps[0]+r.extraSteps[1]+' 次'],['推进反力峰值',fm(s.driveSupportN,0)+' N'],['落地反力峰值',fm(s.landingN,0)+' N']],
         '走 '+c.stepsWalk+' 步直接到球前。'+secs(p.contact)+' 双手触球，'+secs(r.taps[0].contact)+' 完成首拍，'+secs(a.firstStepS)+' 才迈步。收球后原地起跳投篮。',
         '同场地三套已筛选的控制器复测。取球位置按取球区中心建模，距起点 1.389 米，比宽站对照远 9.4 厘米。球由仿真放置，未使用视觉定位。')
       const stress=data.motionIndependent
       const bank=data.unseenRoutes
       test('独立起点 · 全程 '+stress.passes+' / '+stress.n+' 组','换一批起点前先固定动作选择规则。旧版通过 '+data.motionFirstTest.passes+' / '+data.motionFirstTest.n+' 组。新版离线先试算 '+bank.forecasts+' 条路线，排除 '+bank.planning.rejectedBeforeIssue+' 条，'+bank.planning.firstForecastPasses+' 组首选路线可行。穿筐时间中位数 '+secs(bank.score.timing.median)+'。这批记录另行统计，主片仍为标称位置。')
       get('startTesting').append(document.createElement('br'),document.createTextNode('单例路线规划和复演用时中位数 '+fm(bank.cost.examplesS.median,1)+' 秒。控制器读取模型状态，尚未实时运行。推进峰值最高 '+fm(bank.loads.driveSupportN.maximum,0)+' N，双脚同时无载最长 '+fm(bank.loads.longestAirTicks.maximum*data.dt*1000,1)+' 毫秒，落地后未再次腾空。'))
       phases(stress.n,[['取球后回弹',stress.start,r.firstBounce],['到收球区',stress.drive,r.arrival],['全程通过',stress.passes,r.timing]])
       get('startTesting').append(document.createElement('br'),document.createTextNode('本轮手球峰值 '+fm(s.driveContactN,0)+' N，推进峰值 '+fm(s.driveSupportN,0)+' N。推进时双脚同时无载最长 '+fm(s.longestAirTicks*data.dt*1000,1)+' 毫秒，'+r.torqueLimitSteps+' 个积分步触及力矩上限。两套几何各检查 '+r.steps.toLocaleString('en-US')+' 步，未发现干涉。'))
     }else if(r.deep){
       const d=r.deep,b=data.rapidRouteTest.summary,c=b.all
       cues=[['迈开',3.44],['深蹲捡球',d.firstTouch],['松手',r.floorRelease],['球触地',r.firstBounce],['首拍',r.taps[0].contact],['首次抬脚',d.firstUnloaded],['过障碍',p.passed_2],['收球',r.gather],['入筐',r.timing]]
       title('深蹲开场 · 标称单轮命中',fm(r.timing,3),'秒',
         [['双手触球',secs(d.firstTouch)],['触球时屈膝',degree(d.kneeAtContact[0])],['左右交替',r.pushCount+' 拍'],['收球后换步',r.extraSteps[0]+r.extraSteps[1]+' 次'],['落地反力峰值',fm(run.loads.postPeak,0)+' N']],
         '走近后双脚分开到 '+fm(d.initialSpan*100)+' 厘米。屈膝捡球，'+secs(r.floorRelease)+' 放球，'+secs(r.taps[0].contact)+' 完成首拍，'+secs(d.firstUnloaded)+' 才开始抬脚。边运球边收脚，随后过障碍和投篮。',
         '仿真球位比前版向起点移近 '+fm(Math.abs(d.shiftFromPriorMarker[0])*100)+' 厘米，属于场地假设。推进时双脚支撑峰值 '+fm(run.loads.stages.dribble.supportPeak,0)+' N，全段 '+r.torqueLimitSteps.toLocaleString('zh-CN')+' 步触及力矩上限。')
       const earlier=data.deepRoute.summary,latest=data.centered[0],independent=data.centered.find(x=>x.independent)
       const previous='固定方案通过 '+c.strictPass+' 组，视觉和首拍修正后 '+data.deepRoute.snapshot.passed+' 组，收球及出手优化后 '+earlier.passed+' 组，对准双手后 '+data.centeredBase[0].passed+' 组，增加备选路线后 '+data.centeredMargin[0].passed+' 组，调整落脚点后 '+latest.passed+' 组。比上一版新增 '+latest.additional.length+' 组，另有 '+latest.lost.length+' 组退步。这批 50 组含 1 组标称位置。'
       const shown=independent||latest
       test((independent?'偏移组复测':'同组回归')+' · 全程通过 '+shown.passed+' / '+shown.total+' 组',
           '起点横向最多偏移 2 毫米，球位前后左右最多偏移 5 毫米。对准双手后通过 '+data.centeredBase.at(-1).passed+' 组，增加备选路线后 '+data.centeredMargin.at(-1).passed+' 组。新版根据起始侧偏在迈步时微调落脚点，本组触发 '+shown.adapted+' 次。'+shown.earlyLoss+' 组未通过开场，'+shown.travelLoss+' 组未进收球区，'+shown.finishLoss+' 组未通过最后检查。点击各项查看标称主片中的动作。')
       phases(shown.total,[['捡至 1 米',shown.pickup,p.pickup],['转入拍球',shown.opening,r.firstBounce],['到达收球区',shown.arrivals,r.arrival],['完整通过',shown.passed,r.timing]])
       get('startTesting').append(document.createElement('br'),document.createTextNode('开发组复测 '+previous))
     }else{
     const suite=data.driveTests.at(-1)
     test('独立于上述短片的回归测试 · 完整通过 '+suite.passed+' / '+suite.n+' 组',
          '带前瞻的控制器另做 1 组标称、10 组固定偏移和 39 组随机偏移，起点横向最多偏 2 毫米，球位最多偏 5 毫米。'+suite.pickup+' 组取到胸前，'+suite.reached+' 组到收球区，'+suite.made+' 组穿筐。历版严格通过数为 '+data.driveTests.map(x=>x.passed).join(' → ')+'，同组重复用于调试，未作为独立成功率。')
     cues=[['走近',.15],['捡球',p.contact],['左手拍球',r.taps[0].contact],['过障碍',p.passed_2],['收球',r.gather],['入筐',r.timing]]
     title('避障上篮 · 单轮命中',fm(r.timing,3),'秒',
       [['双手取稳',secs(a.duration)],['左右交替',r.pushCount+' 拍'],['平均每拍前进',fm(100*r.avgAdvance)+' 厘米'],['落地峰值',fm(run.loads.postPeak,0)+' N'],['收球后换步',r.extraSteps[0]+r.extraSteps[1]+' 次']],
       '空手走近地面球，捡球后交替向前推进，绕过两个障碍再收球出手。平均每拍横移 '+fm(100*r.avgLateral)+' 厘米，修正用时 '+secs(r.corrected)+'。'+(activeChoice.layup==='swing'?'非拍球侧手臂随对侧腿前后摆动。':''),
       '触球时双膝约弯曲 '+degree(Math.min(...a.kneeAtFirstDeg))+'。全程手球接触峰值力 '+fm(r.peakGrip,0)+' N，全程有 '+r.torqueLimitSteps.toLocaleString('zh-CN')+' 步触及力矩上限，未替换三轮赛程成绩。')
     }
   }else if(['firm8','brace','quiet','upright','height','cushion'].includes(activeChoice[key])){
     const entry=data.takeoff[activeChoice[key]].variants[key],a=entry.report,h=a.airborne,previous=activeChoice[key]==='quiet'?data.takeoff.upright.variants[key].report:null
     points=entry.trace
     cues=[['捡球',a.contact_t],['举球',a.raise_t],['蹬地',a.take-.19],['离地',a.take],['持球最高',a.peak_time],['着地',a.touch]]
     title(fm(a.height,2)+' 米筐 · 尚未灌入',fm(a.held,3),'米持球峰值',
        [['球底越筐还差',fm(entry.deficit*100,1)+' 厘米'],['起跳竖直速度',fm(h.vertical_at_last_loaded,2)+' m/s'],['人球质心上升',fm(h.system_com_rise*100,1)+' 厘米'],['身体最低点离地峰值',fm(h.complete_min_peak*100,1)+' 厘米'],['腾空时长',fm(a.flight*1000,1)+' 毫秒'],['落地竖向峰值',fm(a.landing/1000,2)+' kN',previous?fm(previous.landing/1000,2)+' kN':''],['再失去支撑',a.post_air+a.post_single+' 步']],
        '已知球位，空手走近捡球后收脚，持球蹬伸，屈膝落地。球半径 11 厘米，球心至少需要达到 '+fm(entry.requiredCenter,2)+' 米，之后还需验证入筐方向与手指净距。',
        '收腿能抬高脚底，持球峰值还取决于起跳速度和手臂伸展。切换高度时沿用相同动作。')
     test('起跳与落地 · 单次模拟','准备起跳时有 '+a.launch_single+' 个积分步为单脚承重。落地后双脚持续承重，落地合力峰值 '+fm(a.resultant/1000,2)+' kN。全程 '+a.saturation_steps+' 个积分步触及关节力矩上限。'+(activeChoice[key]==='firm8'?'双手持球时身体最低点最高离地 '+fm(a.held_clearance*100,1)+' 厘米，峰值关节速度 '+fm(a.peak_joint_rate,2)+' rad/s。':activeChoice[key]==='brace'?'最高净空出现在离手后，仍持球时净空最高 '+fm(a.held_clearance*100,1)+' 厘米。关节速度峰值 '+fm(a.peak_joint_rate,2)+' rad/s。':['quiet','upright'].includes(activeChoice[key])?'蓄力时骨盆最低 39.1 厘米，低于旧跳跃筛选的 46 厘米。':'')+'未校核实机功率和冲击限值，本练习不计入比赛。')
   }else if(activeChoice[key]!=='optical'){
     const entry=data.takeoff[activeChoice[key]].variants[key],a=entry.report
     points=entry.trace
     cues=[['接近',a.walked?1.32:.61],['捡球',a.contact_t],['站起',a.pickup_t],['起跳',a.take],['离手',a.release],['着地',a.touch]]
     title(fm(a.height,2)+' 米筐 · 未灌入',fm(a.held,3),'米持球峰值',
       [['球心距筐高差',fm(a.height_shortfall*100)+' 厘米'],['触球时屈膝',degree(a.knee_contact_deg[0])],['腾空时长',fm(a.flight*1000,0)+' 毫秒'],['落地竖向峰值',fm(a.landing/1000,2)+' kN'],['落地后再次失载',a.post_air+a.post_single+' 步']],
       (a.walked?'空手走近、分腿下蹲，双手捡起地面球。':'从近球站位迈开双脚，蹲下捡球。')+'接着持球收脚，举球起跳并屈膝缓冲。持球收脚属于平衡练习，未按比赛规则计分。',
       '已知静球位置，球心未到篮圈高度。起跳准备阶段有 '+a.launch_single+' 个仿真步只有一只脚承重。全程 '+a.saturation_steps+' 步达到力矩上限。')
     test('两档篮高使用同一套动作','捡球至离手双手没有断握。双脚着地后持续承重，未再次腾空。两个高度的结果来自同一动作，不能合并为两次独立实验。')
   }else{
     const a=data.raise[key],v=data.vision,soft=data.cushion.held_out['rim_'+key.slice(5)]
     const earlier=data.visionRecheck.tests.find(x=>x.height===a.height)
     get('visionResults').textContent='缓冲版新测 '+soft.n+' 组，单帧定位误差中位数 '+fm(soft.error_mm.median,3)+' 毫米，捡起 '+soft.picked+' 组，捡球至着地检查通过 '+soft.passed+' 组。两档沿用同一批球位，均未灌入。'
     get('visionLimits').textContent=soft.pre_loss+' 组起跳前曾有短暂双脚无载。首个预判有 '+soft.first_over_budget+' 组超时。预判计算未计入模拟时间。'
     test('视觉定位对照 · 早期版本','第一批 100 组固定坐标捡起 '+v.fixed.picked+' 组，加入单帧视觉后捡起 '+v.before.picked+' 组。第二批复测捡起 '+earlier.picked+' 组，捡球到着地严格通过 '+earlier.passed+' 组。')
     cues=[['捡球',a.contact_t],['举球',a.raise_t],['起跳',a.take],['落地',a.touch]]
     title(fm(a.height,2)+' 米筐 · 未灌入',fm(a.held,3),'米持球峰值',
        [['球离地',secs(a.lift_t)],['举至头顶',secs(a.raise_t)],['落地反力峰值',fm(a.peak_impact/1000,2)+' kN'],['手指与篮圈最小间距',fm(a.finger_gap*100)+' 厘米']],
        '使用头部相机单帧定位篮球，从地面捡起、站稳、举过头顶，再起跳和缓冲。持球峰值按双手与篮球同时有接触力的球心高度计算。',
        '双手取球和落地通过本次仿真检查。触球时膝屈约 '+degree(a.knee_contact_deg)+'，起跳前有 '+a.pre_unload_steps+' 个无载步，全程 '+a.saturation_steps+' 步触及力矩上限。')
   }
   get('startTime').textContent=data.media[key].fps+' 帧/秒 · '+fm(data.media[key].duration,2)+' 秒'
   if(signed){
     const frames=data.coordination[key==='tall'||relaxed?'tall':'walk']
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
   const together=['pair','landing'].includes(key);get('startStage').classList.toggle('pair',together)
   get('startStage').classList.toggle('stDual',key==='deep'||key==='stepIn')
   get('startCues').classList.toggle('stLong',cues.length>4)
   get('startA').textContent=together?(key==='pair'?'原步态':'原动作'):['deep','stepIn'].includes(key)?'正面':slots[key]
   if(useCamera)get('startA').textContent=activeChoice.carry==='pov'?'第一视角':'相机取球'
   get('startB').textContent=together?(key==='pair'?'新步态':'缓冲版'):['deep','stepIn'].includes(key)?'侧面':''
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
   }else if(!['pair','landing','deep','stepIn'].includes(key))get('startB').textContent=seconds<.05?'空手开场':seconds.toFixed(2)+' 秒'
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
   choices.hidden=!clips[key]
   if(clips[key]){
     const opt=activeChoice[key]
     for(const [id,label] of Object.entries(clips[key])){
        const cb=button(label,()=>{
          if(activeChoice[key]===id)return
          const same=key==='tall'||key==='carry'&&['camera','pov'].includes(activeChoice[key])&&['camera','pov'].includes(id)
          activeChoice[key]=id;navigate(key,same)
        })
        cb.setAttribute('aria-pressed',String(id===opt));cb.dataset.variation=id;choices.append(cb)
     }
     if(key==='pair')data.media.pair=opt==='relaxed'?data.relaxedClips.pair:data.speedPair
     if(key==='tall')data.media.tall=data.relaxedClips[opt]
     if(key==='layup')data.media.layup=data.routes[opt].media
     if(key==='carry')data.media.carry=opt==='target'?data.targetTest.media:opt==='direct'?data.narrow.media:opt==='roll'?data.guide.media:walkingTap()?data.walkDribble.media:opt==='camera'?data.eyeTest.media:opt==='pov'?data.eyeTest.pov:data.balanceMedia
     if(key.startsWith('raise'))data.media[key]=opt==='optical'?data.opticalMedia[key]:data.takeoff[opt].variants[key].media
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
     get('startRevisions').querySelector('[data-revision="arc"]').hidden=key!=='three'
     get('startRevisions').querySelector('[data-revision="flow"]').hidden=key==='three'
     get('startRevisions').querySelector('[data-revision="guarded"]').hidden=key==='three'
     get('startRevisions').querySelector('[data-revision="quick"]').textContent=key==='shot'?'快速走近':'预压取球'
     const option=revision==='arc'?{media:data.arcRound.first,trace:data.arcRound.trace}:revision==='flow'?data.flowShot:revision==='guarded'?data.guardedShot:(revision==='quick'?fast:first)[key]
     if(revision!=='arc'){data.shots[key]=option.shot;data.rack[key]=option.rack}
     data.media[key]=option.media;data.traces[key]=option.trace
     get('startMatch').hidden=false;get('startMatch').href='?match='+key+'#match'
     for(const b of get('startRevisions').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.revision===revision))
     get('startTimeGain').textContent=revision==='arc'?'整场 15 球 · 59 分':revision==='flow'?'与步态对照一致 · '+secs(option.rack.approach.time)+' 走近':revision==='first'?'原始记录':'比原方案缩短 '+secs(first[key].shot.score_s-option.shot.score_s)
   }
   const m=data.media[key]
   for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.clip===key))
   get('startScrub').max=m.duration
   vid.poster=m.src+'.jpg?v='+m.sha
   const compact=quality.value==='lite'||quality.value==='auto'&&
     (matchMedia('(max-width: 860px)').matches||navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType))
   frameSource(m,compact)
   vid.setAttribute('aria-label',slots[key]+' · 全身模拟')
   describe();plot()
   if(play){pauseOthers();vid.play().catch(()=>{})}
 }
 for(const b of get('startRevisions').querySelectorAll('button'))b.onclick=()=>{shotModes[key]=b.dataset.revision;navigate(key)}
 for(const b of get('startChannels').children)b.onclick=()=>{channel=b.dataset.channel;describe();plot()}
 function navigate(k,same=false){
   const before=vid.currentTime,playing=!vid.paused
   choose(k,!same)
   if(same)jump(before,playing)
   const url=new URL(location.href)
   url.searchParams.set('start',k)
   if(clips[k])url.searchParams.set('variant',activeChoice[k])
   else if(k==='shot'||k==='three')url.searchParams.set('variant',revision)
   else url.searchParams.delete('variant')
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
    if(!data.media[k])continue
    const b=button(label,()=>navigate(k))
    b.dataset.clip=k;bar.append(b)
 }
 const cohort=data.pickupTests.posterior2
 const load=document.createElement('p')
 load.textContent='宽站距捡球以 1,050 组几何姿态为起点，通过 '+data.deep.training.rounds+' 轮显卡搜索优化握力。走近捡球另用新种子测试 50 组，其中 3 组标称、47 组加入球位与站位扰动。采用状态前瞻后通过 '+cohort.passed+' 组，平均 '+fm(cohort.duration[1],3)+' 秒取稳，未计入预演计算时间。'
 get('startRounds').after(load)
 const deep=document.createElement('p')
 deep.textContent='缩短捡球时间、迈步、双手同步与放球依次搜索 '+data.releaseTraining.map(x=>x.epochs).join('、')+' 轮。第一拍以双手放开后、球首次落地回弹再由一只手向下拍击为准。原地运球场地按 2 米见方检查。下拍提频在 RTX 5070 上搜索 '+data.tempo.epochs+' 轮、'+data.tempo.count+' 组候选，短段筛选与 300 秒全程分别统计。'
 load.after(deep)
 const loadcheck=document.createElement('p')
 loadcheck.textContent='舒展步态先做整段搜索，再针对支撑切换分 '+data.tall.corrections.length+' 段微调，所有结果从初态复算。收步减速另做 '+data.tall.braking.epochs+' 轮。走近捡球的衔接与收脚各训练 '+data.carry.selection.epochs+' 轮。盲测站位前后、左右和朝向偏差分别为 ±3.5 毫米、±7 毫米、±0.20°。'
 deep.after(loadcheck)
 const method=document.createElement('p')
 method.textContent='前后位移沿骨盆朝向投影，手腕相对同侧肩，脚相对同侧髋。正数向前，负数向后。相关系数按同一时刻、同一路段的 25 Hz 数据计算，仅用于观察反侧动作是否同步。'
 loadcheck.after(method)
 const rules=document.createElement('a')
 rules.textContent='原地运球规则 · 9 月 29 日发布稿'
 rules.href='https://www.gdppnet.com/upload/file/20260929/1790647688638.pdf#page=16'
 rules.target='_blank';rules.rel='noopener'
 host.querySelector('.stSources').append(rules)
 const runs=data.training.reduce((sum,x)=>sum+x.epochs,0)
 get('startRounds').textContent='初步步态搜索 '+runs+' 轮，涵盖直行、停步和关节反馈。新版另外对 '+data.pace.corrections.length+' 处支撑切换做局部修正。球台及球架抓取搜索 '+data.rack.shot.training.epochs+' 轮，握持预压另搜 '+data.rack.shot.extra_training.epochs+' 轮，地面行进取球 '+data.layup.epochs+' 轮。记录保留未通过的候选数，当前视频各为一条验收样本。'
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
 choose(Object.hasOwn(slots,params.get('start'))?params.get('start'):'pair',true)
 if(location.hash==='#startup')requestAnimationFrame(()=>host.scrollIntoView({block:'start'}))
})().catch(e=>console.warn('开场项目暂不可用',e))
