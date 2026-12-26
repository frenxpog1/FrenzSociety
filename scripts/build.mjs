import { mkdir, copyFile, cp, readFile, rm, writeFile } from "node:fs/promises";

// Keep the regular game on the same origin so it can still read existing saves.
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await copyFile("index.html", "dist/town.html");
for (const file of ["styles.css", "modern.css"])
  await copyFile(file, `dist/${file}`);
await cp("src", "dist/src", { recursive: true });

// Only the hosted version of the standalone scene has a way back to the town.
const scene = "Willow-Creek-Moonrise.html";
const moonrise = await readFile(scene, "utf8");
const map = '<div class="map-index">';
if (!moonrise.includes(map)) throw new Error("Moonrise Map menu is missing");
const hosted = moonrise.replace(map, `${map}
              <a href="town.html" style="display:inline-block;padding:8px 0;color:var(--brass)">Open saved town</a>`);
await writeFile("dist/index.html", hosted);
await copyFile("dist/index.html", `dist/${scene}`);
console.log("Moonrise and Willow Creek built in dist/");
