// A director's view of the same town. It never starts the simulation loop or
// opens a save slot. Dragging the playhead samples poses without advancing AI.
import { directShot } from "./diorama/cinematography.js";
import { createScene } from "./diorama/scene.js";
import { sites } from "./diorama/neighbors.js";
import { dunkLine,dunkView } from "./diorama/dunk.js";
import { footballView, footballLine } from "./diorama/football.js";
import { barangayShots } from "./diorama/barangay.js";
import { createPeople } from "./people.js";
import { setScene } from "./scenes.js";
import { buildings } from "./constants.js";
import { toPixels } from "./layout.js";
import { state } from "./state.js";

export const shots=[
  {id:"dunk",title:"Poster sa purok",hour:16,duration:9.8},
  {id:"football",title:"Anka beats three",hour:15,duration:12},
  ...barangayShots,
  {id:"grief",title:"Flowers for Ola",hour:17,duration:7},
];
const smooth=x=>x<0 ? 0 : x>1 ? 1 : x*x*(3-2*x);
const grave=toPixels(buildings.find(b=>b.type==="graveyard"));
// Stretch the take-off and rim contact, then return to normal speed.
export function replayTime(id,t){
  if(id==="football") {
    // Let the viewer follow the challenge, shot and airborne turn.
    // Each ramp returns to normal speed before the next one starts.
    return t-.69*smooth((t-1.45)/1.82)-1.48*smooth((t-4.51)/3.03)
      -.72*smooth((t-8.11)/1.86);
  }
  if(id!=="dunk") return t;
  return t<2.94?t:t<5.64?2.94+(t-2.94)*.44:t-1.512;
}
export function frameFor(shot,seconds) {
  const {id}=shot, t=replayTime(id,seconds);
  let site=sites.showBarangay, view=shot;
  if(id==="dunk") { site=sites.showCourt;view=dunkView(t); }
  if(id==="football") { site=sites.showFootball;view=footballView(t); }
  if(id==="grief") {
    site={x:grave.x,z:grave.y};
    const close=smooth((t-.28)/2.63)-.48*smooth((t-4.52)/2.56);
    view={x:-20+8*close,z:-4-3*close,y:9.7+4.07*close,span:55-32*close,
      yaw:-.39-.33*close,pitch:.38-.15*close};
  }
  view=directShot(shot,view,seconds);
  return {distance:view.distance,x:site.x+view.x,z:site.z+view.z,span:view.span,y:view.y,
    yaw:view.yaw??-.157,pitch:view.pitch??.406,time:t,
    line:id==="dunk"?dunkLine(t):id==="football"?footballLine(t):null};
}

export function openReel(key, makeScene=createScene) {
  let index=shots.findIndex(s=>s.id===key);
  if(index<0)return false;
  const get=id=>document.querySelector("#"+id);
  const box=get("townMap"), tools=get("filmTools"), status=get("filmStatus"),
    track=get("filmTime"), caption=get("filmLine"), list=get("filmShot"),run=get("filmRun");
  document.body.classList.add("cinematic","filming");
  const ready=()=>{
    document.body.removeAttribute("data-loading");
    document.body.setAttribute("aria-busy","false");
  };
  let playing=true, position=0,previous=0,repaint=true,lastSize="",reel=null;
  const trouble=()=>{
    playing=false;reel=null;
    status.textContent="The replay needs WebGL 2. Open this file in Chrome with graphics acceleration on.";
    status.hidden=false;
    get("filmHome").hidden=false;
    ready();
  };
  try {reel=makeScene(box,trouble);}catch(error){ console.warn(error); }
  if(!reel){trouble();return true}
  const residents={...structuredClone(state),people:createPeople(15),day:1,relationships:{},crimeEncounters:[],activitySeconds:0};
  setScene(residents,buildings,"memorial",()=>{});
  const background={...residents,people:[],gatherings:[],motion:{}};
  tools.hidden=false;
  shots.forEach(s=>list.add(new Option(s.title,s.id)));
  function setPlay(on){
    playing=on;previous=0;
    run.textContent=on?"Pause":"Play";
    run.setAttribute("aria-label",on?"Pause replay":"Play replay");
  }
  function cue(n) {
    index=(n+shots.length)%shots.length;
    const shot=shots[index];
    list.value=shot.id;track.max=shot.duration;
    position=0;repaint=true;
    document.title=shot.title+" · Banwa";
    setPlay(true);
  }
  function hide(){tools.hidden=!tools.hidden}
  function paint(now){
    if(!reel)return;
    const width=box.clientWidth||innerWidth,height=box.clientHeight||innerHeight;
    const dt=previous && !document.hidden ? Math.min(.1,(now-previous)/1000) : 0;
    previous=now;
    if(playing) {
      position+=dt*Number(get("filmRate").value);
      if(position>=shots[index].duration) {
        const auto=get("filmAuto").checked;
        if(auto && index===shots.length-1) {
          position=shots[index].duration;
          setPlay(false);
          repaint=true;
        } else cue(index+(auto?1:0));
      }
    }
    const stamp=width+"/"+height;
    if(playing||repaint||lastSize!==stamp){
      const shot=shots[index], view=frameFor(shot,position);
      const animated=shot.id==="grief"?residents:background;
      animated.activitySeconds=view.time;
      animated.hour=shot.hour;
      animated.hourProgress=0;
      const scale=Math.min(width/view.span,height/(view.span*.565));
      const center={x:view.x,y:view.z};
      reel.render({state:animated,buildings,scale,width,height,center,shot:view,
        focused:null,interiors:false,facade:true,
        visible:(x,z,r=0)=>Math.abs(x-view.x)<r+width/scale*.78 && Math.abs(z-view.z)<r+height/scale*1.97});
      track.value=position;
      const text=view.line ? view.line.speaker+"   “"+view.line.text+"”" : "";
      if(caption.textContent!==text){
        caption.textContent=text;
        caption.classList.toggle("above-court",shot.id==="dunk" && view.line?.speaker==="Kiko"
          || shot.id==="football" && view.line?.speaker==="Anka");
      }
      caption.hidden=!text;
      if(!lastSize)ready();
      lastSize=stamp;repaint=false;
    }
    window.requestAnimationFrame(paint);
  }
  function togglePlay(){
    if(!playing && position>=shots[index].duration) cue(index);
    else setPlay(!playing);
  }
  run.onclick=togglePlay;
  list.onchange=()=>cue(shots.findIndex(s=>s.id===list.value));
  get("filmNext").onclick=()=>cue(index+1);
  get("filmPrev").onclick=()=>cue(index-1);
  get("filmReset").onclick=()=>cue(index);
  get("filmHide").onclick=hide;
  box.onclick=hide;
  get("filmAuto").checked=key==="dunk";
  track.oninput=()=>{setPlay(false);position=Number(track.value);repaint=true};
  document.addEventListener("keydown",ev=>{
    if(ev.metaKey||ev.altKey||ev.ctrlKey)return;
    if(ev.target.tagName==="SELECT" && (ev.key.startsWith("Arrow") || ev.key===" "))return;
    if(ev.target===track&&ev.key.startsWith("Arrow"))return;
    switch(ev.key.toLowerCase()){
      case " ":togglePlay();break;
      case "r":cue(index);break;
      case "arrowleft":cue(index-1);break;
      case "arrowright":cue(index+1);break;
      case "h":hide();break;
      case "escape":tools.hidden=false;break;
      default:return;
    }
    ev.preventDefault();
  });
  cue(index);paint(performance.now());
  return true;
}
