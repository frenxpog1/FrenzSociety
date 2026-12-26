// Meal purchases stay as individual records in the Town log. Summaries are
// derived from the retained log, so loading an older save needs no migration.
export function purchases(log) {
  const days = new Map();
  for (const entry of log) {
    const meal = /^(.+) bought food for \$?(\d+)\.$/.exec(entry.message);
    const time = /^Day (\d+), (\d+):/.exec(entry.stamp);
    if (!meal || !time) continue;
    const day = Number(time[1]);
    const group = days.get(day) ?? {
      id:"purchases-" + day, day, hour:Number(time[2]), kind:"life", read:true, count:0, total:0, names:new Set()
    };
    group.names.add(meal[1]);
    group.total += Number(meal[2]);
    group.count++;
    days.set(day,group);
  }
  return Array.from(days.values(), g=>({
    ...g,
    title:g.count === 1 ? "One meal purchased" : g.count + " meals purchased",
    detail:[...g.names].join(", ") + " · $" + g.total + " spent on food."
  }));
}

export function highlights(state) {
  return [...state.moments.filter(m=>m.outcome!=="threat"), ...purchases(state.eventLog)]
    .sort((a,b)=> b.day-a.day || b.hour-a.hour);
}

export function urgentNeed(person) {
  if (!person.alive) return "Deceased";
  if (person.sick) return "Needs medical care";
  const needs = [
    ["Hunger",person.hunger,person.hunger],
    ["Energy",100-person.energy,person.energy],
    ["Happiness",100-person.happiness,person.happiness],
  ];
  const [name,,value] = needs.sort((a,b)=>b[1]-a[1])[0];
  return name + " " + Math.round(value) + "%";
}

// Keep the town's old log entries alongside stories that have no log row,
// including the initial report of an encounter. Never infer a motive.
export function timeline(state) {
  const rows = state.eventLog.map(row=>{
    const [,d,h] = /^Day (\d+), (\d+):/.exec(row.stamp) || [];
    return {...row,day:Number(d)||0,hour:Number(h)||0};
  });
  for (const m of state.moments) {
    if (m.kind==="chat" || rows.some(row=>row.day===m.day && row.hour===m.hour &&
        (row.message===m.title+": "+m.detail || row.message===m.title+". "+m.detail))) continue;
    rows.push({day:m.day,hour:m.hour,stamp:"Day "+m.day+", "+String(m.hour).padStart(2,"0")+":00",message:m.title+" · "+m.detail});
  }
  return rows.sort((a,b)=>b.day-a.day || b.hour-a.hour);
}
