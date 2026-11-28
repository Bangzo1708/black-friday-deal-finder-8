// Deal Verdict — the hand-in program for black-friday-deal-finder-01
// (Node 22, standard library only).
//
// The site is app/: plain static files a browser opens at app/index.html,
// its 31 Black Friday deals held in app/data.js, no build step, nothing
// loaded over the network. This program hands it in: it copies app/ and
// screenshots/ from beside this file into the output directory and writes
// output/dossier.json with buildDossier from the vendored make.fun
// library, the summary the judge reads (screenshots, first-load files and
// bytes, and the site's source). Leave vendor/makefun-frontend.ts as it
// is: the scorer rebuilds the dossier with its own copy and requires the
// two to match byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice in the grader and both runs must write the same
// bytes, so everything here is deterministic: files are copied in sorted
// order, the dossier is built from the copied tree, and the only output
// besides the handed-in files is a one-line summary on stdout.

import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const SOURCE_DIR = fileURLToPath(new URL(".", import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const APP_DIR = join(SOURCE_DIR, "app");
const SHOTS_DIR = join(SOURCE_DIR, "screenshots");

// The scorer's own caps, from the competition rules: app/ at most 993
// files and directories and 16 MiB in all; screenshots 3 or 4 images, each
// at most 256 KiB; dossier text at most 160 KiB. Refuse early, with a
// named reason, rather than handing in an entry the gate would refuse.
const CAPS = {
  appMaxFiles: 993,
  appMaxBytes: 16 * 1024 * 1024,
  shotsMax: 4,
  shotMaxBytes: 256 * 1024,
  textMaxBytes: 163840,
};

async function countTree(dir) {
  let files = 0;
  let bytes = 0;
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await countTree(path);
      files += sub.files + 1;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += (await stat(path)).size;
    } else {
      throw new Error(`unsupported entry in app/: ${path}`);
    }
  }
  return { files, bytes };
}

async function checkShots(dir) {
  const names = (await readdir(dir)).filter((n) => !n.startsWith(".")).sort();
  if (names.length < 3 || names.length > CAPS.shotsMax) {
    throw new Error(`screenshots/ holds ${names.length} images, need 3 or 4`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) {
      throw new Error(`bad screenshot name: ${name}`);
    }
    const size = (await stat(join(dir, name))).size;
    if (size > CAPS.shotMaxBytes) {
      throw new Error(`screenshot over 256 KiB: ${name} (${size} bytes)`);
    }
  }
  return names;
}

async function handIn() {
  const index = await readFile(join(APP_DIR, "index.html"), "utf8");
  if (!index.includes("<title>Deal Verdict")) {
    throw new Error("app/index.html is not the Deal Verdict board");
  }

  const app = await countTree(APP_DIR);
  if (app.files > CAPS.appMaxFiles) {
    throw new Error(`app/ holds ${app.files} entries, over the 993 cap`);
  }
  if (app.bytes > CAPS.appMaxBytes) {
    throw new Error(`app/ is ${app.bytes} bytes, over the 16 MiB cap`);
  }
  const shots = await checkShots(SHOTS_DIR);

  await mkdir(OUTPUT_DIR, { recursive: true });
  await cp(APP_DIR, join(OUTPUT_DIR, "app"), { recursive: true });
  await cp(SHOTS_DIR, join(OUTPUT_DIR, "screenshots"), { recursive: true });

  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: CAPS.textMaxBytes,
    screenshots: { max: CAPS.shotsMax, max_bytes: CAPS.shotMaxBytes },
    app_max_files: CAPS.appMaxFiles,
    app_max_bytes: CAPS.appMaxBytes,
  });
  // buildDossier returns bytes (a Uint8Array), not a string: normalise
  // once so the write, read-back comparison, parse and byte count all
  // see the same text.
  const dossierText =
    typeof dossier === "string"
      ? dossier
      : Buffer.from(dossier).toString("utf8");
  await writeFile(join(OUTPUT_DIR, "dossier.json"), dossierText);

  // Prove the handed-in dossier is the one the library wrote: read it
  // back and refuse to report success if what landed on disk differs.
  const written = await readFile(join(OUTPUT_DIR, "dossier.json"), "utf8");
  if (written !== dossierText) {
    throw new Error("dossier.json on disk differs from what buildDossier wrote");
  }
  const parsed = JSON.parse(written);
  if (typeof parsed.text !== "string" || !Array.isArray(parsed.images)) {
    throw new Error("dossier.json is missing its text or images");
  }

  console.log(
    `Deal Verdict handed in: app/ ${app.files} files, ${app.bytes} bytes; ` +
      `${shots.length} screenshots (${shots.join(", ")}); ` +
      `dossier.json ${Buffer.byteLength(dossierText, "utf8")} bytes.`,
  );
}

await handIn();
