import { rounded } from './paint.js';
import { reactionFor } from './moments.js';
import { speakerFor, feelings } from './dialogue.js';
import { clamp } from './utils.js';
import { boothSlot, shortHeight } from './booth-slot.js';
import { CLUB_ID } from './nightlife.js';
import { hasArrived } from './movement.js';
import { buildings } from './constants.js';
import { toPixels } from './layout.js';

function wrap(ctx, line, width) {
  const rows=[''];
  for(const word of line.split(' ')){
    const next = (rows.at(-1)+' '+word).trim();
    if(rows.at(-1) && ctx.measureText(next).width>width) rows.push(word);
    else rows[rows.length-1]=next;
  }
  return rows.slice(0,3);
}

// Keep the occupied dance floor clear. During travel or with the Journal
// open, use the standard speaker placement and its existing collision checks.
function boothDialogue(state, person, point, screen, scale, w, h, width, height, sheet) {
  if (state.activeChat?.placeId !== CLUB_ID || person.locationId !== CLUB_ID ||
      state.motion[person.id]?.pose !== "lounge" || !hasArrived(state, person) ||
      !document.querySelector("#drawer").hidden) return;
  const club = buildings.find(b => b.id === CLUB_ID);
  if (!club) return;
  const {x, y} = toPixels(club);
  let top = h - 154;
  if (sheet) {
    const card = document.querySelector(state.followId ? "#followCard" : "#storyPopup");
    if (!card.hidden) top = card.getBoundingClientRect().top;
    // Watch changes the camera one frame before the Follow card appears.
    else if (state.followId) top = h - (w <= 540 && h <= shortHeight ? 202 : 252);
  }
  return boothSlot(screen(x, y), point.x, scale, w, h, width, height, sheet, top);
}

export function storyBubbles(ctx, state, actors, screen, w, h, scale, flat) {
  if (state.buildMode) return [];
  const boxes = [], candidates=[], spoken = new Set();
  ctx.save();
  ctx.textAlign='left';
  ctx.textBaseline='middle';
  for(const {p,m,x,z,rideHeight=0} of actors) {
    if (!p.alive) continue;
    const chat = speakerFor(state,p.id), response = reactionFor(state,p.id);
    const driver = m.vehicle==='bus' && !state.followId && !chat;
    if (!chat?.speaking && !response && !driver && !m.waitingBus) continue;
    const pt = screen(x,z,24+rideHeight);
    if(flat) pt.y-=36*scale;
    const watching = state.followId === p.id;
    if (pt.x < 0 || pt.y < 20 || pt.x > w || pt.y > h) continue;
    const talk = !!chat?.speaking;
    const victim = state.crimeEncounters?.some(c=>c.victimId===p.id);
    const weight = (watching?10:0)+(victim?7:response?.kind==='crime'?5:talk?4:response?3:1);
    candidates.push({p,pt,weight,driver,watching,chat,response});
  }
  candidates.sort((a,b)=>b.weight-a.weight);
  for(const {p,pt,driver,watching,chat,response} of candidates) {
    const mood = response?.mood || chat?.mood;
    const speech = response?.line || (chat?.speaking ? chat.text : '');
    if (speech && spoken.has(speech)) continue;
    const title = (mood ? p.name+'  ·  '+feelings[mood] : driver ? 'Jeepney  ·  '+p.name : p.name+'  ·  Waiting');
    const dark = !speech;
    const bg = dark ? '#203648' : '#fff8ee';
    const headColor = dark ? '#fff8ee' : response?.kind==='crime' ? '#a3311e' : '#225965';
    const left = dark ? 10 : 29;
    const max = Math.min(206,w-left-28);
    ctx.font='600 13px system-ui';
    const rows = dark ? [] : wrap(ctx,speech,max);
    const widest = Math.max(0,...rows.map(row=>ctx.measureText(row).width));
    ctx.font='750 12px system-ui';
    let width = Math.ceil(Math.min(max,Math.max(widest,ctx.measureText(title).width))) + left+11;
    const height = dark ? 24 : 29+rows.length*17;
    let x=clamp(Math.round(pt.x-width/2),6,w-width-6);
    let y=Math.round(pt.y-height-10);
    if (chat && !dark) {
      const other = actors.find(a=>a.p.id===chat.partnerId);
      if (other) {
        const partner = screen(other.x,other.z,24+(other.rideHeight || 0));
        if(flat) partner.y-=36*scale;
        if (partner.x >= x-12 && partner.x <= x+width+12 && partner.y>y-24*scale)
          y = Math.min(y,Math.round(partner.y-height-8));
      }
    }
    // Keep dialogue clear of the clock, navigation and follow panel, even
    // for the active speaker. The journal retains the full conversation.
    const sheet = w <= 540 || (w <= 700 && h > 540);
    const floor = h - (sheet ? (state.followId ? 252 : 154) :
      x + width > w - 392 && state.followId ? 210 : 98);
    const ceiling = state.followId && x < 170 ? 131 : 72;
    if (y < ceiling && (watching || chat) && !dark)
      y = Math.round(pt.y + (flat ? 36 : 24) * scale + 14);
    const slot = flat && chat?.speaking && !response && !dark &&
      boothDialogue(state, p, pt, screen, scale, w, h, max + left + 11, height, sheet);
    if (slot) {
      ({ x, y } = slot);
      width = max + left + 11;
    } else if (y < ceiling || y + height > floor) continue;
    // Never stack labels on a crowd of bystanders.
    if (boxes.some(b=>x < b.x+b.width+6 && x+width+6>b.x && y < b.y+b.height+5 && y+height+5>b.y)) continue;
    boxes.push({p,x,y,width,height});
    if(speech)spoken.add(speech);
    ctx.shadowColor='#231f1ba8'; ctx.shadowBlur=6; ctx.shadowOffsetY=2;
    rounded(ctx,x,y,width,height,dark?6:9,bg);
    ctx.shadowColor='transparent';
    ctx.fillStyle=bg;
    ctx.beginPath();
    if (slot?.side) {
      const edge = slot.side > 0 ? x + width : x;
      const shoulder = y + clamp(pt.y + 20 * scale - y, 12, height - 12);
      ctx.moveTo(edge, shoulder - 6);
      ctx.lineTo(edge, shoulder + 6);
      ctx.lineTo(edge + slot.side * 8, shoulder);
    } else {
      const stem=clamp(pt.x,x+13,x+width-13);
      const end=y<pt.y ? y+height : y;
      ctx.moveTo(stem-6,end);ctx.lineTo(stem+6,end);
      ctx.lineTo(stem,end+(y<pt.y?7:-7));
    }
    ctx.fill();
    ctx.fillStyle=headColor;
    ctx.fillText(title,x+left,y+(dark?12:15),max);
    if (!dark) {
      ctx.font='800 25px system-ui';
      ctx.fillText('“',x+9,y+22);
      ctx.font='600 13px system-ui';
      ctx.fillStyle='#203648';
      rows.forEach((row,i)=>ctx.fillText(row,x+left,y+32+i*17,max));
    }
    if (boxes.length>=4) break;
  }
  ctx.restore();
  return boxes;
}
