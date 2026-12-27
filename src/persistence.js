import { atPier, biteAt, packAt } from "./fishing.js";
import { restoreTransit } from './transit.js';
import { decodeCrimeEncounters } from './crime.js';
import { newTransport, placeOccupants } from './police-transport.js';
import { homeStyles } from "./home-design.js";
// Versioned saves contain gameplay data only. Timers, DOM and wall-clock deadlines are never restored.
import { moonrise } from "./constants.js";
import { booth, checkSeconds, lineSpots, loungeSpots, phrase, styles } from "./nightlife.js";
import { findBuildablePosition, placementIssue, toPixels } from "./layout.js";
import { personTargets, roomSize } from "./spaces.js";
// Willow Creek cannot decode the club or a police escort. Keep both of its
// slots read-only so reverting to that build restores the pre-upgrade town.
export const LEGACY_SAVE_KEY = "frenz-society.save.v1";
export const LEGACY_BACKUP_KEY = "frenz-society.backup.v1";
export const SAVE_KEY = "frenz-society.save.v2";
export const BACKUP_KEY = "frenz-society.backup.v2";
const MAX_BYTES = 2_000_000;
const types = new Set([
  "home",
  "office",
  "restaurant",
  "square",
  "school",
  "church",
  "police",
  "jail",
  "hospital",
  "casino",
  "club",
  "graveyard",
]);
const stages = new Set([
  "walking",
  "queued",
  "cooking",
  "ready",
  "served",
  "eating",
]);
function fail(message) {
  throw new Error(message);
}
const isObject = (x) =>
  x !== null && typeof x === "object" && !Array.isArray(x);
const string = (x, max = 120) =>
  typeof x === "string"
    ? x.replace(/[<>&\u0000-\u001f]/g, "").slice(0, max)
    : "";
