import { cp, mkdir, access } from "node:fs/promises";
import path from "node:path";

const standalone = path.resolve(".next/standalone");
const staticSource = path.resolve(".next/static");

async function exists(dir) {
  try {
    await access(dir);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(standalone))) {
  throw new Error("Next.js standalone folder not found!");
}

if (!(await exists(staticSource))) {
  throw new Error("Next.js static folder not found!");
}

// Copy CSS and JavaScript assets
const staticDestination = path.join(
  standalone,
  ".next",
  "static"
);

await mkdir(path.dirname(staticDestination), {
  recursive: true
});

await cp(staticSource, staticDestination, {
  recursive: true,
  force: true
});

// Copy public assets
const publicSource = path.resolve("public");

if (await exists(publicSource)) {
  await cp(
    publicSource,
    path.join(standalone, "public"),
    {
      recursive: true,
      force: true
    }
  );
}

console.log("Standalone assets copied successfully!");