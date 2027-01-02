/* Standalone skill replay. Grade only from the matching simulation record. */
;(() => {
  'use strict'
  const anchor = document.querySelector('#physics')
  if (!anchor || document.getElementById('dunk')) return
  const section = document.createElement('section')
  section.id = 'dunk'
  section.className = 'panel'
  section.setAttribute('aria-labelledby','dkTitle')
  section.hidden = true
  section.innerHTML = `
  <style>
   #dunk{scroll-margin-top:12px}
   #dunk .dkLine{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
   #dunk .dkModes{margin:16px 0 12px}
   #dunk .dkSwitch{display:flex;gap:3px;align-items:stretch;background:#edf0f4;border-radius:9px;padding:4px}
   #dunk .dkSwitch button{font:600 14px/1.45 system-ui;border-radius:6px;padding:8px 13px;color:#45566c;min-height:36px}
   #dunk .dkSwitch button[aria-pressed=true]{background:#142b40;color:white}
   #dunk .dkPlayer{position:relative;align-self:start;background:#0d2233;aspect-ratio:16/9;border-radius:11px;overflow:hidden}
   #dunk video{width:100%;height:100%;display:block;object-fit:contain}
   #dunk #dkLabel{position:absolute;top:12px;left:12px;padding:5px 10px;font-size:14px;font-weight:600;background:#102132d9;color:white;border-radius:6px;pointer-events:none}
   #dunk #dkLabel.dkTest{background:#993a0ef5}
   #dunk #dkVideoError{position:absolute;bottom:0;width:100%;text-align:center;padding:10px;background:#142b40ee;color:white}
   #dunk #dkRate{font-size:15px;background:white;color:#163047;border:1px solid #c6d2de;padding:5px 9px;border-radius:5px}
   #dunk .dkValues{display:flex;flex-direction:column;justify-content:center;gap:13px;min-width:0}
   #dunk .dkValues h3{margin:0;font-weight:700;font-size:19px}
   #dunk .dkResult{font-weight:700;font-size:23px;letter-spacing:.01em;line-height:1.3;color:#a23a12}
   #dunk .dkResult.dkOk{color:#096459}
   #dunk #dkReason,#dunk #dkNotes{overflow-wrap:anywhere;font-size:15px}
   #dunk #dkReason{color:#263c50;margin-top:5px}
   #dunk .dkReadings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 6px;padding:13px 0;border:solid #dce2e7;border-width:1px 0}
   #dunk .dkReadings .lane strong{color:#335066;font-size:17px}
   #dunk .dkReadings strong{font:700 clamp(18px,2vw,24px) Arial;display:block;letter-spacing:-.4px;white-space:nowrap}
   #dunk .dkReadings small{font:14px system-ui;color:#4c6074;display:block;margin-bottom:4px}
   #dunk .dkMeter{border-bottom:1px solid #dce2e7;padding-bottom:12px}
   #dunk .dkMeter>div{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
   #dunk .dkMeter label{font-size:14px;font-weight:600;color:#45566c}
   #dunk .dkMeter b{font-size:15px;font-variant-numeric:tabular-nums;color:#18384c}
   #dunk .dkMeter progress{display:block;width:100%;height:10px;accent-color:#008378;margin:7px 0}
   #dunk #dkPoints{display:flex;gap:6px;margin-top:8px}
   #dunk #dkPoints button,#dunk #dkPoints a{flex:1;min-height:39px;text-align:center;display:flex;align-items:center;justify-content:center;color:#17524d;background:#eff6f4;border:1px solid #cfe3df;border-radius:7px;padding:6px 2px;font-size:14px;font-weight:600}
   #dunk #dkPoints button:hover,#dunk #dkPoints button[aria-pressed=true]{background:#d3eee8;color:#06473e}
   #dkProof{margin-top:12px;padding:12px 14px;border:1px solid #d8e3e8;border-radius:10px;font-size:14px}
   #dkProof .rimHeading{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:15px}
   #dkProof .rimHeading strong{color:#a23a12}
   #dkProof .rimHeading strong.dkOk{color:#00675d}
   #dkProof .tests{display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0 7px;gap:6px}
   #dkProof .tests span{border-top:3px solid #d8e3e8;padding-top:6px;color:#40556b;font-size:13px}
   #dkProof .tests span.ok{border-color:#008378}
   #dkProof .tests b{display:block;margin-top:4px;color:#14283d}
   #dkProof p{line-height:1.55;margin:6px 0 0;color:#42566c;font-size:14px}
   #dunk #dkPoints.carried{display:grid;grid-template-columns:repeat(3,1fr)}
   #dunk #dkRunStats{background:#eff6f4;border-radius:10px;padding:12px 14px;margin-top:10px;color:#133e3a}
   #dkRunStats div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
   #dkRunStats span{display:flex;flex-direction:column;gap:4px;color:#45625e;font-size:13px}
   #dkRunStats b{font-size:17px;color:#00675d;font-variant-numeric:tabular-nums}
   #dkRunStats p{margin:9px 0 0;line-height:1.6;font-size:14px}
   @media(max-width:440px){#dunk #dkRunStats{padding:11px 9px}#dkRunStats span{font-size:12px}#dkRunStats b{font-size:14px}}
   #dkUpper{margin-top:12px;padding:12px;background:#eef5f7;border-radius:10px;color:#173248;scroll-margin-top:18px}
   #dkUpper summary{cursor:pointer;color:#0e635c;font-size:15px;font-weight:650}
   #dkUpper p{font-size:14px;line-height:1.65;margin:9px 0}
   #dkUpper .actions{display:flex;gap:5px;margin:8px 0}
   #dkUpper button{flex:1;font-size:13px;font-weight:600;background:white;color:#135c55;border:1px solid #bdcdce;border-radius:6px;padding:7px 0}
   #dkUpper .note{color:#465e71;font-size:13px}
   #dkSingle{margin-top:12px;background:#f0f6f6;border-radius:10px;padding:10px 12px}
   #dkSingle summary{color:#075d57;cursor:pointer;display:flex;align-items:center;justify-content:space-between}
   #dkSingle summary:after{content:"展开慢放 ＋";font-size:13px}
   #dkSingle[open] summary:after{content:"收起 −"}
   #dkSingle .dkPlayer{margin:9px 0}
   #dkSingle .measure{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:14px;font-variant-numeric:tabular-nums;flex-wrap:wrap}
   #dkSingle output{color:#006b60;font-weight:650}
   #dkSingle button{background:white;border:1px solid #abcac8;border-radius:6px;padding:6px 9px;color:#075d57;font-size:14px}
   #dkSingle p{font-size:13px;color:#45566c;margin:6px 0}
   #dunk #dkDrills{display:flex;gap:6px;margin:0 0 12px}
   #dunk #dkDrills button{border:1px solid #a9cac6;background:white;color:#155e57;padding:7px 14px;font-weight:600;border-radius:16px;font-size:14px}
   #dunk #dkDrills button[aria-pressed=true]{background:#006b60;border-color:#006b60;color:white}
   #dunk [hidden]{display:none!important}
   #dunk #dkHand{color:#007365}
   #dunk #dkPhase{position:absolute;top:12px;right:12px;color:white;background:#0e253dda;font:600 13px/1.5 system-ui;padding:5px 9px;border-radius:6px;pointer-events:none}
   #dunk #dkBody{color:#2f485f;font-size:15px;line-height:1.55}
   #dunk #dkStages{margin-top:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
   #dunk #dkStages span{font-size:13px;color:#45566c;border-top:3px solid #cfdae1;padding-top:5px}
   #dunk #dkStages span.met{border-color:#078575;color:#00695d}
   #dunk #dkStages b{display:block;color:inherit}
   @media(max-width:440px){#dunk #dkPhase{top:8px;right:8px;padding:4px 7px;font-size:12px}#dunk .dkReadings small{font-size:12px}}
   #dunk .dkFooter{border-top:1px solid #e0e4e8;margin-top:18px;padding-top:12px;gap:6px}
   #dunk summary{font-weight:600;font-size:15px}
   #dunk .dkFine{max-width:92ch;font-size:15px;line-height:1.7;margin-bottom:2px}
   #dunk .dkFooter a{font-size:14px;padding:4px 9px}
   #dunk .dkLegend{font-size:14px;color:#54677a}
   @media(max-width:1080px){#dunk .grid{grid-template-columns:1.45fr 1fr}}
   @media(max-width:860px){#dunk .grid{grid-template-columns:1fr;gap:15px}}
   @media(max-width:650px){
    #dunk .dkSwitch{width:100%;padding:3px}
    #dunk .dkSwitch button{flex:1;padding:7px 2px}
    #dunk .dkModes{margin:12px 0}
    #dunk #dkLabel{font-size:13px;top:8px;left:8px;padding:4px 7px}
    #dunk .dkLine{gap:6px}
    #dunk .dkValues{gap:10px}
    #dunk .dkReadings strong{font-size:19px}
    #dunk .dkResult{font-size:20px}
    #dunk .dkReadings small{font-size:14px}
   }
   @media(max-width:360px){#dunk #dkDrills button{padding:7px 8px;font-size:13px}#dunk .dkSwitch button{font-size:13px}#dunk .dkReadings strong{font-size:17px}}
   #dunk #dkShotPanel{padding:14px;background:#edf7f4;border-radius:12px;color:#143e3b}
   #dkShotPanel .summary{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #c6dfd8;padding:7px 0;font-size:14px}
   #dkShotPanel .summary strong{color:#006d5c;font:700 19px/1.1 system-ui;white-space:nowrap}
   #dkShotPanel .shotPanelBody{display:grid;grid-template-columns:minmax(114px,38%) 1fr;align-items:center;gap:13px;margin-top:12px}
   #dkShotPanel .cells{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;aspect-ratio:1;min-width:0}
   #dunk #dkShotPanel button{min-width:0;min-height:0;border:0;padding:0;background:#056e62;border-radius:2px}
   #dunk #dkShotPanel button:hover,#dunk #dkShotPanel button:focus-visible,#dunk #dkShotPanel button[aria-pressed=true]{background:#eb752b;outline:2px solid #613411;outline-offset:0}
   #dkShotPanel p{font-size:13px;line-height:1.6;margin:6px 0}
   #dkShotPanel output{font-size:13px;line-height:1.55;font-variant-numeric:tabular-nums}
   #dkShotPanel output b{display:block;font-size:15px}
   #dkShotPanel details{margin-top:10px}
   @media(max-width:440px){#dkShotPanel .shotPanelBody{grid-template-columns:1fr}#dkShotPanel .cells{max-width:228px;width:100%;margin:auto}#dkShotPanel output{text-align:center}}
  </style>
  <div class="dkLine"><h2 id="dkTitle">灌篮与跳投训练</h2><span class="tag">队内仿真 · 不计赛分</span></div>
  <p style="margin:12px 0"><span id="dkIntro">目标是质心上升 1.5 米，持球越过篮圈并下扣，落地站稳。</span><a id="dkCurve" style="color:#006d62;font-weight:650" href="jump/?mode=reach">查看起跳曲线 ↗</a></p>
  <div class="dkLine dkModes">
   <div class="dkSwitch" role="group" aria-label="灌篮动作">
     <button type="button" data-kind="shot" hidden>起跳投篮</button>
     <button type="button" data-kind="stand">原地起跳</button>
     <button type="button" data-kind="approach">运球后起跳</button><button type="button" data-kind="long">远距起跳</button>
     <button type="button" data-kind="single" hidden>单手试扣</button>
   </div>
  </div>
  <div id="dkDrills" role="group" aria-label="远距训练项目" hidden>
    <button type="button" data-drill="ball">持球助跑</button>
    <button type="button" data-drill="left" hidden>单手试扣</button>
    <button type="button" data-drill="run">无球助跑</button>
  </div>
  <div class="grid">
   <div><div class="dkPlayer">
    <video id="dkVideo" controls playsinline muted loop preload="metadata"></video>
    <span id="dkLabel"></span>
    <span id="dkPhase"></span>
    <span id="dkVideoError" hidden>回放暂不可用，成绩见测试记录。</span>
   </div>
   <div id="dkPoints" hidden>
    <button data-mark="liftS" hidden>拾球</button>
    <button data-mark="runS" hidden>开始助跑</button>
    <button data-mark="takeS">离地</button>
    <button data-mark="peakS">质心最高</button>
    <button data-mark="ballPeakS">持球最高</button>
    <button data-mark="touchS">落地</button>
   </div>
   <aside id="dkRunStats" hidden aria-label="持球助跑实测">
    <div><span>末段均速<b id="dkRunMean"></b></span><span>离地前向速度<b id="dkRunVx"></b></span><span>离地竖直速度<b id="dkRunVz"></b></span></div>
    <p id="dkRunText"></p>
   </aside>
   <aside id="dkProof" hidden>
    <div class="rimHeading"><b>比赛筐 2.60 m · 独立复算</b><strong id="dkRegResult"></strong></div>
    <div class="tests" id="dkRegChecks"></div>
    <p id="dkRegNote"></p>
   </aside>
   <details id="dkUpper" hidden>
    <summary>左掌下压与撤手 · 预置实验 · 20 倍慢放</summary>
    <p id="dkUpperStart"></p>
    <div class="dkPlayer"><video id="dkUpperVideo" controls muted playsinline preload="none" aria-label="预置在比赛筐上方的左掌压球局部仿真"></video></div>
    <div class="actions"><button data-stop="first">触球</button><button data-stop="off">撤手</button><button data-stop="cross">球心过圈</button><button data-stop="through">整球过圈</button></div>
    <p id="dkUpperResult"></p><p class="note" id="dkUpperLimit"></p>
   </details>
   <details id="dkSingle" hidden>
    <summary>换手特写 · 40 倍慢放</summary>
    <div class="dkPlayer"><video id="dkDetailFilm" controls muted playsinline preload="none" aria-label="双手转左手，按原始物理步慢放"></video></div>
    <div class="measure"><output id="dkSoloState"></output><span id="dkSoloLoads"></span></div>
    <p>每帧对应 0.5 毫秒。下方按钮可定位到实际受力时刻。</p>
    <div class="measure"><button data-event="on">右手松开</button><button data-event="peak">左手触球最高</button><button data-event="off">球离手</button></div>
   </details>
   </div>
   <div class="dkValues" aria-live="polite">
    <div class="dkLine"><h3 id="dkEvent"></h3><span class="meta" id="dkCount"></span></div>
    <div><strong class="dkResult" id="dkPassed"></strong><p id="dkReason"></p></div>
    <div class="dkReadings">
      <div><small id="dkBallName">持球球心峰值</small><strong id="dkBall"></strong></div>
      <div><small>质心上升</small><strong id="dkHand"></strong></div>
      <div><small>质心最高点</small><strong id="dkJump"></strong></div>
      <div class="lane"><small>起跳距圈心</small><strong id="dkStandoff"></strong></div>
      <div class="lane"><small>腾空前移</small><strong id="dkTravel"></strong></div>
      <div class="lane"><small>落地竖向峰值</small><strong id="dkImpact"></strong></div>
    </div>
    <div id="dkBody"></div>
    <div class="dkMeter" id="dkMeter" hidden>
      <div><label for="dkGoal">持球挑战</label><b id="dkPair"></b></div>
      <progress id="dkGoal" max="3" value="0"></progress>
      <div><span class="dkLegend" id="dkGap"></span><b id="dkTarget"></b></div>
      <div id="dkStages"></div>
    </div>
    <div id="dkShotPanel" hidden>
      <div class="summary">篮架位置变化<strong id="dkRimRate"></strong></div>
      <div class="summary">双臂力矩变化 · 反馈校正<strong id="dkGainRate"></strong></div>
      <p>两组均统计无碰撞命中且稳定落地的次数。每组 100 次，结果仅适用于本次仿真条件。</p>
      <p>点击方格查看篮架偏移。颜色越深，球心过圈时偏离中心越远。</p>
      <div class="shotPanelBody">
        <div class="cells" aria-label="篮架偏移 10 × 10 个位置" id="dkSamples"></div>
        <output id="dkSample" aria-live="polite"></output>
      </div>
      <details><summary>测试范围和未校正结果</summary>
        <p id="dkRawOutcome"></p>
      </details>
    </div>
    <p id="dkNotes"></p>
    <div class="dkLine"><span id="dkOther" class="dkLegend"></span>
      <label class="dkLegend">倍速 <select id="dkRate" aria-label="灌篮回放倍速">
      <option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1">1×</option><option selected value="2">2×</option><option value="3">3×</option><option value="4">4×</option>
      </select></label></div>
   </div>
  </div>
  <div class="dkLine dkFooter"><details><summary>判定与试验说明</summary>
    <p class="dkFine" id="dkCriteria"></p>
    <p class="dkFine">仅凭峰值超出篮圈高度不能判为灌篮。各动作展示最新完成全程复算的记录。训练筐与标准筐分别复算，结果按各自的实际接触记录判定。</p>
    </details><a id="dkExport" download="dunks.json">下载训练数据</a></div>`
  anchor.before(section)
  const find = s => section.querySelector(s)
  const v = find('#dkVideo')
  const runMarks=['liftS','runS'].map(field=>find('[data-mark="'+field+'"]'))
  const names = {shot:'起跳投篮',stand:'原地起跳',approach:'运球后起跳',long:'远距起跳',single:'单手试扣'}
  const kinds = [...section.querySelectorAll('[data-kind]')]
  const text = (s,x) => {find(s).textContent=x}
  const meters = x => Number.isFinite(x)? x.toFixed(2)+' m':'—'
  const key=k=>k+'-train'
  const label=a=>(a.height===2.6?'比赛筐 ':'训练筐 ')+meters(a.height)
  const params=new URLSearchParams(location.search)
  const initialKind=params.get('takeoff')||(params.get('view')==='jump'?'shot':'stand')
  let data={}, kind=Object.hasOwn(names,initialKind)?initialKind:'stand', mediaBase='', signature='', tag='',current=null,activeSrc='',clipJob=null,clipURL='',seek=0
  const available=k=>data[key(k)]?.height===(k==='shot'?2.60:2.70)
  function renderShots(a){
    text('#dkRimRate',a.position.cleanShotAndLanding+' / 100')
    text('#dkGainRate',a.regulated.complete+' / 100')
    text('#dkRawOutcome','位置组固定同一球路，篮架前后、左右各在 ±2 厘米内取 10 个位置。力矩组固定篮架，在出手前 30 毫秒给左右臂分别施加 ±1% 的前馈增益变化，每臂取 10 个增益。未校正时 '+a.raw.crossed+' 球穿圈，'+a.raw.steady+' 次最终站稳，仅 '+a.raw.complete+' 次通过全部检查。校正使用延迟 0.5 毫秒的无噪声力矩回读。')
    const grid=find('#dkSamples'),out=find('#dkSample')
    const signed=x=>(x>0?'+':'')+(x*100).toFixed(2)
    const choose=(s,b)=>{
      for(const btn of grid.children)btn.setAttribute('aria-pressed',String(b===btn))
      const title=document.createElement('b')
      title.textContent='距圈心 '+(s.radial*100).toFixed(2)+' 厘米'
      out.replaceChildren(title,document.createTextNode(b.getAttribute('aria-label')))
    }
    grid.replaceChildren(...a.shots.map(s=>{
      const b=document.createElement('button');b.type='button'
      b.setAttribute('aria-label','前后 '+signed(s.dx)+'、左右 '+signed(s.dy)+' 厘米，'+(s.clean?'命中并站稳':'未通过'))
      const ratio=s.radial/a.maxOffsetM
      b.style.opacity=String(.5+.5*ratio)
      b.onclick=()=>choose(s,b)
      return b
    }))
    const i=a.shots.findIndex(s=>s.radial===a.maxOffsetM)
    choose(a.shots[i],grid.children[i])
  }
  function setSpeed(){v.defaultPlaybackRate=v.playbackRate=Number(find('#dkRate').value)}
  find('#dkRate').onchange=setSpeed
  v.onloadedmetadata=setSpeed
  v.onerror=()=>{find('#dkVideoError').hidden=false}
  document.addEventListener('play',e=>{
    if(e.target===v){
      document.querySelectorAll('video').forEach(other=>{if(other!==v)other.pause()})
    }else if(e.target instanceof HTMLVideoElement)v.pause()
  },true)
  function show(play=false){
    if(!available(kind)) kind=Object.keys(names).find(available)
    const id=key(kind),entry=data[id]
    const haveRun=kind==='long'&&entry.runup?.mode==='unloaded'
    const drill=new URLSearchParams(location.search).get('drill')
    const running=haveRun&&drill==='run'
    const farHand=kind==='long'&&entry.left?.mode==='far-left'&&drill==='left'
    const a=running?entry.runup:farHand?entry.left:entry
    find('[data-drill="left"]').hidden=!entry.left
    find('#dkDrills').hidden=!haveRun
    for(const b of section.querySelectorAll('[data-drill]'))b.setAttribute('aria-pressed',String(b.dataset.drill===(running?'run':farHand?'left':'ball')))
    const local=a.pressTest
    upperVideo.pause()
    if(upperJob)upperJob.abort()
    if(upperURL)URL.revokeObjectURL(upperURL)
    upperJob=null;upperURL=''
    upper.open=false
    upper.hidden=!local
    upperVideo.removeAttribute('src')
    upperVideo.load()
    if(local){
      upperVideo.poster=(remote||mediaBase)+local.src+'.jpg?v='+local.poster.slice(0,12)
      text('#dkUpperStart','球和机器人从 '+local.height.toFixed(2)+' 米篮圈上方开始，球心初始高度 '+local.startM.toFixed(2)+' 米。只测试最后 0.425 秒，不含起跳、落地，不计灌篮。')
      text('#dkUpperResult','左掌接触 '+local.durationMs.toFixed(1)+' 毫秒，球从向上 '+local.vz0.toFixed(3)+' 米/秒转为向下 '+Math.abs(local.vz1).toFixed(3)+' 米/秒。第 '+local.completionMs.toFixed(1)+' 毫秒整球穿圈。')
      text('#dkUpperLimit','按同一起点自由下落，球也会穿圈。左掌让球提前转向。手部接触模型与篮圈最小间隙 '+(local.minGap*1000).toFixed(1)+' 毫米。篮网仅作显示。')
    }
    const shot=a.mode==='jump-shot'
    const carried=shot||a.mode==='carried'
    find('#dkShotPanel').hidden=!shot
    if(shot)renderShots(a)
    text('#dkIntro',shot?'0.94 米起跳，向上出手，完整回放从自主拾球到落地站稳。':'目标是质心上升 1.5 米，持球越过篮圈并下扣，落地站稳。')
    text('[data-mark="peakS"]',shot?'出手':'质心最高')
    const official=a.finishChecks?.find(r=>r.height===2.6)
    find('#dkProof').hidden=!official
    if(official){
      const result=find('#dkRegResult')
      result.textContent=official.dunk?'下扣穿圈':'尚未扣进'
      result.classList.toggle('dkOk',official.dunk)
      const checks=[['圈上控球',official.controlledAbove],['手向下压球',official.handPush],['向下穿圈',official.crossed]]
      find('#dkRegChecks').replaceChildren(...checks.map(([name,ok])=>{
        const cell=document.createElement('span'),value=document.createElement('b')
        cell.classList.toggle('ok',ok);cell.textContent=name
        value.textContent=ok?'已完成':'未完成';cell.append(value);return cell
      }))
      const shortfall=official.height-official.bottomPeak
      const bottom='持球球底最高 '+official.bottomPeak.toFixed(3)+' 米，'+(shortfall>0?'距圈面还差 '+(100*shortfall).toFixed(1)+' 厘米。':'已达到圈面高度。')
      const direction=official.releaseVz>0?'向上':official.releaseVz<0?'向下':''
      text('#dkRegNote',bottom+'离手时球的竖直速度为'+direction+' '+Math.abs(official.releaseVz).toFixed(2)+' 米/秒。视频使用 2.70 米训练筐。')
    }
    find('#dkRunStats').hidden=!carried
    if(carried){
      find('#dkPoints').prepend(...runMarks)
      for(const b of runMarks)b.hidden=false
    }else for(const b of runMarks)b.remove()
    find('#dkPoints').classList.toggle('carried',carried)
    if(carried){
      const speed=n=>n.toFixed(2)+' m/s'
      text('#dkRunMean',speed(a.approach.averageForwardMps))
      text('#dkRunVx',speed(a.robotVx))
      text('#dkRunVz',speed(a.robotVz))
      text('#dkRunText','右脚向前 '+(a.footSteps[0].advanceM*100).toFixed(1)+' 厘米，左脚向前 '+(a.footSteps[1].advanceM*100).toFixed(1)+' 厘米。离地前 0.6 秒持续前进。此段持球未运球，未按走步规则判分。')
    }
    find('[data-mark="ballPeakS"]').hidden=running
    find('#dkCurve').hidden=shot||running||farHand||kind==='approach'||kind==='single'
    find('#dkCurve').href=kind==='long'?'jump/?takeoff=long':'jump/'
    current=a
    detail.pause()
    if(detailURL)URL.revokeObjectURL(detailURL)
    detailURL=''
    drawer.open=false;drawer.hidden=!a.detail
    detail.removeAttribute('src');detail.load()
    if(a.detail)detail.poster=(remote||mediaBase)+a.detail.src+'.jpg?v='+a.detail.poster.slice(0,12)
    seek++
    if(clipJob)clipJob.abort()
    if(clipURL)URL.revokeObjectURL(clipURL)
    clipJob=null;clipURL=''
    for(const btn of kinds){
      btn.hidden=!available(btn.dataset.kind)
      btn.setAttribute('aria-pressed',kind===btn.dataset.kind)
    }
    text('#dkLabel',label(a))
    text('#dkEvent',shot?'0.94 米 · 助跑跳投':running?'远距起跳 · 无球助跑':farHand?'远距起跳 · 单手试扣':carried?'远距起跳 · 持球助跑':names[kind])
    text('#dkPhase',shot?'起跳投篮':running?'无球助跑':farHand?'远距单手':carried?'持球助跑':kind==='stand'?'双臂举球':names[kind])
    text('#dkCount',a.version?'MuJoCo · 50 帧/秒':'')
    text('#dkPassed',shot?'空心命中 · 落地站稳':running?'助跑起跳，落地站稳':a.passed?'控球灌篮成功':'尚未扣进')
    find('#dkPassed').classList.toggle('dkOk',a.passed===true||a.shotMade===true)
    text('#dkReason',a.reason||'')
    const hasGrip=Number.isFinite(a.comRise)
    const precise=n=>Number.isFinite(n)?n.toFixed(3)+' m':'—'
    text('#dkBallName',shot?'球心最高点':running?'离地前向速度':a.detail?'左手触球峰值':hasGrip?'持球球心峰值':'自由球峰值')
    text('[data-mark="ballPeakS"]',shot?'进球':a.detail?'左手最高':'持球最高')
    text('#dkBall',running?a.robotVx.toFixed(2)+' m/s':precise(a.ball))
    text('#dkHand',precise(a.robotRise))
    text('#dkJump',precise(a.robotApex))
    text('#dkStandoff',precise(a.standoffM))
    text('#dkTravel',precise(a.travelM))
    find('#dkTravel').previousElementSibling.textContent=running||carried?'质心前移':'腾空前移'
    text('#dkImpact',(a.forceN/1000).toFixed(2)+' kN')
    text('#dkBody',shot?'出手时球心高 '+precise(a.releaseHeight)+'，竖直速度向上 '+a.releaseVelocity.toFixed(2)+' 米/秒。':a.robotAtTakeoff!=null?'离地时机器人质心高 '+precise(a.robotAtTakeoff)+'。'+(a.ballAtRobotApex!=null?'身体最高时，'+(a.holdingAtRobotApex?(a.detail?'左手触球，':'双手托球，'):'球已离手，')+'球心高 '+precise(a.ballAtRobotApex)+'。':''):'')
    find('#dkMeter').hidden=!hasGrip
    find('#dkCriteria').nextElementSibling.hidden=shot
    if(hasGrip){
      const held=a.heldBallAtContact??a.ball,z=held-.11,delta=a.height-z
      text('#dkPair',precise(held)+' / '+meters(a.challengeHeldM))
      find('#dkGoal').max=a.challengeHeldM;find('#dkGoal').value=held
      text('#dkGap','持球球底 '+precise(z))
      text('#dkTarget',delta>=0?'距圈高 '+(100*delta).toFixed(1)+' cm':'高出圈面 '+(-100*delta).toFixed(1)+' cm')
      const stops=[['最低线',a.minimumHeldM,held>=a.minimumHeldM],['整球越过圈高',a.height+.11,held>a.height+.11],['挑战线',a.challengeHeldM,held>=a.challengeHeldM]]
      find('#dkStages').replaceChildren(...stops.sort((x,y)=>x[1]-y[1]).map(([label,n,met])=>{
        const el=document.createElement('span'),val=document.createElement('b')
        el.classList.toggle('met',met);el.textContent=label;val.textContent=(label==='整球越过圈高'?'> ':'')+meters(n)
        el.append(val);return el
      }))
    }
    text('#dkNotes',shot?a.details:carried?'双手持球经过质心最高点。落地后双脚持续承重，未碰到篮架。':!running&&a.laneM?'离地竖直速度 '+a.robotVz.toFixed(2)+' 米/秒，腾空 '+a.flightS.toFixed(3)+' 秒。落地后双脚持续承重。':a.details||'')
    find('#dkPoints').hidden=!a.version
    for(const b of section.querySelectorAll('[data-mark]'))b.setAttribute('aria-pressed','false')
    const goal=a.goalM??1.5
    text('#dkOther',a.robotRise<goal?'距 '+goal.toFixed(1)+' 米升幅还差 '+((goal-a.robotRise)*100).toFixed(1)+' cm':'')
    text('#dkCriteria',(a.criteria||'依据同一轮完整动作判定。起跳后需手控球到达篮圈上方、向下压球穿过篮圈，并在落地后站稳。')+(a.bodyClearance?' 本次持球时机身离地净空 '+precise(a.bodyClearance)+'，含收腿动作。':''))
    const stem=a.src||'dunk-'+id
    const small=!!a.src&&matchMedia('(max-width:860px)').matches
    const path=(remote||mediaBase)+stem
    v.pause()
    find('#dkVideoError').hidden=true
    v.setAttribute('aria-label',(running?'无球助跑':farHand?'远距单手':names[kind])+' · '+label(a)+'仿真回放')
    v.poster=path+'.jpg?v='+(a.media?.poster.slice(0,12)||tag)
    activeSrc=(remote||mediaBase)+(small?'lite/':'')+stem+'.mp4?v='+(a.media?.[small?'lite':'hd'].slice(0,12)||tag)
    v.src=activeSrc
    setSpeed()
    if(play)v.play().catch(()=>{})
  }
  for(const b of section.querySelectorAll('[data-mark]'))b.onclick=async()=>{
    const a=current,request=++seek
    const mark=b.dataset.mark
    const field=a.mode==='jump-shot'?({peakS:'releaseS',ballPeakS:'crossS'}[mark]||mark):mark
    const t=Math.round((a[field]-a.offsetS)*50)/50
    if(!Number.isFinite(t))return
    v.pause()
    const showFrame=()=>{
      if(request!==seek)return
      v.currentTime=t
      for(const k of section.querySelectorAll('[data-mark]'))k.setAttribute('aria-pressed',String(k===b))
    }
    if(!clipURL&&(!v.seekable.length||v.seekable.end(v.seekable.length-1)<t)){
      if(clipJob)clipJob.abort()
      clipJob=new AbortController()
      try{
        const response=await fetch(activeSrc,{signal:clipJob.signal})
        if(!response.ok)throw Error('video')
        const body=await response.blob()
        if(request!==seek)return
        clipURL=URL.createObjectURL(body)
        v.src=clipURL;v.load()
      }catch(e){if(e.name!=='AbortError'&&request===seek)find('#dkVideoError').hidden=false;return}
    }
    if(v.readyState>=1)showFrame()
    else v.addEventListener('loadedmetadata',showFrame,{once:true})
  }
  v.addEventListener('play',()=>{for(const k of section.querySelectorAll('[data-mark]'))k.setAttribute('aria-pressed','false')})
  for(const btn of section.querySelectorAll('[data-drill]'))btn.onclick=()=>{
    if(kind!=='long'||btn.getAttribute('aria-pressed')==='true')return
    const url=new URL(location.href)
    url.searchParams.delete('detail')
    if(btn.dataset.drill!=='ball')url.searchParams.set('drill',btn.dataset.drill)
    else url.searchParams.delete('drill')
    url.hash='dunk';history.replaceState(null,'',url)
    show(true)
  }
  for(const btn of kinds)btn.onclick=()=>{
    if(kind===btn.dataset.kind&&v.src===new URL(activeSrc,location.href).href&&activeSrc.includes('lite/')===matchMedia('(max-width:860px)').matches)return
    kind=btn.dataset.kind
    const url=new URL(location.href)
    url.searchParams.delete('detail')
    if(kind!=='long')url.searchParams.delete('drill')
    if(kind!=='stand'||url.searchParams.get('view')==='jump')url.searchParams.set('takeoff',kind)
    else url.searchParams.delete('takeoff')
    url.hash='dunk';history.replaceState(null,'',url)
    show(true)
  }
  const remote=/\.(chatgpt\.site|github\.io)$/.test(location.hostname)?'https://rba.spinor4d.com/':''
  const drawer=find('#dkSingle'),detail=find('#dkDetailFilm')
  const upper=find('#dkUpper'),upperVideo=find('#dkUpperVideo')
  let upperJob=null,upperURL=''
  upper.ontoggle=async()=>{
    if(!upper.open||!current?.pressTest){upperVideo.pause();return}
    const e=current.pressTest
    v.pause()
    if(!upperURL){
      if(upperJob)return
      const task=new AbortController()
      upperJob=task
      try{
        const resp=await fetch((remote||mediaBase)+e.src+'.mp4?v='+e.sha.slice(0,12),{signal:task.signal})
        if(!resp.ok)throw Error('upper test unavailable')
        const blob=await resp.blob()
        if(e!==current?.pressTest||task.signal.aborted)return
        upperURL=URL.createObjectURL(blob);upperVideo.src=upperURL
      }catch(err){
        if(!task.signal.aborted)text('#dkUpperResult','慢放加载失败，请收起后重试。')
        return
      }finally{if(task===upperJob)upperJob=null}
    }
    if(!upper.open)return
    upperVideo.playbackRate=1
    upperVideo.play().catch(()=>{})
  }
  for(const b of upper.querySelectorAll('[data-stop]'))b.onclick=()=>{
    const e=current.pressTest
    if(!e)return
    upperVideo.pause()
    // One frame spans two physics steps. Display the first frame at or after the event.
    const t=Math.ceil(e[b.dataset.stop]/2)/e.fps
    const locate=()=>{if(current.pressTest===e&&upper.open)upperVideo.currentTime=t}
    if(upperVideo.readyState>=1)locate()
    else upperVideo.addEventListener('loadedmetadata',locate,{once:true})
  }
  let detailURL=''
  function displayLoad(t){
    const d=current?.detail
    if(!d)return
    const i=Math.max(0,Math.min(d.frames-1,Math.floor(t*d.fps+1e-5)))
    const [l,r]=d.pressure[i]
    text('#dkSoloState',i<d.on?'双手触球':i<d.off?'仅左手触球':'已离手')
    text('#dkSoloLoads','左 '+l.toFixed(1)+' N　右 '+r.toFixed(1)+' N')
  }
  drawer.ontoggle=async()=>{
    if(!drawer.open){detail.pause();return}
    v.pause()
    const shot=current,d=shot.detail
    try{
      if(!detailURL){
        const resp=await fetch((remote||mediaBase)+d.src+'.mp4?v='+d.sha.slice(0,12))
        if(!resp.ok)throw Error('detail')
        const file=await resp.blob()
        if(current!==shot||!drawer.open||detailURL)return
        detailURL=URL.createObjectURL(file);detail.src=detailURL
      }
      detail.playbackRate=1
      detail.play().catch(()=>{})
    }catch{if(shot===current)text('#dkSoloState','特写载入失败')}
  }
  const drawDetail=(_,info)=>{
    if(detail.paused)return
    displayLoad(info.mediaTime)
    detail.requestVideoFrameCallback(drawDetail)
  }
  detail.onplaying=()=>detail.requestVideoFrameCallback?.(drawDetail)
  detail.ontimeupdate=detail.onseeked=()=>displayLoad(detail.currentTime)
  for(const b of drawer.querySelectorAll('button'))b.onclick=()=>{
    const d=current.detail
    if(detail.readyState<1)return
    detail.pause();detail.currentTime=d[b.dataset.event]/d.fps
    displayLoad(detail.currentTime)
  }
  async function refresh(src){
    try{
      const res=await fetch(src+'dunks.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
      if(!res.ok)return
      const d=await res.json()
      if(!d||d['stand-train']?.height!==2.70||!d['stand-train'].challengeHeldM)return
      const next=JSON.stringify(d)
      if(signature===next)return
      signature=next;data=d;mediaBase=src
      tag=[...next].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0).toString(36)
      find('#dkExport').href=src+'dunks.json'
      const initial=section.hidden
      section.hidden=false
      show(!v.paused || (initial&&location.hash==='#dunk'))
      if(initial&&location.hash==='#dunk'){
        if(current?.pressTest&&new URLSearchParams(location.search).get('detail')==='press'){
          upper.open=true
          upper.scrollIntoView({block:'center'})
        }else section.scrollIntoView()
      }
    }catch{}
  }
  refresh('').then(()=>{if(remote)refresh(remote)})
  setInterval(()=>refresh(remote),60000)
})()
