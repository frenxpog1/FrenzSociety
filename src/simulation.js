import { CLUB_ID, clubOpen, joinParty } from "./nightlife.js";
import { nearbyVictim } from './crime.js';
import { reactionFor, recordMoment } from './moments.js';
import { settleFinances } from './economy.js';
import { requestMeal } from './activities.js';
// Core simulation logic
import { gameConfig, buildings, entryLevelJobs, jobs } from './constants.js';
import { clamp } from './utils.js';
import { getPerson } from './people.js';
import { getCloseFriend } from './relationships.js';

export function getBuilding(id) {
  return buildings.find((building) => building.id === id);
}

export function isWorkHour(person, hour) {
  if (!person.job) return false;
  if (person.job.starts < person.job.ends) {
    return hour >= person.job.starts && hour < person.job.ends;
  } else {
    // Night shift crosses midnight
    return hour >= person.job.starts || hour < person.job.ends;
  }
}

function attemptRobbery(robber, state, minMoney, limit, tryRobbery) {
  if (!tryRobbery || robber.job?.title?.includes('Police')) return false;
  const targets = state.people
    .filter(victim => victim.money > minMoney && nearbyVictim(state, robber, victim, buildings))
    .sort((a, b) => b.money - a.money)
    .slice(0, limit);
  if (!targets.length) return false;
  const first = Math.floor(Math.random() * targets.length);
  return targets.some((_, index) => tryRobbery(robber, targets[(first + index) % targets.length]));
}

function payWage(person, gross) {
  const tax = Math.floor(gross * 0.15);
  person.money += gross - tax;
  person.treasuryContribution = (person.treasuryContribution || 0) + tax;
}

function visitCasino(next, state, casino, visit, skipTravel, log) {
  next.locationId = casino.id;
  next.status = "Heading to the casino";
  next.casinoVisit = visit;
  if (skipTravel) playAtTable(next, state, log);
  return next;
}

function noWager(person, state, casino, closed) {
  person.status = closed ? "Casino closed" : "No money to bet";
  recordMoment(state, {
    kind: "casino", personId: person.id, placeId: casino.id, amount: 0,
    outcome: closed ? "closed" : "broke", mood: closed ? "sad" : "nervous",
    title: closed ? "Casino closed" : person.name + " is out of money",
    detail: closed ? person.name + " found the casino out of funds. No bet was placed."
      : person.name + " had no money left on arrival. No bet was placed.",
    line: closed ? "They're out of chips. Let's go." : "My pockets are empty.",
  });
}

