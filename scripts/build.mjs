import { mkdir, copyFile, cp, rm } from "node:fs/promises";
// Ship only the browser application, never tests, source-control data or tooling.
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "styles.css", "modern.css"])
  await copyFile(file, `dist/${file}`);
await cp("src", "dist/src", { recursive: true });
console.log("Static game built in dist/");

// A fixed-size player review on the protected preview only. Keep the
// simulation and its ordinary entry point identical to the release build.
if (process.env.VERCEL_ENV === "preview") {
  const { readFile, writeFile } = await import("node:fs/promises");
  const { parkStreet } = await import("./park-street.mjs");
  await writeFile("dist/park-street.json", JSON.stringify(parkStreet({quiet:true})));
  await copyFile("scripts/review.html", "dist/review.html");
  await copyFile("scripts/review.js", "dist/review.js");
  const page = await readFile("index.html", "utf8");
  await writeFile("dist/review-town.html", page.replace('src="src/app.js"', 'src="review.js"'));
}
