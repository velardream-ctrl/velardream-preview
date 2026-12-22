import {build,version} from "esbuild";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";

export async function classicClient(root){
 if(version!=="0.25.12")throw Error("Expected esbuild 0.25.12");
 const source=await readFile(new URL("sandbox.mjs",root),"utf8");
 const marker='try {\n  if (location.protocol === "https:" && navigator.onLine!==false)';
 const at=source.indexOf(marker);
 if(at<0||at!==source.lastIndexOf(marker))throw Error("Review application startup before bundling");
 // Preserve initialization order without requiring top-level await in Safari 12.
 const entry=source.slice(0,at)+"\nasync function bootCabinet(){\n"+source.slice(at)+"\n}\nvoid bootCabinet();\n";
 const shim=await readFile(new URL("browser.js",import.meta.url),"utf8");
 const result=await build({
  stdin:{contents:entry,sourcefile:"sandbox.mjs",resolveDir:fileURLToPath(root)},
  platform:"browser",target:"safari12",format:"iife",bundle:true,write:false,
  define:{globalThis:"window"},banner:{js:'"use strict";\n'+shim},legalComments:"inline",
  charset:"utf8",metafile:true,logLevel:"silent"
 });
 if(result.warnings.length||result.outputFiles.length!==1||Object.values(result.metafile.outputs).some(o=>o.imports.length))
  throw Error("Client bundle must be self-contained: "+JSON.stringify(result.warnings));
 const code=result.outputFiles[0].text;
 new Function(code); // Parse the emitted classic script without executing it.
 return code;
}