// Wagers are decided at the table so a delayed trip cannot spend money twice,
// reserve yesterday's bankroll, or report a result from across town.
function playAtTable(p, state, log) {
  const visit = p.casinoVisit;
  delete p.casinoVisit;
  const casino = getBuilding(p.locationId);
  if (!p.alive || p.jailHoursRemaining || casino?.type !== "casino") return;
  const allIn = visit === "allIn", desperate = visit === "desperate";
  const addiction = p.gamblingAddiction || 0;
  const bet = allIn ? p.money : desperate ? Math.floor(p.money * .8) : Math.min(p.money, 40 + addiction * 3);
  if (state.casinoBankroll <= 0 || bet <= 0) {
    noWager(p, state, casino, state.casinoBankroll <= 0);
    return;
  }
  const hit = Math.random() < .45;
  const payout = hit ? Math.min(bet * 2, state.casinoBankroll + bet) : 0;
  const tax = Math.floor(hit ? payout * .2 : bet * .5);
  const net = payout - bet - (hit ? tax : 0);
  p.casinoContribution = hit ? bet : bet - tax;
  p.casinoPayout = payout;
  p.treasuryContribution = tax;
  p.money += net;
  p.energy = clamp(p.energy - (desperate ? 8 : 10), 0, 100);
  const broke = p.money === 0;
  const win = net > 0;
  if (win) {
    p.happiness = clamp(p.happiness + (allIn ? 60 : desperate ? 50 : 40), 0, 100);
    p.gamblingAddiction = addiction + (allIn ? 10 : desperate ? 8 : 5);
    if (allIn || desperate) p.depressedHours = 0;
    p.status = "Won at the casino";
  } else if (net < 0) {
    p.happiness = clamp(p.happiness - (desperate ? 20 : 15), 0, 100);
    p.gamblingAddiction = addiction + (allIn ? 5 : desperate ? 3 : 2);
    p.status = broke ? "Out of money at the casino" : "Lost money at the casino";
  } else p.status = "Broke even at the casino";
  const amount = "$" + Math.abs(net);
  const result = win ? "won " + amount : net < 0 ? "lost " + amount : "broke even";
  const closed = state.casinoBankroll + p.casinoContribution - payout <= 0;
  const title = broke ? p.name + " lost their last " + amount : p.name + " " + result;
  const detail = p.name + " bet $" + bet + (hit ? ", received $" + payout + " and paid $" + tax + " tax" : "") +
    ". Balance $" + p.money + "." + (closed ? " The casino is out of funds." : "");
  const line = broke ? "I lost my last " + amount + "." : win ? "I'm up " + amount + "!" :
    net === 0 ? "I'm right where I started." : hit ? "Down " + amount + " after tax." :
      p.money < gameConfig.mealCost ? "I can't afford dinner." : "I lost " + amount + "!";
  recordMoment(state, {
    kind: "casino", title, detail, personId: p.id, placeId: p.locationId,
    outcome: broke ? "broke" : win ? "win" : net < 0 ? "loss" : "even",
    amount: net, mood: win ? "excited" : broke ? "scared" : net < 0 ? "sad" : "relieved", line,
    urgent: broke,
  });
  const major = allIn || bet >= (desperate ? 100 : 150);
  if (major) p.modalEvent = { title, message: detail, kind: "casino" };
  else if (log && (desperate || broke)) log(title + ". " + detail);
}

export function advanceCasinoVisits(state, arrived, onEvent = () => {}) {
  if (!state.running) return;
  for (const p of state.people) {
    if (!p.casinoVisit) continue;
    if (!p.alive || p.jailHoursRemaining || getBuilding(p.locationId)?.type !== "casino") {
      delete p.casinoVisit;
      continue;
    }
    if (!arrived.has(p.id)) continue;
    playAtTable(p, state);
    settleFinances(p, state);
    if (p.modalEvent) {
      const event = p.modalEvent;
      delete p.modalEvent;
      onEvent(event);
      if (!state.running) break;
    }
  }
}

