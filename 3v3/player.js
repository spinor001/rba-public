import {arena,diagram} from './scene.js?v=1'
const el=id=>document.getElementById(id)
const fmt=t=>Math.floor((t+.00001)/60)+':'+String(Math.floor((t+.00001)%60)).padStart(2,'0')
const teamName=['青队','橙队'],teamColor=['#008372','#d65621']
const phases=['交换检球','击地检球','持球','运球','准备出手','传球','投篮','争抢球权','进球','裁判送球','罚球']
const labels={coin_toss:'开球权确定',check_start:'弧顶检球',bounce_check:'击地检球',check_complete:'恢复比赛',dribble:'运球',pass:'传球',receive:'接球',shot:'出手',made:'命中',miss:'投篮未中',inbound:'篮下发球',interception:'拦截',cleared:'球已出弧',defensive_rebound:'防守篮板',offensive_rebound:'进攻篮板',out:'出界',stoppage:'停表',defensive_foul:'防守犯规',deflection:'碰掉传球',steal:'抢断',shooting_foul:'投篮犯规',free_start:'准备罚球',lost_dribble:'运球失控',travel:'走步',game_over:'比赛结束',shot_clock:'进攻超时',recovery:'重新控球'}
const sets={scores:['made'],passes:['pass','receive'],take:['steal','interception','offensive_rebound','defensive_rebound'],whistle:['defensive_foul','shooting_foul','travel','out','shot_clock','free_start'],all:Object.keys(labels)}
const params=new URLSearchParams(location.search)
const remote=location.hostname.endsWith('.chatgpt.site')?'https://rba.spinor4d.com/3v3/':''
let info,buf,viewer,position=0,speed=2,running=false,last=0,duration=1,need=true,ready=false,following=true,category='scores',hits=[],menu=[],prior=-1
const drawData=new Float64Array(105),aim=new Float64Array(3)
let smooth=[],teams
function show(value){el('load').value=Math.round(value);el('percent').textContent=Math.round(value)+'%'}
function update(elm,value){if(elm.textContent!==String(value))elm.textContent=String(value)}
function note(p){return p<0?'':teamName[p<3?0:1]+' '+(p%3+1)+' 号'}
function title(e){
 if(e.type==='made')return (e.free?'罚球':e.points+' 分球')+'命中'
 if(e.type==='pass')return '传给 '+(e.receiver%3+1)+' 号'
 if(e.type==='shot')return e.free?'罚球出手':e.points+' 分出手'
 return labels[e.type]||e.type
}
function go(t,play=true){if(!ready)return;position=Math.max(0,Math.min(duration,t));last=0;need=true;transport(play&&position<duration)}
function transport(on){
 running=on;last=0;need=true
 el('end').hidden=position<duration
 const txt=on?'暂停':position>=duration?'重播':'播放'
 update(el('play'),txt);el('play').setAttribute('aria-label',txt)
}
function changeView(id){
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===id))
 viewer.view(id);need=true
}
function follow(on){following=on;el('follow').setAttribute('aria-pressed',String(on));prior=-1;need=true}
function smoothFollow(){
 const n=info.summary.frames,N=info.replay.stride
 smooth=new Float32Array(n*3)
 for(let j=0;j<n;j++){
    const k=j*N
    for(let u=0;u<3;u++)smooth[j*3+u]=buf[k+102+u]/2000
 }
 for(let u=0;u<3;u++){
    for(let j=1;j<n;j++){const i=3*j+u;smooth[i]=smooth[i]*.066+smooth[i-3]*.934}
    for(let j=n-2;j>=0;j--){const i=3*j+u;smooth[i]=smooth[i]*.066+smooth[i+3]*.934}
 }
}
function at(frame){
 const {stride:n,scales}=info.replay
 const first=Math.floor(frame),k=first*n,k2=first>=info.summary.frames-1?k:k+n,t=frame-first
 // Interpolate joint targets only. Preserve event and clock ticks at 50 Hz.
 for(let i=0;i<105;i++){
    let x=buf[k+i],y=buf[k2+i],delta=y-x
    if(i<102&&i%17===3&&Math.abs(delta)>31416)delta-=Math.sign(delta)*Math.PI*20000
    drawData[i]=(x+delta*t)/(i<102?scales[i%17]:2000)
 }
 for(let i=0;i<3;i++)aim[i]=smooth[3*first+i]
 const state={clock:buf[k+105]/50,shot:buf[k+106]/50,a:buf[k+107],b:buf[k+108],owner:buf[k+109],team:buf[k+110],live:buf[k+111],kind:buf[k+112],fa:buf[k+113],fb:buf[k+114],cleared:buf[k+115]}
 const bucket=hits.findLast(e=>e.frame<=first)
 viewer.render(drawData,state,frame/50,aim,bucket?(frame-bucket.frame)/50:99)
 update(el('clock'),fmt(Math.ceil(state.clock-.00001)))
 update(el('shot'),state.shot<5?state.shot.toFixed(1):Math.ceil(state.shot))
 el('shot').parentElement.classList.toggle('late',state.shot<=3&&!!state.live)
 update(el('sa'),state.a);update(el('sb'),state.b)
 update(el('fa'),'犯规 '+state.fa);update(el('fb'),'犯规 '+state.fb)
 update(el('state'),frame===info.summary.frames-1?'终场':state.live?'比赛中':'停表')
 const who=state.owner>=0?note(state.owner):teamName[state.team]||''
 const current=bucket&&first-bucket.frame<31
 update(el('ballState'),current?teamName[bucket.team]+' +'+bucket.points:phases[state.kind]||'准备')
 update(el('player'),current?note(bucket.player):who+(state.live&&!state.cleared&&state.kind!==8?' · 需出弧':''))
 el('indicator').style.background=(current?bucket.team:state.team)?'#ff935d':'#40e2be'
 update(el('time'),fmt(frame/50)+' / '+fmt(duration))
 el('seek').value=frame/50;el('seek').style.setProperty('--done',100*frame/(info.summary.frames-1)+'%')
 let a=0,b=menu.length
 while(a<b){const j=(a+b)>>1;if(menu[j].item.frame<=first)a=j+1;else b=j}
 const focus=category==='scores'?Math.min(a,menu.length-1):Math.max(0,a-1)
 if(prior!==focus&&menu.length){
    if(menu[prior])menu[prior].node.removeAttribute('aria-current')
    const pick=menu[focus].node
    pick.setAttribute('aria-current','true');prior=focus
    if(following){
        const list=el('events')
        list.scrollTop=pick.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop-list.clientHeight*.31
    }
 }
}
function tick(now){
 if(ready&&document.visibilityState!=='hidden'){
    if(running&&last){
       const delta=Math.max(0,now-last)*.001
       position=Math.min(duration,position+delta*speed);need=true
       if(position===duration)transport(false)
    }
    last=now
    if(need){
        at(Math.min(info.summary.frames-1,Math.max(0,position*50)))
        need=false
    }
 }else last=0
 requestAnimationFrame(tick)
}
function list(kind){
 category=kind;menu=[];prior=-1
 for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
 const host=el('events');host.replaceChildren()
 for(const e of info.events){
   if(!sets[kind].includes(e.type))continue
   const btn=document.createElement('button')
   btn.type='button'
   const tim=document.createElement('time'),line=document.createElement('span'),score=document.createElement('strong')
   tim.textContent=fmt(Math.ceil(e.clock-.00001))
   const player=e.type==='game_over'?'':e.player===-1?teamName[e.team]||'':note(e.player)
   line.textContent=player+(player?' · ':'')+title(e)
   score.textContent=e.score[0]+'–'+e.score[1]
   btn.style.setProperty('--tone',teamColor[e.team]||teamColor[0])
   btn.dataset.frame=e.frame
   btn.onclick=()=>{follow(false);go(e.t-(e.type==='made'?2.28:1.2));if(innerWidth<840)el('watch').scrollIntoView({block:'start'})}
   btn.append(tim,line,score);host.append(btn);menu.push({item:e,node:btn})
 }
 host.scrollTop=0;need=true
}
function scoreboard(){
 const stats=el('stats'),people=el('people')
 const m=info.replay.summary
 const labels=['出手','命中','两分出手','两分命中','篮板']
 for(const [a,name,b]of [[teamName[0],'全场',teamName[1]],[m[0][1]+' / '+m[0][0],'命中 / 出手',m[1][1]+' / '+m[1][0]],[m[0][3]+' / '+m[0][2],'两分命中 / 出手',m[1][3]+' / '+m[1][2]],[m[0][4],'篮板',m[1][4]],[info.summary.fouls[0],'犯规',info.summary.fouls[1]]]){
    const row=document.createElement('div');row.className='stat'
    for(const [i,v]of [a,name,b].entries()){const p=document.createElement(i===1?'span':'b');p.textContent=v;row.append(p)}
    stats.append(row)
 }
 for(let i=0;i<2;i++){
    const panel=document.createElement('div');panel.className='botline';panel.textContent=teamName[i]+'得分'
    for(let j=0;j<3;j++){
       const b=document.createElement('b'),k=document.createElement('span')
       b.textContent=info.audit.score_by_player[3*i+j]+' 分';k.textContent=(j+1)+' 号';b.append(k);panel.append(b)
    }
    people.append(panel)
 }
 const a=info.audit
 el('review').textContent='RTX 5070 训练了 '+info.training.epochs+' 轮攻防策略。展示场使用随机种子 '+info.summary.seed+'，共 '+a.frames.toLocaleString('zh-CN')+' 帧，'+a.check_valid+' 次检球和 '+a.completed_dribbles+' 次连续手地手循环通过核验。另测 '+info.tests.length+' 局，以下为各自的终场比分。'
 const container=el('evaluation')
 for(const [j,g]of info.tests.entries()){
    const p=document.createElement('div');p.textContent='第 '+(j+1)+' 局'
    const score=document.createElement('b');score.textContent=g.score.join('–');p.append(score);container.append(p)
 }
 hits=info.events.filter(e=>e.type==='made')
 for(const make of hits){
    const k=document.createElement('i')
    k.style.left=make.t/duration*100+'%';k.style.background=make.team?'#ff965f':'#53e4cc'
    el('notches').append(k)
 }
 el('final').textContent=info.summary.score.join('–')
 list('scores')
}
function controls(){
 el('play').onclick=()=>{if(position>=duration)go(0);else transport(!running)}
 el('again').onclick=()=>go(0)
 el('rate').onchange=()=>{speed=Number(el('rate').value);last=0}
 el('prev').onclick=()=>{go((hits.findLast(e=>e.t<position-.5)?.t||0)-2.28)}
 el('next').onclick=()=>{const next=hits.find(e=>e.t>position+2.45);go(next?next.t-2.28:duration)}
 el('seek').max=duration
 el('seek').addEventListener('input',e=>go(Number(e.target.value),false))
 el('follow').onclick=()=>follow(!following)
 el('events').addEventListener('wheel',()=>follow(false),{passive:true})
 el('events').addEventListener('touchstart',()=>follow(false),{passive:true})
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>changeView(b.dataset.view)
 for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>list(b.dataset.kind)
 el('mark').onclick=()=>{const enabled=el('mark').getAttribute('aria-pressed')!=='true';el('mark').setAttribute('aria-pressed',enabled);viewer.marks(enabled)}
 el('fullscreen').onclick=async()=>{
    const p=el('watch')
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(p.classList.contains('enlarged'))p.classList.remove('enlarged')
    else if(p.requestFullscreen){try{await p.requestFullscreen()}catch{p.classList.add('enlarged')}}
    else p.classList.add('enlarged')
    viewer.resize()
 }
 window.addEventListener('keydown',e=>{
    if(e.key==='Escape')el('watch').classList.remove('enlarged')
    if(['BUTTON','SELECT','A','INPUT','SUMMARY'].includes(e.target.tagName))return
    if(e.key===' '){e.preventDefault();el('play').click()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(position+(e.key==='ArrowRight'?3:-3),false)}
 })
 document.addEventListener('visibilitychange',()=>last=0)
}
async function binary(){
 const r=await fetch(remote+'match.bin?v='+info.replay.sha256.slice(0,12))
 if(!r.ok)throw Error('回放文件读取失败')
 const chunks=[],reader=r.body.getReader()
 let size=0
 for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);size+=value.length;show(Math.min(94,4+size/info.replay.bytes*90))}
 if(size!==info.replay.bytes)throw Error('回放数据不完整')
 const data=await new Blob(chunks).arrayBuffer()
 if(crypto.subtle){
    const h=await crypto.subtle.digest('SHA-256',data)
    const actual=Array.from(new Uint8Array(h),u=>u.toString(16).padStart(2,'0')).join('')
    if(actual!==info.replay.sha256)throw Error('比赛记录与画面版本不一致')
 }
 return new Int16Array(data)
}
async function init(){
 const res=await fetch('match.json',{cache:'no-cache'})
 if(!res.ok)throw Error('比赛索引加载失败')
 info=await res.json()
 show(4)
 const loading=binary()
 let canvas=el('court')
 try{
    if(params.get('view')==='2d')throw Error('tactical view')
    viewer=arena(canvas,()=>need=true)
    canvas.dataset.mode='3d'
 }catch(err){
    const two=canvas.cloneNode()
    canvas.replaceWith(two);canvas=two
    viewer=diagram(canvas,()=>need=true)
    el('tips').textContent='当前为二维战术视图。球权、比赛时间与 3D 回放使用同一份记录。'
    document.querySelector('.views').hidden=true
    canvas.dataset.mode='2d'
    if(params.get('view')!=='2d')console.warn('WebGL',err.message)
 }
 buf=await loading;duration=info.summary.duration
 if(buf.length!==info.summary.frames*info.replay.stride)throw Error('比赛帧数与记录不匹配')
 smoothFollow();scoreboard();controls()
 show(100);ready=true
 el('progress').hidden=true
 const view=params.get('view')
 if(['sideline','baseline','top','action'].includes(view))changeView(view)
 go(Number(params.get('t'))||0,params.get('pause')!=='1')
 at(Math.round(position*50))
 document.body.dataset.ready='yes'
 requestAnimationFrame(tick)
}
init().catch(e=>{
 console.error(e)
 el('progress').hidden=false;el('progress').querySelector('b').textContent=e.message
 el('retry').hidden=false;el('retry').onclick=()=>location.reload()
})
