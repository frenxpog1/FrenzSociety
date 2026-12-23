// Social interactions and conversations
import { buildings, gameConfig } from './constants.js';
import { randomItem, clamp } from './utils.js';
import { getPerson } from './people.js';
import { getRelationship } from './relationships.js';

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
    relation.couple = true;
    
    // Find the church
    const church = buildings.find(b => b.type === "church");
    
    // Identify all mutual or individual friends to invite
    const friendIds = people
      .filter(p => {
        if (!p.alive || p.mealOrder || p.casinoVisit || p.jailHoursRemaining || p.status === "Driving the town bus" || p.id === personA.id || p.id === personB.id) return false;
        const relA = relationships[`${personA.id}|${p.id}`] || relationships[`${p.id}|${personA.id}`];
        const relB = relationships[`${personB.id}|${p.id}`] || relationships[`${p.id}|${personB.id}`];
        return (relA && relA.friendship >= gameConfig.friendThreshold) || 
               (relB && relB.friendship >= gameConfig.friendThreshold);
      })
      .map(f => f.id);

    const updatedPeople = people.map((person) => {
      if (person.id === personA.id) {
        return { ...person, partnerId: personB.id, money: person.money - 20, happiness: 100, locationId: church ? church.id : person.locationId, status: "Getting Married" };
      }
      if (person.id === personB.id) {
        return { ...person, partnerId: personA.id, money: person.money - 20, homeId: personA.homeId, happiness: 100, locationId: church ? church.id : person.locationId, status: "Getting Married" };
      }
      if (friendIds.includes(person.id) && church) {
        // Wedding guests get HUGE happiness boost to encourage more marriages
        return { ...person, locationId: church.id, status: "Attending Wedding", happiness: clamp(person.happiness + 35, 0, 100) };
      }
      return person;
    });
    const event = { title: "Wedding Bells!", message: `💍 ${personA.name} and ${personB.name} got married! Their friends gathered at the Church to celebrate.` };
    addLogFn(event.message);
    return { relation, updatedPeople, event };
  }

  return { relation, updatedPeople: people };
}

export function chooseConversationTopic(a, b, place, relation, recentTopics = {}) {
  const topics = ["plans", "town", "skills", "bus"];
  const neighbors = [a, b];
  const recent = new Set([...(recentTopics[a.id] ?? []), ...(recentTopics[b.id] ?? [])]);
  const firstTime = topic => !recent.has(topic);
  const here = {
    home: "home", restaurant: "food", office: "work", school: "school",
    church: "community", square: "community", graveyard: "grief",
    cinema: "entertainment", mall: "entertainment", casino: "entertainment",
  }[place.type];
  if (here) topics.push(here, here);
  // Give the people who just lived through something the first chance to
  // mention it. Never assume a neighbor was robbed because they lack money.
  if (neighbors.some(p => p.status === "Shaken after robbery") && firstTime("robbery")) return "robbery";
  if (neighbors.some(p => p.status === "Mourning") && firstTime("grief")) return "grief";
  if (neighbors.some(p => p.status === "Attending Wedding" || p.status === "Getting Married")
      && firstTime("community")) return "community";
  if (neighbors.some(p => p.sick)) topics.push("health", "health", "health");
  if (neighbors.some(p => p.isChild)) topics.push("school", "school");
  if (neighbors.some(p => p.job)) topics.push("work", "work");
  if (neighbors.some(p => p.job?.title === "Bus Driver")) topics.push("bus");
  if (neighbors.some(p => p.hunger > 55)) topics.push("food", "food");
  if (neighbors.some(p => p.happiness < 35 || p.energy < 25)) topics.push("mood", "mood");
  if (neighbors.some(p => !p.isChild && p.money < gameConfig.lowMoneyLine)) topics.push("money", "money");
  if (!a.isChild && !b.isChild && (a.money < 80 || b.money < 80)) topics.push("economy");
  if (relation.friendship >= gameConfig.friendThreshold) topics.push("friendship", "friendship");
  if (!a.isChild && !b.isChild && (relation.couple || relation.romance >= gameConfig.crushThreshold))
    topics.push("romance", "romance");
  // The argument roll is resolved by the caller and changes the relationship.
  // Selecting an extra argument here would contradict a friendly encounter.
  const fresh = topics.filter(firstTime);
  return randomItem(fresh.length ? fresh : topics);
}

