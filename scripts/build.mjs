import { hostedPractice } from "./practice.mjs";
import { townAssets, withToolArt } from "./town-assets.mjs";
import { dirname } from "node:path";
import { mkdir, copyFile, readFile, rm, writeFile } from "node:fs/promises";

// Keep the regular game on the same origin so it can still read existing saves.
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
const scene = "Willow-Creek-Moonrise.html";
const moonrise = await readFile(scene, "utf8");
await copyFile("index.html", "dist/index.html");
await copyFile("index.html", "dist/town.html");
for (const file of townAssets()) {
  const destination = `dist/${file}`;
  await mkdir(dirname(destination), { recursive: true });
  if (file === "modern.css") {
    await writeFile(destination, withToolArt(await readFile(file, "utf8"), moonrise));
  } else await copyFile(file, destination);
}

// Only the hosted version of the standalone scene has a way back to the town.
await writeFile(`dist/${scene}`, hostedPractice(moonrise));
console.log("Banwa and Moonrise practice built in dist/");
