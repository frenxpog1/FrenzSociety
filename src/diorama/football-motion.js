// A pickup game, in pitch coordinates. X points at goal, +Z at the near
// touchline. All paths are sampled from the town clock, including foot plants.
//             0.82 shoulder fake       2.02 chop across the slide
//             3.36 stop and go        4.52 left instep
//             4.94 net                6.20 jumping half-turn
//            10.65 keeper returns    14.65 cushion the pass
export const strike = 4.52, net = 4.94, pass = 10.65, trap = 14.65;
export const takeoff = 6.20, landing = 6.84;
export const footballDuration = 16, radius = 1.28;
export const mix = (a,b,t) => a+(b-a)*t;
export const unit = u => Math.min(1,Math.max(0,u));
export const ease = (t,a,b) => {const u=unit((t-a)/(b-a));return u*u*(3-2*u)};
export const peak = (t,a,b,c) => ease(t,a,b)-ease(t,b,c);
const clock = t => (t % footballDuration + footballDuration) % footballDuration;

// Shape-preserving Hermite interpolation. Keep momentum across ordinary marks
// but brake to zero along the reversing axis at each planted change of direction.
function path(keys) {
  const slopes=keys.map((p,i)=>p.map((v,j)=>{
    if(!i||i===keys.length-1)return 0;
    const a=keys[i-1], b=keys[i+1];
    const inSpeed=(v-a[j])/(p[0]-a[0]), outSpeed=(b[j]-v)/(b[0]-p[0]);
    return inSpeed*outSpeed>0 ? 2*inSpeed*outSpeed/(inSpeed+outSpeed) : 0;
  }));
  return t=>{
    let i=0;
    while(i+2<keys.length && t>keys[i+1][0]) i++;
    const a=keys[i], b=keys[i+1], dt=b[0]-a[0], u=unit((t-a[0])/dt);
    const coord=j=>mix(a[j],b[j],u*u*(3-2*u))+
      dt*u*(1-u)*((1-u)*slopes[i][j]-u*slopes[i+1][j]);
    return {x:coord(1),z:coord(2),yaw:coord(3)};
  };
}