export function conversationLinesForTopic(topic, a, b, place, relation) {
  // Keep the speaker order fixed. A five-line exchange can start at either
  // end of a question, depending on whose shift or concern is being discussed.
  const lines = words => words.map((text, i) => ({ speaker: i % 2 ? b.name : a.name, text }));
  const takingTurns = (subject, words) => lines(subject === a ? words.slice(0, 4) : words.slice(1));
  const choose = (...options) => lines(randomItem(options));
  switch (topic) {
    case "work": {
      const worker = a.job && b.job ? randomItem([a, b]) : a.job ? a : b;
      const job = worker.job?.title || "";
      if (job.includes("Cook")) return takingTurns(worker, [
        "I can still smell garlic on my hands.", "What's cooking at the café?",
        "Soup. I went a bit heavy on the pepper.", "Save me a bowl and a glass of water.",
        "Make that two glasses.",
      ]);
      if (job.includes("Server")) return takingTurns(worker, [
        "I finally got the hang of the tray.", "How many plates can you carry?",
        "Three, if nobody opens the door.", "I'll get the door next time.",
        "Deal. Watch out for the soup.",
      ]);
      if (job.includes("Police")) return takingTurns(worker, [
        "My feet ache after a long patrol.", "Where do you start your rounds?",
        "At the market. Everyone knows my name.", "Even the fruit seller?",
        "Especially him. He saves me a pear.",
      ]);
      if (job === "Bus Driver") return takingTurns(worker, [
        "I know every bump on that route.", "What's your favorite stop?",
        "School. The kids wave as I turn in.", "You wave back, right?",
        "Every time.",
      ]);
      if (job.includes("Analyst")) return takingTurns(worker, [
        "I finally got the numbers to match.", "Did you find the missing receipt?",
        "Under my keyboard the whole time.", "Check there first next time.",
        "Next time I'm getting a spare folder.",
      ]);
      if (worker.job) return takingTurns(worker, [
        "I took the stairs at work today.", "How's the view from your office?",
        "I can see the market from my desk.", "That must be torture before lunch.",
        "Especially when they're selling bread.",
      ]);
      return lines(["I'd love a job at the café.", "Cooking or waiting tables?",
        "Cooking. I'm terrible with names.", "You do make a good omelet."]);
    }
    case "money":
      return takingTurns(!a.isChild && (b.isChild || a.money <= b.money) ? a : b, [
        "I keep counting the same few coins.", "Are you short for dinner?",
        "A little. I'm stretching what I've got.", "Come over. I've got plenty of soup.",
        "Thanks. I'll wash the bowls.",
      ]);
    case "food":
      return choose(
        ["Smell that?", "Onions frying at the café?",
          "Now I'm hungry.", "Come on. Let's grab a table."],
        ["What's good at the café?", "The soup, if you get the crusty bread.",
          "Do they give you enough to dip?", "Ask for the end piece. Trust me."],
        ["I'm thinking of trying the pie.", "Want to split a slice?",
          "Only if I get the crispy bit.", "Fine. I get the last bite."],
      );
    case "mood":
      return takingTurns(a.happiness + a.energy <= b.happiness + b.energy ? a : b, [
        "It's been a rough day.", "Want to sit with me for a bit?",
        "Yeah. I'm all talked out, though.", "That's fine. We can watch the boats.",
        "I'd like that.",
      ]);
    case "health":
      return takingTurns(a.sick ? a : b, [
        "I'm still feeling lousy.", "Do you need anything from the market?",
        "Some lemons would be nice.", "I'll leave them by your door.",
        "Thanks. I'll put the kettle on.",
      ]);
    case "home":
      return choose(
        ["Was that the front door?", "Just the window rattling again.",
          "I thought we fixed that.", "We fixed the other one."],
        ["Where's my blue mug?", "By the sink. I chipped the handle.",
          "You could've just told me.", "I was trying to find the little piece."],
        ["Do you hear the church bells in here?", "Only with the window open.",
          "Can we leave it open?", "Sure. I'll grab a blanket."],
      );
    case "school":
      return choose(
        ["See the clock on the school roof?", "I can read it from the swings.",
          "Even upside down?", "That's how I know when to get off."],
        ["Want to play tennis by the school?", "You serve. I'll chase the ball.",
          "What if it goes over the fence?", "Then we both chase it."],
      );
    case "skills":
      if (a.skill === "Cooking" || b.skill === "Cooking")
        return takingTurns(a.skill === "Cooking" ? a : b, [
          "I made a loaf of bread this morning.", "How do you get the crust so crisp?",
          "I let it cool before I slice it.", "That takes more patience than I have.",
          "I hide it under a towel.",
        ]);
      return choose(
        ["Can you patch a bike tire?", "Sure. Bring it round.",
          "Can you show me how?", "You do the work. I'll talk you through."],
        ["I'm learning to draw the town.", "Start with the little blue roofs.",
          "I keep getting the angles wrong.", "Then draw the trees in front."],
      );
    case "town":
      return choose(
        ["Did you see those little boats?", "The ones by the bridge?",
          "I want to take one out at sunrise.", "I'll bring a thermos."],
        ["I always turn too soon on Park Street.", "Look for the red mailbox.",
          "Which one? There are three.", "Fair point. I'll walk you there."],
        ["The best seat in town is by the pond.", "The bench under the trees?",
          "You can hear the fountain from there.", "So that's where you hide."],
      );
    case "bus":
      return choose(
        ["Does the bus go past the café?", "Yes, just after East End.",
          "Good. My feet are killing me.", "I'll wait with you."],
        ["I almost missed the bus.", "What held you up?",
          "The smell of bread from the café.", "At least you brought some, right?"],
      );
    case "friendship":
      return relation.close
        ? lines(["I saved you the corner piece.", "You remembered!",
          "You always steal mine otherwise.", "And I'd do it again."])
        : lines(["I was hoping I'd run into you.", "Everything all right?",
          "Yeah. Just missed our walks.", "Let's go the long way home."]);
    case "romance":
      return relation.couple
        ? lines(["Meet me by the fountain later?", "What's the occasion?",
          "I miss taking you out.", "I'll wear the red scarf."])
        : lines(["Want to get coffee sometime?", "Just the two of us?",
          "That's what I was hoping.", "Then yes. By the window?"]);
    case "argument":
      if (place.type === "home") return lines(["You left the dishes again.", "I was about to do them.",
        "You said that last night.", "Fine. Hand me the towel."]);
      return choose(
        ["You walked right past me.", "I was trying to catch the bus.",
          "You could've waved.", "I didn't even see you."],
        ["I waited by the fountain for ages.", "You said the bridge.",
          "I said the bench by the fountain.", "Well, I waited too."],
        ["Can I finish one sentence?", "You keep changing the subject.",
          "Because you keep cutting in.", relation.enemy ? "Forget it. I'm going home." : "Okay. Go on."],
      );
    case "entertainment":
      if (place.type === "casino") {
        const winner = [a, b].find(p => p.status === "Won at the casino");
        if (winner) return takingTurns(winner, [
          "I can't believe I won.", "What will you do with the money?",
          "Put some aside for rent.", "Good call. Want a walk home?",
          "Yeah. I've had enough excitement.",
        ]);
        return lines(["I think I've had enough of this place.", "Too much noise?",
          "That, and I need my rent money.", "Let's get some air."]);
      }
      return lines(["Can we get popcorn?", "Sweet or salty?",
        "Half of each?", "You always eat my half."]);
    case "economy":
      return choose(
        ["Rent's due again already.", "Want to split groceries this week?",
          "I can get rice at the market.", "I'll pick up some vegetables."],
        ["I'm putting a little aside each week.", "Saving up for something?",
          "A bike. I'd like to ride to the river.", "I'll show you the quiet route."],
      );
    case "grief":
      return choose(
        ["I keep thinking of little things.", "Like what?",
          "The sound of a laugh I miss.", "Tell me about it. We've got time."],
        ["I brought some flowers.", "Shall I hold them for a minute?",
          "Please. I need to catch my breath.", "Take your time. I'm here."],
      );
    case "community":
      if ([a, b].some(p => p.status === "Getting Married" || p.status === "Attending Wedding"))
        return lines(["The flowers look lovely.", "Can you see through the happy tears?",
          "Barely. Have you got a tissue?", "I brought a whole packet."]);
      if (place.type === "church") return lines(["The singing sounds so good in here.", "It's the high ceiling.",
        "Think they'd let me join?", "Sit next to me. We'll try together."]);
      return lines(["Which stall has the best apples?", "Try the one with the green stripes.",
        "Are they tart enough for a pie?", "Plenty. Save me a slice."]);
    case "robbery":
      return takingTurns(a.status === "Shaken after robbery" ? a : b, [
        "My hands are still shaking.", "Do you want me to walk you home?",
        "Please. Can we take the busy street?", "Of course. We'll stay near the lights.",
        "Thanks for coming with me.",
      ]);
    default:
      return choose(
        ["Fancy a walk after this?", "Only if we pass the market.",
          "Looking for anything in particular?", "Something sweet for the way home."],
        ["I'm heading down to the river.", "Mind if I tag along?",
          "Only if you can skip stones.", "I can make a very convincing splash."],
        ["Let's meet at the gazebo.", "Which one?",
          "By the market, near the fountain.", "I'll bring a picnic blanket."],
      );
  }
}
