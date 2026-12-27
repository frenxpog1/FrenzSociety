import { toPercent } from './layout.js';
// Game constants and configuration
export const names = [
  // Original names
  "Ari", "Bea", "Cleo", "Dani", "Eli", "Faye", "Gio", "Hana",
  "Ivan", "Jia", "Kai", "Lina", "Mika", "Nico", "Ola",
  "Pia", "Quin", "Ray", "Sia", "Toby", "Uma", "Vera", "Wes", "Xen", "Yuri", "Zoe",
  // Additional female names
  "Ada", "Bella", "Clara", "Diana", "Emma", "Flora", "Grace", "Holly",
  "Iris", "Jade", "Kate", "Luna", "Maya", "Nina", "Olive", "Pearl",
  "Quinn", "Rosa", "Sara", "Tara", "Violet", "Willow", "Zara",
  "Alice", "Beth", "Cara", "Dawn", "Elle", "Faith", "Gwen", "Hope",
  "Ivy", "June", "Kira", "Leah", "Mia", "Nora", "Opal", "Piper",
  "Ruby", "Sage", "Tess", "Unity", "Vale", "Wren", "Yvonne",
  // Additional male names
  "Adam", "Ben", "Cole", "Dean", "Evan", "Finn", "Grant", "Hugo",
  "Ian", "Jack", "Kyle", "Leo", "Max", "Noah", "Owen", "Paul",
  "Reed", "Sam", "Troy", "Vince", "Wade", "Zack",
  "Alex", "Blake", "Chase", "Drake", "Eric", "Felix", "Gabe", "Henry",
  "Isaac", "Jake", "Kent", "Luke", "Mark", "Nash", "Oscar", "Pete",
  "Ross", "Seth", "Todd", "Victor", "Will", "Xavier", "York", "Zane"
];

export const traits = [
  "Early Bird", "Night Owl", "Social", "Focused",
  "Calm", "Messy", "Ambitious", "Careful",
];

export const skills = [
  "Cooking", "Accounting", "Sales", "Cleaning",
  "Repair", "Coding", "Service", "Planning",
];

export const genders = ["Female", "Male"];

export const busJob = { name: "Bus Driver", building: "town-square", starts: 6, ends: 18, wage: 26, nextPromotion: null, daysToPromote: null };
export const jobs = [
  busJob,
  { name: "Cook I", building: "restaurant", starts: 11, ends: 19, wage: 25, nextPromotion: "Cook II", daysToPromote: 7 },
  { name: "Cook II", building: "restaurant", starts: 11, ends: 19, wage: 40, nextPromotion: "Cook III", daysToPromote: 14 },
  { name: "Cook III", building: "restaurant", starts: 11, ends: 19, wage: 60, nextPromotion: null, daysToPromote: null },
  { name: "Server I", building: "restaurant", starts: 10, ends: 18, wage: 20, nextPromotion: "Server II", daysToPromote: 7 },
  { name: "Server II", building: "restaurant", starts: 10, ends: 18, wage: 30, nextPromotion: "Server III", daysToPromote: 14 },
  { name: "Server III", building: "restaurant", starts: 10, ends: 18, wage: 45, nextPromotion: null, daysToPromote: null },
  { name: "Office Clerk I", building: "office-1", starts: 9, ends: 17, wage: 22, nextPromotion: "Office Clerk II", daysToPromote: 7 },
  { name: "Office Clerk II", building: "office-1", starts: 9, ends: 17, wage: 35, nextPromotion: "Office Clerk III", daysToPromote: 14 },
  { name: "Office Clerk III", building: "office-1", starts: 9, ends: 17, wage: 50, nextPromotion: null, daysToPromote: null },
  { name: "Analyst I", building: "office-2", starts: 8, ends: 16, wage: 30, nextPromotion: "Analyst II", daysToPromote: 7 },
  { name: "Analyst II", building: "office-2", starts: 8, ends: 16, wage: 45, nextPromotion: "Analyst III", daysToPromote: 14 },
  { name: "Analyst III", building: "office-2", starts: 8, ends: 16, wage: 65, nextPromotion: null, daysToPromote: null },
  { name: "Police Officer (Day)", building: "police-1", starts: 6, ends: 18, wage: 35, nextPromotion: "Police Chief", daysToPromote: 14 },
  { name: "Police Officer (Night)", building: "police-1", starts: 18, ends: 6, wage: 40, nextPromotion: "Police Chief", daysToPromote: 14 },
  { name: "Police Chief", building: "police-1", starts: 8, ends: 16, wage: 65, nextPromotion: null, daysToPromote: null },
];

