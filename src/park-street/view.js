import { drawResidentPortrait } from "../diorama/portrait.js";
import { LINE_SECONDS } from "../dialogue.js";

export function streetScene(state, {pair,lines}, actions) {
  const el = id => document.querySelector("#"+id);
  const dialog = el("streetScene");
  if (typeof dialog.showModal !== "function") return;
  const next = el("streetNext"), ending = el("streetEnd"), replay = el("replayStreet");
  const restore = el("streetRestore");
  // Replays use the original cast and poses in the town renderer. Never
  // advance the saved town or mutate live residents to stage a conversation.
  const shot = {
    ...state, people:structuredClone(state.people), motion:structuredClone(state.motion),
    running:false, followId:null, buildMode:null, activeChat:null,
  };
  const chat = {personId:pair[0].id, otherId:pair[1].id, mood:"happy", lines, startedAt:0};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ticket = el("streetTicket"), dialogue = el("streetDialogue");
  const previous = el("streetPrev"), autoButton = el("streetAuto"), progress = el("streetProgress");
  const marks = lines.map(() => document.createElement("i"));
  progress.replaceChildren(...marks);
  el("streetPair").textContent = pair.map(person => person.name).join(" & ");

  // The dialogue clock runs only in the open scene. It never advances an
  // underlying town on replay or skips unread lines when a tab regains focus.
  let line, lastDraw, time, auto = false, readingTime = 0, size;
  function setAuto(on) {
    auto = on;
    readingTime = 0;
    autoButton.setAttribute("aria-pressed", String(on));
    el("streetAutoText").textContent = on ? "Pause" : "Auto";
  }
  function frame(now, force = false) {
    const viewport = [globalThis.innerWidth,globalThis.innerHeight].join("/");
    const resize = viewport !== size;
    size = viewport;
    if (!force && !resize && (document.hidden || (reduce.matches && !auto) || now-lastDraw < 1000/24)) return;
    const delta = lastDraw ? Math.min(.1, Math.max(0,(now-lastDraw)/1000)) : 0;
    lastDraw = now;
    if (auto && restore.hidden && !force) {
      readingTime += delta;
      if (readingTime >= LINE_SECONDS) {
        step(line+1);
        return;
      }
    }
    if (reduce.matches && !force && !resize) return;
    if (!reduce.matches) time += delta;
    shot.activitySeconds = time;
    shot.activeChat = line < lines.length ? chat : null;
    chat.startedAt = time - line * LINE_SECONDS - .1;
    actions.draw(shot, now);
  }
  function primaryControl() {
    return line === lines.length ? el("walkLeft") : next;
  }
  function step(index) {
    if (index < 0) return leave();
    if (index > lines.length) return;
    const entering = dialogue.hidden;
    line = index;
    readingTime = 0;
    const text = lines[line], done = line === lines.length;

    dialogue.hidden = !text;
    ending.hidden = !done;
    if (text) {
      el("streetSpeaker").textContent = text.speaker;
      el("streetLine").textContent = text.text;
      drawResidentPortrait(el("streetPortrait"),pair.find(person => person.name === text.speaker));
      progress.setAttribute("aria-label", "Line " + (line+1) + " of " + lines.length);
      marks.forEach((mark,i)=>{
        mark.classList.toggle("read", i <= line);
        mark.classList.toggle("current", i === line);
      });
    } else setAuto(false);
    if (dialog.open && (entering || !text)) primaryControl().focus({preventScroll:true});
    frame(performance.now(),true);
  }
  function clear(on) {
    dialog.classList.toggle("clear",on);
    restore.hidden = !on;
    (on ? restore : primaryControl()).focus({preventScroll:true});
  }
  function open(isReplay) {
    if (dialog.open) return;
    time = lastDraw = 0;
    el("streetTown").textContent = isReplay ? "Replay" : "Banwa";
    document.querySelector(".map-options").open = false;
    state.streetFrame = frame;
    step(0);
    dialog.showModal();
    clear(false);
  }
  function leave(target) {
    if (!dialog.open) return;
    setAuto(false);
    delete state.streetFrame;
    dialog.close();
    if (target === "cafe") actions.cafe();
    else if (target) actions.follow(target.id);
    else el("worldCanvas").focus();
  }
  for (const [i,actor] of pair.entries()) {
    const id = i ? "walkRight" : "walkLeft";
    el(id+"Name").textContent = "Follow "+actor.name;
    drawResidentPortrait(el(id+"Face"),actor);
    el(id).addEventListener("click",()=>leave(actor));
  }
  ticket.hidden = false;
  ticket.addEventListener("click",()=>ticket.dataset?.mode==="visit" ? actions.visit() : open(false));
  next.addEventListener("click",()=>step(line+1));
  function back() {
    setAuto(false);
    if (line >= 0) step(line-1);
  }
  previous.addEventListener("click",back);
  autoButton.addEventListener("click",()=>setAuto(!auto));
  el("streetAgain").addEventListener("click",()=>step(0));
  el("streetExit").addEventListener("click",()=>leave());
  el("cafeDoor").addEventListener("click",()=>leave("cafe"));
  el("streetCinema").addEventListener("click",()=>clear(true));
  restore.addEventListener("click",()=>clear(false));
  dialog.addEventListener("keydown",e=>{
    e.stopPropagation();
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code==="KeyC") {
      clear(restore.hidden);
      return;
    }
    if (!restore.hidden) return;
    if (e.key==="ArrowRight" || e.key==="ArrowLeft") {
      e.preventDefault();
      if (e.key==="ArrowRight") step(line+1);
      else back();
    }
  });
  dialog.addEventListener("cancel",e=>{
    e.preventDefault();
    if (!restore.hidden) clear(false);
    else leave();
  });
  replay.hidden = false;
  replay.addEventListener("click",()=>open(true));
}
