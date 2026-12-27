# Frenz Society · Banwa

**Development status** · Playable prototype in active development

## Abstract

Frenz Society is a top-down browser sandbox about a town and the people who live in it. Residents make their own decisions as they work, eat, rest, spend money, and form relationships. Their needs, jobs and finances shape the day. A hungry worker might order lunch at the café, a job seeker might take a paid shift in Town Square, and an officer on night patrol might respond to a nearby robbery.

You guide the neighborhood by observing residents, checking how the town is doing, welcoming newcomers, and placing buildings where they can serve the community. Follow one person to see how their day unfolds, or zoom out and look for shared problems such as crowded homes and a shortage of jobs. Optional community goals give you reasons to improve housing, meals, happiness and friendships at your own pace. The default view uses an orthographic 3D camera, original procedural models and a bundled copy of Three.js. The classic Canvas map is also available.

## Explore Banwa

Run `npm start` and open [the development town](http://127.0.0.1:8000/). The hosted links below open the published version, which can differ from this checkout.

Open **Scenes** on the bottom toolbar to start a separate practice town. Practice sets up the cast, location and time. Movement, restaurant service, incident outcomes and catch rolls use the normal simulation. It never autosaves over your town. Reload a scene to repeat it. With a resident selected, the portrait button beside **Profile** switches camera distance.

| Scene | What to watch |
| --- | --- |
| A call for help | Faye calls police. The officer has to reach the hold-up. Surrender, arrest and an exchange of shots are possible. You can review the call in the journal. |
| Ride to jail | Follow Hana from a roadside arrest to the back seat of Officer Ari's patrol car and into Town Jail. |
| Night patrol | Cleo carries a flashlight. The beam follows the hand. |
| At the altar | Friends of both partners fill the pews. Ordinary weddings wait for the couple to arrive. |
| Flowers for Ola | Family and close friends bring flowers to a grave. |
| One more cast | Faye casts from the landing and can sell a tilapia. Only one angler can use the landing at a time. |
| Lunch rush and Back home | Watch the cooks prepare orders or look inside a household. |

In a regular town, select an available adult under **Residents** and choose **Go fishing at the mill**. The action appears outside work when the resident has time and energy, the landing is free and the mill is intact. Neighbors also plan their own visits at 7 AM and 5 PM.

## Current features

| System | What's playable now |
| --- | --- |
| Living residents | Residents have individual needs, money, jobs, personalities and routines. They can make friends, argue, form couples, raise children, get sick and grow older. The town has a school, hospital, church, casino and graveyard alongside homes and workplaces. |
| 3D town | Explore the market, fountain, gardens, ponds, playgrounds, courtyards and riverbank. Toggle roofs and furnished cutaways. Residents have matching portraits and distinct poses for walking, running, working, cooking, eating, sleeping and sweeping. |
| Getting around | Residents walk, cycle, drive or take the Route 01 jeepney. A paid driver runs a four-stop loop from 06:00 to 18:00. Up to eight residents can ride at once. |
| Conversations and reactions | Follow a conversation as the speakers take turns. Facial expressions, speech bubbles and short quotes show how people react to a robbery or a casino result. |
| Work and the economy | Residents earn wages, pay taxes and daily expenses, and can receive promotions. Offices recruit eligible job seekers into vacancies. Hungry workers can take shifts to afford food, and eligible job seekers can earn $8 maintaining Town Square when the treasury has funds. The town can redistribute treasury funds, and the casino has its own bankroll. |
| Staffed café | Customers travel to the café, queue, order from a server, wait for a cook, collect their food and eat at a table. Payment happens once. Customers still travelling cannot hold up the queue. |
| Police and crime | Robberies play out between nearby outdoor residents. After an arrest or surrender, the responding officer puts the suspect in the back of a patrol car, drives to Town Jail and escorts them inside before returning to duty. Follow either resident to watch the ride. An ordinary surrender keeps the victim's money safe and leads to three days in jail. Night patrols carry directional flashlights. |
| Construction and interiors | Place homes, offices, schools and churches with a lot preview and placement checks. Inspect who's present, who's coming, housing capacity, staff, vacancies and café orders. Select Willow, Coastal or Terracotta finishes for homes. |
| Observation and progress | Follow a resident with a close camera that shows their current activity. Review town statistics and live goals in **Town**, and read conversations and major events in **Journal**. |
| Time and saves | Pause, resume, change speed, or step by an hour or day. The town autosaves locally and supports portable JSON saves and backup recovery. |

## How to play

### Start the game

[Open Banwa](https://frenzsociety.vercel.app/) to resume your town. For the original dance terrace choose **Map → Moonrise practice**, [open Moonrise directly](https://frenzsociety.vercel.app/Willow-Creek-Moonrise.html) or double-click **Play Willow Creek.command** on macOS. The terrace opens at 20:00 in a practice town. Select a dancer and choose **Change move**. Reloading restarts the party and leaves your saved town untouched.

To continue your game, return to the original tab. From a standalone visit choose **Open my town** or [open Banwa](https://frenzsociety.vercel.app/town.html) directly. A [2D view](https://frenzsociety.vercel.app/town.html?view=2d) is available too.

Saves are kept in the browser on the site where you played. To move a town from a local preview, choose **Settings → Download save** in the old game, then **Settings → Load save** on the live site.

[Try a practice town](https://frenzsociety.vercel.app/?demo=1) to explore without touching your saved town. Practice sessions start over on reload.

### Take a walk

Press **M** or tap the round compass to open the town map. Tap a spot or choose a district to move there. The red dot on the compass marks the camera center or the person you're following.

In the evening practice town, select **Visit** on the Park Street ticket. Choose **Listen in** to read Eli and Faye's conversation, then pick one of them to follow on the walk home.

Choose **Follow** beside the suggested resident to start watching someone in town. The camera lowers as it approaches. **Walking pace** temporarily sets the whole scene to 0.3×. You can switch it off on the follow panel, choose a different speed, or return to the previous view. Following from the resident list keeps a paused game paused.

Open **Profile** to see up to three personal moments from the town journal. Only recorded lines appear. Old moments disappear when they leave the journal. Use **Map → Cinematic** to hide controls and tap the map to bring them back.

### Dance at Moonrise

In the town, open **Map → Moonrise** between 18:00 and midnight. Residents can head to the river after work and dinner. Guests line up at the velvet rope. The guard checks each pass, then waves the guest through. Up to ten dancers and one DJ perform while four guests chat and sip drinks at the terrace tables. Click a dancer and choose **Change move** to cycle through Side Step, Disco Point, Shuffle and Overhead Clap.

**Map → Dance night** opens a separate practice town at 20:00. Reload to restart the party. **Play my music** lets you choose audio from your device. The file stays in your tab, and playback pauses when you leave the club view or pause the town. The lights respond to bass on supported browsers. Without audio, the dancers and lights follow the town clock.

### Catch a moment

Press **Resume** on a restored town. At normal speed an hour takes about 28 seconds of active play. Switching to a hidden tab freezes the simulation. Use normal speed to watch the day unfold. Use walking pace to study a trip up close. The hour and day shortcuts skip travel.

- Choose **Watch** on a live alert to follow the resident. Once a scene ends, **Read** opens the saved account.
- Open **Journal → Highlights** to find the latest 60 highlights, including missed alerts. Filter by topic or unread status, expand a conversation or follow someone involved.
- Enable **Pause on robberies and casino results** in Highlights to stop the clock at a robbery threat or a casino result. Press **Resume** when you're ready.
- Choose **Map → Jeepney** to follow the driver. Tap a rider's name on the follow card to stay with them when they get off. **Map → Casino** takes you to the casino.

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
| Inspect buildings | Select a building on the map or use **Town → Inspect a building**. Try **Show exterior** or **Back to town** in the building profile. Use **Labels** and **Interiors** in Map tools to adjust the map view. |
| Place a building | Click or tap a lot. With the map focused, arrow keys move the preview, **Shift** moves it farther, **Enter** confirms, and **Escape** cancels. |
| Change time | Press the round button beside the clock to pause or resume. Select **Paused** or the current speed for **1×**, **3×**, **10×**, **+1 hour** and **+1 day**. **Space** toggles pause when the map is focused. |

### Save and return

The town autosaves in your browser and restores paused. Use **Settings → Save now** to save immediately, **Download save** to export a JSON file, **Load save** to import it, or **Restore backup** to recover an earlier save. Exporting lets you move your town between devices. Clearing your browser's site data removes the local saves.

Banwa reads a Willow Creek v1 town when no v2 save or backup exists. Autosave writes a separate v2 pair. Returning to Willow Creek restores the last v1 town. Later changes in either version stay in that version. Use Download save to keep additional copies. The older game cannot import v2 files.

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

Serve `dist/` on a static host for the production build. The homepage and `/town.html` serve identical Banwa pages and share saves on the same origin. Use `?demo=1` for a temporary town. The standalone Moonrise practice lives at `/Willow-Creek-Moonrise.html`. Vercel and the local server keep the old `/?demo=1&scene=party` link there, while `/town.html?demo=1&scene=party` opens Banwa’s Dance night. Run `npm run dev -- --dist` to preview the build and its redirect locally. The build follows the game's module imports and includes the [Three.js license](src/vendor/THREE-LICENSE.txt).

The checks cover the simulation, 3D geometry, cutaway visibility, camera alignment, construction and save restoration. See [Rendering and design notes](RENDERING.md) for research and technical decisions.

| Area | Files |
| --- | --- |
| App shell and controls | `index.html`, `styles.css`, `modern.css`, `street.css`, `src/app.js`, `src/ui.js` |
| Resident decisions and money | `src/simulation.js`, `src/economy.js`, `src/employment.js` |
| Movement, café and crime | `src/navigation.js`, `src/movement.js`, `src/activities.js`, `src/crime.js` |
| Transport and street encounters | `src/transit.js`, `src/neighborhood.js` |
| Conversations and highlights | `src/dialogue.js`, `src/bubbles.js`, `src/moments.js`, `src/stories.js` |
| 3D models and lighting | `src/diorama/`, `src/vendor/` |
| Camera, Canvas art and animation | `src/world.js`, `src/characters.js`, `src/room-art.js`, `src/animation.js` |
| Saves and regression checks | `src/persistence.js`, `tests/` |

See [REVIEW.md](REVIEW.md) for completed updates and verification, and [ART_DIRECTION.md](ART_DIRECTION.md) for the visual design.
