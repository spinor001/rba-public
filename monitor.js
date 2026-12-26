;(()=>{
 const dashboard=document.createElement('section')
 dashboard.className='panel'
 dashboard.id='progress'
 dashboard.hidden=true
 dashboard.innerHTML='<div class="row" style="flex-wrap:wrap"><h2>RTX 5070 持续训练</h2><span class="meta" id="lastReport"></span></div><p style="margin:14px 0" id="progressBrief"></p><p class="meta">下表衡量模型能否在短时间内跟随动作，和正式比赛得分分开统计。采用独立时间段评估下一帧关节角预测误差，数值越低越好。短窗考察数值、姿态和位移稳定性，固定基座仅检查数值稳定性。短窗统一按躯干前倾不超过 45° 检查，地面取球的大幅俯身也会被标记，取球是否成功另看完整动作复测。</p><details><summary>各项目训练与物理复核</summary><div class="scroll"><table><thead><tr><th>训练项目</th><th>训练轮次</th><th>最佳预测误差</th><th>通过短窗</th><th>球位置误差</th></tr></thead><tbody></tbody></table></div></details>'
 document.querySelector('#training').after(dashboard)
 const names={'hand-start-left':'无杆左手开场','hand-start-right':'无杆右手开场','ground-free':'地面取球 · 全身','sprint-left':'左手冲刺 · 全程',catch:'传接球',shot:'罚球',three:'移动三分',dribble:'原地运球',layup:'运球上篮',show:'花式控球',relay:'多机轮传',still:'原地起跳','still-check':'原地复测',drive:'运球起跳','drive-check':'运球复测',long:'远距离起跳','long-check':'远距离复测','single-left':'左手单拍','single-right':'右手单拍','fixed_single-left':'固定左手单拍','fixed_single-right':'固定右手单拍',bounce:'击地轮传','rapid-left':'左手提速','rapid-alt':'交替提速'}
 let seen=''
 async function refresh(base){
 try{
   const r=await fetch(base+'progress.json',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!r.ok)return
   const j=await r.json()
   if(!j.date||j.date<=seen||!j.results?.length)return
   seen=j.date;dashboard.hidden=false
   dashboard.querySelector('#lastReport').textContent='最近复核 '+seen.slice(0,19).replace('T',' ')
   const secs=j.results[0].seconds
   dashboard.querySelector('#progressBrief').textContent='本机 CUDA 学习 '+j.results.length+' 组轨迹，MuJoCo Warp 并行复核 '+j.total+' 个 '+secs+' 秒短窗，其中 '+j.stable+' 个通过稳定性检查。'
   const tbody=dashboard.querySelector('tbody');tbody.replaceChildren()
   for(const row of j.results){
    const tr=document.createElement('tr')
    const label=(row.name.startsWith('fixed-')?'固定脚位 · ':'')+(names[row.name.replace('fixed-','').replace('-low','')]||row.name)+(row.name.endsWith('-low')?' · 低筐':'')
    for(const s of [label,row.epoch,row.validation.toFixed(5)+' rad',row.stable+' / '+row.worlds,row.ball_rmse==null?'—':(1000*row.ball_rmse).toFixed(1)+' mm']){
     const td=document.createElement('td');td.textContent=s;tr.append(td)
    }
    tbody.append(tr)
   }
 }catch{}
 }
 const base=location.hostname==='rba.spinor4d.com'?'':'https://rba.spinor4d.com/'
 refresh('');if(base)refresh(base);setInterval(()=>refresh(base),15000)
})()
