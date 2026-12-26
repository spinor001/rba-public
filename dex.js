(async()=>{
 const $=id=>document.getElementById(id)
 const video=$('cubeVideo'),mode=$('mode'),rate=$('videoRate'),download=$('videoDownload')
 const host=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/':''
 const hands=document.querySelectorAll('[data-hand]')
 function setRate(){
   video.defaultPlaybackRate=video.playbackRate=Number(rate.value)
 }
 function switchVideo(){
   const key=mode.value,label=mode.selectedOptions[0].textContent
   for(const button of hands)button.setAttribute('aria-pressed',String(button.dataset.hand===key))
   if(video.dataset.hand===key)return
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
   video.play().catch(()=>{}) // Native controls remain available when autoplay is blocked.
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
