// Optional local playback only. Object URLs, samples and the filename stay
// in this tab and never enter a save or an outgoing request.
export function clubPlayer(state) {
  const panel = document.querySelector("#clubPlayer");
  const input = document.querySelector("#clubFile");
  const button = document.querySelector("#clubPlay");
  const clear = document.querySelector("#clubClear");
  let player, address, context, analyser, spectrum, enabled = false, playing = false;
  let atClub = false, level = 0, revision = 0;
  const canPlay = () => enabled && atClub && state.running && !document.hidden && !state.streetFrame;
  function update() {
    const shouldPlay = canPlay();
    button.textContent = !address ? "Play my music" : enabled ? "Mute music" : "Play music";
    clear.hidden = !address;
    if (!player || playing === shouldPlay) return;
    const current = ++revision;
    playing = shouldPlay;
    if (!playing) {
      player.pause();
      return;
    }
    player.play().catch(() => {
      if (revision !== current) return;
      enabled = playing = false;
      button.textContent = "Try again";
      state.notice = {text:"Playback failed. Try another audio file.",until:performance.now()+4000};
    });
  }
  function remove() {
    enabled = false;
    level = 0;
    if (address) URL.revokeObjectURL(address);
    address = null;
    button.title = "Choose an audio file on this device";
    update();
    player?.removeAttribute("src");
  }
  button.addEventListener("click", () => {
    if (!address) return input.click();
    enabled = !enabled;
    if (enabled) context?.resume().catch(()=>{});
    update();
  });
  clear.addEventListener("click",remove);
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    input.value = "";
    if (!player) {
      player = new Audio();
      player.loop = true;
      player.volume = .45;
      // The floor can still run on the town clock without an analyser.
      if (globalThis.AudioContext) {
        try {
          context = new AudioContext();
          analyser = context.createAnalyser();
          analyser.fftSize = 512;
          spectrum = new Uint8Array(analyser.frequencyBinCount);
          context.createMediaElementSource(player).connect(analyser).connect(context.destination);
        } catch { analyser = null; }
      }
    }
    context?.resume().catch(()=>{});
    address = URL.createObjectURL(file);
    player.src = address;
    button.title = file.name;
    enabled = true;
    update();
  });
  document.addEventListener?.("visibilitychange", update);
  globalThis.window?.addEventListener?.("pagehide",event=>{ if(!event.persisted) remove(); });
  return function sample(nearby) {
    if (atClub !== nearby || playing !== canPlay()) {
      atClub = nearby;
      panel.hidden = !nearby;
      update();
    }
    if (!enabled || !atClub || !analyser) return null;
    if (!playing) return level;
    analyser.getByteFrequencyData(spectrum);
    const bass = (spectrum[1]+spectrum[2]+spectrum[3]) / (3*255);
    level += (bass-level) * (bass > level ? .55 : .13);
    return level;
  };
}