function id(x) {
  if (
    typeof x !== "string" ||
    ["__proto__", "prototype", "constructor"].includes(x) ||
    !/^[-a-zA-Z0-9_]{1,120}$/.test(x)
  )
    fail("The save contains an invalid identifier.");
  return x;
}
function number(x, min, max, label) {
  if (typeof x !== "number" || !Number.isFinite(x) || x < min || x > max)
    fail(`The save contains an invalid ${label}.`);
  return x;
}
function array(x, max, label) {
  if (!Array.isArray(x) || x.length > max)
    fail(`The save contains an invalid ${label}.`);
  return x;
}
function unique(items, label) {
  if (new Set(items.map((x) => x.id)).size !== items.length)
    fail(`The save has duplicate ${label}.`);
}
const optionalId = (x) => (x == null ? null : id(x));
function incidentRef(item) {
  if (item.incidentId == null) return {};
  if (typeof item.incidentId !== 'string' || !/^[-a-zA-Z0-9_]{1,200}$/.test(item.incidentId))
    fail('Invalid incident reference.');
  return { incidentId: item.incidentId };
}
function decodeGatherings(raw, people, buildings, encounters) {
  const residents = new Map(people.map(p => [p.id,p]));
  const venues = new Set();
  const reserved = new Set(encounters.flatMap(c => [c.robberId,c.victimId,c.officerId,c.witnessId]));
  return array(raw ?? [], 2, "gatherings").map(g => {
    if (!isObject(g) || !["wedding","memorial"].includes(g.kind) ||
        !["travelling","ceremony"].includes(g.phase)) fail("Invalid gathering.");
    const wedding = g.kind === "wedding", limit = wedding ? 18 : 14;
    const placeId = id(g.placeId);
    if (venues.has(placeId) || !buildings.some(b => b.id === placeId &&
      b.type === (wedding ? "church" : "graveyard"))) fail("Invalid gathering venue.");
    venues.add(placeId);
    const subjectIds = array(g.subjectIds, wedding ? 2 : 600, "gathering subjects").map(id);
    const guestIds = array(g.guestIds, limit, "guests").map(id);
    const pendingIds = array(g.pendingIds ?? [], limit, "pending invitations").map(id);
    const all = [...subjectIds,...guestIds,...pendingIds];
    if (subjectIds.length < (wedding ? 2 : 1) || guestIds.length + pendingIds.length > limit ||
        new Set(all).size !== all.length || !all.every(key => residents.has(key)) ||
        (g.phase === "ceremony" && pendingIds.length)) fail("Invalid gathering list.");
    if (!wedding && subjectIds.some(key => residents.get(key).alive)) fail("Invalid memorial.");
    for (const key of wedding ? [...subjectIds,...guestIds] : guestIds) {
      const p = residents.get(key);
      const role = !wedding ? "Mourning" : subjectIds.includes(key) ? "Getting Married" : "Attending Wedding";
      if (!p.alive || p.locationId !== placeId || p.status !== role || reserved.has(key) ||
          p.mealOrder || p.jailHoursRemaining || p.casinoVisit || p.fishing ||
          (role === "Getting Married" && p.isChild)) fail("Invalid gathering participant.");
      reserved.add(key);
    }
    return {kind:g.kind,placeId,subjectIds,guestIds,pendingIds,phase:g.phase,
      elapsed:number(g.elapsed,0,112,"gathering time")};
  });
}
function job(x, places) {
  if (x == null) return null;
  if (!isObject(x)) fail("Invalid job.");
  const b = id(x.building);
  if (!places.has(b)) fail("A job refers to a missing building.");
  return {
    name: string(x.name, 80),
    title: string(x.title || x.name, 80),
    building: b,
    starts: number(x.starts, 0, 23, "shift"),
    ends: number(x.ends, 0, 23, "shift"),
    wage: number(x.wage, 0, 10000, "wage"),
    nextPromotion: x.nextPromotion ? string(x.nextPromotion, 80) : null,
    daysToPromote:
      x.daysToPromote == null
        ? null
        : number(x.daysToPromote, 0, 10000, "promotion"),
  };
}
export function createSnapshot(state, buildings, jobs, now = new Date()) {
  const fields = [
    "day",
    "hour",
    "people",
    "relationships",
    "motion",
    "crimeEncounters",
    "pendingCrimeDeaths",
    "gatherings",
    "eventLog",
    "conversations",
    "recentEvents",
    "moments",
    "pauseForStories",
    "hourProgress",
    "socialProgress",
    "nextStreetEvent",
    "activeChat",
    "reactions",
    "townTreasury",
    "casinoBankroll",
    "deaths",
    "deathAge",
    "populationSize",
    "speed",
    "resumeDelay",
    "pauseForEvents",
    "serialKillerEverSpawned",
    "selectedId",
    "activitySeconds",
  ];
  const data = {};
  for (const key of fields)
    if (state[key] !== undefined) data[key] = state[key];
  return {
    format: "frenz-society",
    version: 2,
    savedAt: now.toISOString(),
    town: structuredClone({ ...data, buildings, jobs }),
  };
}
export function decodeSnapshot(raw) {
  if (typeof raw !== "string" || raw.length > MAX_BYTES)
    fail("Choose a town save smaller than 2 MB.");
  let file;
  try {
    file = JSON.parse(raw);
  } catch {
    fail("This file is not a valid town save.");
  }
  if (
    file?.format !== "frenz-society" ||
    // Earlier local exports already included Moonrise under version 1.
    (file.version !== 1 && file.version !== 2) ||
    !isObject(file.town)
  )
    fail("This town save version is not supported.");
  if (!Number.isFinite(Date.parse(file.savedAt)))
    fail("The save date is invalid.");
  const t = file.town;
  const buildings = array(t.buildings, 100, "building list").map((b) => {
    if (!isObject(b) || !types.has(b.type))
      fail("The save contains an unknown building.");
    const record = {
      id: id(b.id),
      name: string(b.name, 70),
      type: b.type,
      x: number(b.x, 0, 100, "building position"),
      y: number(b.y, 0, 100, "building position"),
    };
    if (b.type === "home")
      Object.assign(record, {
        beds: number(b.beds, 1, 10000, "bed count"),
        capacity: number(b.capacity, 1, 10000, "housing capacity"),
      });
    if (b.interiorStyle !== undefined) {
      if (b.type !== 'home' || !Object.hasOwn(homeStyles,b.interiorStyle)) fail('Invalid home interior style.');
      record.interiorStyle = b.interiorStyle;
    }
    if (b.jobs !== undefined)
      record.jobs = number(b.jobs, 0, 10000, "workplace capacity");
    return record;
  });
  unique(buildings, "buildings");
  // Existing towns may already have a home on the riverside parcel.
  // Never displace a player lot, or exceed the save format’s building limit.
  if (buildings.some(b => b.type === "club" && b.id !== moonrise.id))
    fail("Invalid dance club identifier.");
  if (buildings.length < 100 && !buildings.some(b => b.id === moonrise.id)) {
    const site = placementIssue(moonrise, buildings) ? findBuildablePosition("club", buildings) : moonrise;
    if (site) buildings.push({ ...moonrise, ...site });
  }
  const places = new Set(buildings.map((b) => b.id));
  for (const b of buildings)
    if (placementIssue(b, buildings))
      fail("The save places buildings on occupied or reserved land.");
  for (const required of ["town-square", "restaurant", "police-1", "jail-1"])
    if (!places.has(required)) fail("A required town location is missing.");
  const jobs = array(t.jobs, 200, "job list").map((x) => {
    if (x == null) fail("Invalid job template.");
    return job(x, places);
  });
  const numeric = {
    ageDays: [0, 1e7],
    hunger: [0, 100],
    energy: [0, 100],
    happiness: [0, 100],
    money: [0, 1e12],
    mealsMissed: [0, 1e8],
    talkedToday: [0, 1e8],
    depressedHours: [0, 1e8],
    sickHours: [0, 1e8],
    daysWorked: [0, 1e8],
    jailHoursRemaining: [0, 1e8],
    robberyConfidence: [0, 1e6],
    gamblingAddiction: [0, 1e8],
    lastKillDay: [0, 1e8],
    lastOpportunity: [0, 3e9],
    deathDay: [0, 1e8],
  };
  const flags = [
    "alive",
    "sick",
    "isChild",
    "isCareerCriminal",
    "isSerialKiller",
  ];
  const reserved = new Set();
  const people = array(t.people, 600, "resident list").map((p) => {
    if (!isObject(p)) fail("Invalid resident.");
    const result = { id: id(p.id) };
    for (const key of ["name", "status", "gender", "trait", "skill"])
      result[key] = string(p[key], key === "status" ? 120 : 60);
    if (!result.name) fail("A resident is missing a name.");
    if (result.status === 'Looking for an opportunity') result.status = 'Between activities';
    for (const [key, [min, max]] of Object.entries(numeric))
      if (p[key] !== undefined) result[key] = number(p[key], min, max, key);
    for (const required of [
      "ageDays",
      "hunger",
      "energy",
      "happiness",
      "money",
    ])
      if (result[required] === undefined)
        fail("A resident is missing a need or balance.");
    for (const key of flags) {
      if (p[key] !== undefined && typeof p[key] !== "boolean")
        fail("Invalid resident flag.");
      result[key] = p[key] ?? false;
    }
    result.homeId = optionalId(p.homeId);
    result.locationId = optionalId(p.locationId) || "town-square";
    if (result.alive && result.locationId === moonrise.id && buildings.some(b => b.type === "club")) {
      if (!Number.isInteger(p.danceSpot) || p.danceSpot < 0 || p.danceSpot > booth + loungeSpots.length || reserved.has(p.danceSpot))
        fail("Invalid or duplicate dance floor position.");
      reserved.add(p.danceSpot);
      result.danceSpot = p.danceSpot;
      if (p.doorSeconds != null) {
        result.doorSeconds = number(p.doorSeconds, 0, checkSeconds, "door check");
        if (p.lineIndex != null) {
          if (!Number.isInteger(p.lineIndex) || p.lineIndex < 0 || p.lineIndex >= lineSpots.length)
            fail("Invalid Moonrise queue position.");
          result.lineIndex = p.lineIndex;
        }
        if (p.lineIndex !== 0 && p.doorSeconds !== 0) fail("Only the first guest can check in.");
      }
      if (p.danceSpot < booth && Number.isInteger(p.danceMove) && p.danceMove >= 0 && p.danceMove < styles.length)
        result.danceMove = p.danceMove;
      result.partySeconds = number(p.partySeconds ?? 0, 0, phrase, "dance time");
    }
    if (
      (result.homeId && !places.has(result.homeId)) ||
      !places.has(result.locationId)
    )
      fail("A resident refers to a missing location.");
    for (const key of ["parentAId", "parentBId", "partnerId"])
      result[key] = optionalId(p[key]);
    for (const key of [
      "mealsMissed",
      "talkedToday",
      "depressedHours",
      "sickHours",
      "daysWorked",
      "jailHoursRemaining",
    ])
      result[key] ??= 0;
    result.job = job(p.job, places);
    if (p.casinoVisit !== undefined && p.alive) {
      if (!['allIn','desperate','regular'].includes(p.casinoVisit) ||
          buildings.find(b=>b.id===result.locationId)?.type !== 'casino' || p.mealOrder)
        fail("Invalid casino visit.");
      result.casinoVisit = p.casinoVisit;
    }
    if (p.fishing && p.alive) {
      const f = p.fishing;
      if (!isObject(f) || p.mealOrder || p.casinoVisit || p.jailHoursRemaining || p.isChild ||
          result.locationId!=="town-square" || !atPier({...result,fishing:f}) ||
          (f.result != null && !["catch","miss"].includes(f.result)) ||
          (f.elapsed >= biteAt) !== !!f.result || !Number.isInteger(f.started) || f.started>t.day*24+t.hour)
        fail("Invalid fishing trip.");
      result.fishing = {elapsed:number(f.elapsed,0,packAt,"fishing progress"),started:number(f.started,0,3e9,"fishing time")};
      if (f.result) result.fishing.result=f.result;
    }
    if (p.mealOrder && p.alive) {
      const o = p.mealOrder;
      if (result.locationId !== "restaurant")
        fail("A meal order refers to the wrong building.");
      if (!isObject(o) || !stages.has(o.stage) || typeof o.paid !== "boolean")
        fail("Invalid meal order.");
      if (o.paid !== ["cooking", "ready", "served", "eating"].includes(o.stage))
        fail("The meal payment state is inconsistent.");
      const seat = o.seat == null ? null : number(o.seat, 0, 5, "dining seat");
      if (seat !== null && !Number.isInteger(seat))
        fail("Invalid dining seat.");
      if (["served", "eating"].includes(o.stage) && seat === null)
        fail("A served meal needs a seat.");
      result.mealOrder = {
        stage: o.stage,
        paid: o.paid,
        elapsed: number(o.elapsed, 0, 10000, "meal progress"),
        seat,
      };
    }
    return result;
  });
  unique(people, "residents");
  const waiting = people.filter(p => p.doorSeconds != null);
  const line = waiting.filter(p => p.lineIndex != null);
  if (waiting.length > lineSpots.length || new Set(line.map(p => p.lineIndex)).size !== line.length)
    fail("Invalid or duplicate Moonrise queue position.");
  const assigned = people
    .filter((p) => p.mealOrder?.seat != null)
    .map((p) => p.mealOrder.seat);
  if (new Set(assigned).size !== assigned.length)
    fail("Two meal orders reserve the same seat.");
  const residents = new Set(people.map((p) => p.id));
  const relationships = {};
  if (
    !isObject(t.relationships) ||
    Object.keys(t.relationships).length > 100000
  )
    fail("Invalid relationship list.");
  for (const [key, r] of Object.entries(t.relationships)) {
    const pair = key.split("|");
    if (pair.length !== 2 || !pair.every((x) => residents.has(x))) continue;
    if (!isObject(r)) fail("Invalid relationship.");
    const value = {};
    for (const k of ["friendship", "romance", "conflict"])
      value[k] = number(r[k], 0, 100, "relationship score");
    for (const k of ["crush", "close", "enemy", "couple"]) value[k] = !!r[k];
    relationships[key] = value;
  }
  if (people.filter(atPier).length>1) fail("Duplicate fishing spot.");
  const motion = {};
  if (isObject(t.motion))
    for (const p of people) {
      const m = t.motion[p.id];
      if (!isObject(m)) continue;
      const value = {};
      for (const k of ["x", "y", "targetX", "targetY", "finalX", "finalY"])
        if (m[k] !== undefined)
          value[k] = number(m[k], 0, 100, "resident position");
      if (value.x === undefined || value.y === undefined) continue;
      if (m.locationId && places.has(m.locationId))
        value.locationId = m.locationId;
      value.route = array(m.route || [], 10000, "walking route").map((v) => ({
        x: number(v.x, 0, 100, "path position"),
        y: number(v.y, 0, 100, "path position"),
      }));
      restoreTransit(m,value,people);
      value.pose = string(m.pose, 30);
      value.stationFacing = string(m.stationFacing, 10);
      value.facing = string(m.facing, 10);
      value.wanderAt = 0;
      motion[p.id] = value;
    }
  const log = array(t.eventLog || [], 40, "event log").map((e) => ({
    ...incidentRef(e),
    stamp: string(e.stamp, 60),
    message: string(e.message, 1500),
  }));
  const conversations = array(t.conversations || [], 30, "conversations").map(
    (c) => ({
      stamp: string(c.stamp, 60),
      people: string(c.people, 150),
      lines: array(c.lines, 10, "conversation lines").map((l) => ({
        speaker: string(l.speaker, 60),
        text: string(l.text, 1000),
      })),
    }),
  );
  const recentEvents = array(t.recentEvents || [], 12, "recent events").map(
    (e) => ({
      title: string(e.title, 100),
      message: string(e.message, 1500),
      stamp: string(e.stamp, 60),
    }),
  );
  const moods = ['scared','excited','sad','angry','happy','relieved','nervous'];
  const kinds = ['crime','casino','chat','life','ride'];
  const moments = array(t.moments ?? [], 60, 'story list').map(e => {
    if (!isObject(e) || !kinds.includes(e.kind)) fail("Invalid journal story.");
    const story = {
      ...incidentRef(e),
      id: id(e.id), kind:e.kind, title:string(e.title,150), detail:string(e.detail,1500),
      day:number(e.day,1,1e8,'story day'), hour:number(e.hour,0,23,'story hour'),
      read:e.read === true, urgent:e.urgent === true,
    };
    // Historical participants can have left town since this was written.
    for (const key of ['personId','otherId','officerId','placeId'])
      if (e[key] != null) story[key] = id(e[key]);
    if (moods.includes(e.mood)) story.mood = e.mood;
    if (e.vehicle && ['bus','passenger','bike','car'].includes(e.vehicle)) story.vehicle = e.vehicle;
    if (e.outcome) story.outcome = string(e.outcome,40);
    if (e.line) story.line = string(e.line,240);
    if (e.amount != null) story.amount = number(e.amount,-1e12,1e12,'story amount');
    if (e.x != null && e.y != null) {
      story.x = number(e.x,0,100,'scene position');
      story.y = number(e.y,0,100,'scene position');
    }
    if (e.lines) story.lines = array(e.lines,10,'story dialogue').map(l => ({
      speaker:string(l.speaker,60), text:string(l.text,500)
    }));
    return story;
  });
  unique(moments, 'journal stories');
  const activitySeconds = number(t.activitySeconds ?? 0, 0, 1e12, "activity time");
  const reactions = {};
  for (const p of people) {
    const r = t.reactions?.[p.id];
    if (!r || !moods.includes(r.mood) || !kinds.includes(r.kind) || !p.alive) continue;
    if (Number.isFinite(r.expiresAt) && r.expiresAt > activitySeconds && r.expiresAt <= activitySeconds + 30)
      reactions[p.id] = {expiresAt:r.expiresAt, kind:r.kind,mood:r.mood,line:string(r.line,240)};
  }
  let activeChat = null;
  const chat = moments.find(e=>e.id===t.activeChat?.id && (e.kind==='chat' || e.vehicle==='passenger'));
  if (chat?.lines?.length && residents.has(chat.personId) && residents.has(chat.otherId))
    activeChat = {...chat,startedAt:number(t.activeChat.startedAt,0,activitySeconds,'chat time')};
  const day = number(t.day, 1, 1e8, "day"),
    hour = number(t.hour, 0, 23, "hour");
  if (!Number.isInteger(day) || !Number.isInteger(hour))
    fail("Invalid town clock.");
  const crimeEncounters = decodeCrimeEncounters(t.crimeEncounters, people, places, buildings);
  // Older towns released the officer before the trip. If the save caught a
  // lone prisoner still outside, finish that transfer like an explicit time
  // skip. Never take an officer away from a different assignment on reload.
  const jail=buildings.find(b=>b.id==='jail-1');
  const center=toPixels(jail), [width,depth]=roomSize(jail);
  let targets;
  for (const p of people) {
    if (!p.alive || !p.jailHoursRemaining || p.locationId!==jail.id || !motion[p.id] ||
        crimeEncounters.some(c=>c.robberId===p.id)) continue;
    const point=toPixels(motion[p.id]);
    if (Math.abs(point.x-center.x)<width/2 && Math.abs(point.y-center.y)<depth/2) continue;
    targets ??= personTargets({people},buildings);
    const spot=targets[p.id];
    motion[p.id]={...spot,locationId:jail.id,finalX:spot.x,finalY:spot.y,stationFacing:spot.facing,route:[]};
    p.status='In Jail ('+p.jailHoursRemaining+'h left)';
  }
  for (const c of crimeEncounters) {
    if (c.phase === 'escort') {
      for (const key of [c.robberId,c.officerId]) {
        const m=motion[key];
        if (!m || m.vehicle || m.waitingBus || m.mode === 'driver' ||
            m.route.some(p=>p.vehicle || p.board!=null))
          fail('Invalid police escort in save.');
        // Preserve the last few steps around the rear door even after the
        // passenger has reached the curb and has no waypoints left.
        if (c.transport && t.motion[key].mode === 'escort') m.mode='escort';
      }
      // A walking escort saved by an older build can board at the nearest curb.
      c.transport ??= newTransport(motion[c.robberId]);
      if (['boarding','driving','unloading'].includes(c.transport.stage)) {
        for (const id of [c.robberId,c.officerId]) {
          motion[id].mode='escort';
          motion[id].route=[];
        }
        placeOccupants({motion,activitySeconds},c);
      }
    }
    // Older v1 saves lack case timestamps. Match only a recent threat at the
    // same coordinates for the same participants, never a casino loss or a
    // previous day's log entry. At 30×, the 25-second scene cap spans <5 hours.
    const now = day * 24 + hour;
    if (c.startedDay == null) {
      const report = c.phase !== 'approach' && moments.find(m =>
        m.kind === 'crime' && m.outcome === 'threat' && !m.incidentId &&
        m.personId === c.victimId && m.otherId === c.robberId &&
        m.x === c.x && m.y === c.y &&
        now - (m.day * 24 + m.hour) >= 0 && now - (m.day * 24 + m.hour) <= 5);
      if (report) report.incidentId = c.id;
      c.startedDay = report?.day ?? day;
      c.startedHour = report?.hour ?? hour;
    }
    if (c.startedDay * 24 + c.startedHour > now) fail('Invalid incident start time.');
  }
  const speed = number(t.speed, 0.5, 30, "speed");
  if (![0.5, 1, 3, 10, 30].includes(speed))
    fail("Unsupported simulation speed.");
  const settings = {
    deathAge: number(t.deathAge, 45, 120, "lifespan"),
    populationSize: number(t.populationSize, 10, 30, "starting population"),
    speed,
    resumeDelay:
      t.resumeDelay === "never"
        ? "never"
        : number(t.resumeDelay, 0, 10, "resume delay"),
    pauseForEvents: !!t.pauseForEvents,
  };
  return {
    savedAt: file.savedAt,
    buildings,
    jobs,
    state: {
      ...settings,
      day,
      hour,
      people,
      relationships,
      motion,
      crimeEncounters,
      gatherings:decodeGatherings(t.gatherings, people, buildings, crimeEncounters),
      pendingCrimeDeaths: array(t.pendingCrimeDeaths || [], 100, 'pending deaths').map(value => {
        if (!people.some(p => p.id === value && !p.alive)) fail('Invalid pending death.');
        return value;
      }),
      eventLog: log,
      conversations,
      recentEvents,
      moments,
      reactions,
      activeChat,
      pauseForStories:t.pauseForStories === true,
      hourProgress:number(t.hourProgress ?? 0,0,28000,'hour progress'),
      socialProgress:number(t.socialProgress ?? 0,0,4000,'social progress'),
      nextStreetEvent:number(t.nextStreetEvent ?? 0,0,3e9,'street event time'),
      townTreasury: number(t.townTreasury, 0, 1e12, "treasury"),
      casinoBankroll: number(t.casinoBankroll, 0, 1e12, "casino funds"),
      deaths: number(t.deaths || 0, 0, 1e8, "death count"),
      serialKillerEverSpawned: !!t.serialKillerEverSpawned,
      selectedId: residents.has(t.selectedId)
        ? t.selectedId
        : people[0]?.id || null,
      activitySeconds,
    },
  };
}
export function applySnapshot(snapshot, state, buildings, jobs) {
  // decodeSnapshot must complete before any mutation; a bad import cannot erase a town.
  buildings.splice(0, buildings.length, ...snapshot.buildings);
  jobs.splice(0, jobs.length, ...snapshot.jobs);
  Object.assign(state, snapshot.state, {
    running: false,
    followId: null,
    recentTopics: {},
    modalQueue: [],
    lastFrameAt: 0,
    nextConversationAt: snapshot.state.activitySeconds + 3,
    rideHighlights: {},
    notice: null,
  });
}
export function saveLocal(state, buildings, jobs, storage) {
  try {
    if (!storage)
      throw new Error(
        "Browser storage is unavailable. Download a save to keep this town.",
      );
    const snapshot = createSnapshot(state, buildings, jobs);
    const raw = JSON.stringify(snapshot);
    if (raw.length > MAX_BYTES)
      throw new Error("This town is too large for a local save.");
    // A failed round trip must not replace either working slot.
    decodeSnapshot(raw);
    const previous = storage.getItem(SAVE_KEY);
    if (previous != null) {
      let valid = false;
      try {
        decodeSnapshot(previous);
        valid = true;
      } catch {
        // Recovery from a damaged primary must leave the good backup intact.
      }
      if (valid) {
        const before = JSON.parse(previous);
        if (JSON.stringify(before.town) === JSON.stringify(snapshot.town))
          return { ok: true, savedAt: before.savedAt };
        // If quota prevents protecting the last save, leave it in place.
        storage.setItem(BACKUP_KEY, previous);
      }
    }
    storage.setItem(SAVE_KEY, raw);
    return { ok: true, savedAt: snapshot.savedAt };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}
export function readLocal(storage, backup = false) {
  try {
    // Choose the pair together. A lost or damaged v2 primary should recover
    // from v2 backup, never silently revert to a much older v1 town.
    let primary = storage?.getItem(SAVE_KEY);
    let previous = storage?.getItem(BACKUP_KEY);
    const legacy = primary == null && previous == null;
    if (legacy) {
      primary = storage?.getItem(LEGACY_SAVE_KEY);
      previous = storage?.getItem(LEGACY_BACKUP_KEY);
    }
    const raw = backup ? previous : primary;
    if (raw == null) {
      // Startup asks for a backup on a read error, but starts a fresh town
      // when storage is empty. A backup on its own is still recoverable.
      if (!backup && previous != null) fail("Only the backup remains.");
      return { ok: false, empty: true };
    }
    return { ok: true, snapshot: decodeSnapshot(raw), legacy };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}
