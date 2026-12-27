import { readFileSync } from "node:fs";
import { posix } from "node:path";

// Reuse only the four illustrated toolbar tiles already embedded in Moonrise.
// No extra request, duplicate source asset, or practice JS in the regular town.
export function withToolArt(css, moonrise) {
  const match = moonrise.match(/\.tool-art\s*\{[^}]*?url\("(data:image\/webp;base64,[\w+/=]+)"\)/);
  if (!match) throw new Error("Missing Moonrise toolbar illustration");
  return css + '\n.moonrise-art {background-image:url("' + match[1] + '")}\n.moonrise-art use {display:none}\n';
}

// Traverse the town's static imports and literal dynamic imports. Do not
// publish every file left in src/ by a local art or recording workflow.
export function townAssets() {
  const files = new Set(["styles.css", "modern.css", "street.css", "src/vendor/THREE-LICENSE.txt"]);
  function visit(file) {
    if (files.has(file)) return;
    if (!/^src\/[\w./-]+\.js$/.test(file)) throw Error("Unexpected game module " + file);
    files.add(file);
    const source = readFileSync(file, "utf8");
    for (const [, path] of source.matchAll(/\b(?:from|import)\s*(?:\(\s*)?["'](\.[^"']+)["']/g))
      visit(posix.join(posix.dirname(file), path));
  }
  visit("src/app.js");
  return files;
}
