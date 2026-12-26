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
  </style>
  <div class="dkLine"><h2 id="dkTitle">灌篮训练</h2><span class="tag">队内仿真 · 不计赛分</span></div>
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
   <div class="dkPlayer">
    <video id="dkVideo" controls playsinline muted loop preload="metadata"></video>
    <span id="dkLabel"></span>
    <span id="dkVideoError" hidden>回放暂不可用，成绩见测试记录。</span>
   </div>
   <div class="dkValues" aria-live="polite">
    <div class="dkLine"><h3 id="dkEvent"></h3><span class="meta" id="dkCount"></span></div>
    <div><strong class="dkResult" id="dkPassed"></strong><p id="dkReason"></p></div>
    <div class="dkReadings">
      <div><small>球心峰值</small><strong id="dkBall"></strong></div>
      <div><small>手部峰值</small><strong id="dkHand"></strong></div>
      <div><small>起跳高度</small><strong id="dkJump"></strong></div>
    </div>
    <p id="dkNotes"></p>
    <div class="dkLine"><span id="dkOther" class="dkLegend"></span>
      <label class="dkLegend">倍速 <select id="dkRate" aria-label="灌篮回放倍速">
      <option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1">1×</option><option selected value="2">2×</option><option value="3">3×</option><option value="4">4×</option>
      </select></label></div>
   </div>
  </div>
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
  let data={}, kind='stand', tier='low', mediaBase='', signature='', tag=''
  const has = (k,t) => valid(data[key(k,t)],t)
  const available = k => has(k,'standard')||has(k,'low')
  function setSpeed(){v.playbackRate=Number(find('#dkRate').value)}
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
    if(!has(kind,tier)) tier=has(kind,'standard')?'standard':'low'
    const id=key(kind,tier),a=data[id],isLow=tier==='low'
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
    text('#dkCount',Number.isInteger(a.attempts)?'测试 '+a.attempts+' 次':'')
    text('#dkPassed',(isLow?'加高训练筐':'标准筐')+' · '+status(a))
    find('#dkPassed').classList.toggle('dkOk',a.passed===true)
    text('#dkReason',a.reason||'')
    text('#dkBall',meters(a.ball))
    text('#dkHand',meters(a.hand))
    text('#dkJump',meters(a.jump))
    text('#dkNotes',a.details||'')
    const other=isLow?'standard':'low'
    text('#dkOther',has(kind,other)?label(data[key(kind,other)],other)+' · '+status(data[key(kind,other)]):'')
    text('#dkCriteria',a.criteria||'依据同一轮完整动作判定。起跳后需手控球到达篮圈上方、向下压球穿过篮圈，并在落地后站稳。')
    const path=mediaBase+'dunk-'+id
    v.pause()
    find('#dkVideoError').hidden=true
    v.setAttribute('aria-label',names[kind]+' · '+label(a,tier)+'仿真回放')
    v.poster=path+'.jpg?v='+tag
    v.src=path+'.mp4?v='+tag
    setSpeed()
    if(play)v.play().catch(()=>{})
  }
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
