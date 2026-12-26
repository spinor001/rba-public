// Isolated MuJoCo experiments (SI). The three initial states are independent.
// Keep the contact law, steel-ring geometry, inertia and step aligned with
// rba/{physics,sim,court}.py. No robot, sensor or motor behaviour is inferred.
import loadMujoco from './mujoco.js'

let engine
const dt = .0005, speed = 6.526, vx = speed / 2, vz = speed * Math.sqrt(3) / 2
const baseFriction = [.68, .005, .0001]
const diff = (a,b) => a.some((v,i) => v !== b[i])
const fmt = values => values.join(' ')

function validate(p) {
  for (const k of ['ball_diameter_m','ball_mass_kg','gravity_z_m_s2','rim_height_m','rim_inner_diameter_m']) {
    if (!Number.isFinite(p[k])) throw new Error('参数需要是有限数值')
  }
  for (const k of ['ball_friction','floor_friction','ball_floor_solref']) {
    const a = p[k]
    if (!Array.isArray(a) || a.length !== (k.endsWith('solref') ? 2 : 3) ||
        !a.every(v => Number.isFinite(v) && v >= 0)) throw new Error('接触参数无效')
  }
  if (!(p.ball_diameter_m > 0 && p.ball_diameter_m < p.rim_inner_diameter_m &&
        p.rim_inner_diameter_m < 1.2 && p.rim_height_m > .5 && p.gravity_z_m_s2 < 0 &&
        p.ball_mass_kg > 0 && p.ball_floor_solref[0] >= .001 && p.ball_floor_solref[1] > 0))
    throw new Error('请检查球径、篮圈、重力、质量和接触参数')
}

function scene(p) {
  const h = p.rim_height_m, radius = p.rim_inner_diameter_m / 2
  const ring = (radius + .01) / Math.cos(Math.PI / 24)
  const point = i => {
    const a = i * Math.PI / 12
    return fmt([3 + ring*Math.cos(a), ring*Math.sin(a), h-.01])
  }
  const bars = Array.from({length:24}, (_,i) =>
    '<geom type="capsule" size=".01" fromto="'+point(i)+' '+point(i+1)+'"/>').join('')
  const ball = p.ball_friction, floor = p.floor_friction
  const [s,tw,roll] = ball.map((v,i) => v*floor[i]/baseFriction[i])
  const dim = [ball,floor].some(v => v[1]!==baseFriction[1] || v[2]!==baseFriction[2]) ? 6 : 3
  const explicit = diff(ball,baseFriction) || diff(floor,baseFriction) || diff(p.ball_floor_solref,[.02,.065])
  const inertia = .00391*(p.ball_mass_kg/.485)*(p.ball_diameter_m/.22)**2
  return `<mujoco>
    <option timestep="${dt}" gravity="0 0 ${p.gravity_z_m_s2}" cone="elliptic"/>
    <default><geom solref=".02 .065" solimp=".95 .95 .001" friction=".68 .005 .0001"/></default>
    <worldbody>
    <geom type="plane" size="14 13 .15" name="floor" friction="${fmt(floor)}"/>
    ${bars}
    <geom type="box" size=".02 .6 .45" pos="${3.395+radius-.225} 0 ${h+.3}"/>
    <geom type="box" size=".069 .0575 .02" pos="${3.306+radius-.225} 0 ${h-.028}"/>
    <body><freejoint/><inertial pos="0 0 0" mass="${p.ball_mass_kg}" diaginertia="${fmt([inertia,inertia,inertia])}"/>
      <geom type="sphere" name="basketball" size="${p.ball_diameter_m/2}" friction="${fmt(ball)}"/>
    </body></worldbody>
    ${explicit ? `<contact><pair geom1="floor" geom2="basketball" condim="${dim}" friction="${fmt([s,s,tw,roll,roll])}" solref="${fmt(p.ball_floor_solref)}" solimp=".95 .95 .001"/></contact>` : ''}
    </mujoco>`
}

export async function simulate(input) {
  const p = JSON.parse(JSON.stringify(input))
  validate(p)
  engine ??= loadMujoco().catch(e => { engine=undefined; throw e })
  const mj = await engine
  const model = mj.MjModel.from_xml_string(scene(p))
  let data
  try {
    data = new mj.MjData(model)
    const radius = p.ball_diameter_m/2, h=p.rim_height_m, ring=p.rim_inner_diameter_m/2
    const reset = (z,xvel=0,zvel=0) => {
      mj.mj_resetData(model,data)
      data.qpos[2]=z; data.qvel[0]=xvel; data.qvel[2]=zvel
    }
    const step = i => {
      mj.mj_step(model,data)
      if (Math.abs(data.time-i*dt)>1e-7 || !Number.isFinite(data.qpos[2]) ||
          !Number.isFinite(data.qpos[0])) throw new Error('参数导致积分不稳定，请恢复默认值')
    }
    // Height convention: bottom of the ball above the floor.
    reset(1.8+radius)
    let struck=false,rebound=0
    for (let i=1;i<=30000;i++) {
      step(i)
      if (data.ncon) struck=true
      if (struck) {
        rebound=Math.max(rebound,data.qpos[2]-radius)
        if (!data.ncon && data.qvel[2]<=0) break
      }
    }
    if (!struck) throw new Error('15 秒内未接触地面')

    // Independent slip-to-roll trial. A freely rotating ball need not stop.
    reset(radius,3)
    for (let i=1;i<=800;i++) step(i)
    const slide=data.qpos[0],slideSpeed=data.qvel[0],slideSpin=data.qvel[4]

    // Fixed launch, integrate through the rim/board contacts to first floor hit.
    reset(1.55,vx,vz)
    const trajectory=[[0,1.55]]
    let rim=false,board=false,mount=false,made=false,inside=false,peak=1.55,landed=false
    for (let i=1;i<=30000;i++) {
      const prev=data.qpos[2]
      step(i)
      const [x,y,z]=data.qpos
      peak=Math.max(peak,z)
      if (data.ncon) {
        const contacts=data.contact
        try {
          for(let j=0;j<data.ncon;j++){
            const c=contacts.get(j)
            try {
              const id=Math.min(c.geom1,c.geom2)
              if(id===0) landed=true
              else if(id<=24) rim=true
              else if(id===25) board=true
              else if(id===26) mount=true
            } finally {c.delete()}
          }
        } finally {contacts.delete()}
      }
      const offset=Math.hypot(x-3,y)
      if(z>=h) inside=false
      if(prev>=h && z<h && offset<ring-radius) inside=true
      if(inside && z<h-radius-.02 && offset<ring && data.qvel[2]<0) made=true
      if(i%20===0||landed)trajectory.push([x,z])
      if(landed)break
    }
    if(!landed)throw new Error('试投在 15 秒内未落地，请检查重力和接触参数')
    return {trajectory,rebound,made,rim,board,mount,peak,slide,slideSpeed,slideSpin,time:data.time,
            vx,vz,energy:.5*p.ball_mass_kg*speed**2}
  } finally {
    data?.delete()
    model.delete()
  }
}
