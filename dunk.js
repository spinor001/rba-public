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
   #dunk #dkHeight button[data-tier=low][aria-pressed=true]{background:#993a0e;color:white}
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
   #dunk .dkReadings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:13px 0;border:solid #dce2e7;border-width:1px 0}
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
   #dunk [hidden]{display:none!important}
   #dunk #dkJump{color:#007365}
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
   @media(max-width:360px){#dunk .dkSwitch button{font-size:13px}#dunk .dkReadings strong{font-size:17px}}
    #impactCompare{border-top:1px solid #dce3eb;padding-top:18px;margin-top:18px}
    #impactCompare .impactGrid{display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,1fr);align-items:start;gap:22px;margin:14px 0}
    #impactCompare .impactNames{display:flex;align-items:center;text-align:center;font-weight:600;font-size:14px;gap:6px;font-variant-numeric:tabular-nums}
    #impactCompare .impactNames>*{flex:1;border-radius:5px;background:#fff3ea;padding:6px 0;color:#a64b11}
    #impactCompare .impactNames>*+*{background:#e7f6f2;color:#007367}
    #impactFilm{cursor:pointer;width:100%;height:auto;aspect-ratio:32/9;border-radius:7px;display:block;margin:6px 0 10px}
    #impactPlot{display:block;width:100%;height:170px;cursor:crosshair}
    #impactCompare td,#impactCompare th{padding:9px 7px;font-size:14px}
    #impactCompare button{font-size:14px;padding:7px 9px}
    @media(max-width:880px){#impactCompare .impactGrid{grid-template-columns:minmax(0,1fr);gap:18px}}
  </style>
  <div class="dkLine"><h2 id="dkTitle">灌篮训练</h2><span class="tag">队内仿真 · 不计赛分</span></div>
  <p style="margin:12px 0">训练目标为持球起跳至少 1 米，控球越过篮圈后向下扣入，双脚落稳。<a style="color:#006d62;font-weight:650" href="jump/?mode=carry">查看起跳曲线 ↗</a></p>
  <div class="dkLine dkModes">
   <div class="dkSwitch" role="group" aria-label="灌篮动作">
     <button type="button" data-kind="stand">原地起跳</button>
     <button type="button" data-kind="approach">运球后起跳</button><button type="button" data-kind="long">远距起跳</button>
   </div>
   <div class="dkSwitch" id="dkHeight" role="group" aria-label="灌篮篮高">
     <button type="button" data-tier="standard">标准筐 2.60 m</button>
     <button type="button" data-tier="low">加高训练筐</button>
   </div>
  </div>
  <div class="grid">
   <div><div class="dkPlayer">
    <video id="dkVideo" controls playsinline muted loop preload="metadata"></video>
    <span id="dkLabel"></span>
    <span id="dkVideoError" hidden>回放暂不可用，成绩见测试记录。</span>
   </div>
   <div id="dkPoints" hidden>
    <button data-mark="takeS">离地</button>
    <button data-mark="peakS">净空最高</button>
    <button data-mark="ballPeakS">球最高</button>
    <button data-mark="touchS">落地</button>
   </div>
   </div>
   <div class="dkValues" aria-live="polite">
    <div class="dkLine"><h3 id="dkEvent"></h3><span class="meta" id="dkCount"></span></div>
    <div><strong class="dkResult" id="dkPassed"></strong><p id="dkReason"></p></div>
    <div class="dkReadings">
      <div><small id="dkBallName">持球球心峰值</small><strong id="dkBall"></strong></div>
      <div><small>质心上升</small><strong id="dkHand"></strong></div>
      <div><small>持球净空</small><strong id="dkJump"></strong></div>
    </div>
    <div class="dkMeter" id="dkMeter" hidden>
      <div><label for="dkGoal">球底高度 / 篮圈高度</label><b id="dkPair"></b></div>
      <progress id="dkGoal" max="1" value="0"></progress>
      <div><span class="dkLegend" id="dkGap"></span><b id="dkTarget"></b></div>
    </div>
    <p id="dkNotes"></p>
    <div class="dkLine"><span id="dkOther" class="dkLegend"></span>
      <label class="dkLegend">倍速 <select id="dkRate" aria-label="灌篮回放倍速">
      <option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1">1×</option><option selected value="2">2×</option><option value="3">3×</option><option value="4">4×</option>
      </select></label></div>
   </div>
  </div>
  <section id="impactCompare" hidden>
    <div class="dkLine"><h3>早期原地动作 · 落地缓冲对照</h3><a download href="footwork.json" id="impactFile">下载历史接触记录</a></div>
    <p class="dkFine" id="impactDesc"></p>
    <div class="impactGrid">
      <div>
        <div class="impactNames"><strong>原动作</strong><strong>新动作</strong></div>
        <video id="impactFilm" muted playsinline loop preload="metadata" aria-label="新旧动作双脚落地对照，八倍慢放"></video>
        <div class="dkLine"><span class="dkFine">触地对齐 · 1/8 速度</span>
        <div><button type="button" id="footToggle">播放</button> <button data-impact="0">首次触地</button> <button data-impact="0.26">查看回弹</button></div></div>
      </div>
      <div>
        <div class="dkLine"><strong>双脚竖向反力</strong><span id="timeImpact" class="dkFine"></span></div>
        <canvas id="impactPlot" height="170" aria-label="触地前后 1 秒内双脚竖向反力曲线"></canvas>
        <div class="impactNames" aria-live="off"><span id="oldForce"></span><span id="newForce"></span></div>
        <p class="dkFine" id="impactNotice"></p>
      </div>
    </div>
    <details><summary>起跳、持球和冲击数据</summary>
      <div class="scroll"><table><thead><tr><th>同场对照</th><th>原动作</th><th>新动作</th></tr></thead><tbody id="impactRows"></tbody></table></div>
      <p class="dkFine" id="impactCaution"></p>
    </details>
  </section>
  <div class="dkLine dkFooter"><details><summary>灌篮判定与试验说明</summary>
    <p class="dkFine" id="dkCriteria"></p>
    <p class="dkFine">球和手的峰值可能出现在不同时间。仅凭峰值超出篮圈高度不能判为灌篮。2.70 米训练和 2.60 米比赛高度独立验证，进球、空中压球、全程避碰和稳定落地均为必要条件。</p>
    </details><a id="dkExport" download="dunks.json">下载训练数据</a></div>`
  anchor.before(section)
  const find = s => section.querySelector(s)
  const v = find('#dkVideo')
  const names = {stand:'原地起跳',approach:'运球后起跳',long:'远距起跳'}
  const kinds = [...section.querySelectorAll('[data-kind]')]
  const tiers = [...section.querySelectorAll('[data-tier]')]
  const text = (s,x) => {find(s).textContent=x}
  const meters = x => Number.isFinite(x)? x.toFixed(2)+' m':'—'
  const key = (kind,tier) => kind+(tier==='low'?'-train':'')
  const valid = (a,t) => a && Number.isFinite(a.height) && a.height>0 &&
    (t==='standard'? Math.abs(a.height-2.6)<1e-5 : Math.abs(a.height-2.7)<1e-5)
  const label = (a,t) => (t==='low'?'加高训练筐 ':'标准筐 ')+meters(a.height)
  const status = a => a.passed===true?'通过':a.passed===false?'尚未扣进':'待验证'
  let data={}, kind='stand', tier='low', mediaBase='', signature='', tag='',current=null,activeSrc='',clipJob=null,clipURL='',seek=0
  const has = (k,t) => valid(data[key(k,t)],t)
  const available = k => has(k,'standard')||has(k,'low')
  function setSpeed(){v.defaultPlaybackRate=v.playbackRate=Number(find('#dkRate').value)}
  find('#dkRate').onchange=setSpeed
  v.onloadedmetadata=setSpeed
  v.onerror=()=>{find('#dkVideoError').hidden=false}
  document.addEventListener('play',e=>{
    if(e.target===v){
      document.querySelectorAll('video').forEach(other=>{if(other!==v)other.pause()})
    }else if(e.target instanceof HTMLVideoElement){v.pause();if(e.target!==film)film.pause()}
  },true)
  const film=find('#impactFilm'), compare=find('#impactCompare'), plot=find('#impactPlot')
  let landing,axis,latest=''
  function drawImpact(){
    if(!landing||compare.hidden)return
    const c=plot.getContext('2d'),r=Math.max(1,window.devicePixelRatio||1)
    const w=plot.clientWidth,h=170
    if(w<80)return
    if(plot.width!==Math.round(w*r)||plot.height!==Math.round(h*r)){
      plot.width=Math.round(w*r);plot.height=Math.round(h*r)
    }
    c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
    const t=landing.trace
    const n=t.old.length
    const x=i=>32+(w-52)*i/(n-1)
    const top=Math.ceil(Math.max(...t.old,...t.new)/1000)
    const y=f=>h-26-(h-44)*f/(top*1000)
    c.font='11px system-ui, sans-serif';c.textAlign='right'
    c.lineWidth=1;c.strokeStyle='#d9e3ec';c.fillStyle='#596575'
    for(let i=0;i<=top;i++){
      c.beginPath();c.moveTo(32,y(i*1000));c.lineTo(w-20,y(i*1000));c.stroke()
      c.fillText(i||'0',25,y(i*1000)+3)
    }
    c.fillText('kN',25,10)
    c.textAlign='center'
    for(let i=0;i<=800;i+=w<395?400:200){
       const xx=x((i/1000-t.start)/t.step)
       c.fillText(i?i+' ms':'触地',xx,h-6)
    }
    for(const [line,colour] of [[t.old,'#bc581e'],[t.new,'#007367']]){
      c.lineWidth=1.65;c.strokeStyle=colour;c.beginPath()
      for(let i=0;i<n;i++)c.lineTo(x(i),y(line[i]))
      c.stroke()
    }
    const ix=Math.min(n-1,Math.max(0,Math.round(film.currentTime*t.playback/t.step)))
    const offset=Math.round(1000*(t.start+ix*t.step))
    c.lineWidth=1;c.strokeStyle='#17293b'
    c.beginPath();c.moveTo(x(ix),9);c.lineTo(x(ix),h-23);c.stroke()
    text('#timeImpact',offset===0?'首次触地':(offset<0?'触地前 ':'触地后 ')+Math.abs(offset)+' 毫秒')
    text('#oldForce','原动作 '+Math.round(t.old[ix])+' N')
    text('#newForce','新动作 '+Math.round(t.new[ix])+' N')
  }
  const impactVideo=()=>{
    drawImpact()
    if(!film.paused&&!film.ended&&film.requestVideoFrameCallback)axis=film.requestVideoFrameCallback(impactVideo)
  }
  film.addEventListener('play',()=>{
    document.querySelectorAll('video').forEach(other=>{if(other!==film)other.pause()})
    if(film.cancelVideoFrameCallback&&axis)film.cancelVideoFrameCallback(axis)
    impactVideo()
  })
  let footBlob,footDownload,footURL='',seekNumber=0
  // Some static hosts send 200 to a byte range request. Load the short
  // comparison clip once on demand, so seeking also works on those hosts.
  function readyFeet(){
     if(!footDownload){
        const url=footURL
        footDownload=fetch(url).then(res=>{
          if(!res.ok)throw Error('video')
          return res.blob()
        }).then(blob=>{
          if(url!==footURL)return false
          if(footBlob)URL.revokeObjectURL(footBlob)
          footBlob=URL.createObjectURL(blob)
          return new Promise((resolve,reject)=>{
            film.onloadedmetadata=()=>resolve(true)
            film.onerror=()=>reject(Error('metadata'))
            film.src=footBlob
            film.load()
          })
        }).catch(()=>{
          if(url===footURL){
            text('#timeImpact','视频未载入，点击重试')
            footDownload=null
          }
          return false
        })
     }
     return footDownload
  }
  async function seekFoot(seconds){
     const nonce=++seekNumber
     film.pause()
     if(!footBlob)text('#timeImpact','正在载入慢放')
     if(await readyFeet()&&nonce===seekNumber&&!compare.hidden){
       film.currentTime=Math.max(0,Math.min(film.duration-.02,seconds))
     }
  }
  const feetObserver=new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)&&footURL&&!compare.hidden)readyFeet()
  },{rootMargin:'140px'})
  feetObserver.observe(film)
  const toggleFeet=async()=>{
     const nonce=++seekNumber
     if(!film.paused){film.pause();return}
     if(await readyFeet()&&nonce===seekNumber&&!compare.hidden)film.play().catch(()=>{film.controls=true})
  }
  find('#footToggle').onclick=toggleFeet
  film.addEventListener('click',toggleFeet)
  film.addEventListener('play',()=>text('#footToggle','暂停'))
  film.addEventListener('pause',()=>text('#footToggle','播放'))
  film.addEventListener('timeupdate',drawImpact)
  film.addEventListener('seeked',drawImpact)
  new ResizeObserver(drawImpact).observe(plot)
  for(const btn of compare.querySelectorAll('[data-impact]'))btn.onclick=()=>{
    if(!landing)return
    seekFoot((Number(btn.dataset.impact)-landing.trace.start)/landing.trace.playback)
  }
  function impactData(){
    const old=tier==='low'?landing.prior:landing.priorStandard,now=tier==='low'?landing.raised:landing.standard
    const kN=n=>(n/1000).toFixed(2)+' kN'
    const cm=n=>(n*100).toFixed(1)+' cm'
    text('#impactDesc','落地后再次离地的累计时长从 '+(old.total_unloaded_s*1000).toFixed(1)+' 毫秒降至 '+(now.total_unloaded_s*1000).toFixed(1)+' 毫秒。竖向峰值从 '+kN(old.peak_impact)+' 降至 '+kN(now.peak_impact)+'。')
    text('#impactNotice','两段均以首次落地为零点。每秒积分 2,000 次，慢放每秒取 400 个原始姿态。点击曲线可定位视频。')
    const rows=find('#impactRows');rows.replaceChildren()
    for(const [title,field,fmt] of [
      ['持球最高点','held',cm],['骨盆抬升','rise',cm],['指端与篮圈最小间隙','finger_gap',cm],
      ['触地后最大反弹离地','after_max_gap',v=>cm(Math.max(0,v))],['起跳竖向峰值','peak_push',kN],['落地竖向峰值','peak_impact',kN],['落地合力峰值','peak_net',kN],
      ['双手握球力峰值','grip_peak',v=>v.toFixed(1)+' N'],['起跳前双脚失载','pre_unload_steps',v=>v/2+' ms'],
      ['力矩达到限值','saturated_steps',v=>v+' 步'],['末段最大平移速度','speed',v=>v.toFixed(3)+' m/s']]){
      const tr=rows.insertRow()
      for(const value of [title,fmt(old[field]),fmt(now[field])])tr.insertCell().textContent=value
    }
    text('#impactCaution','起跳前仍有 '+now.pre_unload_steps+' 个 0.5 毫秒积分步双脚失载，最长连续 '+(now.pre_max_unload_s*1000).toFixed(1)+' 毫秒。'+now.saturated_steps+' 步有关节力矩达到限值。2.70 米和 2.60 米各自复算 8,000 步，篮圈未触球也未触手，两次运动轨迹一致。原动作也按所选高度复算。模型碰撞检查基于简化几何和外壳，未验证实机安全。')
    drawImpact()
  }
  plot.onclick=e=>{
    if(!landing)return
    const t=landing.trace
    const idx=Math.round(Math.max(0,Math.min(1,(e.offsetX-32)/(plot.clientWidth-52)))*(t.old.length-1))
    seekFoot(idx*t.step/t.playback)
  }
  async function showImpact(){
    if(kind!=='stand'||current?.version){film.pause();compare.hidden=true;return}
    const base=remote||mediaBase,ver=tag
    if(!landing||latest!==ver){
      const res=await fetch(base+'footwork.json?v='+ver,{cache:'no-store'})
      if(!res.ok)return
      const body=await res.json()
      if(ver!==tag||kind!=='stand'||!body.raised.no_rebound||body.raised.held!==data['stand-train'].ball)return
      landing=body;latest=ver
      film.poster=base+'footwork.jpg?v='+ver
      film.pause();seekNumber++
      if(footBlob){URL.revokeObjectURL(footBlob);footBlob=null}
      film.removeAttribute('src')
      footDownload=null
      footURL=base+'footwork.mp4?v='+ver
      find('#impactFile').href=base+'footwork.json'
    }
    compare.hidden=false
    impactData()
  }
  function show(play=false){
    if(!available(kind)) kind=Object.keys(names).find(available)
    if(!has(kind,tier)) tier=has(kind,'standard')?'standard':'low'
    const id=key(kind,tier),a=data[id],isLow=tier==='low'
    current=a
    seek++
    if(clipJob)clipJob.abort()
    if(clipURL)URL.revokeObjectURL(clipURL)
    clipJob=null;clipURL=''
    for(const btn of kinds){
      btn.hidden=!available(btn.dataset.kind)
      btn.setAttribute('aria-pressed',kind===btn.dataset.kind)
    }
    for(const btn of tiers){
      const t=btn.dataset.tier
      btn.hidden=!has(kind,t)
      btn.setAttribute('aria-pressed',tier===t)
      if(!btn.hidden)btn.textContent=label(data[key(kind,t)],t)
    }
    find('#dkHeight').hidden=tiers.filter(b=>!b.hidden).length<2
    text('#dkLabel',label(a,tier))
    find('#dkLabel').classList.toggle('dkTest',isLow)
    text('#dkEvent',names[kind])
    text('#dkCount',a.version?'持球收腿 · 50 帧/秒':Number.isInteger(a.attempts)?'测试 '+a.attempts+' 次':'')
    text('#dkPassed',(isLow?'加高训练筐':'标准筐')+' · '+status(a))
    find('#dkPassed').classList.toggle('dkOk',a.passed===true)
    text('#dkReason',a.reason||'')
    const hasGrip=Number.isFinite(a.comRise)
    const precise=n=>Number.isFinite(n)?n.toFixed(3)+' m':'—'
    text('#dkBallName',hasGrip?'持球球心峰值':'自由球峰值')
    text('#dkBall',precise(a.ball))
    text('#dkHand',precise(a.comRise))
    text('#dkJump',precise(a.bodyClearance))
    find('#dkMeter').hidden=!hasGrip
    if(hasGrip){
      const z=a.ball-.11,delta=a.height-z
      text('#dkPair',precise(z)+' / '+meters(a.height))
      find('#dkGoal').max=a.height;find('#dkGoal').value=z
      text('#dkGap',delta>0?'球底还差 '+(100*delta).toFixed(1)+' 厘米':'球底已过筐高')
      text('#dkTarget','目标球心 > '+meters(a.height+.11))
    }
    text('#dkNotes',(a.details||'')+(a.version?' 质心上升距 1 米还差 '+((1-a.comRise)*100).toFixed(1)+' 厘米，手部峰值 '+meters(a.hand)+'。':''))
    find('#dkPoints').hidden=!a.version
    for(const b of section.querySelectorAll('[data-mark]'))b.setAttribute('aria-pressed','false')
    const other=isLow?'standard':'low'
    text('#dkOther',has(kind,other)?label(data[key(kind,other)],other)+' · '+status(data[key(kind,other)]):'')
    text('#dkCriteria',a.criteria||'依据同一轮完整动作判定。起跳后需手控球到达篮圈上方、向下压球穿过篮圈，并在落地后站稳。')
    showImpact().catch(()=>{compare.hidden=true})
    const stem=a.src||'dunk-'+id
    const small=!!a.src&&matchMedia('(max-width:860px)').matches
    const path=(remote||mediaBase)+stem
    v.pause()
    find('#dkVideoError').hidden=true
    v.setAttribute('aria-label',names[kind]+' · '+label(a,tier)+'仿真回放')
    v.poster=path+'.jpg?v='+(a.media?.poster.slice(0,12)||tag)
    activeSrc=(remote||mediaBase)+(small?'lite/':'')+stem+'.mp4?v='+(a.media?.[small?'lite':'hd'].slice(0,12)||tag)
    v.src=activeSrc
    setSpeed()
    if(play)v.play().catch(()=>{})
  }
  for(const b of section.querySelectorAll('[data-mark]'))b.onclick=async()=>{
    const a=current,request=++seek
    const t=Math.round((a[b.dataset.mark]-a.offsetS)*50)/50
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
  for(const btn of kinds)btn.onclick=()=>{
    if(kind===btn.dataset.kind)return
    kind=btn.dataset.kind;show(true)
  }
  for(const btn of tiers)btn.onclick=()=>{
    if(tier===btn.dataset.tier)return
    tier=btn.dataset.tier;show(true)
  }
  const remote=/\.(chatgpt\.site|github\.io)$/.test(location.hostname)?'https://rba.spinor4d.com/':''
  async function refresh(src){
    try{
      const res=await fetch(src+'dunks.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})
      if(!res.ok)return
      const d=await res.json()
      if(!d||!Object.keys(names).some(k=>valid(d[k],'standard')||valid(d[k+'-train'],'low')))return
      const next=JSON.stringify(d)
      if(signature===next)return
      signature=next;data=d;mediaBase=src
      tag=[...next].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0).toString(36)
      find('#dkExport').href=src+'dunks.json'
      const initial=section.hidden
      section.hidden=false
      show(!v.paused)
      if(initial&&location.hash==='#dunk')section.scrollIntoView()
    }catch{}
  }
  refresh('').then(()=>{if(remote)refresh(remote)})
  setInterval(()=>refresh(remote),60000)
})()
