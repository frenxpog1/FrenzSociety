import { checkProgress, checkSeconds, loungeAngle, loungeBeat, loungePartner } from "../nightlife.js";
import { hasArrived } from "../movement.js";
import { detail } from "./anatomy.js";

const gold = "#ffd061", navy = "#182538", paper = "#fff1cc";
// Venue staff use the same peaked cap, epaulettes and belt as the town uniforms.
// They are part of the lot, outside the resident roster and its picking targets.
export const guard = {
  alive:true, gender:"Male", role:"police", seed:77, scale:1.08,
  skin:"#cea07e", skinShade:"#ac7757", hair:"#302527", hairstyle:0,
  shirt:navy, shirtShade:"#435469", trousers:"#273047",
};

function ease(x) {
  const t = Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}

// Look down at the guest list, check a name with one hand, then sweep the
// same hand toward the dance floor. The gesture ends before the line moves.
export function checkList(body, people) {
  const t = checkProgress(people);
  const scan = ease(t/.2) * ease((.69-t)/.16);
  const wave = ease((t-.65)/.13) * ease((1-t)/.14);
  body.angle -= .72;
  body.twist += .2*wave;
  body.pitch += .094*scan;
  body.headYaw += .48 - .56*scan - .14*wave;
  body.headPitch += .48*scan + .13*wave;
  body.foot = s => ({x:s*.65, z:s*.71, lift:0});
  body.arm = s => s < 0 ? {x:1.78, y:-2.79+.58*scan, z:3.93, list:true} : {
    x:2.84 - 2.75*scan + 3.27*wave,
    y:-5.84 + (4.91 + .11*Math.cos(38*t))*scan + 6.68*wave,
    z:1.42 + 2.94*scan + 2.25*wave,
  };
}

export function guardGear(k,close) {
  for (const s of [-1,1]) {
    k.box(s*1.9,6.16,.16,.68,.17,1.2,gold,0,0,-.32*s);
    k.box(s*1.9,6.27,.16,.16,.11,1.2,navy,0,0,-.32*s);
  }
  k.model(detail,.97,5.06,1.46,.47,.57,.14,gold,.34);
  k.box(-1.27,4.62,1.48,1,1.53,.59,"#111624",-.31);
  k.box(-1.44,5.99,1.31,.14,1.7,.14,"#272b34",-.31,0,.11);
  if (!close) return;
  k.model(detail,1.03,5.1,1.59,.22,.26,.1,navy,.34);
  k.box(-1.34,5.08,1.79,.44,.16,.1,"#63f8d8",-.31);
  for (let i=0;i<3;i++) k.box(-1.36,4.27+i*.16,1.76,.64,.06,.12,"#748295",-.31);
}

export function guestList(k, [x,y,z], close) {
  k.joint(x+.9,y+.38,z,0,-.5);
  k.box(0,0,0,2.98,.22,3.52,"#70473b");
  k.box(0,.15,0,2.64,.12,3.15,paper);
  k.box(0,.22,1.5,.95,.14,.52,gold);
  if (close) for (let i=0;i<5;i++) k.box(-.15,.224,1-i*.46,1.98,.05,.08,"#77665f");
  k.endJoint();
}

export function waitInLine(body,t,seed,p) {
  const shift = Math.sin(t*1.16);
  const look = Math.max(0,Math.cos(t*.91))**4;
  const front = p.lineIndex === 0;
  const u = front ? (p.doorSeconds || 0)/checkSeconds : 0;
  const show = ease((u-.04)/.14)*ease((.69-u)/.14);
  body.angle += front ? .28 : .21 + .12*(seed%4);
  body.headYaw += .72*look - .34;
  body.headPitch += .12*look + .16*show;
  body.pitch += .11*show;
  body.lean += .36*shift;
  const idle = body.arm;
  body.arm = s => {
    if (s === 1 && front) return {x:2.95-1.32*show, y:-5.76+4.81*show, z:1.56+4.19*show, pass:show};
    return s === (seed%2 ? 1 : -1) && seed%3
      ? {x:2.32, y:-4.98+.12*shift, z:1.25} : idle(s);
  };
}

export function entryPass(k,[x,y,z],show) {
  k.joint(x-.1,y,z,.15,1.2-1.54*show);
  k.box(0,0,.93,.13,1.31,2.18,paper);
  k.box(0,0,1.76,.15,1.34,.5,gold);
  k.box(0,.15,.95,.16,.21,.65,navy);
  k.endJoint();
}

export function mingle(body,state,p,chat,t) {
  const partner = !chat && loungePartner(p,state.people);
  const together = chat || (partner && hasArrived(state,partner));
  const {speaking,sip} = loungeBeat(p,state.activitySeconds || 0,chat?.speaking);
  const talking = together && speaking;
  if (!chat) body.angle = loungeAngle(p);
  // Open the shoulders toward the room, holding eye contact over the glass.
  const side = Math.sin(body.angle) > 0 ? 1 : -1;
  const turn = side*(together ? .32 : .66);
  body.angle -= turn;
  body.headYaw = (turn - body.twist)*(1-sip);
  const nod = together ? Math.max(0,Math.sin(t*(talking ? 5.4 : 3.19)))**3 * (1-sip) : 0;
  body.headPitch = -.14*sip + (talking ? .09 : .21)*nod;
  body.nod = -.12*nod;
  body.pitch += .055*nod;
  body.speaking = talking;
  const idle = body.arm;
  body.arm = s => {
    if (s === -side) {
      // At full lift the near edge of the tilted rim meets the lower lip.
      // Lead with the elbow, then close the last gap with the wrist.
      const tilt = ease((sip-.56)/.44);
      return {x:2.83-2.01*sip, y:-2.98+4.24*sip+.14*nod,
        z:4.09-1.16*sip+2*sip*(1-sip), glass:tilt};
    }
    return talking ? {x:3.32+.96*nod,y:-3.06+2.83*nod,z:3.32+1.6*nod} : idle(s);
  };
}

export function tumbler(k,[x,y,z],side,tilt,seed,close) {
  k.joint(x-side*.82,y,z,0,-.65*tilt);
  k.cylinder(0,0,0,.84,.65,2.49,seed%2 ? "#ff8239" : "#49efd6");
  k.cylinder(0,1.25,0,.88,.88,.17,paper);
  k.cylinder(0,-1.22,0,.7,.7,.19,"#b8dfe7");
  k.cylinder(.54,1.47,.46,.49,.49,.24,"#8dc932",10,.52,1.57);
  if (close) {
    k.cylinder(.61,1.47,.58,.38,.38,.06,"#ecff85",10,.52,1.57);
    k.box(-.22,1.36,.14,.48,.29,.51,"#f9fffb",.34,.13);
  }
  k.endJoint();
}
