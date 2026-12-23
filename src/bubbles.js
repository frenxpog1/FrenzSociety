import { rounded, oval, stroke } from './paint.js';
import { reactionFor } from './moments.js';
import { speakerFor, feelings } from './dialogue.js';
import { clamp } from './utils.js';

// Hand-drawn expressions stay legible at overview zoom.
function face(ctx,x,y,mood) {
  const ink = '#553422';
  const color = ({angry:'#ff8860',scared:'#a5d8ef',nervous:'#bbd8ef',sad:'#bbd8ef',relieved:'#bedb92'})[mood] || '#ffcd55';
  const down = ['scared','sad','nervous','angry'].includes(mood);
  ctx.save();
  ctx.translate(x,y);
  oval(ctx,0,0,11,11,ink);
  oval(ctx,0,0,10,10,color);
  oval(ctx,-3,-6,3.2,1.2,'#ffffff70');
  for(const side of [-1,1]){
    const dx = 4*side;
    if(mood==='excited'||mood==='relieved') stroke(ctx,[[dx-1.8,-1],[dx,-3],[dx+1.8,-1]],ink,1.5);
    else {
      if (mood==='scared') oval(ctx,dx,-1,2.65,3.05,'#fffaf1');
      oval(ctx,dx,-1,1.18,1.65,ink);
      if (down) stroke(ctx,[[dx+1.8*side,-4],[dx-1.5*side,mood==='angry'?-2:-5.7]],ink,1.4);
    }
  }
  if(mood==='scared') oval(ctx,0,4.5,2.35,2.9,ink);
  else {
    ctx.beginPath();
    ctx.moveTo(-4,down ? 5 : 2.6);
    ctx.quadraticCurveTo(0,down ? 1 : 9.8,4,down ? 5 : 2.6);
    ctx.strokeStyle=ink; ctx.lineWidth=1.6; ctx.stroke();
    if(mood==='excited') {ctx.fillStyle=ink;ctx.fill();}
  }
  if(mood==='sad') oval(ctx,6.6,3,1.45,2.1,'#318ecc');
  ctx.restore();
}
function wrap(ctx, line, width) {
  const rows=[''];
  for(const word of line.split(' ')){
    const next = (rows.at(-1)+' '+word).trim();
    if(rows.at(-1) && ctx.measureText(next).width>width) rows.push(word);
    else rows[rows.length-1]=next;
  }
  return rows.slice(0,3);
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
    const title = (mood ? p.name+'  ·  '+feelings[mood] : driver ? 'Bus  ·  '+p.name : p.name+'  ·  Bus stop');
    const dark = !speech;
    const bg = dark ? '#18544c' : '#fffdf2';
    const headColor = dark ? '#fff5cd' : response?.kind==='crime' ? '#a3311e' : '#2a6754';
    const left = dark ? 10 : 40;
    const max = Math.min(206,w-left-28);
    ctx.font='600 13px system-ui';
    const rows = dark ? [] : wrap(ctx,speech,max);
    const widest = Math.max(0,...rows.map(row=>ctx.measureText(row).width));
    ctx.font='750 12px system-ui';
    const width = Math.ceil(Math.min(max,Math.max(widest,ctx.measureText(title).width))) + left+11;
    const height = dark ? 24 : 29+rows.length*17;
    const x=clamp(Math.round(pt.x-width/2),6,w-width-6);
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
    if (state.followId && (watching || chat) && !dark && w<700 && h<920 && y<292)
      y=Math.round(pt.y+26*scale+16);
    if (y<4 || y+height>h-4) continue;
    // Onlookers along the edges should not speak through a HUD panel.
    if (!watching && !chat && (
      (x+width>w-211 && y+height>h-(w>=950?234:145)) ||
      (x<360 && y<Math.min(h*.33,state.followId?254:115)) ||
      (x<360 && y+height>h-(w<=700?235:192))
    )) continue;
    // Never stack labels on a crowd of bystanders.
    if (boxes.some(b=>x < b.x+b.width+6 && x+width+6>b.x && y < b.y+b.height+5 && y+height+5>b.y)) continue;
    boxes.push({p,x,y,width,height});
    if(speech)spoken.add(speech);
    ctx.shadowColor='#231f1ba8'; ctx.shadowBlur=6; ctx.shadowOffsetY=2;
    rounded(ctx,x,y,width,height,dark?10:15,bg);
    ctx.shadowColor='transparent';
    const stem=clamp(pt.x,x+13,x+width-13);
    const end=y<pt.y ? y+height : y;
    ctx.fillStyle=bg;
    ctx.beginPath();ctx.moveTo(stem-6,end);ctx.lineTo(stem+6,end);
    ctx.lineTo(stem,end+(y<pt.y?7:-7));ctx.fill();
    ctx.fillStyle=headColor;
    ctx.fillText(title,x+left,y+(dark?12:15),max);
    if (!dark) {
      face(ctx,x+21,y+height/2,mood);
      ctx.font='600 13px system-ui';
      ctx.fillStyle='#283b34';
      rows.forEach((row,i)=>ctx.fillText(row,x+left,y+32+i*17,max));
    }
    if (boxes.length>=4) break;
  }
  ctx.restore();
  return boxes;
}
