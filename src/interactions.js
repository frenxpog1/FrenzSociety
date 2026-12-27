// Social interactions and conversations
import { buildings, gameConfig } from './constants.js';
import { randomItem, clamp } from './utils.js';
import { recentSpeech } from './dialogue.js';
import { getRelationship } from './relationships.js';
import { atLounge } from './nightlife.js';

export function getBuilding(id) {
  return buildings.find((building) => building.id === id);
}

export function shouldArgue(personA, personB, place, relationships) {
  const relation = getRelationship(relationships, personA.id, personB.id);
  const stress =
    (personA.hunger > 70 || personB.hunger > 70 ? 0.16 : 0) +
    (personA.happiness < 35 || personB.happiness < 35 ? 0.14 : 0) +
    (personA.energy < 30 || personB.energy < 30 ? 0.1 : 0) +
    (relation.conflict > 35 ? 0.18 : 0) +
    (relation.enemy ? 0.25 : 0) +
    (place.type === "home" ? 0.06 : 0);
  return Math.random() < Math.min(0.55, 0.08 + stress);
}

export function updateRelationship(personA, personB, place, argued, relationships, people, addLogFn) {
  const relation = getRelationship(relationships, personA.id, personB.id);
  const oldClose = relation.close;
  const oldCouple = relation.couple;
  const oldEnemy = relation.enemy;
  const sameHome = personA.homeId === personB.homeId;
  const sharedWork = personA.job?.building && personA.job.building === personB.job?.building;

  if (argued) {
    relation.friendship = clamp(relation.friendship - 16, 0, 100);
    relation.romance = clamp(relation.romance - (relation.couple ? 14 : 8), 0, 100);
    relation.conflict = clamp(relation.conflict + 24, 0, 100);
    relation.close = relation.friendship >= gameConfig.closeFriendThreshold && relation.conflict < 35;
    relation.enemy = relation.conflict >= gameConfig.enemyConflictThreshold && relation.friendship <= gameConfig.friendThreshold;

    if (!oldEnemy && relation.enemy) {
      addLogFn(`${personA.name} and ${personB.name} became enemies.`);
    }

    if (oldCouple && (relation.romance <= 18 || relation.conflict >= 65)) {
      relation.couple = false;
      const updatedPeople = people.map((person) => {
        if (person.id === personA.id || person.id === personB.id) {
          return { ...person, partnerId: null, happiness: clamp(person.happiness - 20, 0, 100) };
        }
        return person;
      });
      addLogFn(`${personA.name} and ${personB.name} broke up after arguing.`);
      return { relation, updatedPeople };
    }

    return { relation, updatedPeople: people };
  }

  const friendshipGain =
    8 +
    (place.type === "home" || sameHome ? 3 : 0) +
    (sharedWork ? 2 : 0) +
    (personA.trait === "Social" || personB.trait === "Social" ? 2 : 0);
  
  // Check if genders are compatible for romance (opposite genders only)
  const parentsA = [personA.parentAId, personA.parentBId].filter(Boolean);
  const parentsB = [personB.parentAId, personB.parentBId].filter(Boolean);
  const related = parentsA.includes(personB.id) || parentsB.includes(personA.id) || parentsA.some(id => parentsB.includes(id));
  const gendersCompatible = personA.gender !== personB.gender && !personA.isChild && !personB.isChild && !related;
  
  const romanceGain =
    relation.friendship >= gameConfig.friendThreshold && 
    !personA.partnerId && 
    !personB.partnerId &&
    gendersCompatible
      ? 30 + (place.id === "restaurant" || place.id === "town-square" ? 20 : 0) // Increased to 30 + 20 = 50 total!
      : 0;

  relation.friendship = clamp(relation.friendship + friendshipGain, 0, 100);
  relation.romance = clamp(relation.romance + romanceGain, 0, 100);
  relation.conflict = clamp(relation.conflict - 8, 0, 100);
  relation.crush = relation.romance >= gameConfig.crushThreshold && !relation.couple;
  relation.close = relation.friendship >= gameConfig.closeFriendThreshold && relation.conflict < 35;
  relation.enemy = relation.conflict >= gameConfig.enemyConflictThreshold && relation.friendship <= gameConfig.friendThreshold;

  if (!oldClose && relation.close) {
    addLogFn(`${personA.name} and ${personB.name} became close friends.`);
  }

  if (relation.crush && relation.romance - romanceGain < gameConfig.crushThreshold) {
    addLogFn(`${personA.name} and ${personB.name} started feeling romantic.`);
  }

  // Prevent siblings from marrying
  const isIncest = (personA.parentAId && personB.parentAId && 
    (personA.parentAId === personB.parentAId || personA.parentBId === personB.parentAId ||
     personA.parentAId === personB.parentBId || personA.parentBId === personB.parentBId));

  if (
    !oldCouple &&
    !personA.partnerId &&
    !personB.partnerId &&
    !personA.isChild &&
    !personB.isChild &&
    !isIncest &&
    gendersCompatible &&
    relation.friendship >= gameConfig.coupleFriendThreshold &&
    relation.romance >= gameConfig.coupleRomanceThreshold &&
    personA.money >= 20 && personB.money >= 20 && // Lowered from 20 to 10 - VERY easy to marry!
    Math.random() < 0.98 // Increased from 0.95 - almost guaranteed to marry when ready
  ) {
    // Invite the two households now. The household, vows and wedding costs
    // change only after both partners physically arrive at the church.
    const event = { title:"Wedding invitation", message:`${personA.name} and ${personB.name} are heading to the church to exchange vows.` };
    return { relation, updatedPeople:people, event };
  }

  return { relation, updatedPeople: people };
}

