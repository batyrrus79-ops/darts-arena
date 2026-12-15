import {execFileSync} from "node:child_process";
execFileSync("python3",["guide/prepare.py"],{stdio:"inherit"});
import {build} from 'esbuild';
import {cpSync, mkdirSync} from 'node:fs';
mkdirSync('build/assets',{recursive:true});
cpSync('mobile/index.html','build/assets/index.html');
await build({entryPoints:['mobile/main.tsx'],bundle:true,loader:{'.md':'text'},jsx:'automatic',minify:true,target:'chrome100',define:{'process.env.NEXT_PUBLIC_ARENA_OFFLINE':'"true"'},outfile:'build/assets/app.js'});
