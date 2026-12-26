const $=s=>document.querySelector(s),v=$('video'),img=$('.screen img'),seek=$('input'),tabs=[...document.querySelectorAll('nav button')],keys=['catch','shot','dribble'],num=a=>a.filter(x=>x.ok).length,pct=a=>+(num(a)*100/a.length).toFixed(1),time=d=>d.date.slice(0,16).replace('T',' '),origin='https://rba.spinor4d.com/'
let current=0,runs=[],base='',speed=.5
function show(i){
 current=i
 const d=runs[0],prev=runs[1],key=keys[i],a=d[key],main=a[0],val=i===2?main.n:pct(a),delta=prev?val-(i===2?prev[key][0].n:pct(prev[key])):0
 tabs.forEach((b,j)=>b.setAttribute('aria-selected',i===j))
 v.hidden=false;img.hidden=true;$('.badge').hidden=false;$('#view').textContent='场地俯视'
 v.poster=base+key+'.jpg';img.src=base+key+'-court.jpg';v.src=base+key+'.mp4?v='+encodeURIComponent(d.date)
 v.playbackRate=2*speed;v.play().catch(()=>{})
 const bar=(name,n,total,suffix)=>'<div class="bar"><span>'+name+'</span><div><i style="width:'+Math.min(100,n/total*100)+'%"></i></div><b>'+n+suffix+'</b></div>'
 let bars=''
 if(i===0)bars=['正面','左侧 45°','右侧 45°','击地'].map((s,k)=>{let b=a.filter(o=>o.p===k+1);return bar('P'+(k+1)+'　'+s,num(b),b.length,' / '+b.length)}).join('')
 if(i===1)bars=['命中','偏出或过短','未达到圈高'].map((s,k)=>bar(s,a.filter(o=>k===0?o.ok:k===1?!o.ok&&o.error:!o.error).length,a.length,' / '+a.length)).join('')
 if(i===2)bars=a.map(o=>bar(o.offset===0?'中心起球':(o.offset>0?'+':'')+Math.round(o.offset*100)+' cm 偏移',o.t,o.offset===0?300:20,' s')).join('')
 $('.metrics').innerHTML='<div><div class="row"><h2>'+['接稳率','投篮命中率','有效拍球'][i]+'</h2><span class="meta">'+(i===2?main.t+' 秒':num(a)+' / '+a.length+' 球')+'</span></div><div class="big">'+val+'<span> '+(i===2?'次':'%')+'</span></div><div class="delta">'+(prev?delta===0?'与上轮持平':'较上轮 '+(delta>0?'+':'')+(+delta.toFixed(2))+(i===2?' 次':' 个百分点'):'首次测试')+'</div></div><div class="bars">'+bars+'</div><p class="note">'+['来球距离 2.5 米。手掌触球后，球速低于 0.15 米/秒且连续稳定至少 1 秒。击地球还须先反弹一次。','从篮圈中心水平距离 3 米处站定，预置持球。按球心下降穿越圈高时的偏差估算命中，未含自主取球。','2 × 2 米拍球区。每次拍球落地反弹后再次触手计 1 次。中心试验限时 300 秒，偏移试验各 20 秒。'][i]+'</p>'
}
tabs.forEach((b,i)=>b.onclick=()=>show(i))
function toggle(){if(!img.hidden)$('#view').click();else if(v.paused)v.play().catch(()=>{});else v.pause()}
$('#play').onclick=v.onclick=toggle
v.onplay=()=>$('#play').textContent='Ⅱ';v.onpause=()=>$('#play').textContent='▶'
v.ontimeupdate=()=>{seek.max=v.duration||1;seek.value=v.currentTime;$('#clock').textContent=(v.currentTime/2).toFixed(1)+'s';$('.badge').textContent=['标准来球  /  P'+Math.min(4,1+Math.floor(v.currentTime*4/(v.duration||1))),'定点投篮  /  标准动作','运球回放  /  前 5 秒'][current]}
seek.oninput=()=>{v.currentTime=+seek.value}
$('#rate').onclick=e=>{speed=speed===.5?1:speed===1?.25:.5;v.playbackRate=2*speed;e.target.textContent=speed+'×'}
$('#view').onclick=()=>{v.hidden=!v.hidden;img.hidden=!v.hidden;$('.badge').hidden=v.hidden;$('#view').textContent=v.hidden?'动作回放':'场地俯视';v.hidden?v.pause():v.play().catch(()=>{})}
$('#fs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($('.screen').requestFullscreen)$('.screen').requestFullscreen();else v.webkitEnterFullscreen?.()}
function draw(data,src){
 if(!data.length||runs.length&&data[0].date<=runs[0].date)return
 runs=data;base=src;$('#version').textContent='迭代 V'+String(data.length).padStart(2,'0');$('#date').textContent=time(data[0])+' 更新';$('#bounce').textContent=data[0].bounce
 $('tbody').innerHTML=data.map((d,k)=>'<tr><td>V'+String(data.length-k).padStart(2,'0')+'</td><td>'+time(d)+'</td><td>'+pct(d.catch)+'%</td><td>'+pct(d.shot)+'%</td><td>'+d.dribble[0].n+' 次</td><td>'+d.dribble[0].t+' 秒</td></tr>').join('')
 $('#export').href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));show(current)
}
async function load(src=''){try{const data=await (await fetch(src+'runs.json',{cache:'no-store'})).json();if(data.every(d=>/^[-T+:0-9]+$/.test(d.date)&&d.dribble.every(o=>Number.isFinite(o.n)&&Number.isFinite(o.t))))draw(data,src)}catch{if(!runs.length)$('#date').textContent='数据暂未载入，请刷新'}}
load();const remote=location.hostname.endsWith('.chatgpt.site')?origin:'';if(remote)load(remote);setInterval(()=>load(remote),60000)
