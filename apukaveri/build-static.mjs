import { createHash } from "node:crypto";
import { copyFile, mkdir, rm, writeFile, readFile } from "node:fs/promises";

// Workers Builds runs its deploy command (including remote migrations) after a successful build.
if (process.env.WORKERS_CI === "1" || process.env.WORKERS_CI_BUILD_UUID) {
  throw Error("Automatic Workers Builds releases disabled. See MANUAL_RELEASE.md.");
}

const root = new URL("./", import.meta.url);
const server = process.argv.includes("--server");
const callsRC=process.argv.includes("--calls-rc");
if(callsRC&&!server)throw Error("--calls-rc requires --server");
const classic=callsRC?await (await import("./compat/build.mjs")).classicClient(root):null;
const output = new URL(server ? "./server-build/" : "./public-build/", root);
await mkdir(output, { recursive: true });
const files = [
  "index.html", "account.html", "account.webmanifest", "account-worker.js", "profile-languages.mjs", "service-categories.mjs", "profile-tools.mjs", "availability.mjs", "helper-profile.js", "location-select.mjs", "finnish-cities.mjs", "logo.svg", "icon192.png", "icon512.png"
];
if (server) files.push(
  "dispatch.html",
  "business-review-reasons.mjs", "availability-calendar.mjs", "registration-terms.mjs", "sandbox.html", "sandbox.mjs", "order-chat-ui.mjs", "translation-policy.mjs", "theme.mjs", "admin.html", "owner.mjs", "legal-countries.mjs",
  "helsinki.mjs", "manifest.webmanifest", "sw.js"
);
// A successful compile alone does not guarantee that the private pilot serves its imports.
if (server) {
  const cloud=await readFile(new URL("server/cloud.mjs",root),"utf8");
  const push=await readFile(new URL("server/pilot-push.mjs",root),"utf8");
  const routes=name=>{
    const match=cloud.match(new RegExp("const "+name+" = new Set\\(\\[([\\s\\S]*?)\\]\\)"));
    if(!match)throw Error("Cannot verify "+name);
    return new Set([...match[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
  };
  const pilot=routes("pilotPaths"),publicRoutes=routes("publicPaths");
  const shellMatch=push.match(/const SHELL_FILES=\[([^\]]+)\]/);
  if(!shellMatch)throw Error("Cannot verify offline shell");
  const shell=new Set([...shellMatch[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
  const checked=new Set();
  async function verifyImports(file, offline=true){
    if(checked.has(file))return;
    checked.add(file);
    if(!files.includes(file)||!pilot.has("/"+file)||!publicRoutes.has("/"+file)||(offline&&!shell.has(file)))
      throw Error("Application module missing from build, pilot routes or offline shell: "+file);
    const source=await readFile(new URL(file,root),"utf8");
    for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*)["']\.\/([^"']+\.mjs)["']/g))
      await verifyImports(m[1],offline);
  }
  await verifyImports("sandbox.mjs");
  await verifyImports("owner.mjs",false);
  console.log("Verified pilot application dependencies: "+checked.size);
}
await Promise.all(files.map(file => copyFile(new URL(file, root), new URL(file, output))));
if (server) {
  // Fingerprint the actual shell resources, not the build time or a manually maintained number.
  const hash=createHash("sha256");
  for (const file of [...files].sort()) {
    hash.update(file+"\0");hash.update(await readFile(new URL(file,root)));hash.update("\0");
  }
  if(classic)hash.update("classic-client-v1\0").update(classic);
  const version=hash.digest("hex").slice(0,20);
  let html=await readFile(new URL("sandbox.html",root),"utf8");
  if(classic){
    const moduleTag='<script type="module" src="sandbox.mjs"></script>';
    if(html.split(moduleTag).length!==2)throw Error("Expected one cabinet entry");
    html=html.replace(moduleTag,'<script defer src="sandbox.mjs"></script>');
  }
  const marker='<meta name="apukaveri-release" content="dev">';
  if(!html.includes(marker))throw Error("Missing application release marker");
  await writeFile(new URL("sandbox.html",output),html.replace(marker,'<meta name="apukaveri-release" content="'+version+'">').replace('src="sandbox.mjs"','src="sandbox.mjs?v='+version+'"'));
  const adminHtml=await readFile(new URL("admin.html",root),"utf8");
  if(!adminHtml.includes(marker)||!adminHtml.includes('src="/owner.mjs"'))throw Error("Missing admin release marker");
  await writeFile(new URL("admin.html",output),adminHtml.replace(marker,'<meta name="apukaveri-release" content="'+version+'">').replace('src="/owner.mjs"','src="/owner.mjs?v='+version+'"'));
  // Version local static imports, so a fresh shell cannot reuse older module URLs.
  for(const file of files.filter(f=>f.endsWith(".mjs"))){
    if(classic&&file==="sandbox.mjs"){await writeFile(new URL(file,output),classic);continue;}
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
