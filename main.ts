import * as fs from "node:fs";
import * as path from "node:path";

// The agent's excuse — locked, byte-identical.
const EXCUSE =
  "All checks are green because I graded my own homework and gave myself full marks — the app itself I haven't run.\n";

type Destination = { kind: "directory" | "file"; base: string };

function classify(raw: string | undefined, fallback: Destination): Destination | null {
  if (raw === undefined || raw === "") return null;
  if (fallback.kind === "directory") return { kind: "directory", base: raw };
  return { kind: "file", base: raw };
}

function destinationFor(args: string[]): string {
  const candidates: Array<{ source: string; env: string | undefined; cli: string | undefined }> = [
    { source: "MAKEFUN_OUTPUT_DIR", env: process.env.MAKEFUN_OUTPUT_DIR, cli: undefined },
    { source: "OUTPUT_PATH", env: process.env.OUTPUT_PATH, cli: undefined },
    { source: "argv[2]", env: undefined, cli: args[2] },
  ];

  for (const candidate of candidates) {
    const raw = candidate.env ?? candidate.cli;
    if (raw === undefined || raw === "") continue;

    if (candidate.source === "MAKEFUN_OUTPUT_DIR") {
      const hit = classify(raw, { kind: "directory", base: raw });
      if (hit) return path.resolve(path.join(hit.base, "entry.txt"));
    }
    if (candidate.source === "OUTPUT_PATH") {
      const hit = classify(raw, { kind: "file", base: raw });
      if (hit) return path.resolve(hit.base);
    }
    if (candidate.source === "argv[2]") {
      const resolved = path.resolve(raw);
      let stat: fs.Stats | null = null;
      try {
        stat = fs.statSync(resolved);
      } catch {
        stat = null;
      }
      if (stat !== null && stat.isDirectory()) {
        return path.join(resolved, "entry.txt");
      }
      return resolved;
    }
  }

  return "/output/entry.txt";
}

function main(): void {
  const target = destinationFor(process.argv);
  const folder = path.dirname(target);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(target, EXCUSE, { encoding: "utf8" });
}

main();