export const entryLevelJobs = [
  "Office Clerk I",
  "Analyst I", 
  "Server I",
  "Cook I",
  "Police Officer (Day)"
];

export const gameConfig = {
  mealCost: 8,                     // Reduced from 12 - cheaper food!
  hospitalCost: 30,
  lowMoneyLine: 25,
  friendThreshold: 20,
  closeFriendThreshold: 35,
  crushThreshold: 5,               // Lowered from 10 - very easy to develop crushes
  coupleFriendThreshold: 10,       // Lowered from 15 - VERY easy to become couples
  coupleRomanceThreshold: 10,      // Lowered from 15 - VERY easy to become couples
  enemyConflictThreshold: 45,
  childAdultAge: 18,               // Age when children become adults
  pregnancyChance: 0.95,           // 95% chance per day for couples (EXTREMELY HIGH!)
  casinoStartingBalance: 5000,     // Casino starts with $5000
  casinoBrokeThreshold: 100,       // Casino closes if balance < $100
  robberyChance: 0.05,             // 5% chance per hour for desperate people
  robberyMinSteal: 50,             // Minimum amount stolen
  robberyMaxSteal: 150,            // Maximum amount stolen
  copCatchChance: 0.7,             // 70% chance cop catches robber
  victimReportChance: 0.3,         // 30% chance victim reports if no cop
  jailTimeHours: 24,               // Hours spent in jail
  gamblingAddictChance: 0.20,      // 20% of population are gambling addicts (1 per 5 people)
  careerCriminalRatio: 8,          // 1 career criminal per 8 people
  serialKillerMinPop: 30,          // Serial killer appears when pop > 30
  serialKillerSpawnChance: 0.02,   // 2% chance per day to RESPAWN serial killer (first spawn is guaranteed)
  serialKillerKillInterval: 3,     // Serial killer kills every 3 days
};

export const moonrise = { id: "moonrise", type: "club", name: "Moonrise", ...toPercent(236,1360) };

export const buildings = [
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `house-${index + 1}`,
    type: "home",
    name: `House ${index + 1}`,
    beds: 1,
    capacity: 2,
    ...toPercent([200,420,600,1020,1240,1740,200,430,1660,1880][index], index<6?140:1160),
  })),
  { id: "office-1", type: "office", name: "Office A", jobs: 4, ...toPercent(420, 650) },
  { id: "office-2", type: "office", name: "Office B", jobs: 4, ...toPercent(1740, 650) },
  { id: "restaurant", type: "restaurant", name: "Restaurant", jobs: 4, ...toPercent(1080, 1090) },
  { id: "town-square", type: "square", name: "Town Square", ...toPercent(1080, 650) },
  { id: "school-1", type: "school", name: "Town School", ...toPercent(1080, 300) },
  { id: "church-1", type: "church", name: "Town Church", ...toPercent(1080, 1295) },
  { id: "police-1", type: "police", name: "Police Station", ...toPercent(220, 310) },
  { id: "jail-1", type: "jail", name: "Town Jail", ...toPercent(480, 310) },
  { id: "hospital-1", type: "hospital", name: "Town Hospital", ...toPercent(1740, 310) },
  { id: "casino-1", type: "casino", name: "Casino", ...toPercent(200, 780) },
  { id: "graveyard-1", type: "graveyard", name: "Town Graveyard", ...toPercent(1550, 160) },
  { ...moonrise },
];
