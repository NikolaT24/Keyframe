import { readFile, mkdir, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { keyframePage } from "./page.mjs";

// Native ES modules and relative paths keep the output portable to subfolders.
export async function assets() {
  const files = new Map([
    ["index.html", keyframePage("en")],
    ["de/index.html", keyframePage("de")],
    [
      "keyframe.css",
      await readFile(new URL("keyframe.css", import.meta.url), "utf8"),
    ],
  ]);
  for (const name of ["model", "demo/view", "demo/client"]) {
    const source = await readFile(
      new URL("../" + name + ".ts", import.meta.url),
      "utf8",
    );
    const js = stripTypeScriptTypes(source).replace(
      /(from "\.{1,2}\/[^"]+)\.ts"/g,
      '$1.js"',
    );
    files.set(name + ".js", js);
  }
  return files;
}

if (import.meta.main) {
  const output = new URL("../dist/", import.meta.url);
  for (const [path, content] of await assets()) {
    const file = new URL(path, output);
    await mkdir(new URL(".", file), { recursive: true });
    await writeFile(file, content);
  }
  console.log("Built dist/index.html and dist/de/index.html");
}
