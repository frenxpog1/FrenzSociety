# Frenz Society · Willow Creek

**Development status** · Playable prototype in active development

## Abstract

Frenz Society is a top-down browser sandbox about a town and the people who live in it. Residents make their own decisions as they work, eat, rest, spend money, and form relationships. Their needs, jobs and finances shape the day. A hungry worker might order lunch at the café, a job seeker might take a paid shift in Town Square, and an officer on night patrol might respond to a nearby robbery.

You guide the neighborhood by observing residents, checking how the town is doing, welcoming newcomers, and placing buildings where they can serve the community. Follow one person to see how their day unfolds, or zoom out and look for shared problems such as crowded homes and a shortage of jobs. Optional community goals give you reasons to improve housing, meals, happiness and friendships at your own pace. The default view uses an orthographic 3D camera, original procedural models and a bundled copy of Three.js. The classic Canvas map is also available.

## Current features

| System | What's playable now |
| --- | --- |
| Living residents | Residents have individual needs, money, jobs, personalities and routines. They can make friends, argue, form couples, raise children, get sick and grow older. The town has a school, hospital, church, casino and graveyard alongside homes and workplaces. |
| 3D town | Explore the market, fountain, gardens, ponds, playgrounds, courtyards and riverbank. Toggle roofs and furnished cutaways. Residents have matching portraits and distinct poses for walking, running, working, cooking, eating, sleeping and sweeping. |
| Getting around | Residents walk, cycle, drive or take a bus. A paid driver runs a four-stop loop from 06:00 to 18:00. Up to eight residents can ride at once. |
| Conversations and reactions | Follow a conversation as the speakers take turns. Facial expressions, speech bubbles and short quotes show how people react to a robbery or a casino result. |
| Work and the economy | Residents earn wages, pay taxes and daily expenses, and can receive promotions. Offices recruit eligible job seekers into vacancies. Hungry workers can take shifts to afford food, and eligible job seekers can earn $8 maintaining Town Square when the treasury has funds. The town can redistribute treasury funds, and the casino has its own bankroll. |
| Staffed café | Customers travel to the café, queue, order from a server, wait for a cook, collect their food and eat at a table. Payment happens once. Customers still travelling cannot hold up the queue. |
| Police and crime | Robberies play out between nearby outdoor residents, and available officers travel to intervene. A robber can surrender peacefully. An ordinary surrender keeps the victim's money safe and leads to three days in jail. A failed attempt lets the resident return to their routine. Night patrols carry directional flashlights. |
| Construction and interiors | Place homes, offices, schools and churches with a lot preview and placement checks. Inspect who's present, who's coming, housing capacity, staff, vacancies and café orders. Select Willow, Coastal or Terracotta finishes for homes. |
| Observation and progress | Follow a resident with a close camera that shows their current activity. Review town statistics and live goals in **Town**, and read conversations and major events in **Journal**. |
| Time and saves | Pause, resume, change speed, or step by an hour or day. The town autosaves locally and supports portable JSON saves and backup recovery. |

## How to play

### Start the game

