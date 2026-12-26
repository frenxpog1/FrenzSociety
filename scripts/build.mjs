import { mkdir, copyFile, cp, rm } from "node:fs/promises";
// Ship only the browser application, never tests, source-control data or tooling.
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "styles.css", "modern.css"])
  await copyFile(file, `dist/${file}`);
await cp("src", "dist/src", { recursive: true });
console.log("Static game built in dist/");

// The test town and size controls belong only to hosted previews.
if (process.env.VERCEL_ENV === "preview") {
  const { readFile, writeFile } = await import("node:fs/promises");
  const { parkStreet } = await import("./park-street.mjs");
  await writeFile("dist/family-town.json", JSON.stringify(parkStreet({quiet: true})));
  for (const file of ["family-review.html", "family-review.js"])
    await copyFile(`scripts/${file}`, `dist/${file}`);
  const page = await readFile("index.html", "utf8");
  await writeFile("dist/family-town.html", page.replace('src="src/app.js"', 'src="family-review.js"'));
}