// Pick a complete exchange and its speaker order together. Questions and
// replies never get sampled independently. Social simulation can still happen
// off-mic if everyone has heard all the lines that fit this situation.
export function conversationFor(state, a, b, place, relation, argued = false) {
  const spoken = recentSpeech(state, a, b);
  const recent = new Set([...(state.recentTopics?.[a.id] || []), ...(state.recentTopics?.[b.id] || [])]);
  const options = [];
  function offer(first, topic, weight, ...words) {
    if (words.some(word => spoken.has(word))) return;
    const second = first === a ? b : a;
    const lines = words.map((text, i) => ({speaker: i % 2 ? second.name : first.name, text}));
    options.push({first, second, topic, lines, score: weight - (recent.has(topic) ? 1 : 0)});
  }
  const pair = [a, b];
  const officer = pair.find(p => p.job?.title.includes("Police"));
  const driver = pair.find(p => p.job?.title === "Bus Driver");
  if (argued) {
    if (place.type === "club" && atLounge(a)) offer(a, "argument", 5,
      "Wasn’t that my drink?", "Mine had two limes.", "They both had two limes.");
    else if (place.type === "club") offer(a, "argument", 5,
      "That’s my foot!", "I thought you were turning left.", "Your other left.");
    if (place.type === "home") offer(a, "argument", 3,
      "You left the dishes again.", "I was about to do them.", "You said that last night.");
    if (place.type === "square") offer(a, "argument", 3,
      "I waited by the fountain for ages.", "You said the clock.", "I said the bench by the fountain.");
    if (relation.enemy || relation.conflict > 24) offer(a, "argument", 3,
      "Can I finish one sentence?", "You keep changing the subject.", "Because you keep cutting in.");
    if (pair.some(p => p.energy < 30)) offer(a.energy < b.energy ? a : b, "argument", 3,
      "Can this wait? I’m dead on my feet.", "It’s always tomorrow with you.");
  } else {
    for (const p of pair) {
      const job = p.job?.title || "";
      const ownEvents = (state.moments || []).filter(m => m.day === state.day && m.personId === p.id);
      const robbery = ownEvents.find(m => m.kind === "crime" && m.outcome && m.outcome !== "threat");
      const other = p === a ? b : a;
      if ((robbery || p.status === "Shaken after robbery") && robbery?.otherId !== other.id)
        offer(p, "robbery", 7, "My hands are still shaking.", "Want me to walk you home?",
          "Please. Can we take the busy street?", "Of course. We’ll stay near the lights.");
      if (p.status === "Mourning") offer(p, "grief", 7,
        "I keep reaching for my phone.", "To call them?", "Yeah. Then I remember.");
      if (p.status === "Attending Wedding") offer(p, "wedding", 6,
        "Have you got a tissue?", "I brought a whole packet.", "You knew I’d cry.");
      if (ownEvents.some(m => m.kind === "casino" && m.amount < 0))
        offer(p, "money", 5, "I should’ve stopped after the first bet.", "Want some air?", "Yeah. Let’s walk.");
      if (p.status === "Won at the casino") offer(p, "casino", 5,
        "I won. I’m still trying to believe it.", "Before you change your mind, put it in your pocket.");
      if (p.sick) offer(p, "health", 5,
        "I can barely get a word out.", "I’ll put the kettle on.", "With lemon, if you’ve got one.");
      if (p.energy < 25 || p.happiness < 30) offer(p, "mood", 4,
        "Can we sit for a bit?", "Rough day?", "I’d rather just sit.", "I can do that.");
      if (!p.isChild && p.money < gameConfig.mealCost) offer(p, "money", 4,
        "I’m short for dinner.", "Come over. I made too much rice.", "I’ll do the dishes.");
      if (p.isChild) offer(p, "school", 2,
        "I can read the school clock from the swings.", "Even upside down?", "That’s how I know when to get off.");
      if (job.includes("Cook")) offer(p, "work", 2,
        "I can still smell garlic on my hands.", "What’s cooking?", "Soup. Want a bowl?");
      if (job.includes("Server")) offer(p, "work", 2,
        "I can carry three plates now.", "On one arm?", "If nobody opens the door.");
      if (job.includes("Analyst")) offer(p, "work", 2,
        "I was off by a cent all morning.", "Did you find it?", "Typed a six instead of a five.");
      if (job.includes("Clerk")) offer(p, "work", 2,
        "I finally cleared my desk.", "Where’s it all gone?", "Don’t open the bottom drawer.");
      if (job.includes("Police")) offer(p, "work", 2,
        "I need new boots for patrol.", "Those were new last month.", "Try walking my beat.");
      if (p === driver) offer(p, "bus", 2,
        "I know every bump on that route.", "Even the one by the school?", "Especially that one.");
    }
    if (officer && driver) offer(officer, "bus", 5,
      "Can you get me near the station?", "Sure. You’re taking the long way with everyone else.");
    if (relation.couple) offer(a, "romance", 4,
      "Meet me by the fountain later?", "What’s the occasion?", "I miss taking you out.");
    if (relation.close) offer(a, "friendship", 3,
      "I saved you the corner piece.", "You remembered!", "You always steal mine otherwise.");
    if (relation.friendship >= gameConfig.friendThreshold) offer(a, "friendship", 2,
      "I was hoping I’d run into you.", "Everything all right?", "Just missed our walks.");
    if (place.type === "home") {
      offer(a, "home", 2, "Was that the door?", "Just the window rattling.", "I thought we fixed that.", "The other one.");
      offer(a, "home", 2, "Where’s my blue mug?", "By the sink. I chipped the handle.", "Can we glue it back on?");
    }
    if (place.type === "square") {
      offer(a, "square", 2, "Is this end of the bench dry?", "It was until the wind changed.", "Let’s sit away from the fountain.");
      offer(a, "square", 2, "See that coin at the bottom?", "You’re not getting in there.", "I just wanted to make a wish.");
      offer(a, "square", 2, "Which way’s the café?", "Past the fountain. Follow your nose.");
    }
    if (place.type === "club" && atLounge(a)) {
      offer(a, "drinks", 8, "What did you get?", "Calamansi soda. Try a sip.", "Oh, that’s sour!", "I asked for extra lime.");
      offer(a, "drinks", 8, "A toast?", "To getting out of work on time.", "For once!", "Cheers!");
      offer(a, "riverside", 8, "Look at the river.", "All those pink lights?", "Yeah. It looks like the sky’s upside down.");
      offer(a, "drinks", 8, "Your ice is melting.", "I’ve been waiting for you to finish that story.", "Where was I?", "You’d just missed the bus.");
      offer(a, "friends", 8, "Can you hear me over here?", "Much better. What were you saying?", "I said I like your shoes!", "Oh! I thought you said juice!");
      offer(a, "friends", 8, "I thought you hated dancing.", "I do. I came for the company.", "And the free limes.");
    } else if (place.type === "club") {
      offer(a, "dance", 6, "How do you do that step?", "Heel, toe, then slide.", "Wait, slow down!", "Here. Follow me.");
      offer(a, "dance", 6, "One more song?", "You said that three songs ago.", "And you’re still here.");
      offer(a, "dance", 6, "You practiced that!", "In the kitchen. Every night.", "I knew it.");
      offer(a, "dance", 6, "I can feel the bass in my knees.", "Are you sure that’s the bass?");
    }
    if (place.type === "restaurant") {
      offer(a, "food", 2, "What’s good here?", "Soup, if you get the crusty bread.", "Enough to dip?", "Ask for the end piece.");
      offer(a, "food", 2, "Want to split a slice?", "Only if I get the crispy bit.", "Fine. I get the last bite.");
    }
    if (place.type === "office") offer(a, "work", 2,
      "Is the printer jammed?", "Again?", "I’ll hold the tray. You pull.");
    if (place.type === "church") offer(a, "church", 2,
      "I can hear myself sing in here.", "So can I.", "I’ll take that as a compliment.");
    if (place.type === "school") offer(a, "school", 2,
      "Want to play after class?", "You serve. I’ll chase the ball.", "What if it goes over the fence?", "Then we both chase it.");
    if (place.type === "graveyard") offer(a, "grief", 4,
      "Would you hold these flowers?", "Of course. Take your time.");
  }
  if (!options.length) return null;
  const score = Math.max(...options.map(option => option.score));
  return randomItem(options.filter(option => option.score === score));
}