export function updatePerson(person, state, addLogFn, { tryRobbery, skipTravel = !state.running || !state.motion?.[person.id] } = {}) {
  if (!person.alive) return person;

  let next = { ...person };
  const ageYears = Math.floor(next.ageDays / 365);

  // Check if child becomes adult
  if (next.isChild && ageYears >= gameConfig.childAdultAge) {
    next.isChild = false;
    next.status = "At home";
    // Assign an entry-level job when they turn 18
    const jobTitle = entryLevelJobs[Math.floor(Math.random() * entryLevelJobs.length)];
    const jobTemplate = jobs.find(j => j.name === jobTitle);
    
    if (jobTemplate) {
      next.job = {
        ...jobTemplate,
        title: jobTemplate.name,
      };
      next.money = 50; // Starting money for new adults
      
      // Find a new home if there's one with capacity
      const availableHome = buildings.find(b => b.type === "home" && homeOccupancy(state.people, b.id) < b.capacity);
      if (availableHome) {
        next.homeId = availableHome.id;
        next.locationId = next.homeId ?? "town-square";
        addLogFn(`${next.name} turned ${gameConfig.childAdultAge}, got a job as ${next.job.title}, and moved into ${availableHome.name}!`);
      } else {
        addLogFn(`${next.name} turned ${gameConfig.childAdultAge} and got a job as ${next.job.title}!`);
      }
    }
  }

  // Children don't work or have complex needs
  if (next.isChild) {
    next.hunger = clamp(next.hunger + 2, 0, 100);
    next.energy = clamp(next.energy - 2, 0, 100);
    next.happiness = clamp(next.happiness - 1, 0, 100);
    
    // Children stay at home or play
    if (state.hour >= 22 || state.hour < 8) {
      next.energy = clamp(next.energy + 15, 0, 100);
      next.status = "Sleeping";
      next.locationId = next.homeId ?? "town-square";
    } else if (state.hour >= 9 && state.hour <= 15) {
      const school = buildings.find(b => b.type === "school");
      if (school) {
        next.status = "At School";
        next.locationId = school.id;
        next.happiness = clamp(next.happiness + 2, 0, 100);
      } else {
        next.status = "Playing";
        next.locationId = "town-square";
        next.happiness = clamp(next.happiness + 3, 0, 100);
      }
    } else {
      next.status = "Child at home";
      next.locationId = next.homeId ?? "town-square";
    }
    
    // Parents feed children
    if (next.hunger >= 60) {
      const parentA = getPerson(state.people, next.parentAId);
      const parentB = getPerson(state.people, next.parentBId);
      const parent = parentA?.alive ? parentA : parentB?.alive ? parentB : null;
      
      if (parent && parent.money >= gameConfig.mealCost) {
        next.mealPaidBy = parent.id;
        next.hunger = clamp(next.hunger - 40, 0, 100);
        next.happiness = clamp(next.happiness + 5, 0, 100);
      }
    }
    
    return next;
  }

  if (ageYears >= state.deathAge) {
    delete next.mealOrder;
    delete next.casinoVisit;
    addLogFn(`${next.name} died of old age at ${ageYears}.`);
    return {
      ...next,
      alive: false,
      status: "Died of old age",
      locationId: next.homeId ?? "town-square",
      deathDay: state.day,
    };
  }

  // Handle jail time
  if (next.jailHoursRemaining > 0) {
    next.jailHoursRemaining -= 1;
    next.locationId = "jail-1";
    next.status = `In Jail (${next.jailHoursRemaining}h left)`;
    next.happiness = clamp(next.happiness - 3, 0, 100);
    next.energy = 50;
    next.hunger = 50; // fed in jail
    
    if (next.jailHoursRemaining === 0) {
      next.status = "Released from jail";
      next.locationId = next.homeId ?? "town-square";
      addLogFn(`🚔 ${next.name} was released from jail after serving their time.`);
      recordMoment(state, { kind: "crime", title: next.name + " left jail", detail: next.name + " finished their sentence.",
        outcome: "released", personId: next.id, placeId: "jail-1", mood: "relieved", line: "Fresh air at last." });
    }
    return next;
  }

  if (next.casinoVisit) {
    if (skipTravel) playAtTable(next, state, addLogFn);
    return next;
  }
  if (!skipTravel && getBuilding(next.locationId)?.type === "casino") {
    const reaction = reactionFor(state, next.id);
    if (reaction?.kind === "casino" && reaction.expiresAt - (state.activitySeconds || 0) > 3)
      return next;
  }

  if (next.mealOrder) {
    // Orders continue between hourly updates; diners cannot eat twice or collect wages.
    next.mealOrder = {...next.mealOrder};
    next.locationId = 'restaurant';
    return next;
  }

  const likelySleeping = state.hour >= 22 || state.hour < 6 || next.energy <= 18;
  next.hunger = clamp(next.hunger + (likelySleeping ? 3 : 8), 0, 100);
  next.energy = clamp(next.energy - 5, 0, 100);
  next.happiness = clamp(next.happiness - 2, 0, 100);

  if (next.sick) {
    next.sickHours += 1;
    next.energy = clamp(next.energy - 8, 0, 100);
    next.happiness = clamp(next.happiness - 4, 0, 100);
    
    // Sick people go to hospital if they can afford it
    const hospital = buildings.find(b => b.type === "hospital");
    if (hospital && next.money >= gameConfig.hospitalCost && state.hour >= 8 && state.hour <= 20 && Math.random() < 0.6) {
      next.locationId = hospital.id;
      next.status = "Getting treatment";
      next.money -= gameConfig.hospitalCost;
      next.sick = false;
      next.sickHours = 0;
      next.happiness = clamp(next.happiness + 25, 0, 100);
      next.energy = clamp(next.energy + 15, 0, 100);
      addLogFn(`🏥 ${next.name} went to the hospital and recovered! Cost: $${gameConfig.hospitalCost}`);
      return next;
    }
    
    if (next.sickHours >= 18 && (next.happiness <= 12 || Math.random() < 0.18)) {
      addLogFn(`${next.name} died after being sick and deeply unhappy.`);
      return {
        ...next,
        alive: false,
        status: "Died from sickness",
        locationId: next.homeId ?? "town-square",
        deathDay: state.day,
      };
    }
  }

  // The driver carries lunch. Keep the route staffed while paying for food
  // and collecting the same taxed wage as other workers.
  if (next.job?.title === "Bus Driver" && isWorkHour(next, state.hour) && !next.sick) {
    next.locationId = "town-square";
    next.status = "Driving the town bus";
    payWage(next, next.job.wage);
    if (next.hunger >= 62 && next.money >= gameConfig.mealCost) {
      next.money -= gameConfig.mealCost;
      next.hunger = clamp(next.hunger - 42, 0, 100);
      next.mealsMissed = 0;
      next.energy = clamp(next.energy + 4, 0, 100);
    }
    return next;
  }

  // Residents must be able to earn their next meal even when already hungry.
  if (next.money < gameConfig.mealCost && !next.sick) {
    const onShift = isWorkHour(next, state.hour);
    const canTakeExtraShift = state.hour >= 6 && state.hour <= 21 && next.energy >= 20;
    if (next.job?.wage > 0 && (onShift || canTakeExtraShift)) {
      next.locationId = next.job.building;
      next.status = onShift ? 'Working' : 'Working extra for food';
      payWage(next, onShift ? next.job.wage : Math.round(next.job.wage / 2));
      next.energy = clamp(next.energy - (onShift ? 3 : 8), 0, 100);
      return next;
    }
    if (!next.job && canTakeExtraShift && state.townTreasury >= gameConfig.mealCost) {
      next.locationId = 'town-square';
      next.status = 'Working to maintain the square';
      next.money += gameConfig.mealCost;
      next.treasuryContribution = -gameConfig.mealCost;
      next.energy = clamp(next.energy - 6, 0, 100);
      addLogFn(`${next.name} earned $${gameConfig.mealCost} helping maintain Town Square.`);
      return next;
    }
  }

  if (next.hunger >= 62 && next.money >= gameConfig.mealCost) {
    // The last server signs off at six. A home dinner restores enough
    // energy for a night out instead of stranding new orders in the queue.
    const cafeOpen = state.hour >= 10 && state.hour < 18;
    const dinner = clubOpen(state.hour);
    const restaurantWorker = next.job?.building==='restaurant' && isWorkHour(next,state.hour);
    if(cafeOpen && !restaurantWorker) return requestMeal(next);
    next.money -= gameConfig.mealCost;
    next.mealsMissed = 0;
    next.hunger = clamp(next.hunger - 42, 0, 100);
    next.energy = clamp(next.energy + (dinner ? 14 : 4), 0, 100);
    next.happiness = clamp(next.happiness + 6, 0, 100);
    if (next.sick && next.happiness >= 45 && Math.random() < 0.18) {
      next.sick = false;
      next.sickHours = 0;
      addLogFn(`${next.name} recovered after eating and feeling better.`);
    }
    next.locationId = restaurantWorker ? 'restaurant' : (next.homeId || 'town-square');
    next.status = restaurantWorker ? 'Eating a staff meal' : dinner ? 'Eating dinner' : 'Eating breakfast';
    if (next.hunger <= 25) {
      addLogFn(`${next.name} bought food for ${gameConfig.mealCost}.`);
    }
    return next;
  }

  if (next.happiness <= 15) {
    next.depressedHours += 1;
    
    // Residents at their lowest mood may choose an all-in stake.
    const isCop = next.job && next.job.title && next.job.title.includes("Police");
    if (next.happiness === 0 && next.money >= 20 && state.hour >= 10 && state.hour <= 23 && (!isCop || Math.random() < 0.3)) {
      const casino = buildings.find(b => b.type === "casino");
      if (casino && state.casinoBankroll >= gameConfig.casinoBrokeThreshold) {
        return visitCasino(next, state, casino, "allIn", skipTravel, addLogFn);
      }
    }
    
    // Residents in a low mood may take a more expensive outing.
    if (!next.isChild && next.money <= 50 && next.depressedHours >= 3 && state.hour >= 10 && state.hour <= 23) {
      const entertainment = buildings.filter(b => ["cinema", "casino"].includes(b.type));
      if (entertainment.length > 0 && next.money >= 15) {
        const casino = entertainment.find(b => b.type === "casino");
        const isCop = next.job && next.job.title && next.job.title.includes("Police");
        if (casino && state.casinoBankroll >= gameConfig.casinoBrokeThreshold && Math.random() < 0.7 && (!isCop || Math.random() < 0.3)) { // Cops less likely to gamble desperately
          return visitCasino(next, state, casino, "desperate", skipTravel, addLogFn);
        }
        
        // Or try cinema/mall if they have a bit more money
        const cheapFun = entertainment.filter(b => b.type !== "casino");
        if (cheapFun.length > 0 && next.money >= 25) {
          const place = cheapFun[Math.floor(Math.random() * cheapFun.length)];
          next.locationId = place.id;
          next.status = `Desperately seeking joy at ${place.name}`;
          next.money -= 25;
          next.happiness = clamp(next.happiness + 30, 0, 100);
          next.energy = clamp(next.energy - 8, 0, 100);
          next.depressedHours = Math.max(0, next.depressedHours - 2);
          addLogFn(`${next.name} spent their last money at ${place.name} trying to feel better.`);
          return next;
        }
      }
    }
    
    if (next.money <= 15 && next.depressedHours >= 3 &&
        attemptRobbery(next, state, 50, 3, tryRobbery)) return next;

    // LAST RESORT: Suicide only if completely broke, depressed, and can't rob
    if (!next.isChild && next.money <= 0 && next.depressedHours >= 8 && next.happiness <= 10) {
      if (Math.random() < 0.15) { // Reduced from 35% - robbery is now preferred
        addLogFn(`💔 ${next.name} ended their life after losing everything and falling into deep despair.`);
        return {
          ...next,
          alive: false,
          status: "Ended their own life",
          locationId: next.homeId ?? "town-square",
          deathDay: state.day,
        };
      }
    }

    if (!next.sick && next.depressedHours >= 8 && Math.random() < 0.28) {
      next.sick = true;
      next.sickHours = 1;
      addLogFn(`${next.name} became sick after staying depressed.`);
    }
  } else if (next.happiness >= 35) {
    next.depressedHours = Math.max(0, next.depressedHours - 2);
  }

  if (next.hunger >= 62) {
    next.mealsMissed += 1;
    next.happiness = clamp(next.happiness - 10, 0, 100);
    if (next.hunger >= 96 && next.mealsMissed >= 4) {
      addLogFn(`${next.name} died from hunger after missing ${next.mealsMissed} meals.`);
      return {
        ...next,
        alive: false,
        status: "Died from hunger",
        locationId: next.homeId ?? "town-square",
        deathDay: state.day,
      };
    }
    next.locationId = next.homeId ?? "town-square";
    next.status = "Too broke to eat";
    if (next.energy <= 18 && !isWorkHour(next, state.hour)) {
      next.energy = clamp(next.energy + 16, 0, 100);
      next.status = 'Resting before the next shift';
    }
    if (next.mealsMissed === 1 || next.mealsMissed % 3 === 0) {
      addLogFn(`${next.name} is hungry but only has ${Math.floor(next.money)}.`);
    }
    return next;
  }

  // A late set can run past bedtime, but never takes priority over a
  // shift, dinner, an illness or exhaustion. Keep the same place in transit.
  const availableTonight = clubOpen(state.hour) && !next.sick && !isWorkHour(next, state.hour)
    && next.energy > 18 && getBuilding(CLUB_ID)?.type === "club";
  if (availableTonight && next.locationId === CLUB_ID && next.danceSpot != null &&
      (state.hour < 22 || next.trait !== "Early Bird")) return next;

  let shouldSleep = false;
  if (next.job && next.job.starts > next.job.ends) {
    // Night shift (e.g. 18 to 6). Sleep during the day, e.g. 8 to 16
    shouldSleep = (state.hour >= 8 && state.hour < 16) || next.energy <= 18;
  } else {
    // Normal schedule
    const bedtime = availableTonight && next.trait !== "Early Bird" ? 23 : 22;
    shouldSleep = (state.hour >= bedtime || state.hour < 6 || next.energy <= 18);
  }

  if (shouldSleep && !isWorkHour(next, state.hour)) {
    const recovery = next.energy <= 18 ? 12 : 18;
    next.energy = clamp(next.energy + recovery, 0, 100);
    next.hunger = clamp(next.hunger + 1, 0, 100);
    next.happiness = clamp(next.happiness + (next.sick ? 1 : 3), 0, 100);
    next.locationId = next.homeId ?? "town-square";
    next.status = next.sick ? "Sick in bed" : "Sleeping";
    return next;
  }

  // Police patrol during work hours
  const isPolice = next.job && next.job.title && next.job.title.includes("Police");
  if (isPolice && isWorkHour(next, state.hour) && !shouldSleep) {
    // Cops patrol town square and streets
    if (Math.random() < 0.6) {
      next.locationId = "town-square";
      next.status = "On Patrol";
    } else {
      next.locationId = next.job.building;
      next.status = "At Police Station";
    }
    next.happiness = clamp(next.happiness + 2, 0, 100);
    next.energy = clamp(next.energy - 2, 0, 100);
    payWage(next, next.job.wage);
    return next;
  }

  // Crime logic (Robbery) - career criminals rob often, desperate people rob sometimes
  const isCareerCriminal = next.isCareerCriminal || false;
  const shouldRob = isCareerCriminal || (next.money <= 40 && next.happiness < 50);
  
  if (shouldRob && !isPolice && !next.isChild) {
    // Career criminals rob much more often
    const baseChance = isCareerCriminal ? 0.6 : (gameConfig.robberyChance * 8); // 60% for criminals, 40% for desperate (increased)
    const confidenceBonus = (next.robberyConfidence || 0) * 0.02;
    const robberyChance = Math.min(baseChance + confidenceBonus, isCareerCriminal ? 0.9 : 0.7); // Max 90% for criminals, 70% for desperate
    
    if (tryRobbery && Math.random() < robberyChance &&
        attemptRobbery(next, state, 100, 5, tryRobbery)) return next;
  }

  // Broke people work whenever possible (even on weekends!)
  if (next.job && next.money <= 15 && state.hour >= 6 && state.hour <= 21 && !isWorkHour(next, state.hour) && next.energy >= 20) {
    next.locationId = next.job.building;
    next.status = "Desperately working for money";
    const grossWage = Math.round(next.job.wage * 0.5);
    const incomeTax = Math.floor(grossWage * 0.15); // 15% income tax
    const netWage = grossWage - incomeTax;
    next.money += netWage;
    next.treasuryContribution = (next.treasuryContribution || 0) + incomeTax;
    next.energy = clamp(next.energy - 12, 0, 100);
    next.happiness = clamp(next.happiness - 15, 0, 100);
    return next;
  }

  const church = buildings.find(b => b.type === "church");
  if (church && state.day % 7 === 0 && state.hour >= 9 && state.hour <= 11 && !isWorkHour(next, state.hour)) {
    next.locationId = church.id;
    next.status = "At Church";
    next.happiness = clamp(next.happiness + 5, 0, 100);
    return next;
  }

  if (isWorkHour(next, state.hour)) {
    if (state.hour === 12 && next.energy >= 30 && Math.random() < 0.65) {
      next.locationId = next.money >= gameConfig.mealCost ? "restaurant" : "town-square";
      next.status = "Socializing";
      next.happiness = clamp(next.happiness + 3, 0, 100);
      return next;
    }
    next.locationId = next.job.building;
    next.status = "Working";
    const grossWage = next.job.wage;
    const incomeTax = Math.floor(grossWage * 0.15); // 15% income tax
    const netWage = grossWage - incomeTax;
    next.money += netWage;
    next.treasuryContribution = (next.treasuryContribution || 0) + incomeTax;
    next.energy = clamp(next.energy - 3, 0, 100);
    next.happiness = clamp(next.happiness - (next.sick ? 8 : 2), 0, 100); // Reduced from 12/6 to 8/2 - work drains less happiness!
    return next;
  }

  if (next.job && next.money < gameConfig.lowMoneyLine && state.hour >= 6 && state.hour <= 21) {
    next.locationId = next.job.building;
    next.status = "Working overtime";
    const grossWage = Math.round(next.job.wage * 0.75);
    const incomeTax = Math.floor(grossWage * 0.15); // 15% income tax
    const netWage = grossWage - incomeTax;
    next.money += netWage;
    next.treasuryContribution = (next.treasuryContribution || 0) + incomeTax;
    next.energy = clamp(next.energy - 8, 0, 100);
    next.happiness = clamp(next.happiness - 6, 0, 100); // Reduced from 12 - less brutal
    return next;
  }

  // Gambling addicts work extra to fund their addiction!
  if (next.job && next.gamblingAddiction > 10 && next.money < 100 && state.hour >= 6 && state.hour <= 21 && !isWorkHour(next, state.hour)) {
    next.locationId = next.job.building;
    next.status = "Working for gambling money";
    const grossWage = Math.round(next.job.wage * 0.6);
    const incomeTax = Math.floor(grossWage * 0.15); // 15% income tax
    const netWage = grossWage - incomeTax;
    next.money += netWage;
    next.treasuryContribution = (next.treasuryContribution || 0) + incomeTax;
    next.energy = clamp(next.energy - 10, 0, 100);
    next.happiness = clamp(next.happiness - 8, 0, 100);
    return next;
  }

  // Night owls and social residents often head straight to the river.
  // Leave time to get there before the last set ends at midnight.
  if (availableTonight && state.hour < 23) {
    const chance = ["Night Owl", "Social"].includes(next.trait) ? .78 :
      next.trait === "Early Bird" || next.gamblingAddiction > 15 ? .32 : .62;
    if (Math.random() > 1 - chance && joinParty(next, state.people, {queue:true, enRoute:true})) return next;
  }

  // Evening entertainment and casino visits
  if (next.gamblingAddiction === undefined) next.gamblingAddiction = 0;
  const needsFun = next.happiness <= 70 || next.gamblingAddiction > 15;
  
  // Check if casino is broke
  const casinoBroke = state.casinoBankroll <= 0;

  if (state.hour >= 17 && state.hour <= 23 && needsFun && next.money >= 20) { // Lowered from 35 to 20
    const entertainment = buildings.filter(b => ["cinema", "casino"].includes(b.type));
    if (entertainment.length > 0 && Math.random() < 0.7) { // Increased from 0.5 to 0.7 - 70% chance to go!
      
      let place;
      if (next.gamblingAddiction > 15 && Math.random() < 0.8) {
        // Addicts prefer casino, but if it's broke they go to town square
        if (casinoBroke) {
          const casino = entertainment.find(b => b.type === "casino");
          if (casino) noWager(next, state, casino, true);
          next.locationId = "town-square";
          next.status = "Casino closed - hanging out";
          next.happiness = clamp(next.happiness + 10, 0, 100);
          next.energy = clamp(next.energy - 5, 0, 100);
          if (next.money >= 15) {
            next.money -= 15;
            next.happiness = clamp(next.happiness + 10, 0, 100);
            next.status = "Buying snacks (Casino closed)";
            next.treasuryContribution = (next.treasuryContribution || 0) + 3;
          }
          return next;
        }
        place = entertainment.find(b => b.type === "casino");
      } else {
        // Random choice, but skip casino if broke
        const availableEntertainment = casinoBroke 
          ? entertainment.filter(b => b.type !== "casino")
          : entertainment;
        if (!availableEntertainment.length) noWager(next, state, entertainment[0], true);
        place = availableEntertainment[Math.floor(Math.random() * availableEntertainment.length)];
      }

      if (place) {
        if (place.type === "casino") {
          if (isPolice && Math.random() < .8) return next;
          return visitCasino(next, state, place, "regular", skipTravel, addLogFn);
        } else {
          next.locationId = place.id;
          next.energy = clamp(next.energy - 10, 0, 100);
          next.status = `Having fun at ${place.name}`;
          next.money -= 35;
          next.happiness = clamp(next.happiness + 35, 0, 100);
        }
        return next;
      }
    }
  }

  if (state.hour >= 18 && state.hour <= 21 && next.trait === "Social") {
    next.locationId = "restaurant";
    next.status = "Socializing";
    next.energy = clamp(next.energy - 1, 0, 100);
    next.happiness = clamp(next.happiness + 8, 0, 100); // Increased from 4 to 8
    return next;
  }

  if (state.hour >= 17 && state.hour <= 21 && next.energy >= 35) {
    const closeFriend = getCloseFriend(state.people, state.relationships, next);
    if (closeFriend && Math.random() < 0.55) {
      next.locationId =
        closeFriend.locationId === "restaurant" || closeFriend.locationId === "town-square"
          ? closeFriend.locationId
          : "town-square";
      next.status = closeFriend.id === next.partnerId ? "On a date" : "Hanging out";
      next.happiness = clamp(next.happiness + (closeFriend.id === next.partnerId ? 8 : 6), 0, 100);
      
      if (next.locationId === "town-square" && next.money >= 10) {
        next.money -= 10;
        next.happiness = clamp(next.happiness + 15, 0, 100);
        next.status = "Buying snacks at Square";
        next.treasuryContribution = (next.treasuryContribution || 0) + 2;
      }
      
      next.energy = clamp(next.energy - 2, 0, 100);
      return next;
    }

    const freeTimeRoll = Math.random();
    if (freeTimeRoll < 0.45) {
      next.locationId = "town-square";
      if (next.money >= 10) {
        next.money -= 10;
        next.happiness = clamp(next.happiness + 20, 0, 100);
        next.status = "Buying snacks at Square";
        next.treasuryContribution = (next.treasuryContribution || 0) + 2;
      } else {
        next.status = "Relaxing";
        next.happiness = clamp(next.happiness + 5, 0, 100);
      }
    } else if (freeTimeRoll < 0.7 && next.money >= gameConfig.mealCost * 2) {
      next.locationId = "restaurant";
      next.status = "Socializing";
      next.happiness = clamp(next.happiness + 4, 0, 100);
    } else {
      next.locationId = next.homeId ?? "town-square";
      next.status = "Running errands";
      next.happiness = clamp(next.happiness + 1, 0, 100);
    }
    next.energy = clamp(next.energy - 2, 0, 100);
    return next;
  }

  if (
    next.partnerId &&
    state.hour >= 12 &&
    state.hour <= 21 &&
    next.energy >= 32 &&
    Math.random() < 0.22
  ) {
    const partner = getPerson(state.people, next.partnerId);
    if (partner?.alive) {
      next.locationId =
        partner.locationId === "restaurant" || partner.locationId === "town-square"
          ? partner.locationId
          : "town-square";
      next.status = "On a date";
      next.happiness = clamp(next.happiness + 7, 0, 100);
      
      if (next.locationId === "town-square" && next.money >= 10) {
        next.money -= 10;
        next.happiness = clamp(next.happiness + 15, 0, 100);
        next.status = "Buying snacks on Date";
        next.treasuryContribution = (next.treasuryContribution || 0) + 2;
      }
      
      next.energy = clamp(next.energy - 2, 0, 100);
      return next;
    }
  }

  next.locationId = next.homeId ?? "town-square";
  next.status = "At home";
  next.energy = clamp(next.energy + 4, 0, 100);
  next.happiness = clamp(next.happiness + 1, 0, 100);
  return next;
}

export function buildingOccupancy(people, buildingId) {
  return people.filter((person) => person.alive && person.locationId === buildingId).length;
}

export function homeOccupancy(people, homeId) {
  return people.filter((person) => person.alive && person.homeId === homeId).length;
}
