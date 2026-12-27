import { hostedPractice } from "./practice.mjs";
import { townAssets } from "./town-assets.mjs";
import { dirname } from "node:path";
import { mkdir, copyFile, readFile, rm, writeFile } from "node:fs/promises";

// Keep the regular game on the same origin so it can still read existing saves.
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await copyFile("index.html", "dist/town.html");
for (const file of townAssets()) {
  const destination = `dist/${file}`;
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(file, destination);
}

// Only the hosted version of the standalone scene has a way back to the town.
const scene = "Willow-Creek-Moonrise.html";
const moonrise = await readFile(scene, "utf8");
const hosted = hostedPractice(moonrise);
await writeFile("dist/index.html", hosted);
await copyFile("dist/index.html", `dist/${scene}`);
console.log("Moonrise and Willow Creek built in dist/");