// Seconds, hips X/Z and unwrapped heading. The hips sell the first change
// of direction before the ball goes the other way. The last cut is shorter.
const run=path([
  [0,-49,-4,1.55],[.32,-46.7,-4.1,1.67],[.73,-40.3,-5.3,1.77],
  [.93,-38.1,-4.5,1.04],[1.32,-30.1,4.6,.89],[1.74,-21.5,9.3,1.39],
  [2,-17.7,9.8,1.82],[2.25,-13.6,5.6,2.41],[2.61,-6.4,-2.5,2.27],
  [2.98,.9,-7.5,1.99],[3.22,4.2,-8.85,1.54],[3.39,5.6,-8.8,1.29],
  [3.78,12.2,-3,.97],[4.1,20,-1,1.48],[4.52,26.1,-2.6,1.32],
  [4.89,31,-2,1.37],[5.23,33.6,-2.57,2.19],[5.74,35.6,-7.24,2.97],
  [6.04,36,-10.32,3.02],[takeoff,36.22,-11.82,2.95],
  [6.52,36.67,-14.01,1.42],[landing,37.12,-16.2,-.13],
  [8.31,37.12,-16.2,-.13],[8.88,32.9,-17.5,-1.92],[10.21,7.4,-22,-1.52],
  [11.86,-24,-23,-1.45],[13.14,-44,-13,-.88],[13.91,-49,-4,.53],
  [trap,-49,-4,1.49],[footballDuration,-49,-4,1.55]
]);
const goal=path([
  [0,54,0,-1.55],[1.2,53,-1.6,-1.61],[2.32,52,3,-1.43],[3.38,50.7,-2.7,-1.76],
  [4.47,50.2,-2.9,-1.53],[4.61,50.1,-2.85,-1.55],[4.97,51,2.7,-1.69],
  // Stay on the same patch of turf through the landing and the push-up.
  // The first step toward the rebound comes after the weight transfer.
  [5.38,51.5,3.8,-1.65],[8.63,51.5,3.8,-1.65],[9.26,52,7.2,-.06],
  [9.99,52.6,15,-.86],[10.39,52.2,15,-1.68],[11.2,51.5,14.7,-1.72],
  [12.9,53,4,-1.73],[15.35,54,0,-1.55]
]);
// The first marker bites on the shoulder, plants and turns to chase. The
// covering player slides across the lane. The last man retreats, then pokes.
const markers=[
  path([[0,-26,-2,-1.67],[.7,-28.9,-5,-1.74],[1.1,-29.72,-8.63,-1.32],
    [1.44,-33.8,-6.71,-.41],[2.19,-25,-.9,1.24],[3.29,-7,0,1.88],
    [4.8,6,-3,1.56],[5.68,10,-5,1.14],[7,9,-8,1.89],[9.75,0,-12,-1.55],
    [12.16,-26,-12,-1.87],[15.1,-26,-2,-1.67]]),
  path([[0,-2,14,-1.96],[1.27,-5,12.6,-1.84],[1.78,-5.8,13,-1.82],
    [2.06,-7.8,13.27,-1.95],[2.47,-12.9,12.3,-2.15],[3.2,-13.7,10.8,-2.85],
    [3.9,-12,10,-4.32],[5.86,2.5,12,-4.98],[7.41,5,9,-5.23],
    [10.23,1,5,-6.98],[11.85,-5,9,-7.73],[15.21,-2,14,-1.96-2*Math.PI]]),
  path([[0,19,-6,-1.49],[1.93,16,-2.7,-1.21],[2.85,13.6,-6.8,-1.67],
    [3.35,15.1,-12.63,-1.48],[3.76,11.5,-14.66,-1.15],[4.15,11.35,-12.2,-.19],
    [4.99,21,-9,1.16],[5.59,22.5,-8.3,1.53],[7.52,20,-8,2.02],
    [10.94,16,-8.5,-1.27],[13.27,19,-6,-1.49]])
];
export const tracks=[run,goal,...markers];

// Each ball mark belongs to a boot, not to a fixed offset on the pelvis.
// The left boot is +X in the player's frame. At a cut it reaches either
// across the ball or around it. The ball rolls independently between taps.
export const touches=[
  // time, lateral reach, forward reach
  [0,1.28,4.14],[.29,1.35,4.39],[.79,1.02,4.42],[1.31,1.22,4.63],
  [1.84,1.52,4.23],[2.36,1.46,4.7],[2.89,1.34,4.36],[3.38,1.53,4.38],
  [3.93,1.44,4.77],[strike,1.83,4.65]
].map(([t,side,reach])=>{
  const a=run(t), c=Math.cos(a.yaw), s=Math.sin(a.yaw);
  return {t,x:a.x+c*side+s*reach,z:a.z-s*side+c*reach};
});
function ballAt(t) {
  const last=touches.at(-1), start=touches[0];
  if(t<strike) {
    const i=touches.findIndex(p=>p.t>t), a=touches[i-1], b=touches[i];
    const u=(t-a.t)/(b.t-a.t), roll=u+.19*u*(1-u);
    return {x:mix(a.x,b.x,roll),z:mix(a.z,b.z,roll),y:radius+.11*Math.sin(Math.PI*u)**2};
  }
  if(t<net) {
    const u=(t-strike)/(net-strike);
    // Gravity in the town's 9 cm units. Spin carries the shot around the glove.
    return {x:mix(last.x,69,u),z:mix(last.z,10,u)+2.25*Math.sin(Math.PI*u),
      y:radius+9.67*u+54.5*(t-strike)*(net-t)};
  }
  if(t<pass) {
    const d=t-net, u=unit(d/1.78);
    // Mesh absorbs the drive. The ball drops inside the frame, skips over
    // the goal line and spins into the near lane for the keeper to collect.
    let h=9.67-54.5*d*d, dt=d-Math.sqrt(9.67/54.5), v=17.2;
    for(let n=0;n<4 && dt>=0;n++){
      h=dt*(v-54.5*dt);
      dt-=v/54.5; v*=.44;
    }
    return {x:69-21*(2-u)*u,z:10+4.1*(2-u)*u,y:radius+Math.max(h,0)};
  }
  if(t>=trap)return {x:start.x,z:start.z,y:radius};
  const u=unit((t-pass)/(trap-pass)), roll=u*(1.5-.5*u);
  return {x:mix(48,start.x,roll),z:mix(14.1,start.z,roll),y:radius};
}

