import { createHash } from "node:crypto";
import { copyFile, mkdir, rm, writeFile, readFile } from "node:fs/promises";

const root = new URL("./", import.meta.url);
const server = process.argv.includes("--server");
const output = new URL(server ? "./server-build/" : "./public-build/", root);
await mkdir(output, { recursive: true });
const files = [
  "index.html", "account.html", "account.webmanifest", "account-worker.js", "profile-languages.mjs", "service-categories.mjs", "profile-tools.mjs", "availability.mjs", "helper-profile.js", "location-select.mjs", "finnish-cities.mjs", "logo.svg", "icon192.png", "icon512.png"
];
if (server) files.push(
  "dispatch.html",
  "registration-terms.mjs", "sandbox.html", "sandbox.mjs", "order-chat-ui.mjs", "theme.mjs", "admin.html", "owner.mjs",
  "helsinki.mjs", "manifest.webmanifest", "sw.js"
);
await Promise.all(files.map(file => copyFile(new URL(file, root), new URL(file, output))));
if (server) {
  // Fingerprint the actual shell resources, not the build time or a manually maintained number.
  const hash=createHash("sha256");
  for (const file of [...files].sort()) {
    hash.update(file+"\0");hash.update(await readFile(new URL(file,root)));hash.update("\0");
  }
  const version=hash.digest("hex").slice(0,20);
  const html=await readFile(new URL("sandbox.html",root),"utf8");
  const marker='<meta name="apukaveri-release" content="dev">';
  if(!html.includes(marker))throw Error("Missing application release marker");
  await writeFile(new URL("sandbox.html",output),html.replace(marker,'<meta name="apukaveri-release" content="'+version+'">').replace('src="sandbox.mjs"','src="sandbox.mjs?v='+version+'"'));
  // Version local static imports, so a fresh shell cannot reuse older module URLs.
  for(const file of files.filter(f=>f.endsWith(".mjs"))){
    const source=await readFile(new URL(file,root),"utf8");
    const versioned=source.replace(/(\bfrom\s*|\bimport\s*)(["'])(\.\/[^"'?]+\.mjs)\2/g,(all,prefix,quote,relative)=>files.includes(relative.slice(2))?prefix+quote+relative+"?v="+version+quote:all);
    await writeFile(new URL(file,output),versioned);
  }
  await writeFile(new URL("release.json",output),JSON.stringify({version}));
}

if (!server) {
  const retired = ["dispatch.html"];
  await Promise.all(retired.map(file => rm(new URL(file, output), { force: true })));
  await writeFile(new URL("_redirects", output),
    "/dispatch.html / 302\n/dispatch / 302\n");
}