[Play Moonrise](https://frenzsociety.vercel.app/) or double-click **Play Willow Creek.command** on macOS. The terrace opens at 20:00 in a practice town. Select a dancer and choose **Change move**. Reloading restarts the party and leaves your saved town untouched.

To continue your game, choose **Map → Open saved town** or [open Willow Creek](https://frenzsociety.vercel.app/town.html) directly. A [2D view](https://frenzsociety.vercel.app/town.html?view=2d) is available too.

Saves are kept in the browser on the site where you played. To move a town from a local preview, choose **Settings → Download save** in the old game, then **Settings → Load save** on the live site.

[Try a practice town](https://frenzsociety.vercel.app/?demo=1) to explore without touching your saved town. Practice sessions start over on reload.

### Take a walk

Choose **Follow** beside the suggested resident to start watching someone in town. The camera lowers as it approaches. **Walking pace** temporarily sets the whole scene to 0.3×. You can switch it off on the follow panel, choose a different speed, or return to the previous view. Following from the resident list keeps a paused game paused.

Open **Profile** to see up to three personal moments from the town journal. Only recorded lines appear. Old moments disappear when they leave the journal. Use **Map → Cinematic** to hide controls and tap the map to bring them back.

### Catch a moment

Press **Resume** on a restored town. At normal speed an hour takes about 28 seconds of active play. Switching to a hidden tab freezes the simulation. Use normal speed to watch the day unfold. Use walking pace to study a trip up close. The hour and day shortcuts skip travel.

- Choose **Watch** on a live alert to follow the resident. Once a scene ends, **Read** opens the saved account.
- Open **Journal → Highlights** to find the latest 60 highlights, including missed alerts. Filter by topic or unread status, expand a conversation or follow someone involved.
- Enable **Pause on robberies and casino results** in Highlights to stop the clock at a robbery threat or a casino result. Press **Resume** when you're ready.
- Choose **Map → Bus** to follow the driver. Tap a rider's name on the follow card to stay with them when they get off. **Map → Casino** takes you to the casino.

### Your first day

1. **Watch someone work.** Click a living resident on the map or choose one in **Residents**. The camera follows them, and the follow card shows their activity. Open **Profile** for needs, work, relationships and recent memories.
2. **Look inside the café.** Use **Map → Café**, then select the building to inspect it. Watch orders move from the counter to the kitchen and tables as time passes.
3. **Pick a town goal.** Open **Town** to see current housing, meal, happiness and friendship goals. The progress changes as residents go through their day.
4. **Expand the neighborhood.** Open **Build**, choose a home, office, school or church, and select a lot. Green means the lot is clear. Use **Find open lot** for a suggestion, then confirm with **Build here**. Construction is free in the current sandbox. You can also choose **Welcome a neighbor** in the Build panel.
5. **See what changed.** Let time run or step forward, then inspect a building or open **Journal**. Check who moved in, where people are working, or what happened while you were following someone.

### Controls

| Action | Mouse, touch or keyboard |
| --- | --- |
| Pan and zoom | Drag the map. Scroll or use **+ / −** to zoom. With the map focused, arrow keys pan and **Home** resets the view. |
| Follow or stop | Select a living resident on the map, in **Residents**, or in a building profile. Drag the map, press **Escape**, or use **×** on the follow card to stop. |
| Inspect buildings | Select a building on the map or use **Town → Inspect a building**. Try **Show exterior** or **Back to town** in the building profile. Use **Labels** and **All interiors** in Map tools to adjust the map view. |
| Place a building | Click or tap a lot. With the map focused, arrow keys move the preview, **Shift** moves it farther, **Enter** confirms, and **Escape** cancels. |
| Change time | Use the pause button or speed arrows. The clock arrow opens **+1 hour** and **+1 day**. **Space** toggles pause when the map is focused. **Settings** controls speed, event pauses, lifespan and starting population. |

### Save and return

The town autosaves in your browser and restores paused. Use **Settings → Save now** to save immediately, **Download save** to export a JSON file, **Load save** to import it, or **Restore backup** to recover an earlier save. Exporting lets you move your town between devices. Clearing your browser's site data removes the local saves.

## Development roadmap

The game is in active development. These are planned improvements and longer-term ideas.

| Priority | Planned feature or improvement | What it would add |
| --- | --- | --- |
| Near term | **Crowd movement and furniture clearance** | Better spacing on narrow paths, at doors and in queues, plus routes that take furniture footprints into account. |
| Near term | **Simulation balance and reliability** | Improve aging, household costs, food recovery, wages and the pace of major events. Keep existing towns readable as saves evolve. |
| Near term | **Animation, UI and mobile polish** | More visible everyday activities, clearer feedback when residents change plans, richer street detail and better performance in busy scenes. |
| Planned | **Resident stories and town progression** | Personal timelines for jobs, moves, relationships and major events. More meaningful community milestones and choices about how the town grows. |
| Planned | **Furniture and home upgrades** | Place and rotate furniture, expand homes, and give residents usable paths to beds, seats and workstations after a layout change. |
| Longer term | **Traffic and parking** | Vehicle ownership, persistent parking spaces and right-of-way at junctions. |
| Longer term | **New districts** | More room for neighborhoods and landmarks, with navigation, rendering and save support for a larger map. |

People and vehicles can overlap in tight spaces. Home finishes change the look of fixed room layouts. See [DEVELOPMENT.md](DEVELOPMENT.md) for the roadmap and implementation details.

## Project setup and testing

For local development only, use Node.js 18 or later. No package installation is required.

```bash
npm start      # Preview local changes at http://127.0.0.1:8000/
npm test       # Run the regression suite
npm run build  # Prepare the static game in dist/
```

Serve `dist/` on a static host for the production build. The checks cover the simulation, 3D geometry, cutaway visibility, camera alignment, construction and save restoration. See [Rendering and design notes](RENDERING.md) for research and technical decisions.

| Area | Files |
| --- | --- |
| App shell and controls | `index.html`, `styles.css`, `modern.css`, `src/app.js`, `src/ui.js` |
| Resident decisions and money | `src/simulation.js`, `src/economy.js`, `src/employment.js` |
| Movement, café and crime | `src/navigation.js`, `src/movement.js`, `src/activities.js`, `src/crime.js` |
| Transport and street encounters | `src/transit.js`, `src/neighborhood.js` |
| Conversations and highlights | `src/dialogue.js`, `src/bubbles.js`, `src/moments.js`, `src/stories.js` |
| 3D models and lighting | `src/diorama/`, `src/vendor/` |
| Camera, Canvas art and animation | `src/world.js`, `src/characters.js`, `src/room-art.js`, `src/animation.js` |
| Saves and regression checks | `src/persistence.js`, `tests/` |

See [REVIEW.md](REVIEW.md) for completed updates and verification, and [ART_DIRECTION.md](ART_DIRECTION.md) for the visual design.