// Ian calls back to the runner twice. A short silence separates the calls
// even when the replay stretches the slide into slow motion.
export function footballLine(seconds) {
  const t=clock(seconds);
  if ((t>=1.28 && t<2.08) || (t>=2.48 && t<3.57))
    return {speaker:"Ian",text:"Bai, Messi!"};
  if (t>=landing && t<8.14) return {speaker:"Anka",text:"Siuuu!"};
  return null;
}

function celebration(t) {
  const u=unit((t-takeoff)/(landing-takeoff));
  // Ballistic centre of mass. Lift the knees separately from the pelvis.
  return {
    jump:54.5*(landing-takeoff)**2*u*(1-u),
    gather:peak(t,5.78,6.055,takeoff),
    tuck:peak(t,takeoff,6.48,landing),
    bend:peak(t,landing,6.952,7.29),
    stance:ease(t,6.49,landing)-ease(t,8.23,8.72),
    pose:ease(t,5.79,6.04)-ease(t,8.17,8.68),
  };
}

export function footballMotion(seconds) {
  const t=clock(seconds), anka=run(t), keeper=goal(t), defenders=markers.map(p=>p(t));
  Object.assign(anka,celebration(t));
  keeper.set=peak(t,3.83,4.51,4.76);
  keeper.dive=ease(t,4.56,4.95)-ease(t,6.98,8.06);
  keeper.grounded=ease(t,4.95,5.3)-ease(t,8.06,8.89);
  const since=t-net;
  const pull=since<0?4.16*ease(t,net-.058,net):4.16*Math.exp(-8*since)*Math.cos(since*18);
  const check=peak(t,.43,.74,1.04)-peak(t,1.58,1.9,2.22)+peak(t,3.04,3.32,3.59);
  return {t,anka,keeper,defenders,ball:ballAt(t),check,pull,line:footballLine(t)};
}

// Frame the carrier and the next opponent together, swinging behind him for
// the shot. An elevated angle shows daylight between the slide and the cut.
export function footballView(seconds) {
  const t=clock(seconds), a=run(t);
  const shot=ease(t,3.65,4.77)-ease(t,5.03,6.12);
  const high=peak(t,1.25,2.29,3.39);
  const cheer=ease(t,5.03,6.27)-ease(t,8.15,9.65);
  const leap=peak(t,5.94,6.51,7.08);
  const hold=ease(t,6.63,7.52)-ease(t,8,9.3);
  const wide=ease(t,9.12,11.2)-ease(t,11.91,15.4);
  const lead=ease(t,.23,1.24)-ease(t,3.5,4.58);
  // Keep the dive in the right of the shot. Leave room above the hands
  // at the apex, then settle closer as both boots hit the grass.
  const span=60+6*high-6*shot-4*cheer-10*hold+3*leap+68*wide;
  return {x:a.x+8+2*lead+11*shot-.6*cheer-1.3*hold+39*wide,
    z:a.z*.71+1+2.4*shot+3*cheer, y:9.3+.34*cheer+.38*high+2.42*leap,
    span, distance:span*(1.52+1.22*cheer),
    yaw:-.19+.27*lead+.19*high-.83*shot**1.65-.14*cheer+.11*hold,
    pitch:.33+.41*high+.085*lead-.236*cheer-.021*hold};
}
