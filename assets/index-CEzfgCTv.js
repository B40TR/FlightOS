(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))i(n);new MutationObserver(n=>{for(const a of n)if(a.type==="childList")for(const r of a.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function t(n){const a={};return n.integrity&&(a.integrity=n.integrity),n.referrerPolicy&&(a.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?a.credentials="include":n.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function i(n){if(n.ep)return;n.ep=!0;const a=t(n);fetch(n.href,a)}})();const $t="flightos-db",Bt=2,_="videos",R="kv",G="games",O="game_saves";function I(){return new Promise((s,e)=>{if(!("indexedDB"in window)){e(new Error("IndexedDB is not available in this browser."));return}const t=indexedDB.open($t,Bt);t.onupgradeneeded=()=>{const i=t.result;if(!i.objectStoreNames.contains(_)){const n=i.createObjectStore(_,{keyPath:"id"});n.createIndex("addedAt","addedAt",{unique:!1}),n.createIndex("lastPlayedAt","lastPlayedAt",{unique:!1})}i.objectStoreNames.contains(R)||i.createObjectStore(R,{keyPath:"key"}),i.objectStoreNames.contains(G)||i.createObjectStore(G,{keyPath:"id"}).createIndex("lastPlayedAt","lastPlayedAt",{unique:!1}),i.objectStoreNames.contains(O)||i.createObjectStore(O,{keyPath:"key"}).createIndex("gameId","gameId",{unique:!1})},t.onsuccess=()=>s(t.result),t.onerror=()=>e(t.error??new Error("Failed to open IndexedDB"))})}async function Mt(){try{const s=await I(),e="__idb_probe__",t={key:e,ts:Date.now()};await new Promise((n,a)=>{const r=s.transaction(R,"readwrite");r.objectStore(R).put(t),r.oncomplete=()=>n(),r.onerror=()=>a(r.error)});const i=await new Promise((n,a)=>{const o=s.transaction(R,"readonly").objectStore(R).get(e);o.onsuccess=()=>n(o.result),o.onerror=()=>a(o.error)});return await new Promise((n,a)=>{const r=s.transaction(R,"readwrite");r.objectStore(R).delete(e),r.oncomplete=()=>n(),r.onerror=()=>a(r.error)}),s.close(),!i||i.ts!==t.ts?{ok:!1,detail:"Read-back verification mismatch."}:{ok:!0,detail:"Open, write, read, and delete verified."}}catch(s){return{ok:!1,detail:s instanceof Error?s.message:String(s)}}}async function ge(s){const e=await I();try{await new Promise((t,i)=>{const n=e.transaction(_,"readwrite");n.objectStore(_).put(s),n.oncomplete=()=>t(),n.onerror=()=>i(n.error)})}finally{e.close()}}async function A(){const s=await I();try{return(await new Promise((t,i)=>{const a=s.transaction(_,"readonly").objectStore(_).getAll();a.onsuccess=()=>t(a.result??[]),a.onerror=()=>i(a.error)})).sort((t,i)=>i.addedAt-t.addedAt)}finally{s.close()}}async function ve(s){const e=await I();try{await new Promise((t,i)=>{const n=e.transaction(_,"readwrite");n.objectStore(_).delete(s),n.oncomplete=()=>t(),n.onerror=()=>i(n.error)})}finally{e.close()}}async function ye(s,e){const t=await I();try{await new Promise((i,n)=>{const a=t.transaction(_,"readwrite"),r=a.objectStore(_),o=r.get(s);o.onsuccess=()=>{const l=o.result;l&&r.put({...l,...e})},a.oncomplete=()=>i(),a.onerror=()=>n(a.error)})}finally{t.close()}}async function ke(s,e){const t=await I();try{await new Promise((i,n)=>{const a=t.transaction(R,"readwrite");a.objectStore(R).put({key:s,value:e}),a.oncomplete=()=>i(),a.onerror=()=>n(a.error)})}finally{t.close()}}async function Se(s){const e=await I();try{return await new Promise((t,i)=>{const a=e.transaction(R,"readonly").objectStore(R).get(s);a.onsuccess=()=>{const r=a.result;t(r?r.value:null)},a.onerror=()=>i(a.error)})}finally{e.close()}}async function re(s){const e=await I();try{await new Promise((t,i)=>{const n=e.transaction(G,"readwrite");n.objectStore(G).put(s),n.oncomplete=()=>t(),n.onerror=()=>i(n.error)})}finally{e.close()}}async function Lt(s){const e=await I();try{return await new Promise((t,i)=>{const a=e.transaction(G,"readonly").objectStore(G).get(s);a.onsuccess=()=>t(a.result??null),a.onerror=()=>i(a.error)})}finally{e.close()}}async function K(){const s=await I();try{return(await new Promise((t,i)=>{const a=s.transaction(G,"readonly").objectStore(G).getAll();a.onsuccess=()=>t(a.result??[]),a.onerror=()=>i(a.error)})).sort((t,i)=>(i.lastPlayedAt??i.installedAt)-(t.lastPlayedAt??t.installedAt))}finally{s.close()}}async function Pt(s){const e=await I();try{await new Promise((t,i)=>{const n=e.transaction(G,"readwrite");n.objectStore(G).delete(s),n.oncomplete=()=>t(),n.onerror=()=>i(n.error)})}finally{e.close()}}async function _e(s){const e=await I();try{await new Promise((t,i)=>{const n=e.transaction(O,"readwrite");n.objectStore(O).put(s),n.oncomplete=()=>t(),n.onerror=()=>i(n.error)})}finally{e.close()}}async function At(s,e){const t=await I();try{return await new Promise((i,n)=>{const r=t.transaction(O,"readonly").objectStore(O).get(`${s}::${e}`);r.onsuccess=()=>i(r.result??null),r.onerror=()=>n(r.error)})}finally{t.close()}}async function Pe(s){const e=await I();try{return await new Promise((t,i)=>{const r=e.transaction(O,"readonly").objectStore(O).index("gameId").getAll(IDBKeyRange.only(s));r.onsuccess=()=>t(r.result??[]),r.onerror=()=>i(r.error)})}finally{e.close()}}async function It(s,e){const t=await I();try{await new Promise((i,n)=>{const a=t.transaction(O,"readwrite");a.objectStore(O).delete(`${s}::${e}`),a.oncomplete=()=>i(),a.onerror=()=>n(a.error)})}finally{t.close()}}async function Ct(s){const e=await Pe(s),t=await I();try{await new Promise((i,n)=>{const a=t.transaction(O,"readwrite"),r=a.objectStore(O);for(const o of e)r.delete(o.key);a.oncomplete=()=>i(),a.onerror=()=>n(a.error)})}finally{t.close()}}const he="flightos-media",Dt=4*1024*1024;let De=!1;async function xe(){if(!navigator.storage||typeof navigator.storage.estimate!="function")return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null};try{const s=await navigator.storage.estimate(),e=typeof s.quota=="number"?s.quota:null,t=typeof s.usage=="number"?s.usage:null,i=e!==null&&t!==null?Math.max(0,e-t):null;return{supported:!0,quotaBytes:e,usageBytes:t,remainingBytes:i}}catch{return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null}}}async function Rt(){if(!navigator.storage||typeof navigator.storage.persisted!="function")return{supported:!1,persisted:!1};try{return{supported:!0,persisted:await navigator.storage.persisted()}}catch{return{supported:!1,persisted:!1}}}async function ot(){if(!navigator.storage||typeof navigator.storage.persist!="function")return{supported:!1,granted:!1};try{return{supported:!0,granted:await navigator.storage.persist()}}catch{return{supported:!1,granted:!1}}}function Ot(){return new Promise(s=>{try{const e=new Worker(new URL(""+new URL("opfs-worker-DPVHMoTH.js",import.meta.url).href,import.meta.url),{type:"module"}),t=window.setTimeout(()=>{e.terminate(),s({ok:!1,detail:"Worker OPFS probe timed out."})},5e3);e.onmessage=i=>{i.data?.type==="probe-result"&&(window.clearTimeout(t),e.terminate(),s({ok:!!i.data.ok,detail:String(i.data.detail??"")}))},e.onerror=i=>{window.clearTimeout(t),e.terminate(),s({ok:!1,detail:i.message||"Worker error during OPFS probe."})},e.postMessage({type:"probe"})}catch(e){s({ok:!1,detail:e instanceof Error?e.message:String(e)})}})}async function Ft(){try{const e=await(await navigator.storage.getDirectory()).getDirectoryHandle(he,{create:!0}),t=`__probe_w_${Date.now()}.tmp`,i=await e.getFileHandle(t,{create:!0});if(typeof i.createWritable!="function")return await e.removeEntry(t).catch(()=>{}),{ok:!1,detail:"createWritable not available"};const n=await i.createWritable();await n.write(new TextEncoder().encode("FlightOS-Writable-OK")),await n.close();const r=await(await i.getFile()).text();return await e.removeEntry(t).catch(()=>{}),r!=="FlightOS-Writable-OK"?{ok:!1,detail:"createWritable read-back mismatch"}:{ok:!0,detail:"OPFS createWritable verified."}}catch(s){return{ok:!1,detail:s instanceof Error?s.message:String(s)}}}async function Nt(){if(!navigator.storage||typeof navigator.storage.getDirectory!="function")return{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:"navigator.storage.getDirectory is not supported in this context."};const[s,e]=await Promise.all([Ot(),Ft()]);return s.ok?{available:!0,preferredMode:"opfs-sync-worker",syncAccessSupported:!0,writableSupported:e.ok,detail:`${s.detail}${e.ok?" (createWritable also available)":" (iOS WebKit worker mode)"}`}:e.ok?{available:!0,preferredMode:"opfs-writable",syncAccessSupported:!1,writableSupported:!0,detail:e.detail}:{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:`SyncAccess: ${s.detail} | Writable: ${e.detail}`}}function Ht(s,e,t,i){return new Promise((n,a)=>{const r=`job_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,o=new Worker(new URL(""+new URL("opfs-worker-DPVHMoTH.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{o.postMessage({type:"cancel",jobId:r})};i?.addEventListener("abort",l,{once:!0});const c=()=>{i?.removeEventListener("abort",l),o.terminate()};o.onmessage=d=>{const h=d.data;if(h.jobId===r)if(h.type==="progress"){const u=h.totalBytes>0?Math.min(100,h.writtenBytes/h.totalBytes*100):0;t({writtenBytes:h.writtenBytes,totalBytes:h.totalBytes,percent:u,throughputMBps:h.throughputMBps})}else h.type==="done"?(c(),n({opfsPath:e,sizeBytes:h.sizeBytes,durationMs:h.durationMs,throughputMBps:h.throughputMBps,strategy:"opfs-sync-worker"})):h.type==="cancelled"?(c(),a(new DOMException("Import cancelled","AbortError"))):h.type==="error"&&(c(),a(new Error(h.error||"OPFS worker import failed")))},o.onerror=d=>{c(),a(new Error(d.message||"OPFS worker crashed during import"))},o.postMessage({type:"write",jobId:r,fileName:e,file:s})})}async function Ut(s,e,t,i){const n=performance.now(),r=await(await navigator.storage.getDirectory()).getDirectoryHandle(he,{create:!0}),o=await r.getFileHandle(e,{create:!0}),l=await o.createWritable();let c=0;const d=s.size;try{for(;c<d;){if(i?.aborted)throw new DOMException("Import cancelled","AbortError");const p=Math.min(c+Dt,d),b=await s.slice(c,p).arrayBuffer();await l.write(b),c=p;const m=Math.max((performance.now()-n)/1e3,.001);t({writtenBytes:c,totalBytes:d,percent:d>0?Math.min(100,c/d*100):100,throughputMBps:c/(1024*1024)/m})}await l.close()}catch(p){throw await l.abort().catch(()=>{}),await r.removeEntry(e).catch(()=>{}),p}const h=await o.getFile();if(h.size!==d)throw await r.removeEntry(e).catch(()=>{}),new Error(`Size verification failed: expected ${d}, got ${h.size}`);const u=Math.max(1,Math.round(performance.now()-n));return{opfsPath:e,sizeBytes:h.size,durationMs:u,throughputMBps:d/(1024*1024)/(u/1e3),strategy:"opfs-writable"}}async function qt(s,e,t,i,n){if(De)throw new Error("Another import is already in progress. Wait or cancel it first.");De=!0;const a=(s.name.split(".").pop()||"mp4").replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||"mp4",r=`${e}.${a}`;try{const o=t==="opfs-sync-worker"?await Ht(s,r,i,n):await Ut(s,r,i,n),l=await te(o.opfsPath);if(!l||l.size!==s.size)throw await J(o.opfsPath),new Error("Stored file failed post-import readability check.");const c=await l.slice(0,Math.min(16,l.size)).arrayBuffer();if(s.size>0&&c.byteLength===0)throw await J(o.opfsPath),new Error("Stored file header could not be read.");return o}finally{De=!1}}async function te(s){try{return await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(he,{create:!1})).getFileHandle(s,{create:!1})).getFile()}catch{return null}}async function J(s){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(he,{create:!1})).removeEntry(s)}catch{}}async function zt(s){let e=0;try{const i=await(await navigator.storage.getDirectory()).getDirectoryHandle(he,{create:!1});for await(const[n]of i.entries())n.startsWith("__part_")||s.has(n)||(await i.removeEntry(n).catch(()=>{}),e++)}catch{}return e}class _t{worker;reqSeq=0;pending=new Map;constructor(){this.worker=new Worker(new URL(""+new URL("opfs-worker-DPVHMoTH.js",import.meta.url).href,import.meta.url),{type:"module"}),this.worker.onmessage=e=>{const t=e.data,i=Number(t.reqId||0),n=this.pending.get(i);n&&(this.pending.delete(i),t.type==="stream-error"?n.reject(new Error(String(t.error||"OPFS stream error"))):n.resolve(t))},this.worker.onerror=e=>{for(const[,t]of this.pending)t.reject(new Error(e.message||"OPFS stream worker crashed"));this.pending.clear()}}call(e){const t=++this.reqSeq;return new Promise((i,n)=>{this.pending.set(t,{resolve:i,reject:n}),this.worker.postMessage({...e,reqId:t})})}async open(e,t=0){const i=await this.call({type:"stream-open",tempName:e,resumeOffset:t});return Number(i.resumeAt||0)}writeChunk(e,t,i,n){this.worker.postMessage({type:"stream-write",offset:e,byteOffset:i,byteLength:n,buffer:t},[t])}async flush(){const e=await this.call({type:"stream-flush"});return Number(e.size||0)}async finalize(e,t,i,n){const a=await this.call({type:"stream-finalize",expectedSize:e,expectedHash:t,blockSize:i,targetName:n});return{size:Number(a.size||0),rootHash:String(a.rootHash||""),fileName:String(a.fileName||"")}}async abort(e){await this.call({type:"stream-abort",keepPartial:e}).catch(()=>{})}dispose(){this.worker.terminate(),this.pending.clear()}}let ue=null;async function Gt(){if(!("serviceWorker"in navigator))return null;try{const s=await navigator.serviceWorker.register("./sw.js",{scope:"./"});return ue=s,s}catch(s){return console.error("[FlightOS SW] Registration failed:",s),null}}async function Vt(){return ue?.waiting?(ue.waiting.postMessage({type:"FLIGHTOS_SKIP_WAITING"}),!0):!1}async function jt(){const s={supported:"serviceWorker"in navigator,registered:!1,controlled:!!("serviceWorker"in navigator&&navigator.serviceWorker.controller),waitingUpdate:!1,scope:null,cacheReady:!1,cachedCount:0,expectedCount:0,cacheName:null,missingAssets:[],error:null};if(!s.supported)return s.error="Service Worker API not supported in this browser.",s;try{const e=ue||await navigator.serviceWorker.getRegistration("./");if(e&&(ue=e,s.registered=!!(e.active||e.installing||e.waiting),s.waitingUpdate=!!e.waiting,s.scope=e.scope),"caches"in window){const i=(await caches.keys()).filter(a=>a.startsWith("flightos-shell-")).sort(),n=i[i.length-1]??null;if(s.cacheName=n,n){const a=await caches.open(n),r=await a.keys();s.cachedCount=r.length;const o=new URL("./precache-manifest.json",window.location.href),l=await a.match(o);if(l){const c=await l.json();s.expectedCount=c.assets.length;const d=[],h=e?.scope??new URL("./",window.location.href).href;for(const u of c.assets){const p=new URL(u,h);await a.match(p)||d.push(u)}s.missingAssets=d,s.cacheReady=d.length===0&&c.assets.length>0}else s.cacheReady=s.cachedCount>0}}}catch(e){s.error=e instanceof Error?e.message:String(e)}return s}function E(s){if(s==null||!Number.isFinite(s))return"N/A";if(s<1024)return`${Math.round(s)} B`;const e=["KB","MB","GB","TB"];let t=s/1024,i=0;for(;t>=1024&&i<e.length-1;)t/=1024,i++;return`${t.toFixed(t>=100?0:t>=10?1:2)} ${e[i]}`}function V(s){if(s==null||!Number.isFinite(s)||s<0)return"--:--";const e=Math.floor(s),t=Math.floor(e/3600),i=Math.floor(e%3600/60),n=e%60,a=String(i).padStart(2,"0"),r=String(n).padStart(2,"0");return t>0?`${t}:${a}:${r}`:`${i}:${r}`}function Wt(s){if(!s)return"Never";try{return new Date(s).toLocaleString()}catch{return String(s)}}function f(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Kt(){const s=window.matchMedia?.("(display-mode: standalone)")?.matches??!1,e=!!navigator.standalone;return s||e}function Jt(){const s=navigator.userAgent||"";return/iPhone|iPad|iPod/i.test(s)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1}async function j(s){const[e,t,i,n,a]=await Promise.all([jt(),Nt(),Mt(),xe(),Rt()]),r=Kt(),o=window.isSecureContext,l=Jt(),c=[{id:"browser",label:"Browser Information",value:`${l?"iOS / iPadOS":"Non-iOS"} — ${navigator.userAgent}`,status:l?"PASS":"WARNING",detail:l?"Running on an iOS/iPadOS device.":"Running on desktop/non-iOS. Physical iPhone test still required."},{id:"standalone",label:"Standalone PWA Status",value:r?"Installed Standalone PWA":"Running in Browser Tab",status:r?"PASS":"WARNING",detail:r?"Launched from Home Screen.":"Add to Home Screen in Safari and launch from the icon to test standalone persistence."},{id:"secure",label:"Secure Context (HTTPS)",value:o?"Yes (Secure Context)":"No (Insecure)",status:o?"PASS":"FAIL",detail:window.location.origin},{id:"sw-reg",label:"Service Worker Registration",value:e.registered?`Registered (${e.scope??"./"})`:e.error??"Not Registered",status:e.registered?"PASS":"FAIL"},{id:"sw-ctrl",label:"Service Worker Control",value:e.controlled?"Controlling Page":"Not Controlling Yet (Reload once after install)",status:e.controlled?"PASS":"WARNING"},{id:"cache",label:"Offline App Shell Cache",value:e.cacheReady?`Ready (${e.cachedCount}/${e.expectedCount||e.cachedCount} assets cached)`:`Incomplete (${e.cachedCount}/${e.expectedCount})`,status:e.cacheReady?"PASS":e.cachedCount>0?"WARNING":"FAIL",detail:e.missingAssets.length>0?`Missing: ${e.missingAssets.join(", ")}`:e.cacheName??"No cache yet"},{id:"opfs",label:"OPFS Availability",value:t.available?`Available (${t.preferredMode})`:"Unavailable",status:t.available?"PASS":"FAIL",detail:t.detail},{id:"idb",label:"IndexedDB Availability",value:i.ok?"Available & Verified":"Failed",status:i.ok?"PASS":"FAIL",detail:i.detail},{id:"quota",label:"Estimated Storage Quota",value:n.supported?E(n.quotaBytes):"Unsupported",status:n.supported&&(n.quotaBytes??0)>0?"PASS":"WARNING",detail:"Estimate only — not a hard OS guarantee."},{id:"usage",label:"Estimated Storage Usage",value:n.supported?E(n.usageBytes):"Unsupported",status:n.supported?"PASS":"WARNING"},{id:"remaining",label:"Estimated Remaining Storage",value:n.supported?E(n.remainingBytes):"Unsupported",status:n.supported?(n.remainingBytes??0)<512*1024*1024?"WARNING":"PASS":"WARNING"},{id:"persist",label:"Persistent Storage Status",value:a.supported?a.persisted?"Granted (Persisted)":"Not Granted Yet":"API Unsupported",status:a.persisted?"PASS":"WARNING",detail:"iOS Safari does not guarantee storage can never be evicted under extreme disk pressure."},{id:"sel-size",label:"Selected Video Size",value:s.selectedVideoSizeBytes!==null?E(s.selectedVideoSizeBytes):"None selected",status:s.selectedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-size",label:"Imported Video Size",value:s.importedVideoSizeBytes!==null?E(s.importedVideoSizeBytes):"Not imported",status:s.importedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-dur",label:"Import Duration",value:s.importDurationMs!==null?`${(s.importDurationMs/1e3).toFixed(2)} s`:"Not measured",status:s.importDurationMs!==null?"PASS":"UNTESTED"},{id:"imp-tput",label:"Import Throughput",value:s.importThroughputMBps!==null?`${s.importThroughputMBps.toFixed(1)} MB/s`:"Not measured",status:s.importThroughputMBps!==null?"PASS":"UNTESTED"},{id:"vid-dur",label:"Video Duration",value:s.videoDurationSec!==null?V(s.videoDurationSec):"Not loaded",status:s.videoDurationSec!==null?"PASS":"UNTESTED"},{id:"vid-res",label:"Video Resolution",value:s.videoWidth&&s.videoHeight?`${s.videoWidth} × ${s.videoHeight}`:"Not loaded",status:s.videoWidth&&s.videoHeight?"PASS":"UNTESTED"},{id:"vid-codec",label:"Video Codec Information",value:s.codecInfo??"Not loaded",status:s.codecInfo?"PASS":"UNTESTED"},{id:"ttff",label:"Time to First Frame",value:s.timeToFirstFrameMs!==null?`${s.timeToFirstFrameMs} ms`:"Not measured",status:s.timeToFirstFrameMs!==null?"PASS":"UNTESTED"},{id:"play-err",label:"Playback Errors",value:s.playbackError??"None",status:s.playbackError?"FAIL":"PASS"},{id:"seek-test",label:"Seeking Test Results",value:s.seekTestResult??"Run Seek Test in player",status:s.seekTestStatus},{id:"last-play",label:"Last Successful Playback",value:Wt(s.lastSuccessfulPlaybackAt),status:s.lastSuccessfulPlaybackAt?"PASS":"UNTESTED"},{id:"phys-airplane",label:"Airplane Mode Cold Startup",value:"Close app, enable Airplane Mode + Wi-Fi Off, reopen from Home Screen",status:"REQUIRES PHYSICAL DEVICE TEST"},{id:"phys-restart",label:"iPhone Restart Persistence",value:"Reboot iPhone, reopen FlightOS offline, verify imported video plays",status:"REQUIRES PHYSICAL DEVICE TEST"}];return{timestamp:Date.now(),isStandalone:r,isSecureContext:o,isIOS:l,sw:e,opfs:t,idb:i,storage:n,persistent:a,items:c}}const We=2e3,lt=256*1024*1024,Yt=120;function ct(s){return!s||s.startsWith("/")||s.startsWith("\\")||s.includes("\0")||s.split("/")[0].includes(":")?!1:s.replace(/\\/g,"/").split("/").every(i=>i!==""&&i!=="."&&i!=="..")}async function Xt(s){const e=Math.min(s.size,65557),t=new Uint8Array(await s.slice(s.size-e,s.size).arrayBuffer()),i=new DataView(t.buffer);let n=-1;for(let g=t.length-22;g>=0;g--)if(i.getUint32(g,!0)===101010256){n=g;break}if(n<0)throw new Error("Tệp không phải gói ZIP/.flightgame hợp lệ (thiếu EOCD).");const a=i.getUint16(n+10,!0),r=i.getUint32(n+12,!0),o=i.getUint32(n+16,!0);if(a>We)throw new Error(`Chặn ZIP bomb: quá nhiều tệp (${a} > ${We}).`);if(o+r>s.size)throw new Error("Cấu trúc Central Directory của gói nén bị hỏng.");const l=new Uint8Array(await s.slice(o,o+r).arrayBuffer()),c=new DataView(l.buffer),d=new TextDecoder("utf-8"),h=[];let u=0;for(let g=0;g<a;g++){if(u+46>l.length||c.getUint32(u,!0)!==33639248)throw new Error("Header Central Directory không hợp lệ.");const x=c.getUint16(u+10,!0),F=c.getUint32(u+20,!0),St=c.getUint32(u+24,!0),je=c.getUint16(u+28,!0),xt=c.getUint16(u+30,!0),Tt=c.getUint16(u+32,!0),Et=c.getUint32(u+42,!0),Ce=d.decode(l.subarray(u+46,u+46+je)).replace(/\\/g,"/");u+=46+je+xt+Tt,!Ce.endsWith("/")&&h.push({name:Ce,rawName:Ce,compressionMethod:x,compressedSize:F,uncompressedSize:St,localHeaderOffset:Et})}let p="";const b=h.map(g=>g.rawName);if(b.length>0&&b.every(g=>g.includes("/"))&&!b.includes("game.json")){const g=new Set(b.map(x=>x.split("/")[0]));g.size===1&&(p=`${Array.from(g)[0]}/`)}const m=new Set;let y=0;const w=[];for(const g of h){const x=p&&g.rawName.startsWith(p)?g.rawName.slice(p.length):g.rawName;if(!ct(x))throw new Error(`Chặn đường dẫn không an toàn trong gói nén: "${g.rawName}"`);if(m.has(x))throw new Error(`Trùng lặp đường dẫn trong gói nén: "${x}"`);if(g.compressionMethod!==0&&g.compressionMethod!==8)throw new Error(`Phương thức nén không được hỗ trợ (${g.compressionMethod}) ở tệp "${x}"`);if(g.compressedSize>0&&g.uncompressedSize>1024*1024&&g.uncompressedSize/g.compressedSize>Yt)throw new Error(`Chặn ZIP bomb: tỷ lệ nén bất thường ở tệp "${x}"`);if(y+=g.uncompressedSize,y>lt)throw new Error("Chặn ZIP bomb: tổng dung lượng giải nén vượt quá 256 MB.");m.add(x),w.push({...g,name:x})}return{entries:w,totalUncompressedBytes:y}}async function Ke(s,e){const t=new Uint8Array(await s.slice(e.localHeaderOffset,e.localHeaderOffset+30).arrayBuffer()),i=new DataView(t.buffer);if(i.getUint32(0,!0)!==67324752)throw new Error(`Local file header không hợp lệ cho "${e.name}"`);const n=i.getUint16(26,!0),a=i.getUint16(28,!0),r=e.localHeaderOffset+30+n+a,o=s.slice(r,r+e.compressedSize);if(e.compressionMethod===0)return new Uint8Array(await o.arrayBuffer());if(typeof DecompressionStream>"u")throw new Error("Trình duyệt không hỗ trợ DecompressionStream để giải nén .flightgame.");const c=o.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),d=[];let h=0;for(;;){const{done:b,value:m}=await c.read();if(b)break;if(h+=m.byteLength,h>lt||e.uncompressedSize>0&&h>e.uncompressedSize+65536)throw await c.cancel(),new Error(`Chặn ZIP bomb khi giải nén tệp "${e.name}".`);d.push(m)}const u=new Uint8Array(h);let p=0;for(const b of d)u.set(b,p),p+=b.byteLength;return u}const pe="flightos-games",Qt=/^[a-z0-9][a-z0-9-]{1,47}$/,Zt=/^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$/,ei=new Set(["portrait","landscape","any"]);function ti(s,e){if(!s||typeof s!="object")throw new Error("game.json phải là đối tượng JSON hợp lệ.");const t=s;if(t.schemaVersion!==1)throw new Error(`schemaVersion không được hỗ trợ: ${String(t.schemaVersion)} (cần 1).`);if(typeof t.id!="string"||!Qt.test(t.id))throw new Error(`Game id không hợp lệ: "${String(t.id)}".`);if(typeof t.name!="string"||!t.name.trim())throw new Error("Thiếu tên game (name) trong game.json.");if(typeof t.version!="string"||!Zt.test(t.version))throw new Error(`Phiên bản game không hợp lệ: "${String(t.version)}".`);if(typeof t.entry!="string"||!ct(t.entry)||!e.has(t.entry))throw new Error(`Tệp khởi chạy entry "${String(t.entry)}" không tồn tại trong gói.`);if(typeof t.orientation!="string"||!ei.has(t.orientation))throw new Error(`orientation không hợp lệ: "${String(t.orientation)}".`);if(t.offline!==!0)throw new Error('game.json phải khai báo "offline": true.');if(t.sdkVersion!==1)throw new Error(`sdkVersion không được hỗ trợ: ${String(t.sdkVersion)}.`);if(typeof t.saveVersion!="number"||t.saveVersion<1)throw new Error("saveVersion phải là số nguyên >= 1.");return t}function Je(s){const e=s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");return(e.length>=2?e:`game-${Date.now().toString(36)}`).slice(0,48)}async function ii(s,e,t,i){const o=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(pe,{create:!0})).getDirectoryHandle(s,{create:!0})).getDirectoryHandle(e,{create:!0}),l=t.split("/");let c=o;for(let h=0;h<l.length-1;h++)c=await c.getDirectoryHandle(l[h],{create:!0});const d=await c.getFileHandle(l[l.length-1],{create:!0});if(typeof d.createWritable=="function"){const h=await d.createWritable();await h.write(i),await h.close();return}await new Promise((h,u)=>{const p=new Worker(new URL(""+new URL("game-opfs-worker-BJnKfehC.js",import.meta.url).href,import.meta.url),{type:"module"});p.onmessage=b=>{p.terminate(),b.data?.ok?h():u(new Error(b.data?.error||"Game OPFS worker write failed"))},p.onerror=b=>{p.terminate(),u(new Error(b.message||"Game OPFS worker crashed"))},p.postMessage({gameId:s,installDir:e,relPath:t,bytes:i},[i.buffer])})}function Ye(s,e){let t="";for(let i=0;i<s.length;i+=8192)t+=String.fromCharCode(...s.subarray(i,i+8192));return`data:${e};base64,${btoa(t)}`}function Xe(s){const e=s.toLowerCase();return e.endsWith(".webp")?"image/webp":e.endsWith(".jpg")||e.endsWith(".jpeg")?"image/jpeg":e.endsWith(".svg")?"image/svg+xml":"image/png"}async function dt(s,e,t,i){const n=s.name.toLowerCase(),a=n.endsWith(".html")||n.endsWith(".htm"),r=n.endsWith(".flightgame")||n.endsWith(".zip");if(!a&&!r)throw new Error("Chỉ hỗ trợ cài đặt tệp .flightgame, .zip, hoặc .html.");e({phase:"validating",currentFile:s.name,extractedFiles:0,totalFiles:1,percent:5});let o,l=1,c=s.size,d=[];if(a){const m=s.name.replace(/\.(html|htm)$/i,"");o={schemaVersion:1,id:Je(m),name:m,version:"1.0.0",description:"Standalone HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30};const y=new TextEncoder().encode(JSON.stringify(o,null,2));d=[{name:"game.json",load:async()=>y},{name:"index.html",load:async()=>new Uint8Array(await s.arrayBuffer())}],l=2}else{const m=await Xt(s),y=new Set(m.entries.map(g=>g.name)),w=m.entries.find(g=>g.name==="game.json");if(w){const g=await Ke(s,w),x=JSON.parse(new TextDecoder("utf-8").decode(g));o=ti(x,y)}else if(y.has("index.html")){const g=s.name.replace(/\.(flightgame|zip)$/i,"");o={schemaVersion:1,id:Je(g),name:g,version:"1.0.0",description:"Offline HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30}}else throw new Error("Gói game thiếu game.json và không có index.html ở thư mục gốc.");l=m.entries.length,c=m.totalUncompressedBytes,d=m.entries.map(g=>({name:g.name,load:()=>Ke(s,g)}))}const h=await Lt(o.id);if(h&&!await t(h,o))throw new DOMException("User cancelled update","AbortError");const u=`v_${Date.now().toString(36)}`;let p=h?.iconDataUrl,b=h?.coverDataUrl;try{for(let g=0;g<d.length;g++){if(i?.aborted)throw new DOMException("Install cancelled","AbortError");const x=d[g];e({phase:"extracting",currentFile:x.name,extractedFiles:g,totalFiles:l,percent:Math.round((g+1)/l*90)});const F=await x.load();o.icon&&x.name===o.icon&&F.byteLength<512*1024&&(p=Ye(F,Xe(x.name))),o.cover&&x.name===o.cover&&F.byteLength<1024*1024&&(b=Ye(F,Xe(x.name))),await ii(o.id,u,x.name,F)}if(e({phase:"verifying",currentFile:o.entry,extractedFiles:l,totalFiles:l,percent:95}),!await ut(o.id,u,o.entry))throw new Error(`Xác minh thất bại: không thể đọc tệp ${o.entry} sau khi giải nén.`);const y=Date.now(),w={id:o.id,manifest:o,installDir:u,installState:"Ready",totalBytes:c,fileCount:l,iconDataUrl:p,coverDataUrl:b,installedAt:h?.installedAt??y,updatedAt:y,lastPlayedAt:h?.lastPlayedAt??null,playtimeSec:h?.playtimeSec??0,favorite:h?.favorite??!1,achievements:h?.achievements??[],runtimeVerifiedAt:null};return await re(w),h&&h.installDir!==u&&await Qe(o.id,h.installDir).catch(()=>{}),e({phase:"verifying",currentFile:o.entry,extractedFiles:l,totalFiles:l,percent:100}),w}catch(m){throw await Qe(o.id,u).catch(()=>{}),m}}async function ut(s,e,t){try{let r=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(pe,{create:!1})).getDirectoryHandle(s,{create:!1})).getDirectoryHandle(e,{create:!1});const o=t.split("/");for(let d=0;d<o.length-1;d++)r=await r.getDirectoryHandle(o[d],{create:!1});return(await(await r.getFileHandle(o[o.length-1],{create:!1})).getFile()).size>=0}catch{return!1}}async function ni(s,e){const a=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(pe,{create:!1})).getDirectoryHandle(s,{create:!1})).getDirectoryHandle(e,{create:!1}),r=[];async function o(l,c){for await(const[d,h]of l.entries())h.kind==="directory"?await o(h,`${c}${d}/`):r.push({path:`${c}${d}`,blob:await h.getFile()})}return await o(a,""),r}async function Qe(s,e){await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(pe,{create:!1})).getDirectoryHandle(s,{create:!1})).removeEntry(e,{recursive:!0})}async function ht(s,e){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(pe,{create:!1})).removeEntry(s,{recursive:!0})}catch{}await Pt(s),e||await Ct(s)}async function Q(){const s=await K();let e=0,t=0,i=0,n=0;for(const a of s){if(a.installState!=="Ready"){i++;continue}n+=a.totalBytes||0,await ut(a.id,a.installDir,a.manifest.entry)&&e++,a.runtimeVerifiedAt&&t++}return{total:s.length,verifiedFiles:e,runtimeVerified:t,incomplete:i,totalBytes:n}}const si=`/*
 * FlightOS sandbox loader.
 *
 * This script runs inside the game iframe (sandbox="allow-scripts", opaque origin).
 * A sandboxed iframe without allow-same-origin is never controlled by the Service
 * Worker, so it cannot load game files from ./__flightos_game__/... Instead the host
 * reads the game's files from OPFS and posts them here as Blobs. This loader turns
 * them into blob: URLs created inside the sandbox, rewrites relative references in
 * HTML/CSS/JS, installs a small URL shim and then writes the game's entry HTML into
 * this document.
 *
 * Every relative URL in the game resolves against a fake, never-routable base
 * (https://game.flightos.invalid/...). The shim maps those URLs to blob: URLs; anything
 * not in the package is blocked by the document's CSP, so games stay offline.
 *
 * Kept as plain JS and loaded with Vite \`?raw\`, so the exact text injected into the
 * iframe does not depend on the bundler. \`createRewriter\` must stay self-contained:
 * it is also serialized into the game document as part of the shim.
 */

var FLIGHTOS_FAKE_ORIGIN = 'https://game.flightos.invalid/';

function createRewriter(fakeOrigin) {
  var MIME = {
    html: 'text/html', htm: 'text/html', js: 'text/javascript', mjs: 'text/javascript',
    css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg',
    jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
    ico: 'image/x-icon', avif: 'image/avif', wav: 'audio/wav', mp3: 'audio/mpeg',
    m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm',
    woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
    wasm: 'application/wasm', glb: 'model/gltf-binary', gltf: 'model/gltf+json',
    txt: 'text/plain', xml: 'application/xml', atlas: 'text/plain',
  };

  function mimeFor(path) {
    var ext = String(path).split('.').pop().toLowerCase();
    return MIME[ext] || 'application/octet-stream';
  }

  function fakeUrlFor(path) {
    return new URL(String(path).replace(/^\\.?\\//, ''), fakeOrigin).href;
  }

  // Key used for lookups: no query string, no fragment.
  function keyOf(absUrl) {
    var u = new URL(absUrl);
    return u.origin + u.pathname;
  }

  function isLocalRef(ref) {
    var r = String(ref).trim();
    if (!r || r.charAt(0) === '#') return false;
    // data:, blob:, http:, about:, javascript: ... are left alone
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(r)) return r.indexOf(fakeOrigin) === 0;
    if (r.indexOf('//') === 0) return false;
    return true;
  }

  // Returns the blob: URL for a reference, or null if it is not a packaged file.
  function lookup(map, ref, baseUrl) {
    if (!isLocalRef(ref)) return null;
    var abs;
    try { abs = new URL(String(ref).trim(), baseUrl); } catch (_) { return null; }
    if (abs.href.indexOf(fakeOrigin) !== 0) return null;
    var hit = map[keyOf(abs.href)];
    if (!hit) return null;
    return hit + abs.hash;
  }

  function mapRef(map, ref, baseUrl) {
    var hit = lookup(map, ref, baseUrl);
    return hit === null ? ref : hit;
  }

  // JS: turn relative module specifiers into absolute fake URLs. The import map then
  // points those at blob: URLs. A module loaded from a blob: URL cannot resolve
  // relative specifiers itself, and circular imports would make it impossible to
  // know every blob: URL up front, so this indirection is needed.
  function rewriteJs(code, fileUrl) {
    function abs(spec) {
      try { return new URL(spec, fileUrl).href; } catch (_) { return spec; }
    }
    var out = String(code);
    // import x from './a.js'; export { y } from '../b.js'; (also minified/multi-line)
    out = out.replace(/(\\b(?:import|export)\\b[^'"\`;()]*?\\bfrom\\s*)(['"])(\\.{1,2}\\/[^'"\\n]*)\\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // import './side-effect.js'
    out = out.replace(/(\\bimport\\s*)(['"])(\\.{1,2}\\/[^'"\\n]*)\\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // import('./lazy.js')
    out = out.replace(/(\\bimport\\s*\\(\\s*)(['"])(\\.{1,2}\\/[^'"\\n]*)\\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // new URL('./asset.png', import.meta.url) keeps working against the fake base
    out = out.replace(/\\bimport\\.meta\\.url\\b/g, JSON.stringify(fileUrl));
    return out;
  }

  // CSS: url(...) and @import "..." point straight at blob: URLs.
  function rewriteCss(css, fileUrl, map) {
    var out = String(css);
    out = out.replace(/@import\\s+(['"])([^'"]+)\\1/g, function (m, q, ref) {
      var hit = lookup(map, ref, fileUrl);
      return hit === null ? m : '@import url(' + q + hit + q + ')';
    });
    out = out.replace(/url\\(\\s*(['"]?)([^'")]+?)\\1\\s*\\)/g, function (m, q, ref) {
      var hit = lookup(map, ref, fileUrl);
      return hit === null ? m : 'url(' + q + hit + q + ')';
    });
    return out;
  }

  function rewriteSrcset(value, baseUrl, map) {
    return String(value).split(',').map(function (part) {
      var bits = part.trim().split(/\\s+/);
      if (!bits[0]) return part;
      bits[0] = mapRef(map, bits[0], baseUrl);
      return bits.join(' ');
    }).join(', ');
  }

  return {
    mimeFor: mimeFor,
    fakeUrlFor: fakeUrlFor,
    keyOf: keyOf,
    lookup: lookup,
    mapRef: mapRef,
    rewriteJs: rewriteJs,
    rewriteCss: rewriteCss,
    rewriteSrcset: rewriteSrcset,
  };
}

// Runs inside the finished game document, before any game script.
function flightosInstallShim(fakeOrigin, map, token) {
  var rw = createRewriter(fakeOrigin);
  window.__FLIGHTOS_TOKEN__ = token;
  try {
    // Absolute URL on purpose: a bare '#...' would resolve against <base> and leave the page.
    if (!/flightos_token=/.test(String(location.hash))) {
      location.replace(String(location.href).split('#')[0] + '#flightos_token=' + token);
    }
  } catch (_) { /* SDK also reads window.__FLIGHTOS_TOKEN__ */ }

  function mapUrl(u) {
    if (u === null || u === undefined) return u;
    if (typeof u !== 'string' && !(u instanceof URL)) return u;
    var hit = rw.lookup(map, String(u), document.baseURI);
    return hit === null ? u : hit;
  }
  window.__flightosMapUrl = mapUrl;

  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (input, init) {
      if (typeof Request !== 'undefined' && input instanceof Request) {
        var mapped = mapUrl(input.url);
        if (mapped !== input.url) return origFetch.call(this, mapped, init);
        return origFetch.call(this, input, init);
      }
      return origFetch.call(this, mapUrl(input), init);
    };
  }

  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var args = Array.prototype.slice.call(arguments);
    args[1] = mapUrl(url);
    return origOpen.apply(this, args);
  };

  function patchProp(Ctor, prop) {
    if (!Ctor || !Ctor.prototype) return;
    var desc = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
    if (!desc || !desc.set) return;
    Object.defineProperty(Ctor.prototype, prop, {
      configurable: true,
      enumerable: desc.enumerable,
      get: desc.get,
      set: function (v) { desc.set.call(this, mapUrl(v)); },
    });
  }
  patchProp(window.HTMLImageElement, 'src');
  patchProp(window.HTMLScriptElement, 'src');
  patchProp(window.HTMLMediaElement, 'src');
  patchProp(window.HTMLSourceElement, 'src');
  patchProp(window.HTMLLinkElement, 'href');
  patchProp(window.HTMLVideoElement, 'poster');
  patchProp(window.HTMLInputElement, 'src');
  patchProp(window.HTMLImageElement, 'srcset');

  var URL_ATTRS = { src: 1, href: 1, poster: 1 };
  var origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    var n = String(name).toLowerCase();
    if (URL_ATTRS[n] && !(this instanceof HTMLAnchorElement) && !(this instanceof HTMLIFrameElement)) {
      return origSetAttr.call(this, name, mapUrl(value));
    }
    if (n === 'srcset') return origSetAttr.call(this, name, rw.rewriteSrcset(value, document.baseURI, map));
    return origSetAttr.call(this, name, value);
  };

  if (window.Audio) {
    var OrigAudio = window.Audio;
    var PatchedAudio = function Audio(src) {
      var a = new OrigAudio();
      if (src !== undefined) a.src = src;
      return a;
    };
    PatchedAudio.prototype = OrigAudio.prototype;
    window.Audio = PatchedAudio;
  }

  if (window.Worker) {
    var OrigWorker = window.Worker;
    var PatchedWorker = function Worker(url, opts) { return new OrigWorker(mapUrl(url), opts); };
    PatchedWorker.prototype = OrigWorker.prototype;
    window.Worker = PatchedWorker;
  }

  if (window.FontFace) {
    var OrigFontFace = window.FontFace;
    var PatchedFontFace = function FontFace(family, source, desc) {
      if (typeof source === 'string') source = rw.rewriteCss(source, document.baseURI, map);
      return new OrigFontFace(family, source, desc);
    };
    PatchedFontFace.prototype = OrigFontFace.prototype;
    window.FontFace = PatchedFontFace;
  }
}

var FLIGHTOS_GAME_CSP =
  "default-src blob: data:; " +
  "script-src blob: data: 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; " +
  "style-src blob: data: 'unsafe-inline'; img-src blob: data:; media-src blob: data:; " +
  "font-src blob: data:; connect-src blob: data:; worker-src blob:; frame-src blob: data:";

async function flightosBuildGameDocument(files, entryPath, token, fakeOrigin, mkUrl) {
  var rw = createRewriter(fakeOrigin);
  var map = Object.create(null);
  var byKey = Object.create(null);
  var ext = function (p) { return String(p).split('.').pop().toLowerCase(); };
  var cssFiles = [];
  var jsFiles = [];

  for (var i = 0; i < files.length; i++) {
    var f = files[i];
    var url = rw.fakeUrlFor(f.path);
    byKey[rw.keyOf(url)] = f;
    var e = ext(f.path);
    if (e === 'css') cssFiles.push(f);
    else if (e === 'js' || e === 'mjs') jsFiles.push(f);
    else map[rw.keyOf(url)] = mkUrl(new Blob([f.blob], { type: rw.mimeFor(f.path) }));
  }

  for (var j = 0; j < jsFiles.length; j++) {
    var jf = jsFiles[j];
    var jurl = rw.fakeUrlFor(jf.path);
    var code = rw.rewriteJs(await jf.blob.text(), jurl);
    map[rw.keyOf(jurl)] = mkUrl(new Blob([code], { type: 'text/javascript' }));
  }

  // CSS may @import other CSS: build dependencies first (cycles fall back to raw refs).
  var cssState = Object.create(null);
  async function buildCss(cf) {
    var curl = rw.fakeUrlFor(cf.path);
    var key = rw.keyOf(curl);
    if (cssState[key]) return;
    cssState[key] = 'busy';
    var text = await cf.blob.text();
    var importRe = /@import\\s+(?:url\\(\\s*)?(['"]?)([^'")\\s;]+)\\1/g;
    var m;
    while ((m = importRe.exec(text))) {
      try {
        var depKey = rw.keyOf(new URL(m[2], curl).href);
        if (byKey[depKey] && !cssState[depKey] && ext(byKey[depKey].path) === 'css') await buildCss(byKey[depKey]);
      } catch (_) { /* ignore bad refs */ }
    }
    map[key] = mkUrl(new Blob([rw.rewriteCss(text, curl, map)], { type: 'text/css' }));
    cssState[key] = 'done';
  }
  for (var k = 0; k < cssFiles.length; k++) await buildCss(cssFiles[k]);

  var entryUrl = rw.fakeUrlFor(entryPath);
  var entry = byKey[rw.keyOf(entryUrl)];
  if (!entry) throw new Error('Không tìm thấy tệp khởi chạy của game: ' + entryPath);
  var doc = new DOMParser().parseFromString(await entry.blob.text(), 'text/html');

  var attrTargets = [
    ['script[src]', 'src'], ['link[href]', 'href'], ['img[src]', 'src'], ['audio[src]', 'src'],
    ['video[src]', 'src'], ['source[src]', 'src'], ['video[poster]', 'poster'], ['track[src]', 'src'],
    ['input[type="image"][src]', 'src'], ['iframe[src]', 'src'], ['embed[src]', 'src'], ['object[data]', 'data'],
  ];
  attrTargets.forEach(function (t) {
    doc.querySelectorAll(t[0]).forEach(function (el) {
      el.setAttribute(t[1], rw.mapRef(map, el.getAttribute(t[1]), entryUrl));
    });
  });
  doc.querySelectorAll('[srcset]').forEach(function (el) {
    el.setAttribute('srcset', rw.rewriteSrcset(el.getAttribute('srcset'), entryUrl, map));
  });
  doc.querySelectorAll('style').forEach(function (el) {
    el.textContent = rw.rewriteCss(el.textContent, entryUrl, map);
  });
  doc.querySelectorAll('[style]').forEach(function (el) {
    el.setAttribute('style', rw.rewriteCss(el.getAttribute('style'), entryUrl, map));
  });
  doc.querySelectorAll('script:not([src])').forEach(function (el) {
    var type = (el.getAttribute('type') || '').trim().toLowerCase();
    if (type === 'module') el.textContent = rw.rewriteJs(el.textContent, entryUrl);
  });
  doc.querySelectorAll('base').forEach(function (el) { el.remove(); });

  // Import map: every packaged file by its fake URL, so module imports resolve.
  var imports = {};
  Object.keys(map).forEach(function (key) { imports[key] = map[key]; });

  // JSON placed inside <script> must not be able to close the tag.
  function safeJson(v) { return JSON.stringify(v).replace(/</g, '\\\\u003c'); }

  var head = doc.head;
  var first = head.firstChild;
  function add(el) { head.insertBefore(el, first); }

  var csp = doc.createElement('meta');
  csp.setAttribute('http-equiv', 'Content-Security-Policy');
  csp.setAttribute('content', FLIGHTOS_GAME_CSP);
  add(csp);
  var base = doc.createElement('base');
  base.setAttribute('href', entryUrl);
  add(base);
  var shim = doc.createElement('script');
  shim.textContent =
    createRewriter.toString() + '\\n' + flightosInstallShim.toString() + '\\n' +
    'flightosInstallShim(' + safeJson(fakeOrigin) + ',' + safeJson(imports) + ',' + safeJson(token) + ');';
  add(shim);
  var importMap = doc.createElement('script');
  importMap.setAttribute('type', 'importmap');
  importMap.textContent = safeJson({ imports: imports });
  add(importMap);
  // Keep charset first
  var charset = doc.querySelector('meta[charset]');
  if (charset) head.insertBefore(charset, head.firstChild);

  return '<!DOCTYPE html>\\n' + doc.documentElement.outerHTML;
}

// Boot: wait for the host to send the game files, then replace this document.
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.parent || window.parent === window) return;
  var PROTOCOL = 'flightos-sdk-v1';
  var started = false;
  var mkUrl = function (blob) { return URL.createObjectURL(blob); };

  function fail(msg) {
    document.body.innerHTML = '';
    var box = document.createElement('div');
    box.style.cssText = 'font:14px -apple-system,sans-serif;color:#F2EFE8;padding:24px;';
    box.textContent = 'Không mở được game: ' + msg;
    document.body.appendChild(box);
    window.parent.postMessage({ protocol: PROTOCOL, type: 'loader-error', error: msg }, '*');
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent) return;
    var msg = event.data;
    if (!msg || msg.protocol !== PROTOCOL || msg.type !== 'load' || started) return;
    started = true;
    flightosBuildGameDocument(msg.files, msg.entry, msg.token, FLIGHTOS_FAKE_ORIGIN, mkUrl).then(function (html) {
      document.open();
      document.write(html);
      document.close();
    }).catch(function (err) {
      fail(err && err.message ? err.message : String(err));
    });
  });
  window.parent.postMessage({ protocol: PROTOCOL, type: 'loader-ready' }, '*');
})();
`,se="flightos-sdk-v1",ai=2*1024*1024,Ze="flightos_fab_pos",H=44,ri=8;function et(s,e,t,i,n={top:8,right:8,bottom:8,left:8}){const a=n.left,r=Math.max(a,t-H-n.right),o=n.top,l=Math.max(o,i-H-n.bottom);return{x:Math.round(Math.min(r,Math.max(a,s))),y:Math.round(Math.min(l,Math.max(o,e)))}}function tt(){return`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#0B0D12;}</style></head><body><script>${si.replace(/<\/script/gi,"<\\/script")}<\/script></body></html>`}function oi(s,e){if(!s||typeof s!="object")return null;const t=s;if(t.protocol!==se||typeof t.token!="string"||t.token!==e||typeof t.requestId!="string"||!t.requestId||typeof t.action!="string"||!t.action)return null;const i=t.payload&&typeof t.payload=="object"?t.payload:{};return{requestId:t.requestId,action:t.action,payload:i}}class li{root;callbacks;activeGame=null;iframe=null;sessionToken="";paused=!1;menuOpen=!1;startedWallMs=0;fabPos={xRatio:.96,yRatio:.1};onMessageBound;onVisibilityBound;onResizeBound;constructor(e,t){this.root=e,this.callbacks=t,this.fabPos=this.loadFabPosition(),this.onMessageBound=i=>void this.handleMessage(i),this.onVisibilityBound=()=>{document.hidden&&this.activeGame&&!this.paused&&this.setPaused(!0)},this.onResizeBound=()=>{this.updateOrientationBanner(),this.applyFabPosition()}}isRunning(){return this.activeGame!==null}launch(e){this.activeGame&&this.exit(),this.activeGame={...e,lastPlayedAt:Date.now()},this.paused=!1,this.startedWallMs=Date.now(),this.sessionToken=`${Date.now().toString(36)}_${Math.random().toString(36).slice(2,12)}`,this.root.innerHTML=`
      <div class="gr-overlay" role="dialog" aria-label="Đang chạy game">
        <iframe
          class="gr-iframe"
          sandbox="allow-scripts allow-pointer-lock"
          allow="autoplay"
          referrerpolicy="no-referrer"
          title="${e.manifest.name.replace(/"/g,"")}"
        ></iframe>

        <div class="gr-rotate-banner hidden" id="gr-rotate-banner">
          <div style="font-size:16px;font-weight:800;color:var(--games);">Xoay ngang điện thoại</div>
          <div class="muted">Game này được thiết kế cho màn hình ngang (Landscape).</div>
        </div>

        <div class="gr-menu-backdrop hidden" id="gr-menu-backdrop"></div>

        <div class="gr-fab-layer" aria-label="Điều khiển FlightOS">
          <button
            type="button"
            class="gr-fab-btn"
            id="gr-fab-btn"
            aria-label="Menu FlightOS"
            aria-expanded="false"
          >
            <span class="gr-fab-dot">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>
            </span>
          </button>

          <div class="gr-fab-menu hidden" id="gr-fab-menu" role="menu">
            <button type="button" class="gr-menu-item" id="gr-btn-resume" role="menuitem">Tiếp tục</button>
            <button type="button" class="gr-menu-item" id="gr-btn-pause" role="menuitem">Tạm dừng</button>
            <button type="button" class="gr-menu-item" id="gr-btn-restart" role="menuitem">Chơi lại</button>
            <button type="button" class="gr-menu-item gr-menu-exit" id="gr-btn-exit" role="menuitem">Thoát game</button>
          </div>
        </div>
      </div>
    `,this.iframe=this.root.querySelector(".gr-iframe"),this.iframe.srcdoc=tt(),document.body.classList.add("player-expanded-lock"),window.addEventListener("message",this.onMessageBound),document.addEventListener("visibilitychange",this.onVisibilityBound),window.addEventListener("resize",this.onResizeBound),this.menuOpen=!1,this.bindFloatingControls(),this.applyFabPosition(),this.updateOrientationBanner()}setPaused(e){this.paused=e;const t=this.root.querySelector("#gr-btn-pause");t&&(t.disabled=e),this.postEvent(e?"pause":"resume")}setMenuOpen(e){this.menuOpen=e;const t=this.root.querySelector("#gr-fab-btn"),i=this.root.querySelector("#gr-fab-menu"),n=this.root.querySelector("#gr-menu-backdrop");t&&(t.setAttribute("aria-expanded",String(e)),t.classList.toggle("is-open",e)),i&&i.classList.toggle("hidden",!e),n&&n.classList.toggle("hidden",!e),e&&this.positionMenuNearFab()}loadFabPosition(){try{const e=window.localStorage.getItem(Ze);if(e){const t=JSON.parse(e);if(typeof t.xRatio=="number"&&typeof t.yRatio=="number")return{xRatio:Math.min(1,Math.max(0,t.xRatio)),yRatio:Math.min(1,Math.max(0,t.yRatio))}}}catch{}return{xRatio:.96,yRatio:.1}}saveFabPosition(){try{window.localStorage.setItem(Ze,JSON.stringify(this.fabPos))}catch{}}getSafeInsets(){const e=getComputedStyle(document.documentElement),t=i=>Math.max(8,parseFloat(e.getPropertyValue(i))||0);return{top:t("--safe-top")+4,right:t("--safe-right")+4,bottom:t("--safe-bottom")+4,left:t("--safe-left")+4}}applyFabPosition(){const e=this.root.querySelector("#gr-fab-btn");if(!e)return;const t=window.innerWidth,i=window.innerHeight,n=this.getSafeInsets(),a=Math.max(1,t-H-n.left-n.right),r=Math.max(1,i-H-n.top-n.bottom),o=et(n.left+this.fabPos.xRatio*a,n.top+this.fabPos.yRatio*r,t,i,n);e.style.left=`${o.x}px`,e.style.top=`${o.y}px`,this.menuOpen&&this.positionMenuNearFab()}positionMenuNearFab(){const e=this.root.querySelector("#gr-fab-btn"),t=this.root.querySelector("#gr-fab-menu");if(!e||!t)return;const i=window.innerWidth,n=window.innerHeight,a=this.getSafeInsets(),r=parseFloat(e.style.left)||0,o=parseFloat(e.style.top)||0,l=164,c=186,d=r+H/2>i/2,h=o+H+8+c>n-a.bottom,u=d?Math.max(a.left,r+H-l):Math.min(i-l-a.right,r),p=h?Math.max(a.top,o-c-8):Math.min(n-c-a.bottom,o+H+8);t.style.left=`${Math.round(u)}px`,t.style.top=`${Math.round(p)}px`}bindFloatingControls(){const e=this.root.querySelector("#gr-fab-btn"),t=this.root.querySelector("#gr-menu-backdrop");if(!e)return;let i=null,n=0,a=0,r=0,o=0,l=!1;e.addEventListener("pointerdown",d=>{d.button!==0&&d.pointerType==="mouse"||(i=d.pointerId,n=d.clientX,a=d.clientY,r=parseFloat(e.style.left)||0,o=parseFloat(e.style.top)||0,l=!1,e.setPointerCapture(d.pointerId))}),e.addEventListener("pointermove",d=>{if(i!==d.pointerId)return;const h=d.clientX-n,u=d.clientY-a;if(!l&&Math.hypot(h,u)>ri&&(l=!0,e.classList.add("is-dragging"),this.menuOpen&&this.setMenuOpen(!1)),!l)return;const p=this.getSafeInsets(),b=et(r+h,o+u,window.innerWidth,window.innerHeight,p);e.style.left=`${b.x}px`,e.style.top=`${b.y}px`});const c=(d,h)=>{if(i===d.pointerId)if(i=null,e.classList.remove("is-dragging"),e.hasPointerCapture(d.pointerId)&&e.releasePointerCapture(d.pointerId),l){const u=this.getSafeInsets(),p=parseFloat(e.style.left)||0,b=parseFloat(e.style.top)||0,m=Math.max(1,window.innerWidth-H-u.left-u.right),y=Math.max(1,window.innerHeight-H-u.top-u.bottom);this.fabPos={xRatio:Math.min(1,Math.max(0,(p-u.left)/m)),yRatio:Math.min(1,Math.max(0,(b-u.top)/y))},this.saveFabPosition()}else h||this.setMenuOpen(!this.menuOpen)};e.addEventListener("pointerup",d=>c(d,!1)),e.addEventListener("pointercancel",d=>c(d,!0)),t?.addEventListener("click",()=>this.setMenuOpen(!1)),this.root.querySelector("#gr-btn-resume")?.addEventListener("click",()=>{this.paused&&this.setPaused(!1),this.setMenuOpen(!1)}),this.root.querySelector("#gr-btn-pause")?.addEventListener("click",()=>{this.setPaused(!0)}),this.root.querySelector("#gr-btn-restart")?.addEventListener("click",()=>{if(this.iframe){this.iframe.srcdoc=tt(),this.paused=!1;const d=this.root.querySelector("#gr-btn-pause");d&&(d.disabled=!1)}this.setMenuOpen(!1)}),this.root.querySelector("#gr-btn-exit")?.addEventListener("click",()=>{this.setMenuOpen(!1),this.exit()})}async exit(){if(!this.activeGame)return;this.postEvent("pause"),await new Promise(i=>setTimeout(i,120));const e=Math.max(0,Math.round((Date.now()-this.startedWallMs)/1e3)),t={...this.activeGame,playtimeSec:(this.activeGame.playtimeSec||0)+e,lastPlayedAt:Date.now()};window.removeEventListener("message",this.onMessageBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),window.removeEventListener("resize",this.onResizeBound),this.iframe&&(this.iframe.removeAttribute("srcdoc"),this.iframe.remove(),this.iframe=null),this.root.innerHTML="",this.activeGame=null,this.sessionToken="",document.body.classList.remove("player-expanded-lock"),await re(t),this.callbacks.onExit(t)}updateOrientationBanner(){const e=this.root.querySelector("#gr-rotate-banner");if(!e||!this.activeGame)return;const t=this.activeGame.manifest.orientation==="landscape",i=window.innerHeight>window.innerWidth;e.classList.toggle("hidden",!(t&&i))}async sendGameFiles(){const e=this.activeGame,t=this.iframe;if(!(!e||!t?.contentWindow))try{const i=await ni(e.id,e.installDir);if(this.activeGame!==e||this.iframe!==t||!t.contentWindow)return;t.contentWindow.postMessage({protocol:se,type:"load",token:this.sessionToken,entry:e.manifest.entry,files:i},"*")}catch(i){console.error("[FlightOS] Could not read game files from storage:",i),alert("Không đọc được tệp game trong bộ nhớ. Hãy cài lại game này."),this.exit()}}postEvent(e){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:se,token:this.sessionToken,type:"event",event:e},"*")}postResponse(e,t,i,n){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:se,token:this.sessionToken,type:"response",requestId:e,ok:t,result:i,error:n},"*")}async handleMessage(e){if(!this.activeGame||!this.iframe||e.source!==this.iframe.contentWindow)return;const t=e.data;if(t&&typeof t=="object"&&t.protocol===se&&t.type==="loader-ready"){await this.sendGameFiles();return}if(t&&typeof t=="object"&&t.protocol===se&&t.type==="loader-error"){console.error("[FlightOS] Game loader error:",t.error);return}const i=oi(e.data,this.sessionToken);if(!i)return;const n=this.activeGame.id,a=this.activeGame.manifest.saveVersion||1;try{if(i.action==="ready"){this.activeGame.runtimeVerifiedAt=Date.now(),await re(this.activeGame),this.postResponse(i.requestId,!0,{hosted:!0,sdkVersion:1,settings:{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1},capabilities:{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)}});return}if(i.action==="save"){const r=String(i.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=JSON.stringify(i.payload.data??null);if(o.length>ai){this.postResponse(i.requestId,!1,void 0,"Save payload exceeds 2 MB limit.");return}const l=Date.now();await _e({key:`${n}::${r}`,gameId:n,slot:r,saveVersion:a,savedAt:l,sizeBytes:o.length,data:i.payload.data??null}),this.postResponse(i.requestId,!0,{ok:!0,slot:r,savedAt:l});return}if(i.action==="load"){const r=String(i.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=await At(n,r);this.postResponse(i.requestId,!0,o?o.data:null);return}if(i.action==="listSaves"){const r=await Pe(n);this.postResponse(i.requestId,!0,r.map(o=>({slot:o.slot,savedAt:o.savedAt,saveVersion:o.saveVersion,sizeBytes:o.sizeBytes})));return}if(i.action==="deleteSave"){const r=String(i.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto";await It(n,r),this.postResponse(i.requestId,!0,{ok:!0});return}if(i.action==="getSettings"){this.postResponse(i.requestId,!0,{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1});return}if(i.action==="getCapabilities"){this.postResponse(i.requestId,!0,{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)});return}if(i.action==="reportAchievement"){const r=String(i.payload.id||"").slice(0,64);if(r){const o=new Set(this.activeGame.achievements||[]);o.add(r),this.activeGame.achievements=Array.from(o),await re(this.activeGame)}this.postResponse(i.requestId,!0,{ok:!0,id:r});return}if(i.action==="exit"){this.postResponse(i.requestId,!0,{ok:!0}),this.exit();return}this.postResponse(i.requestId,!1,void 0,`Unknown SDK action: ${i.action}`)}catch(r){this.postResponse(i.requestId,!1,void 0,r instanceof Error?r.message:String(r))}}}class ci{state="IDLE";activePointerId=null;downX=0;downY=0;downSide="center";movedTooFar=!1;holdTimer=null;singleTapTimer=null;seekBurstTimer=null;lastTapTime=0;lastTapSide=null;seekBurstSide=null;seekAccumulatedSec=0;savedPlaybackRate=1;seekStepSec;doubleTapWindowMs;seekBurstWindowMs;holdDelayMs;holdMoveTolerancePx;holdSpeedRate;callbacks;constructor(e,t={}){this.callbacks=e,this.seekStepSec=t.seekStepSec??10,this.doubleTapWindowMs=t.doubleTapWindowMs??250,this.seekBurstWindowMs=t.seekBurstWindowMs??750,this.holdDelayMs=t.holdDelayMs??260,this.holdMoveTolerancePx=t.holdMoveTolerancePx??16,this.holdSpeedRate=t.holdSpeedRate??2}getState(){return this.state}classifySide(e,t,i){if(i<=0)return"center";const n=(e-t)/i;return n<.36?"left":n>.64?"right":"center"}handlePointerDown(e,t,i,n,a,r=Date.now()){this.activePointerId!==null&&this.activePointerId!==e||(this.activePointerId=e,this.downX=t,this.downY=i,this.movedTooFar=!1,this.downSide=this.classifySide(t,n,a),!(this.state==="SEEK_BURST"&&this.downSide===this.seekBurstSide)&&(this.state="POINTER_DOWN",this.clearHoldTimer(),this.holdTimer=setTimeout(()=>{this.state==="POINTER_DOWN"&&!this.movedTooFar&&(this.clearSingleTapTimer(),this.clearSeekBurst(),this.savedPlaybackRate=this.callbacks.getCurrentPlaybackRate(),this.state="HOLD_2X",this.callbacks.onHoldSpeedStart(this.holdSpeedRate))},this.holdDelayMs)))}handlePointerMove(e,t,i){if(this.activePointerId!==e)return;Math.hypot(t-this.downX,i-this.downY)>this.holdMoveTolerancePx&&(this.movedTooFar=!0,this.state==="POINTER_DOWN"&&this.clearHoldTimer())}handlePointerUp(e,t=Date.now()){if(this.activePointerId!==e)return;if(this.activePointerId=null,this.clearHoldTimer(),this.state==="HOLD_2X"){this.endHoldSpeed();return}if(this.movedTooFar){this.state="IDLE";return}const i=this.downSide;if(this.state==="SEEK_BURST"&&this.seekBurstSide&&i===this.seekBurstSide){const n=i==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec+=n,this.callbacks.onDoubleTapSeek(i,this.seekAccumulatedSec,n),this.armSeekBurstTimer(),this.lastTapTime=t,this.lastTapSide=i;return}if((i==="left"||i==="right")&&this.lastTapSide===i&&t-this.lastTapTime<=this.doubleTapWindowMs){this.clearSingleTapTimer(),this.state="SEEK_BURST",this.seekBurstSide=i;const n=i==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec=n,this.callbacks.onDoubleTapSeek(i,this.seekAccumulatedSec,n),this.armSeekBurstTimer(),this.lastTapTime=t,this.lastTapSide=i;return}this.lastTapTime=t,this.lastTapSide=i,this.state="IDLE",i==="center"?(this.clearSingleTapTimer(),this.callbacks.onSingleTap()):(this.clearSingleTapTimer(),this.singleTapTimer=setTimeout(()=>{this.singleTapTimer=null,this.state==="IDLE"&&this.callbacks.onSingleTap()},this.doubleTapWindowMs))}handleCancel(){this.activePointerId=null,this.clearHoldTimer(),this.clearSingleTapTimer(),this.state==="HOLD_2X"?this.endHoldSpeed():(this.clearSeekBurst(),this.state="IDLE")}dispose(){this.handleCancel()}endHoldSpeed(){const e=this.savedPlaybackRate;this.state="IDLE",this.lastTapTime=0,this.lastTapSide=null,this.callbacks.onHoldSpeedEnd(e)}armSeekBurstTimer(){this.seekBurstTimer!==null&&clearTimeout(this.seekBurstTimer),this.seekBurstTimer=setTimeout(()=>{this.clearSeekBurst(),this.state="IDLE"},this.seekBurstWindowMs)}clearSeekBurst(){this.seekBurstTimer!==null&&(clearTimeout(this.seekBurstTimer),this.seekBurstTimer=null),this.seekBurstSide!==null&&(this.seekBurstSide=null,this.seekAccumulatedSec=0,this.callbacks.onSeekBurstEnd?.())}clearHoldTimer(){this.holdTimer!==null&&(clearTimeout(this.holdTimer),this.holdTimer=null)}clearSingleTapTimer(){this.singleTapTimer!==null&&(clearTimeout(this.singleTapTimer),this.singleTapTimer=null)}}const k={gamepad:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',video:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',videoTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',importTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',importBig:'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',check:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',settings:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',home:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',gamepadTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',plane:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>',user:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',back:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',lock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',unlock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-1.9"/></svg>',play:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l13 7-13 7z"/></svg>',pause:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg>',star:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',starFilled:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#FFB347" stroke="#FFB347" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',search:'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',warn:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18.2A2 2 0 003.5 21h17a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'};function di(s){const e=s.replace(/^\uFEFF/,"").replace(/\r\n/g,`
`);return e.trimStart().startsWith("WEBVTT")?e:`WEBVTT

${e.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2").trimStart()}`}const ui=[.25,.5,.75,1,1.25,1.5,1.75,2,2.5,3],hi=[{label:"Tắt",minutes:0},{label:"15 phút",minutes:15},{label:"30 phút",minutes:30},{label:"45 phút",minutes:45},{label:"60 phút",minutes:60},{label:"Hết video này",minutes:-1}];class pi{root;callbacks;settings;overlayRoot;videoEl;gestureLayer;controlsOverlay;seekInput;timeCurrentEl;timeRemSpeedEl;playBtn;seekBackBtn;seekFwdBtn;speedBtn;subBtn;fitBtn;sleepBtn;lockBtn;titleEl;holdPill;seekPillLeft;seekPillRight;errorBanner;quickMenu;subFileInput;gestures;currentRecord=null;currentObjectUrl=null;currentSubUrl=null;controlsVisible=!0;controlsLocked=!1;isFillMode=!1;isScrubbing=!1;hideControlsTimer=null;sleepTimer=null;sleepModeMinutes=0;lastSavedTime=-1;lastSaveWallMs=0;loadStartMs=0;firstFrameRecorded=!1;pendingResumeSec=0;constructor(e,t,i){this.root=e,this.settings=t,this.callbacks=i,this.root.innerHTML=`
      <div class="vp-overlay hidden" role="dialog" aria-label="Trình phát video">
        <div class="vp-stage">
          <video class="vp-video" playsinline webkit-playsinline preload="metadata"></video>
          <div class="vp-gesture-layer" aria-label="Bề mặt cử chỉ trình phát"></div>

          <div class="vp-hold-pill hidden" aria-live="polite">2x khi giữ tay</div>
          <div class="vp-seek-pill vp-seek-left hidden" aria-live="polite">−10s</div>
          <div class="vp-seek-pill vp-seek-right hidden" aria-live="polite">+10s</div>
          <div class="vp-error-banner hidden"></div>

          <div class="vp-controls" data-visible="true">
            <div class="vp-top">
              <button type="button" class="vp-circle-btn" data-role="back" aria-label="Quay lại">${k.back}</button>
              <div class="vp-title">Chưa chọn video</div>
              <button type="button" class="vp-circle-btn" data-role="more" title="Tùy chọn nâng cao" aria-label="Tùy chọn">⋯</button>
              <button type="button" class="vp-circle-btn" data-role="lock" aria-label="Khóa điều khiển">${k.unlock}</button>
            </div>

            <div class="vp-center">
              <button type="button" class="vp-seek-circle" data-role="seek-back" aria-label="Lùi">−${t.seekStepSec}</button>
              <button type="button" class="vp-play-circle" data-role="play" aria-label="Phát hoặc tạm dừng">${k.play}</button>
              <button type="button" class="vp-seek-circle" data-role="seek-fwd" aria-label="Tới">+${t.seekStepSec}</button>
            </div>

            <div class="vp-bottom-pill">
              <input type="range" class="vp-seek-bar" data-role="seek" min="0" max="100" step="0.1" value="0" aria-label="Thanh thời gian" />
              <div class="vp-bottom-row">
                <div class="vp-time-group">
                  <span class="vp-time-mono" data-role="time-current">0:00 / 0:00</span>
                  <span class="vp-time-rem" data-role="time-rem-speed"></span>
                </div>
                <div class="vp-actions-row">
                  <button type="button" class="vp-text-btn" data-role="speed">Tốc độ 1x</button>
                  <button type="button" class="vp-text-btn" data-role="sub">Phụ đề</button>
                  <button type="button" class="vp-text-btn" data-role="fit">Vừa khung</button>
                  <button type="button" class="vp-text-btn" data-role="sleep">Hẹn giờ ngủ</button>
                </div>
              </div>
            </div>
          </div>

          <div class="vp-quick-menu hidden" data-role="quick-menu"></div>
          <input type="file" class="hidden" data-role="sub-file" accept=".vtt,.srt,text/vtt,text/plain" />
        </div>
      </div>
    `,this.overlayRoot=this.root.querySelector(".vp-overlay"),this.videoEl=this.root.querySelector(".vp-video"),this.gestureLayer=this.root.querySelector(".vp-gesture-layer"),this.controlsOverlay=this.root.querySelector(".vp-controls"),this.seekInput=this.root.querySelector('[data-role="seek"]'),this.timeCurrentEl=this.root.querySelector('[data-role="time-current"]'),this.timeRemSpeedEl=this.root.querySelector('[data-role="time-rem-speed"]'),this.playBtn=this.root.querySelector('[data-role="play"]'),this.seekBackBtn=this.root.querySelector('[data-role="seek-back"]'),this.seekFwdBtn=this.root.querySelector('[data-role="seek-fwd"]'),this.speedBtn=this.root.querySelector('[data-role="speed"]'),this.subBtn=this.root.querySelector('[data-role="sub"]'),this.fitBtn=this.root.querySelector('[data-role="fit"]'),this.sleepBtn=this.root.querySelector('[data-role="sleep"]'),this.lockBtn=this.root.querySelector('[data-role="lock"]'),this.titleEl=this.root.querySelector(".vp-title"),this.holdPill=this.root.querySelector(".vp-hold-pill"),this.seekPillLeft=this.root.querySelector(".vp-seek-left"),this.seekPillRight=this.root.querySelector(".vp-seek-right"),this.errorBanner=this.root.querySelector(".vp-error-banner"),this.quickMenu=this.root.querySelector('[data-role="quick-menu"]'),this.subFileInput=this.root.querySelector('[data-role="sub-file"]');const n=this.videoEl;"preservesPitch"in n&&(n.preservesPitch=!0),"webkitPreservesPitch"in n&&(n.webkitPreservesPitch=!0),this.initGestureController(),this.bindEvents()}updateSettings(e){this.settings=e,this.seekBackBtn.textContent=`−${e.seekStepSec}`,this.seekFwdBtn.textContent=`+${e.seekStepSec}`,this.holdPill.textContent=`${e.holdSpeedRate}x khi giữ tay`,this.gestures.dispose(),this.initGestureController()}isOpen(){return!this.overlayRoot.classList.contains("hidden")}loadFile(e,t){this.releaseCurrentMedia(),this.currentRecord=t,this.pendingResumeSec=t.currentTimeSec>1?t.currentTimeSec:0,this.lastSavedTime=t.currentTimeSec,this.firstFrameRecorded=!1,this.loadStartMs=performance.now(),this.errorBanner.classList.add("hidden"),this.errorBanner.textContent="",this.titleEl.textContent=t.title,this.overlayRoot.classList.remove("hidden"),document.body.classList.add("player-expanded-lock");const i=URL.createObjectURL(e);this.currentObjectUrl=i,this.videoEl.src=i;const n=this.settings.rememberPlaybackRate&&(t.playbackRate||this.settings.defaultPlaybackRate)||1;this.videoEl.playbackRate=n,this.speedBtn.textContent=`Tốc độ ${n}x`,t.subtitleVtt&&this.attachSubtitleTrack(t.subtitleVtt,t.subtitleLabel||"Phụ đề"),this.videoEl.load(),this.setControlsVisible(!0),this.callbacks.onMetricsUpdate({playbackError:null,timeToFirstFrameMs:null}),this.videoEl.play().catch(()=>{this.setControlsVisible(!0)})}close(){this.releaseCurrentMedia(),this.clearSleepTimer(),this.closeQuickMenu(),this.overlayRoot.classList.add("hidden"),document.body.classList.remove("player-expanded-lock"),this.callbacks.onClose?.()}releaseCurrentMedia(){this.flushProgress(!0),this.gestures.handleCancel(),this.videoEl.pause(),this.videoEl.removeAttribute("src"),this.clearSubtitleTrack(),this.videoEl.load(),this.currentObjectUrl&&(URL.revokeObjectURL(this.currentObjectUrl),this.currentObjectUrl=null),this.currentRecord=null}async runSeekTest(){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration)||this.videoEl.duration<2)return{ok:!1,detail:"Cần mở video dài >= 2 giây trước khi thử tua."};const e=this.videoEl.duration,t=Math.max(0,Math.min(e-1.5,e*.85)),i=this.videoEl.currentTime,n=a=>new Promise((r,o)=>{const l=performance.now(),c=window.setTimeout(()=>{u(),o(new Error(`Tua tới ${V(a)} quá thời gian (>8s)`))},8e3),d=()=>{u(),r(Math.round(performance.now()-l))},h=()=>{u(),o(new Error("Lỗi video khi thử tua"))},u=()=>{window.clearTimeout(c),this.videoEl.removeEventListener("seeked",d),this.videoEl.removeEventListener("error",h)};this.videoEl.addEventListener("seeked",d,{once:!0}),this.videoEl.addEventListener("error",h,{once:!0}),this.videoEl.currentTime=a});try{const a=await n(t),r=await n(i),o=`Tua 85%: ${a} ms | Quay lại: ${r} ms`;return this.callbacks.onMetricsUpdate({seekTestResult:o,seekTestStatus:"PASS"}),{ok:!0,detail:o}}catch(a){const r=a instanceof Error?a.message:String(a);return this.callbacks.onMetricsUpdate({seekTestResult:r,seekTestStatus:"FAIL"}),{ok:!1,detail:r}}}initGestureController(){this.gestures=new ci({onSingleTap:()=>{if(!this.quickMenu.classList.contains("hidden")){this.closeQuickMenu();return}if(this.controlsLocked){this.setControlsVisible(!0),this.scheduleControlsHide();return}this.setControlsVisible(!this.controlsVisible)},onDoubleTapSeek:(e,t,i)=>{this.controlsLocked||(this.seekBy(i),this.showSeekFeedback(e,t))},onSeekBurstEnd:()=>{this.seekPillLeft.classList.add("hidden"),this.seekPillRight.classList.add("hidden")},onHoldSpeedStart:e=>{this.controlsLocked||!this.videoEl.src||(this.videoEl.playbackRate=e,this.holdPill.textContent=`${e}x khi giữ tay`,this.holdPill.classList.remove("hidden"))},onHoldSpeedEnd:e=>{this.videoEl.playbackRate=e,this.speedBtn.textContent=`Tốc độ ${e}x`,this.holdPill.classList.add("hidden"),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)},getCurrentPlaybackRate:()=>this.videoEl.playbackRate||1},{seekStepSec:this.settings.seekStepSec,holdSpeedRate:this.settings.holdSpeedRate})}bindEvents(){this.gestureLayer.addEventListener("contextmenu",t=>t.preventDefault()),this.gestureLayer.addEventListener("pointerdown",t=>{if(t.button!==0&&t.pointerType==="mouse")return;const i=this.gestureLayer.getBoundingClientRect();this.gestures.handlePointerDown(t.pointerId,t.clientX,t.clientY,i.left,i.width)}),this.gestureLayer.addEventListener("pointermove",t=>{this.gestures.handlePointerMove(t.pointerId,t.clientX,t.clientY)}),this.gestureLayer.addEventListener("pointerup",t=>{this.gestures.handlePointerUp(t.pointerId)}),this.gestureLayer.addEventListener("pointercancel",()=>this.gestures.handleCancel()),this.gestureLayer.addEventListener("touchcancel",()=>this.gestures.handleCancel()),window.addEventListener("blur",()=>this.gestures.handleCancel()),document.addEventListener("visibilitychange",()=>{document.hidden&&(this.gestures.handleCancel(),this.flushProgress(!0))}),window.addEventListener("pagehide",()=>{this.gestures.handleCancel(),this.flushProgress(!0)}),this.root.querySelector('[data-role="back"]')?.addEventListener("click",t=>{t.stopPropagation(),this.close()}),this.playBtn.addEventListener("click",t=>{t.stopPropagation(),!(this.controlsLocked||!this.videoEl.src)&&(this.videoEl.paused?this.videoEl.play().catch(()=>{}):this.videoEl.pause())}),this.seekBackBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked||this.seekBy(-this.settings.seekStepSec)}),this.seekFwdBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked||this.seekBy(this.settings.seekStepSec)}),this.lockBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked=!this.controlsLocked,this.lockBtn.innerHTML=this.controlsLocked?k.lock:k.unlock,this.controlsOverlay.classList.toggle("vp-locked",this.controlsLocked),this.closeQuickMenu()}),this.fitBtn.addEventListener("click",t=>{t.stopPropagation(),this.isFillMode=!this.isFillMode,this.videoEl.style.objectFit=this.isFillMode?"cover":"contain",this.fitBtn.textContent=this.isFillMode?"Lấp đầy":"Vừa khung"}),this.speedBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSpeedMenu()}),this.sleepBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSleepMenu()}),this.subBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSubtitleMenu()}),this.root.querySelector('[data-role="more"]')?.addEventListener("click",t=>{t.stopPropagation(),this.openMoreMenu()}),this.subFileInput.addEventListener("change",async()=>{const t=this.subFileInput.files?.[0];if(!t)return;const i=await t.text(),n=di(i);this.attachSubtitleTrack(n,t.name),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{subtitleVtt:n,subtitleLabel:t.name}),this.closeQuickMenu()}),this.seekInput.addEventListener("input",()=>{this.isScrubbing=!0,this.updateTimeLabels(Number(this.seekInput.value),this.videoEl.duration||0)}),this.seekInput.addEventListener("change",()=>{const t=Number(this.seekInput.value);Number.isFinite(t)&&(this.videoEl.currentTime=t),this.isScrubbing=!1,this.flushProgress(!0)}),this.videoEl.addEventListener("loadedmetadata",()=>{const t=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:0;this.seekInput.max=String(t||100),this.pendingResumeSec>1&&t>0&&this.pendingResumeSec<t-2&&(this.videoEl.currentTime=this.pendingResumeSec),this.pendingResumeSec=0;const i=this.detectCodecInfo();this.callbacks.onMetricsUpdate({videoDurationSec:t,videoWidth:this.videoEl.videoWidth||null,videoHeight:this.videoEl.videoHeight||null,codecInfo:i}),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{durationSec:t,width:this.videoEl.videoWidth||null,height:this.videoEl.videoHeight||null,codecInfo:i,offlineVerifiedAt:Date.now()}),this.updateTimeLabels(this.videoEl.currentTime,t)});const e=()=>{if(this.firstFrameRecorded||this.loadStartMs<=0)return;this.firstFrameRecorded=!0;const t=Math.max(1,Math.round(performance.now()-this.loadStartMs));this.callbacks.onMetricsUpdate({timeToFirstFrameMs:t,lastSuccessfulPlaybackAt:Date.now()})};this.videoEl.addEventListener("loadeddata",e),this.videoEl.addEventListener("playing",()=>{e(),this.playBtn.innerHTML=k.pause,this.scheduleControlsHide()}),this.videoEl.addEventListener("pause",()=>{this.playBtn.innerHTML=k.play,this.flushProgress(!0),this.setControlsVisible(!0)}),this.videoEl.addEventListener("timeupdate",()=>{this.isScrubbing||(this.seekInput.value=String(this.videoEl.currentTime||0),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)),this.flushProgress(!1)}),this.videoEl.addEventListener("ended",()=>{this.playBtn.innerHTML=k.play;const t=this.currentRecord?.id;if(this.flushProgress(!0,!0),this.sleepModeMinutes===-1){this.clearSleepTimer(),this.setControlsVisible(!0);return}this.settings.autoplayNext&&t&&this.callbacks.onRequestNext?this.callbacks.onRequestNext(t):this.setControlsVisible(!0)}),this.videoEl.addEventListener("error",()=>{const t=this.videoEl.error,i=t?`MediaError mã ${t.code}${t.message?`: ${t.message}`:""}`:"Không thể giải mã hoặc phát video này.";this.errorBanner.textContent=`Lỗi phát video: ${i}`,this.errorBanner.classList.remove("hidden"),this.callbacks.onMetricsUpdate({playbackError:i})})}openSpeedMenu(){const e=this.videoEl.playbackRate||1;this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tốc độ phát</div>
      <div class="vp-menu-grid">
        ${ui.map(t=>`<button type="button" class="vp-menu-chip ${t===e?"active":""}" data-rate="${t}">${t}x</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-rate]").forEach(t=>{t.addEventListener("click",i=>{i.stopPropagation();const n=Number(t.dataset.rate)||1;this.videoEl.playbackRate=n,this.speedBtn.textContent=`Tốc độ ${n}x`,this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0),this.flushProgress(!0),this.closeQuickMenu()})})}openSleepMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Hẹn giờ ngủ</div>
      <div class="vp-menu-list">
        ${hi.map(e=>`<button type="button" class="vp-menu-item ${this.sleepModeMinutes===e.minutes?"active":""}" data-mins="${e.minutes}">${e.label}</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-mins]").forEach(e=>{e.addEventListener("click",t=>{t.stopPropagation();const i=Number(e.dataset.mins);this.setSleepTimer(i),this.closeQuickMenu()})})}openSubtitleMenu(){const e=Array.from(this.videoEl.textTracks),t=e.some(i=>i.mode==="showing");this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Phụ đề (.vtt / .srt)</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item ${t?"":"active"}" data-sub-act="off">Tắt phụ đề</button>
        ${e.map((i,n)=>`<button type="button" class="vp-menu-item ${i.mode==="showing"?"active":""}" data-sub-idx="${n}">${i.label||`Phụ đề #${n+1}`}</button>`).join("")}
        <button type="button" class="vp-menu-item" data-sub-act="load">+ Chọn tệp .vtt / .srt từ Tệp</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelector('[data-sub-act="off"]')?.addEventListener("click",i=>{i.stopPropagation();for(const n of Array.from(this.videoEl.textTracks))n.mode="disabled";this.subBtn.textContent="Phụ đề",this.closeQuickMenu()}),this.quickMenu.querySelector('[data-sub-act="load"]')?.addEventListener("click",i=>{i.stopPropagation(),this.subFileInput.value="",this.subFileInput.click()}),this.quickMenu.querySelectorAll("[data-sub-idx]").forEach(i=>{i.addEventListener("click",n=>{n.stopPropagation();const a=Number(i.dataset.subIdx);Array.from(this.videoEl.textTracks).forEach((r,o)=>{r.mode=o===a?"showing":"disabled"}),this.subBtn.textContent="Phụ đề: Bật",this.closeQuickMenu()})})}openMoreMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tùy chọn nâng cao</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item" data-more="prev">Video trước</button>
        <button type="button" class="vp-menu-item" data-more="next">Video tiếp theo</button>
        <button type="button" class="vp-menu-item" data-more="restart">Phát lại từ đầu</button>
        <button type="button" class="vp-menu-item" data-more="native-fs">Toàn màn hình gốc (iOS)</button>
        <button type="button" class="vp-menu-item" data-more="seek-test">Chạy kiểm tra tua 85% (Probe)</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-more]").forEach(e=>{e.addEventListener("click",async t=>{t.stopPropagation();const i=e.dataset.more;if(this.closeQuickMenu(),i==="prev"&&this.currentRecord)this.callbacks.onRequestPrev?.(this.currentRecord.id);else if(i==="next"&&this.currentRecord)this.callbacks.onRequestNext?.(this.currentRecord.id);else if(i==="restart")this.videoEl.currentTime=0,this.videoEl.play().catch(()=>{});else if(i==="native-fs"){const n=this.videoEl;typeof n.webkitEnterFullscreen=="function"?n.webkitEnterFullscreen():typeof this.videoEl.requestFullscreen=="function"&&this.videoEl.requestFullscreen().catch(()=>{})}else if(i==="seek-test"){const n=await this.runSeekTest();alert(n.ok?`Kiểm tra tua thành công:
${n.detail}`:`Kiểm tra tua lỗi:
${n.detail}`)}})})}closeQuickMenu(){this.quickMenu.classList.add("hidden")}setSleepTimer(e){if(this.clearSleepTimer(),this.sleepModeMinutes=e,e===0){this.sleepBtn.textContent="Hẹn giờ ngủ";return}if(e===-1){this.sleepBtn.textContent="Ngủ: Hết video";return}this.sleepBtn.textContent=`Ngủ: ${e}p`,this.sleepTimer=setTimeout(()=>{this.videoEl.pause(),this.clearSleepTimer()},e*6e4)}clearSleepTimer(){this.sleepTimer&&(clearTimeout(this.sleepTimer),this.sleepTimer=null),this.sleepModeMinutes=0,this.sleepBtn.textContent="Hẹn giờ ngủ"}attachSubtitleTrack(e,t){this.clearSubtitleTrack();const i=new Blob([e],{type:"text/vtt;charset=utf-8"});this.currentSubUrl=URL.createObjectURL(i);const n=document.createElement("track");n.kind="subtitles",n.label=t,n.srclang="vi",n.src=this.currentSubUrl,n.default=!0,this.videoEl.appendChild(n),n.track.mode="showing",this.subBtn.textContent="Phụ đề: Bật"}clearSubtitleTrack(){this.videoEl.querySelectorAll("track").forEach(e=>e.remove()),this.currentSubUrl&&(URL.revokeObjectURL(this.currentSubUrl),this.currentSubUrl=null),this.subBtn.textContent="Phụ đề"}detectCodecInfo(){const e=this.currentRecord?.mimeType||"video/mp4",t=this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),i=this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"'),n=this.videoEl.videoWidth&&this.videoEl.videoHeight?`${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`:"không rõ";return`${e} (${n}) | H.264:${t||"no"} HEVC:${i||"no"}`}seekBy(e){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration))return;const t=Math.max(0,Math.min(this.videoEl.duration,this.videoEl.currentTime+e));this.videoEl.currentTime=t,this.seekInput.value=String(t),this.updateTimeLabels(t,this.videoEl.duration),this.flushProgress(!0)}showSeekFeedback(e,t){const i=e==="left"?this.seekPillLeft:this.seekPillRight;(e==="left"?this.seekPillRight:this.seekPillLeft).classList.add("hidden"),i.textContent=`${t>0?"+":"−"}${Math.abs(t)}s`,i.classList.remove("hidden")}updateTimeLabels(e,t){this.timeCurrentEl.textContent=`${V(e)} / ${V(t)}`;const i=this.videoEl.playbackRate||1,n=Math.max(0,(Number.isFinite(t)?t:0)-e),a=n/i;this.timeRemSpeedEl.textContent=n>0?i!==1?`Còn ${V(a)} (${i}x)`:`Còn ${V(n)}`:""}setControlsVisible(e){this.controlsVisible=e,this.controlsOverlay.dataset.visible=String(e),e&&!this.videoEl.paused?this.scheduleControlsHide():this.hideControlsTimer&&(clearTimeout(this.hideControlsTimer),this.hideControlsTimer=null)}scheduleControlsHide(){this.hideControlsTimer&&clearTimeout(this.hideControlsTimer),this.hideControlsTimer=setTimeout(()=>{!this.videoEl.paused&&!this.isScrubbing&&this.quickMenu.classList.contains("hidden")&&(this.controlsVisible=!1,this.controlsOverlay.dataset.visible="false")},3200)}flushProgress(e,t=!1){if(!this.currentRecord||this.currentRecord.storageMode==="direct-files")return;const i=Date.now(),n=this.videoEl.currentTime||0;if(!e&&(i-this.lastSaveWallMs<3e3||Math.abs(n-this.lastSavedTime)<1))return;this.lastSaveWallMs=i,this.lastSavedTime=n;const a=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:this.currentRecord.durationSec??0,r=t||a>0&&n/a>=.92;this.callbacks.onProgressSave(this.currentRecord.id,{currentTimeSec:t?0:n,playbackRate:this.videoEl.playbackRate||1,watched:r,lastPlayedAt:i})}}const fi=1179603761,it=16,mi=["wss://broker.emqx.io:8084/mqtt","wss://test.mosquitto.org:8081/mqtt"];function Ge(s){return Array.from(s).map(e=>e.toString(16).padStart(2,"0")).join("")}function pt(s=16){const e=new Uint8Array(s);return crypto.getRandomValues(e),Ge(e)}function gi(s){const e=new TextEncoder().encode(s);let t="";for(let i=0;i<e.length;i++)t+=String.fromCharCode(e[i]);return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function nt(s){const e=s.trim().replace(/-/g,"+").replace(/_/g,"/"),t=e.length%4===0?"":"=".repeat(4-e.length%4),i=atob(e+t),n=new Uint8Array(i.length);for(let a=0;a<i.length;a++)n[a]=i.charCodeAt(a);return new TextDecoder().decode(n)}async function ft(s,e="flightos-sig-aes"){const t=new TextEncoder().encode(`${e}:${s}`),i=await crypto.subtle.digest("SHA-256",t);return crypto.subtle.importKey("raw",i,{name:"AES-GCM"},!1,["encrypt","decrypt"])}async function mt(s,e="flightos/v1/"){const t=new TextEncoder().encode(`flightos-sig-topic:${s}`),i=await crypto.subtle.digest("SHA-256",t);return`${e}${Ge(new Uint8Array(i)).slice(0,32)}`}async function vi(s){const e=s.toUpperCase().replace(/[^A-Z0-9]/g,""),t=await mt(`pair-bootstrap:${e}`,"flightos/pair/"),i=await ft(`pair-bootstrap:${e}`,"flightos-pair-aes");return{topic:t,key:i}}async function yi(s,e){const t=crypto.getRandomValues(new Uint8Array(12)),i=new TextEncoder().encode(JSON.stringify(e)),n=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:t},s,i)),a=new Uint8Array(12+n.length);a.set(t,0),a.set(n,12);let r="";for(let o=0;o<a.length;o++)r+=String.fromCharCode(a[o]);return btoa(r)}async function bi(s,e){const t=atob(e),i=new Uint8Array(t.length);for(let o=0;o<t.length;o++)i[o]=t.charCodeAt(o);if(i.length<13)throw new Error("Ciphertext too short");const n=i.subarray(0,12),a=i.subarray(12),r=await crypto.subtle.decrypt({name:"AES-GCM",iv:n},s,a);return JSON.parse(new TextDecoder().decode(r))}async function gt(s,e){const t=new TextEncoder().encode(`flightos-auth:${s}`),i=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]),n=await crypto.subtle.sign("HMAC",i,new TextEncoder().encode(e));return Ge(new Uint8Array(n))}async function wi(s,e,t){const i=await gt(s,e);if(i.length!==t.length)return!1;let n=0;for(let a=0;a<i.length;a++)n|=i.charCodeAt(a)^t.charCodeAt(a);return n===0}function ki(s){if(s.byteLength<it)return null;const e=new DataView(s);if(e.getUint32(0,!0)!==fi)return null;const i=Number(e.getBigUint64(4,!0)),n=e.getUint32(12,!0);return it+n>s.byteLength?null:{offset:i,length:n}}function fe(s){const e=new TextEncoder().encode(s),t=new Uint8Array(2+e.length);return t[0]=e.length>>8&255,t[1]=e.length&255,t.set(e,2),t}function Si(s){const e=[];let t=s;do{let i=t%128;t=Math.floor(t/128),t>0&&(i|=128),e.push(i)}while(t>0);return new Uint8Array(e)}function ce(...s){const e=s.reduce((n,a)=>n+a.length,0),t=new Uint8Array(e);let i=0;for(const n of s)t.set(n,i),i+=n.length;return t}function Re(s,e){return ce(new Uint8Array([s]),Si(e.length),e)}async function xi(s,e,t,i,n=7e3){return new Promise((a,r)=>{let o=!1,l=null;const c=new WebSocket(s,"mqtt");c.binaryType="arraybuffer";const d=window.setTimeout(()=>{if(!o){o=!0;try{c.close()}catch{}r(new Error(`Signaling broker timeout: ${s}`))}},n),h=()=>{window.clearTimeout(d),l!==null&&(clearInterval(l),l=null)};c.onerror=()=>{o||(o=!0,h(),r(new Error(`Signaling broker failed: ${s}`)))},c.onclose=()=>{h()},c.onopen=()=>{const u=`fosm_${pt(5)}`,p=ce(fe("MQTT"),new Uint8Array([4,2,0,45]));c.send(Re(16,ce(p,fe(u))))},c.onmessage=async u=>{if(!(u.data instanceof ArrayBuffer))return;const p=new Uint8Array(u.data);if(p.length<2)return;const b=p[0]>>4;if(b===2)c.send(Re(130,ce(new Uint8Array([0,1]),fe(e),new Uint8Array([0]))));else if(b===9)o||(o=!0,window.clearTimeout(d),l=setInterval(()=>{c.readyState===WebSocket.OPEN&&c.send(new Uint8Array([192,0]))},25e3),a({brokerUrl:s,async publish(m,y=!1){if(c.readyState!==WebSocket.OPEN)throw new Error("Signaling channel is closed");const w=await yi(t,m),g=y?49:48;c.send(Re(g,ce(fe(e),new TextEncoder().encode(w))))},close(){h();try{c.close()}catch{}}}));else if(b===3){let m=1,y=0;do{if(m>=p.length)return;y=p[m++]}while((y&128)!==0);if(m+2>p.length)return;const w=p[m]<<8|p[m+1];if(m+=2+w,(p[0]>>1&3)>0&&(m+=2),m>=p.length)return;const x=new TextDecoder().decode(p.subarray(m));try{const F=await bi(t,x);i(F)}catch{}}}})}async function st(s,e,t){let i=new Error("No signaling brokers available");for(const n of mi)try{return await xi(n,s,e,t)}catch(a){i=a instanceof Error?a:new Error(String(a))}throw i}const le="0.3.0-direct-sync",at="flightos_paired_desktops",rt="flightos_sync_checkpoints",Ti=4*1024*1024;function ne(){const s=navigator.userAgent||"";return/iPhone/i.test(s)?"iPhone (FlightOS)":/iPad/i.test(s)?"iPad (FlightOS)":/Android/i.test(s)?"Android (FlightOS)":"Mobile Browser (FlightOS)"}function Ei(s,e){return(s.split(".").pop()||e).replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||e}class $i{callbacks;pairedDesktops=[];activeDesktop=null;connectionState="disconnected";activeTransfer=null;checkpoints=[];wakeLockEnabled=!0;diagnostics={connectionState:"disconnected",iceState:"new",signalingBroker:"",localStun:"",wakeLockSupported:"wakeLock"in navigator,wakeLockActive:!1,lastError:"",lifecycleNote:""};pc=null;dc=null;sig=null;authenticated=!1;currentTransfer=null;wakeLockSentinel=null;pendingPairSessionId=null;constructor(e){this.callbacks=e,this.setupLifecycleHandlers()}async init(){this.pairedDesktops=await Se(at)??[],this.checkpoints=await Se(rt)??[];const e=window.location.hash||"";if(e.startsWith("#pair=")){const t=e.slice(6);try{window.history.replaceState(null,"",window.location.pathname+window.location.search)}catch{}const i=this.parseManualPairPayload(t);if(i)return i}return this.pairedDesktops.length>0&&navigator.onLine&&this.connectToDesktop(this.pairedDesktops[0],!0),null}setupLifecycleHandlers(){document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"?(this.currentTransfer&&!this.currentTransfer.aborted&&(this.diagnostics.lifecycleNote="Ứng dụng chuyển sang nền / khóa màn hình — đã lưu điểm khôi phục để tiếp tục khi mở lại.",this.flushActiveCheckpoint(),this.notify()),this.releaseWakeLock()):document.visibilityState==="visible"&&(this.currentTransfer&&!this.currentTransfer.aborted&&this.wakeLockEnabled&&this.acquireWakeLock(),this.activeDesktop&&(this.connectionState==="disconnected"||this.connectionState==="error")&&navigator.onLine&&(this.diagnostics.lifecycleNote="Ứng dụng đã mở lại — đang tự kết nối lại với Desktop...",this.notify(),this.connectToDesktop(this.activeDesktop,!0)))}),window.addEventListener("pagehide",()=>{this.currentTransfer&&!this.currentTransfer.aborted&&this.flushActiveCheckpoint(),this.releaseWakeLock()})}notify(){this.diagnostics.connectionState=this.connectionState,this.callbacks.onStateChange()}async savePairedDesktops(){await ke(at,this.pairedDesktops)}async saveCheckpoints(){await ke(rt,this.checkpoints)}async acquireWakeLock(){if(!(!this.wakeLockEnabled||!("wakeLock"in navigator)))try{this.wakeLockSentinel=await navigator.wakeLock.request("screen"),this.diagnostics.wakeLockActive=!0,this.wakeLockSentinel.addEventListener("release",()=>{this.diagnostics.wakeLockActive=!1,this.notify()}),this.notify()}catch{this.diagnostics.wakeLockActive=!1}}releaseWakeLock(){if(this.wakeLockSentinel){try{this.wakeLockSentinel.release()}catch{}this.wakeLockSentinel=null}this.diagnostics.wakeLockActive=!1}parseManualPairPayload(e){try{let t=e.trim();const i=t.indexOf("#pair=");i!==-1&&(t=t.slice(i+6));const n=t.startsWith("{")?t:nt(t),a=JSON.parse(n),r=String(a.did||a.deviceId||""),o=String(a.dt||a.desktopId||""),l=String(a.dn||a.desktopName||"FlightOS Desktop"),c=String(a.sec||a.pairingSecret||""),d=String(a.ip||a.lanIp||""),h=Number(a.sp||a.stunPort||8767),u=a.sid?String(a.sid):void 0;return!r||!c||c.length<32?null:{deviceId:r,desktopId:o,desktopName:l,pairingSecret:c,lanIp:d,stunPort:h,sessionId:u}}catch{return null}}async pairWithShortCode(e){const t=e.toUpperCase().replace(/[^A-Z0-9]/g,"");if(t.length<6)throw new Error("Mã ghép đôi không hợp lệ (cần 8 ký tự, ví dụ: AB12-CD34).");const{topic:i,key:n}=await vi(t);return new Promise((a,r)=>{let o=!1,l=null;const c=window.setTimeout(()=>{o||(o=!0,l?.close(),r(new Error("Không nhận được phản hồi từ Desktop. Hãy kiểm tra mã ghép đôi và đảm bảo Desktop đang mở màn hình ghép đôi.")))},15e3);st(i,n,d=>{if(!o&&d.type==="pair_bundle"&&d.bundle){const h=d.bundle,u=this.parseManualPairPayload(JSON.stringify(h));u&&(o=!0,window.clearTimeout(c),l?.close(),a(u))}}).then(async d=>{l=d,await d.publish({type:"pair_request",deviceName:ne(),ts:Date.now()})}).catch(d=>{o||(o=!0,window.clearTimeout(c),r(d))})})}async approveAndSavePairing(e){const t={deviceId:e.deviceId,desktopId:e.desktopId,desktopName:e.desktopName,pairingSecret:e.pairingSecret,lanIp:e.lanIp,stunPort:e.stunPort,pairedAt:Date.now(),lastConnectedAt:null};return this.pendingPairSessionId=e.sessionId??null,this.pairedDesktops=[t,...this.pairedDesktops.filter(i=>i.deviceId!==t.deviceId)],await this.savePairedDesktops(),this.notify(),await this.connectToDesktop(t,!1),t}async forgetDesktop(e){this.activeDesktop?.deviceId===e&&this.disconnect(),this.pairedDesktops=this.pairedDesktops.filter(t=>t.deviceId!==e),await this.savePairedDesktops(),this.notify()}disconnect(){this.authenticated=!1,this.currentTransfer&&!this.currentTransfer.aborted&&(this.flushActiveCheckpoint(),this.activeTransfer&&(this.activeTransfer.stage="interrupted",this.activeTransfer.detail="Kết nối bị gián đoạn — sẽ tự tiếp tục khi kết nối lại.")),this.releaseWakeLock();try{this.dc?.close()}catch{}try{this.pc?.close()}catch{}this.sig?.close(),this.dc=null,this.pc=null,this.sig=null,this.connectionState="disconnected",this.diagnostics.iceState="closed",this.notify()}async connectToDesktop(e,t=!1){this.disconnect(),this.activeDesktop=e,this.connectionState="signaling",this.diagnostics.lastError="",this.diagnostics.localStun=e.lanIp&&e.stunPort?`stun:${e.lanIp}:${e.stunPort}`:"host/mDNS only",this.notify();try{const i=await ft(e.pairingSecret),n=await mt(e.pairingSecret),a=pt(12),r=async(l,c,d)=>{c&&(e.lanIp=c),d&&(e.stunPort=d),this.connectionState="connecting",this.notify();const h=[];e.lanIp&&e.stunPort&&h.push({urls:`stun:${e.lanIp}:${e.stunPort}`});const u=new RTCPeerConnection({iceServers:h});this.pc=u,this.attachPeerHandlers(u,e),await u.setRemoteDescription(l);const p=new Promise(m=>{const y=window.setTimeout(m,2500);u.onicegatheringstatechange=()=>{u.iceGatheringState==="complete"&&(window.clearTimeout(y),m())}}),b=await u.createAnswer();await u.setLocalDescription(b),await p,await this.sig?.publish({type:"answer",deviceId:e.deviceId,sdp:u.localDescription,deviceName:ne(),flightosVersion:le,sessionId:this.pendingPairSessionId,ts:Date.now()})},o=await st(n,i,l=>{l.type==="offer"&&l.sdp&&l.deviceId===e.deviceId&&r(l.sdp,typeof l.lanIp=="string"?l.lanIp:void 0,typeof l.stunPort=="number"?l.stunPort:void 0).catch(c=>{this.connectionState="error",this.diagnostics.lastError=c instanceof Error?c.message:String(c),this.notify()})});this.sig=o,this.diagnostics.signalingBroker=o.brokerUrl,await o.publish({type:"mobile_hello",deviceId:e.deviceId,deviceName:ne(),flightosVersion:le,sessionId:this.pendingPairSessionId,nonce:a,ts:Date.now()}),this.notify()}catch(i){this.connectionState="error",this.diagnostics.lastError=i instanceof Error?i.message:String(i),t||this.callbacks.onToast(`Không thể kết nối: ${this.diagnostics.lastError}`),this.notify()}}async createOfflineAnswer(e,t){this.disconnect(),this.activeDesktop=e,this.connectionState="connecting",this.notify();const i=JSON.parse(nt(t)),n=[],a=i.ip||e.lanIp,r=i.sp||e.stunPort;a&&r&&n.push({urls:`stun:${a}:${r}`});const o=new RTCPeerConnection({iceServers:n});this.pc=o,this.attachPeerHandlers(o,e),await o.setRemoteDescription(i.sdp);const l=new Promise(d=>{const h=window.setTimeout(d,2500);o.onicegatheringstatechange=()=>{o.iceGatheringState==="complete"&&(window.clearTimeout(h),d())}}),c=await o.createAnswer();return await o.setLocalDescription(c),await l,gi(JSON.stringify({sdp:o.localDescription,deviceName:ne(),ver:le}))}attachPeerHandlers(e,t){e.oniceconnectionstatechange=()=>{this.diagnostics.iceState=e.iceConnectionState,(e.iceConnectionState==="disconnected"||e.iceConnectionState==="failed"||e.iceConnectionState==="closed")&&this.connectionState==="connected"&&this.handleUnexpectedDisconnect(),this.notify()},e.ondatachannel=i=>{const n=i.channel;n.binaryType="arraybuffer",this.dc=n,n.onopen=()=>{this.connectionState="authenticating",this.authenticated=!1,this.notify()},n.onclose=()=>{(this.connectionState==="connected"||this.connectionState==="authenticating")&&this.handleUnexpectedDisconnect()},n.onerror=()=>{this.diagnostics.lastError="Lỗi kênh dữ liệu WebRTC DataChannel.",this.notify()},n.onmessage=a=>{typeof a.data=="string"?this.handleControlMessage(t,a.data):a.data instanceof ArrayBuffer&&this.handleBinaryChunk(a.data)}}}handleUnexpectedDisconnect(){this.authenticated=!1,this.currentTransfer&&!this.currentTransfer.aborted&&(this.flushActiveCheckpoint(),this.activeTransfer&&(this.activeTransfer.stage="interrupted",this.activeTransfer.detail="Mất kết nối giữa chừng — giữ nguyên phần đã tải để tiếp tục.")),this.releaseWakeLock(),this.connectionState="disconnected",this.notify()}sendJson(e){this.dc&&this.dc.readyState==="open"&&this.dc.send(JSON.stringify(e))}async handleControlMessage(e,t){let i;try{i=JSON.parse(t)}catch{return}const n=String(i.type||"");if(n==="auth_challenge"){const a=String(i.nonce||""),r=String(i.desktopSig||"");if(!await wi(e.pairingSecret,`desktop:${e.deviceId}:${a}`,r)){this.sendJson({type:"auth_error",reason:"Desktop authentication failed"}),this.disconnect();return}const l=await gt(e.pairingSecret,`mobile:${e.deviceId}:${a}`);this.sendJson({type:"auth_response",deviceId:e.deviceId,nonce:a,mobileSig:l,deviceName:ne(),flightosVersion:le,sessionId:this.pendingPairSessionId});return}if(n==="auth_ok"){this.authenticated=!0,this.pendingPairSessionId=null,this.connectionState="connected",this.diagnostics.lastError="",this.diagnostics.lifecycleNote="",e.lastConnectedAt=Date.now(),await this.savePairedDesktops(),this.callbacks.onToast(`Đã kết nối trực tiếp với ${e.desktopName}`),this.notify(),await this.sendInventory();return}if(n==="auth_error"){this.diagnostics.lastError=String(i.reason||"Thiết bị bị từ chối hoặc đã thu hồi quyền."),this.callbacks.onToast(this.diagnostics.lastError),this.disconnect();return}if(!this.authenticated){this.sendJson({type:"auth_error",reason:"Unauthenticated session"});return}if(n==="inventory_request"){await this.sendInventory();return}if(n==="transfer_offer"){await this.handleTransferOffer(i);return}if(n==="transfer_complete"){await this.handleTransferComplete(String(i.transferId||""));return}if(n==="transfer_cancel"){await this.cancelActiveTransfer(!1);return}if(n==="delete_video_request"){await this.handleDeleteVideoRequest(String(i.requestId||""),String(i.videoId||""),String(i.title||""));return}if(n==="uninstall_game_request"){await this.handleUninstallGameRequest(String(i.requestId||""),String(i.gameId||""),String(i.name||""),i.keepSaves!==!1);return}if(n==="backup_saves_request"){const a=String(i.requestId||""),r=String(i.gameId||""),o=await Pe(r);this.sendJson({type:"backup_saves_response",requestId:a,gameId:r,saves:o});return}if(n==="restore_saves_request"){const a=String(i.requestId||""),r=String(i.gameId||""),o=Array.isArray(i.saves)?i.saves:[];if(!await this.callbacks.onConfirmAction(`Khôi phục ${o.length} bản lưu game "${r}" từ Desktop?`)){this.sendJson({type:"restore_saves_response",requestId:a,ok:!1,error:"Người dùng đã hủy"});return}for(const c of o)c&&c.gameId===r&&c.slot&&await _e({...c,key:`${r}::${c.slot}`});this.sendJson({type:"restore_saves_response",requestId:a,ok:!0,count:o.length}),this.callbacks.onToast(`Đã khôi phục ${o.length} bản lưu cho ${r}.`)}}async sendInventory(){const[e,t,i]=await Promise.all([A(),K(),xe()]),n=e.filter(l=>l.importState==="Ready"),a=t.filter(l=>l.installState==="Ready"),r=n.reduce((l,c)=>l+(c.sizeBytes||0),0),o=a.reduce((l,c)=>l+(c.totalBytes||0),0);this.sendJson({type:"inventory_response",deviceName:ne(),flightosVersion:le,storage:{supported:i.supported,quotaBytes:i.quotaBytes,usageBytes:i.usageBytes,remainingBytes:i.remainingBytes,flightosBytes:r+o},videoCount:n.length,gameCount:a.length,videos:n.map(l=>({id:l.id,title:l.title,fileName:l.fileName,sizeBytes:l.sizeBytes,durationSec:l.durationSec,contentHash:l.contentHash||null,watched:l.watched,offlineVerifiedAt:l.offlineVerifiedAt||l.addedAt})),games:a.map(l=>({id:l.id,name:l.manifest.name,version:l.manifest.version,totalBytes:l.totalBytes,fileCount:l.fileCount,contentHash:l.contentHash||null,runtimeVerifiedAt:l.runtimeVerifiedAt||null}))})}async handleTransferOffer(e){const t=String(e.transferId||""),i=e.kind==="game"?"game":"video",n=String(e.fileName||""),a=String(e.title||n),r=Number(e.sizeBytes||0),o=String(e.rootHash||""),l=Number(e.blockSize||Ti),c=e.gameId?String(e.gameId):null,d=e.version?String(e.version):null;if(!t||!n||r<=0||!o){this.sendJson({type:"transfer_reject",transferId:t,reason:"invalid_metadata",message:"Thiếu thông tin tệp hợp lệ."});return}if(i==="video"){const y=(await A()).find(w=>w.importState==="Ready"&&w.contentHash&&w.contentHash===o);if(y&&y.opfsPath&&await te(y.opfsPath)){this.sendJson({type:"transfer_already_installed",transferId:t,kind:i,existingId:y.id,message:"Video đã có sẵn trên thiết bị và đã xác minh ngoại tuyến."});return}}else{const y=(await K()).find(w=>w.installState==="Ready"&&(w.contentHash&&w.contentHash===o||c&&d&&w.id===c&&w.manifest.version===d));if(y){this.sendJson({type:"transfer_already_installed",transferId:t,kind:i,existingId:y.id,message:`Game ${y.manifest.name} v${y.manifest.version} đã được cài đặt sẵn.`});return}}const h=await xe();if(h.supported&&h.remainingBytes!==null&&h.remainingBytes<r+16*1024*1024){this.sendJson({type:"transfer_reject",transferId:t,reason:"insufficient_storage",message:"Không đủ dung lượng trống trên thiết bị cho tệp này.",remainingBytes:h.remainingBytes});return}const u=this.checkpoints.find(m=>m.rootHash===o&&m.sizeBytes===r&&m.kind===i),p=u?u.tempName:`__part_${t.replace(/[^a-zA-Z0-9_-]/g,"")}.tmp`,b=u?u.receivedBytes:0;try{const m=new _t,y=await m.open(p,b);this.currentTransfer={transferId:t,kind:i,fileName:n,title:a,sizeBytes:r,rootHash:o,blockSize:l,tempName:p,durationSec:typeof e.durationSec=="number"?e.durationSec:null,subtitleVtt:typeof e.subtitleVtt=="string"?e.subtitleVtt:null,subtitleLabel:typeof e.subtitleLabel=="string"?e.subtitleLabel:null,writer:m,startedAt:performance.now(),resumeOffset:y,receivedBytes:y,lastAckMs:0,lastCheckpointBytes:y,aborted:!1},this.activeTransfer={transferId:t,kind:i,title:a,fileName:n,stage:"transferring",receivedBytes:y,totalBytes:r,speedBytesPerSec:0,etaSec:null,percent:r>0?Math.min(100,y/r*100):0,startedAt:Date.now(),detail:y>0?"Đang tiếp tục từ điểm khôi phục...":"Đang nhận dữ liệu trực tiếp vào OPFS..."},await this.acquireWakeLock(),this.notify(),this.sendJson({type:"transfer_accept",transferId:t,resumeOffset:y})}catch(m){this.sendJson({type:"transfer_reject",transferId:t,reason:"opfs_open_failed",message:m instanceof Error?m.message:String(m)})}}handleBinaryChunk(e){const t=this.currentTransfer;if(!t||t.aborted)return;const i=ki(e);if(!i)return;t.writer.writeChunk(i.offset,e,16,i.length);const n=i.offset+i.length;n>t.receivedBytes&&(t.receivedBytes=n);const a=performance.now();if(a-t.lastAckMs>=350||t.receivedBytes>=t.sizeBytes){t.lastAckMs=a;const r=Math.max((a-t.startedAt)/1e3,.05),l=Math.max(0,t.receivedBytes-t.resumeOffset)/r,c=Math.max(0,t.sizeBytes-t.receivedBytes),d=l>0?c/l:null;this.activeTransfer&&(this.activeTransfer.receivedBytes=t.receivedBytes,this.activeTransfer.speedBytesPerSec=l,this.activeTransfer.etaSec=d,this.activeTransfer.percent=Math.min(100,t.receivedBytes/t.sizeBytes*100),this.activeTransfer.detail="Đang ghi trực tiếp vào bộ nhớ ngoại tuyến..."),this.sendJson({type:"transfer_progress_ack",transferId:t.transferId,receivedBytes:t.receivedBytes,totalBytes:t.sizeBytes,speedBytesPerSec:Math.round(l),stage:"transferring"}),this.notify()}t.receivedBytes-t.lastCheckpointBytes>=4*1024*1024&&(t.lastCheckpointBytes=t.receivedBytes,this.flushActiveCheckpoint())}async flushActiveCheckpoint(){const e=this.currentTransfer;if(!(!e||e.aborted))try{const t=await e.writer.flush(),i={transferId:e.transferId,kind:e.kind,fileName:e.fileName,title:e.title,sizeBytes:e.sizeBytes,rootHash:e.rootHash,blockSize:e.blockSize,tempName:e.tempName,receivedBytes:Math.min(t,e.receivedBytes),updatedAt:Date.now(),durationSec:e.durationSec,subtitleVtt:e.subtitleVtt,subtitleLabel:e.subtitleLabel};this.checkpoints=[i,...this.checkpoints.filter(n=>n.rootHash!==i.rootHash)].slice(0,10),await this.saveCheckpoints()}catch{}}async removeCheckpointByHash(e){this.checkpoints=this.checkpoints.filter(t=>t.rootHash!==e),await this.saveCheckpoints()}async handleTransferComplete(e){const t=this.currentTransfer;if(!(!t||t.transferId!==e||t.aborted))try{if(this.activeTransfer&&(this.activeTransfer.stage="verifying",this.activeTransfer.percent=100,this.activeTransfer.detail="Đang xác minh toàn vẹn SHA-256..."),this.sendJson({type:"transfer_progress_ack",transferId:e,receivedBytes:t.sizeBytes,totalBytes:t.sizeBytes,stage:"verifying"}),this.notify(),t.kind==="video"){const i=`vid_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,n=`${i}.${Ei(t.fileName,"mp4")}`,a=await t.writer.finalize(t.sizeBytes,t.rootHash,t.blockSize,n);t.writer.dispose();const r=await te(a.fileName);if(!r||r.size!==t.sizeBytes)throw await J(a.fileName),new Error("Không thể đọc lại tệp video sau khi ghi vào OPFS.");const o=Math.max(1,Math.round(performance.now()-t.startedAt)),l=t.sizeBytes/(1024*1024)/(o/1e3),c=Date.now(),d={id:i,title:t.title,fileName:t.fileName,mimeType:"video/mp4",sizeBytes:t.sizeBytes,importedSizeBytes:a.size,storageMode:"opfs-sync-worker",opfsPath:a.fileName,importState:"Ready",importDurationMs:o,importThroughputMbps:l,durationSec:t.durationSec,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:1,watched:!1,addedAt:c,lastPlayedAt:null,subtitleVtt:t.subtitleVtt??void 0,subtitleLabel:t.subtitleLabel??void 0,offlineVerifiedAt:c,contentHash:a.rootHash};await ge(d),await this.removeCheckpointByHash(t.rootHash),this.currentTransfer=null,this.releaseWakeLock(),this.activeTransfer&&(this.activeTransfer.stage="completed",this.activeTransfer.detail="Đã lưu & xác minh — sẵn sàng xem ngoại tuyến!"),this.sendJson({type:"transfer_verified",transferId:e,kind:"video",installedId:i,rootHash:a.rootHash}),await this.callbacks.onLibraryUpdated(),await this.sendInventory(),this.callbacks.onToast(`Đã nhận video "${t.title}" — sẵn sàng phát ngoại tuyến!`),this.notify()}else{const i=await t.writer.finalize(t.sizeBytes,t.rootHash,t.blockSize,null);t.writer.dispose(),this.activeTransfer&&(this.activeTransfer.stage="installing",this.activeTransfer.detail="Đang giải nén & kiểm tra gói game an toàn..."),this.sendJson({type:"transfer_progress_ack",transferId:e,receivedBytes:t.sizeBytes,totalBytes:t.sizeBytes,stage:"installing"}),this.notify();const n=await te(i.fileName);if(!n)throw new Error("Không đọc được gói game tạm từ OPFS.");const a=new File([n],t.fileName,{type:"application/octet-stream"}),r=await dt(a,o=>{this.activeTransfer&&(this.activeTransfer.detail=`Đang cài đặt: ${o.currentFile} (${o.percent}%)`,this.notify())},async()=>!0);r.contentHash=i.rootHash,await re(r),await J(i.fileName),await this.removeCheckpointByHash(t.rootHash),this.currentTransfer=null,this.releaseWakeLock(),this.activeTransfer&&(this.activeTransfer.stage="completed",this.activeTransfer.detail=`Đã cài đặt ${r.manifest.name} v${r.manifest.version}!`),this.sendJson({type:"transfer_verified",transferId:e,kind:"game",installedId:r.id,version:r.manifest.version,rootHash:i.rootHash}),await this.callbacks.onLibraryUpdated(),await this.sendInventory(),this.callbacks.onToast(`Đã cài đặt game "${r.manifest.name}" — sẵn sàng chơi ngoại tuyến!`),this.notify()}}catch(i){const n=i instanceof Error?i.message:String(i);if(this.currentTransfer){try{await this.currentTransfer.writer.abort(!1),this.currentTransfer.writer.dispose()}catch{}await this.removeCheckpointByHash(this.currentTransfer.rootHash),this.currentTransfer=null}this.releaseWakeLock(),this.activeTransfer&&(this.activeTransfer.stage="failed",this.activeTransfer.detail=n),this.sendJson({type:"transfer_error",transferId:e,error:n}),this.callbacks.onToast(`Lỗi truyền tệp: ${n}`),this.notify()}}async cancelActiveTransfer(e=!0){const t=this.currentTransfer;t&&(t.aborted=!0,await t.writer.abort(!1),t.writer.dispose(),await this.removeCheckpointByHash(t.rootHash),this.currentTransfer=null,this.releaseWakeLock(),this.activeTransfer&&(this.activeTransfer.stage="cancelled",this.activeTransfer.detail="Đã hủy và dọn sạch tệp tạm."),e&&this.sendJson({type:"transfer_cancel",transferId:t.transferId}),this.notify())}async clearCheckpoint(e){const t=this.checkpoints.find(i=>i.rootHash===e);t&&await J(t.tempName),await this.removeCheckpointByHash(e),this.notify()}async handleDeleteVideoRequest(e,t,i){if(!await this.callbacks.onConfirmAction(`Desktop yêu cầu xóa video "${i||t}" khỏi FlightOS trên thiết bị này?`)){this.sendJson({type:"delete_video_result",requestId:e,ok:!1,error:"Người dùng từ chối"});return}const r=(await A()).find(o=>o.id===t);r?.opfsPath&&await J(r.opfsPath),await ve(t),await this.callbacks.onLibraryUpdated(),await this.sendInventory(),this.sendJson({type:"delete_video_result",requestId:e,ok:!0,videoId:t}),this.callbacks.onToast(`Đã xóa video "${i||t}".`)}async handleUninstallGameRequest(e,t,i,n){const a=n?" (giữ lại bản lưu game)":" (XÓA CẢ bản lưu game)";if(!await this.callbacks.onConfirmAction(`Desktop yêu cầu gỡ cài đặt game "${i||t}"${a}?`)){this.sendJson({type:"uninstall_game_result",requestId:e,ok:!1,error:"Người dùng từ chối"});return}await ht(t,n),await this.callbacks.onLibraryUpdated(),await this.sendInventory(),this.sendJson({type:"uninstall_game_result",requestId:e,ok:!0,gameId:t}),this.callbacks.onToast(`Đã gỡ cài đặt game "${i||t}".`)}}const vt={seekStepSec:10,holdSpeedRate:2,autoplayNext:!0,rememberPlaybackRate:!0,defaultPlaybackRate:1,pureBlackBg:!1,lockUpdatesDuringFlight:!0,airplaneModeConfirmedAt:null,physicalDeviceConfirmedAt:null};function Bi(){const s=new Date;s.setMinutes(0,0,0);const e=i=>String(i).padStart(2,"0");return{fromAirport:"SGN",toAirport:"JFK",departureIso:`${s.getFullYear()}-${e(s.getMonth()+1)}-${e(s.getDate())}T${e(s.getHours())}:${e(s.getMinutes())}`,durationMinutes:1320,destUtcOffsetHours:-5}}function yt(s,e=Date.now()){const t=Date.parse(s.departureIso);if(!Number.isFinite(t)||s.durationMinutes<=0)return{configured:!1,status:"unconfigured",elapsedMinutes:0,remainingMinutes:0,progressPercent:0,estimatedArrivalLocal:"--:--",estimatedArrivalDest:"--:--"};const i=s.durationMinutes*6e4,n=t+i;let a,r=0,o=i;e<t?(a="not_started",r=0,o=i):e>=n?(a="arrived",r=i,o=0):(a="in_flight",r=e-t,o=n-e);const l=Math.max(0,Math.min(100,r/i*100)),c=new Date(n),d=m=>String(m).padStart(2,"0"),h=`${d(c.getHours())}:${d(c.getMinutes())}`,u=n+s.destUtcOffsetHours*36e5,p=new Date(u),b=`${d(p.getUTCHours())}:${d(p.getUTCMinutes())} (UTC${s.destUtcOffsetHours>=0?"+":""}${s.destUtcOffsetHours})`;return{configured:!0,status:a,elapsedMinutes:Math.floor(r/6e4),remainingMinutes:Math.ceil(o/6e4),progressPercent:l,estimatedArrivalLocal:h,estimatedArrivalDest:b}}function de(s){const e=Math.max(0,Math.round(s)),t=Math.floor(e/60),i=e%60;return`${t}:${String(i).padStart(2,"0")}`}function Y(s){const e=Math.max(0,Math.round(s)),t=Math.floor(e/3600),i=Math.floor(e%3600/60);return t>0?`${t} giờ ${i} phút`:i>0?`${i} phút`:`${e} giây`}const L={selectedVideoSizeBytes:null,importedVideoSizeBytes:null,importDurationMs:null,importThroughputMBps:null,videoDurationSec:null,videoWidth:null,videoHeight:null,codecInfo:null,timeToFirstFrameMs:null,playbackError:null,seekTestResult:null,seekTestStatus:"UNTESTED",lastSuccessfulPlaybackAt:null};let q="video",N="library",z="flight",ae="recent",X="date",Ve="",Z=!1;const D=new Set;let Te=!1,Ne=1,P={...vt},C=Bi(),B=[],U=[],He="",Ee=!1,$={total:0,verifiedFiles:0,runtimeVerified:0,incomplete:0,totalBytes:0},ee={active:!1,text:"",percent:0},be=null,M=null,$e=0,we=null,bt,T={active:!1,fileName:"",percent:0,writtenBytes:0,totalBytes:0,throughputMBps:0,warning:""},W,Oe=null,S,Be="",Fe=null,Me=!1,Le=!1,Ue="";function wt(s){Be=s,Fe&&clearTimeout(Fe),Fe=setTimeout(()=>{Be="",v()},4500),v()}function Mi(s){return s==="REQUIRES PHYSICAL DEVICE TEST"?"badge-PHYSICAL":`badge-${s}`}function kt(){document.documentElement.dataset.oled=String(P.pureBlackBg)}async function me(s){P={...P,...s},kt(),W?.updateSettings(P),await ke("flightos_settings",P)}async function Li(s){C={...C,...s},await ke("flightos_flight_config",C)}function ie(){return B.filter(s=>s.importState==="Ready")}function qe(){const s=ie(),e=Ve.trim().toLowerCase();return s.filter(i=>e&&!`${i.title} ${i.fileName} ${i.playlist||""} ${i.channel||""} ${i.category||""}`.toLowerCase().includes(e)?!1:ae==="unwatched"?!i.watched:ae==="favorites"?!!i.favorite:ae==="playlists"?!!i.playlist:ae==="channels"?!!i.channel:!0).sort((i,n)=>X==="title"?i.title.localeCompare(n.title,"vi"):X==="duration"?(n.durationSec??0)-(i.durationSec??0):X==="size"?(n.importedSizeBytes||n.sizeBytes)-(i.importedSizeBytes||i.sizeBytes):n.addedAt-i.addedAt)}function Ae(){const s=ie();let e=0,t=0,i=0;for(const n of s){const a=n.durationSec??0;e+=a,n.watched||(t+=Math.max(0,a-(n.currentTimeSec||0))),i+=n.importedSizeBytes||n.sizeBytes||0}return{count:s.length,totalDur:e,unwatchedDur:t,totalBytes:i}}async function oe(){const s=ie();let e=0;for(const t of s){if(!t.opfsPath)continue;const i=await te(t.opfsPath);i&&i.size===(t.importedSizeBytes||t.sizeBytes)&&e++}return $e=e,e}async function ze(s){if(!s.opfsPath)return;const e=await te(s.opfsPath);if(!e){alert("Không thể đọc tệp video từ OPFS. Hệ điều hành có thể đã dọn bộ nhớ tạm.");return}L.selectedVideoSizeBytes=s.sizeBytes,L.importedVideoSizeBytes=e.size,L.importDurationMs=s.importDurationMs,L.importThroughputMBps=s.importThroughputMbps,W.loadFile(e,s)}async function Pi(s){return new Promise(e=>{const t=URL.createObjectURL(s),i=document.createElement("video");i.muted=!0,i.playsInline=!0,i.preload="metadata";const n=r=>{URL.revokeObjectURL(t),i.removeAttribute("src"),i.load(),e(r)},a=window.setTimeout(()=>n(void 0),3500);i.onloadeddata=()=>{try{i.currentTime=Math.min(2,(i.duration||0)*.1)}catch{clearTimeout(a),n(void 0)}},i.onseeked=()=>{clearTimeout(a);try{const o=Math.round(i.videoHeight/Math.max(1,i.videoWidth)*320)||180,l=document.createElement("canvas");l.width=320,l.height=o;const c=l.getContext("2d");if(!c)return n(void 0);c.drawImage(i,0,0,320,o),n(l.toDataURL("image/jpeg",.65))}catch{n(void 0)}},i.onerror=()=>{clearTimeout(a),n(void 0)},i.src=t})}async function Ai(s){if(L.selectedVideoSizeBytes=s.size,M||(M=await j(L)),!M.opfs.available||!M.opfs.preferredMode){T.warning='Trình duyệt hiện tại không hỗ trợ OPFS. Hãy dùng "Phát trực tiếp từ Tệp (không sao chép)".',v();return}await ot();const e=await xe(),t=256*1024*1024;e.remainingBytes!==null&&s.size+t>e.remainingBytes?T.warning=`Cảnh báo: Video (${E(s.size)}) gần vượt dung lượng trống ước tính (${E(e.remainingBytes)}). Đang thử nhập an toàn...`:T.warning="Lưu ý: Tệp gốc trong ứng dụng Tệp của bạn không bao giờ bị tự động xóa.";const i=`vid_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,n={id:i,title:s.name.replace(/\.[^.]+$/,""),fileName:s.name,mimeType:s.type||"video/mp4",sizeBytes:s.size,importedSizeBytes:0,storageMode:M.opfs.preferredMode,opfsPath:null,importState:"Importing",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:P.defaultPlaybackRate||1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};await ge(n),B=await A(),we=new AbortController,T.active=!0,T.fileName=s.name,T.percent=0,T.writtenBytes=0,T.totalBytes=s.size,T.throughputMBps=0,v();try{const a=await qt(s,i,M.opfs.preferredMode,l=>{T.percent=l.percent,T.writtenBytes=l.writtenBytes,T.totalBytes=l.totalBytes,T.throughputMBps=l.throughputMBps;const c=document.getElementById("live-import-bar"),d=document.getElementById("live-import-pct"),h=document.getElementById("live-import-meta");c&&(c.style.width=`${l.percent.toFixed(1)}%`),d&&(d.textContent=`${l.percent.toFixed(0)}%`),h&&(h.textContent=`${E(l.writtenBytes)} / ${E(l.totalBytes)} · ${l.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong`)},we.signal),r=await te(a.opfsPath),o=r?await Pi(r):void 0;n.importState="Ready",n.opfsPath=a.opfsPath,n.importedSizeBytes=a.sizeBytes,n.importDurationMs=a.durationMs,n.importThroughputMbps=a.throughputMBps,n.thumbnailDataUrl=o,n.offlineVerifiedAt=Date.now(),await ge(n),L.importedVideoSizeBytes=a.sizeBytes,L.importDurationMs=a.durationMs,L.importThroughputMBps=a.throughputMBps,T.active=!1,B=await A(),await oe(),M=await j(L),N="library",v(),r&&W.loadFile(r,n)}catch(a){const r=a instanceof DOMException&&a.name==="AbortError";n.importState=r?"Cancelled":"Failed",await ge(n),T.active=!1,T.warning=r?"Đã hủy nhập video. Dữ liệu tạm chưa hoàn tất đã được dọn sạch.":`Nhập thất bại: ${a instanceof Error?a.message:String(a)}`,B=await A(),M=await j(L),v()}finally{we=null}}function Ii(s){L.selectedVideoSizeBytes=s.size;const e={id:`direct_${Date.now()}`,title:`${s.name} (Phát trực tiếp)`,fileName:s.name,mimeType:s.type||"video/mp4",sizeBytes:s.size,importedSizeBytes:0,storageMode:"direct-files",opfsPath:null,importState:"Ready",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};W.loadFile(s,e)}function Ie(){return`
    <div class="mode-switch" role="tablist" aria-label="Chế độ FlightOS">
      <button type="button" class="mode-btn ${q==="games"?"active-games":""}" data-mode="games">
        ${k.gamepad} Games
      </button>
      <button type="button" class="mode-btn ${q==="video"?"active-video":""}" data-mode="video">
        ${k.video} Video
      </button>
    </div>
  `}function Ci(){const s=ie(),e=Ae(),t=[...s].filter(o=>!o.watched&&o.currentTimeSec>2).sort((o,l)=>(l.lastPlayedAt??0)-(o.lastPlayedAt??0))[0],i=qe(),n=M?.storage.supported?E(M.storage.remainingBytes):"Chưa rõ",a=t?(()=>{const o=t.durationSec||0,l=o>0?Math.min(100,t.currentTimeSec/o*100):0,c=Math.max(0,o-t.currentTimeSec);return`
          <div class="eyebrow-muted">XEM TIẾP</div>
          <div class="hero-card" data-play-id="${f(t.id)}">
            <div class="hero-thumb">
              ${t.thumbnailDataUrl?`<img src="${t.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${k.videoTab}<span class="muted">${f(t.fileName)}</span></div>`}
              <span class="thumb-badge">${V(t.currentTimeSec)} / ${V(o)}</span>
            </div>
            <div class="progress-track"><div class="progress-fill-video" style="width:${l.toFixed(1)}%"></div></div>
            <div style="font-size:16px;font-weight:700;">${f(t.title)}</div>
            <div class="muted">
              Còn ${Y(c)}
              ${t.height?` · ${t.height}p`:""}
              · ${E(t.importedSizeBytes||t.sizeBytes)}
            </div>
          </div>
        `})():"",r=i.length===0?`<div class="card" style="text-align:center;padding:24px 16px;">
           <div style="font-weight:700;font-size:15px;">${s.length===0?"Chưa có video nào trong máy":"Không tìm thấy video phù hợp"}</div>
           <div class="muted">${s.length===0?"Chuyển sang tab Nhập để thêm video MP4 từ Tệp vào bộ nhớ offline.":"Thử đổi bộ lọc hoặc từ khóa tìm kiếm."}</div>
           ${s.length===0?'<button type="button" class="btn btn-video" id="btn-go-import">Nhập video ngay</button>':""}
         </div>`:i.map(o=>{const l=o.durationSec||0,c=l>0?Math.min(100,o.currentTimeSec/l*100):0,d=D.has(o.id);return`
              <div class="video-row">
                ${Z?`<input type="checkbox" class="multi-chk" data-id="${f(o.id)}" ${d?"checked":""} style="width:20px;height:20px;accent-color:var(--video);" />`:""}
                <div class="video-thumb" data-play-id="${f(o.id)}">
                  ${o.thumbnailDataUrl?`<img src="${o.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${k.video}</div>`}
                  ${l>0?`<span class="thumb-badge">${V(l)}</span>`:""}
                </div>
                <div class="video-info" data-play-id="${f(o.id)}">
                  <div class="video-title">${f(o.title)}</div>
                  <div class="muted">
                    ${o.height?`${o.height}p · `:""}${E(o.importedSizeBytes||o.sizeBytes)}
                    ${o.watched?" · Đã xem":""}
                    ${o.playlist?` · ${f(o.playlist)}`:""}
                    ${o.channel?` · ${f(o.channel)}`:""}
                  </div>
                  ${c>1&&!o.watched?`<div class="progress-track"><div class="progress-fill-video" style="width:${c.toFixed(1)}%"></div></div>`:""}
                </div>
                <div class="video-actions">
                  <button type="button" class="icon-ghost" data-fav-id="${f(o.id)}" aria-label="Yêu thích">
                    ${o.favorite?k.starFilled:k.star}
                  </button>
                  <button type="button" class="icon-ghost" data-edit-id="${f(o.id)}" aria-label="Sửa thông tin" style="font-size:12px;">⋯</button>
                </div>
              </div>
            `}).join("");return`
    ${Ie()}
    <div class="row">
      <div>
        <div class="eyebrow">LƯU TRÊN MÁY</div>
        <h1 class="page-title">Video của bạn</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-toggle-multi">${Z?"Xong":"Chọn nhiều"}</button>
    </div>

    <div class="card" style="padding:12px 14px;gap:6px;">
      <div class="row">
        <span class="muted">Tổng offline: <strong style="color:var(--text)">${e.count} video</strong> (${Y(e.totalDur)})</span>
        <span class="mono muted">${E(e.totalBytes)}</span>
      </div>
      <div class="row">
        <span class="muted">Chưa xem: <strong style="color:var(--video)">${Y(e.unwatchedDur)}</strong></span>
        <span class="muted">Trống ước tính: ${n}</span>
      </div>
    </div>

    ${a}

    <div class="search-bar">
      <div class="search-wrap">
        ${k.search}
        <input type="search" id="lib-search" class="input-box" placeholder="Tìm video, danh sách, kênh..." value="${f(Ve)}" />
      </div>
      <select id="lib-sort" class="select-box" style="width:auto;min-width:118px;" aria-label="Sắp xếp">
        <option value="date" ${X==="date"?"selected":""}>Mới thêm</option>
        <option value="title" ${X==="title"?"selected":""}>Tên A–Z</option>
        <option value="duration" ${X==="duration"?"selected":""}>Thời lượng</option>
        <option value="size" ${X==="size"?"selected":""}>Dung lượng</option>
      </select>
    </div>

    <div class="chips-row">
      ${[["recent","Mới thêm"],["unwatched","Chưa xem"],["favorites","Yêu thích"],["playlists","Danh sách"],["channels","Kênh / Nguồn"]].map(([o,l])=>`<button type="button" class="chip ${ae===o?"active-video":""}" data-filter="${o}">${l}</button>`).join("")}
    </div>

    ${Z?`<div class="row card" style="padding:10px 12px;">
             <span class="muted">Đã chọn ${D.size} video</span>
             <div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-sm" id="btn-bulk-playlist">Gán danh sách</button>
               <button type="button" class="btn btn-sm btn-danger" id="btn-bulk-delete">Xóa đã chọn</button>
             </div>
           </div>`:""}

    <div style="display:flex;flex-direction:column;gap:4px;">${r}</div>
  `}function Di(){if(!S)return"";const s=S.connectionState,e=S.activeTransfer,t=s==="connected"?"var(--ok)":s==="signaling"||s==="connecting"||s==="authenticating"?"var(--games)":s==="error"?"var(--fail)":"var(--muted)",i=s==="connected"?`Desktop: ${S.activeDesktop?.desktopName||"Đã kết nối"}`:s==="signaling"?"Đang tìm Desktop...":s==="connecting"||s==="authenticating"?"Đang xác thực kết nối...":s==="error"?"Lỗi kết nối Desktop":S.pairedDesktops.length>0?"Desktop ngoại tuyến":"Chưa ghép đôi Desktop",n=e&&(e.stage==="transferring"||e.stage==="verifying"||e.stage==="installing")?`<span class="mono" style="font-size:11px;color:var(--video);font-weight:700;">${e.stage==="verifying"?"Xác minh...":e.stage==="installing"?"Đang cài...":`${e.percent.toFixed(0)}% · ${(e.speedBytesPerSec/(1024*1024)).toFixed(1)} MB/s`}</span>`:"";return`
    <button type="button" id="btn-sync-pill" style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;cursor:pointer;text-align:left;">
      <span style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span style="width:8px;height:8px;border-radius:50%;background:${t};flex-shrink:0;"></span>
        <span style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f(i)}</span>
      </span>
      ${n||'<span class="muted" style="font-size:11px;">Đồng bộ ▸</span>'}
    </button>
    ${Be?`<div class="card" style="padding:10px 12px;border-color:rgba(111,195,255,0.45);font-size:12.5px;color:var(--video);">${f(Be)}</div>`:""}
  `}function Ri(){if(!S)return"";const s=S.connectionState,e=S.activeTransfer,t=S.diagnostics,i=S.pairedDesktops,n=S.checkpoints,a=r=>r===null||!Number.isFinite(r)||r<=0?"—":r<60?`${Math.ceil(r)}s`:`${Math.floor(r/60)}p ${Math.ceil(r%60)}s`;return`
    <div class="eyebrow-muted">KẾT NỐI TRỰC TIẾP DESKTOP (DIRECT SYNC)</div>
    <div class="card" style="gap:12px;">
      <div class="row">
        <div style="flex:1;">
          <div style="font-weight:700;font-size:15px;">Đồng bộ thẳng vào FlightOS</div>
          <div class="muted" style="font-size:12px;">Nhận video &amp; cài game trực tiếp qua Wi-Fi (WebRTC LAN), không cần qua ứng dụng Tệp.</div>
        </div>
        <span class="badge ${s==="connected"?"badge-PASS":s==="error"?"badge-FAIL":"badge-WARNING"}">${f(s.toUpperCase())}</span>
      </div>

      ${e&&e.stage!=="idle"?`<div style="padding:12px;border-radius:12px;background:var(--bg);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
              <div class="row">
                <div style="font-weight:700;font-size:13.5px;flex:1;word-break:break-word;">${e.kind==="game"?"🎮":"🎬"} ${f(e.title)}</div>
                <span class="mono" style="color:var(--video);font-weight:700;">${e.percent.toFixed(0)}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill-video" style="width:${e.percent.toFixed(1)}%"></div></div>
              <div class="row" style="font-size:11.5px;">
                <span class="muted">${E(e.receivedBytes)} / ${E(e.totalBytes)} · ${(e.speedBytesPerSec/(1024*1024)).toFixed(2)} MB/s · Còn ${a(e.etaSec)}</span>
                ${e.stage==="transferring"||e.stage==="preparing"?'<button type="button" class="btn btn-sm btn-danger" id="btn-sync-cancel">Hủy</button>':""}
              </div>
              <div class="muted" style="font-size:11.5px;">${f(e.detail)}</div>
            </div>`:""}

      ${n.length>0?`<div style="padding:10px;border-radius:10px;background:rgba(255,179,71,0.08);border:1px solid rgba(255,179,71,0.35);display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;font-weight:700;color:var(--games);">Bản tải dở có thể tiếp tục (${n.length})</div>
              ${n.map(r=>`
                  <div class="row" style="font-size:12px;">
                    <span style="flex:1;word-break:break-word;">${f(r.title)} (${E(r.receivedBytes)} / ${E(r.sizeBytes)})</span>
                    <button type="button" class="btn btn-sm" data-clear-cp="${f(r.rootHash)}">Xóa tạm</button>
                  </div>`).join("")}
              <div class="muted" style="font-size:11px;">Gửi lại tệp từ Desktop sẽ tự động tiếp tục từ phần đã lưu.</div>
            </div>`:""}

      ${i.length>0?`<div style="display:flex;flex-direction:column;gap:8px;">
              <div class="eyebrow-muted">DESKTOP ĐÃ GHÉP ĐÔI</div>
              ${i.map(r=>{const o=S.activeDesktop?.deviceId===r.deviceId&&s==="connected";return`
                    <div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
                      <div class="row">
                        <div style="flex:1;">
                          <div style="font-weight:700;font-size:13.5px;">${f(r.desktopName)}</div>
                          <div class="muted" style="font-size:11.5px;">ID: ${f(r.deviceId)} · LAN: ${f(r.lanIp||"Tự động")}${r.lastConnectedAt?` · Lần cuối: ${new Date(r.lastConnectedAt).toLocaleTimeString()}`:""}</div>
                        </div>
                      </div>
                      <div class="row" style="gap:6px;flex-wrap:wrap;">
                        ${o?'<button type="button" class="btn btn-sm" id="btn-sync-disconnect">Ngắt kết nối</button>':`<button type="button" class="btn btn-sm btn-video" data-sync-reconnect="${f(r.deviceId)}">Kết nối lại</button>`}
                        <button type="button" class="btn btn-sm btn-danger" data-sync-forget="${f(r.deviceId)}">Quên thiết bị</button>
                      </div>
                    </div>
                  `}).join("")}
            </div>`:""}

      <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;border-top:1px solid var(--border);">
        <div class="eyebrow-muted">GHÉP ĐÔI THIẾT BỊ MỚI</div>
        <div class="muted" style="font-size:12px;">Mở mục <strong>Thiết bị (Devices)</strong> trên FlightOS Desktop, quét mã QR bằng Camera iPhone hoặc nhập mã 8 ký tự bên dưới:</div>
        <div class="row" style="gap:8px;">
          <input id="input-pair-code" class="input-box mono" placeholder="VD: AB12-CD34" style="flex:1;text-transform:uppercase;" autocomplete="off" />
          <button type="button" class="btn btn-video" id="btn-pair-short-code">Ghép đôi</button>
        </div>
        <details style="font-size:12px;">
          <summary class="muted" style="cursor:pointer;">Nhập chuỗi ghép đôi thủ công (khi không có QR)</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
            <textarea id="input-pair-manual" class="input-box mono" rows="2" placeholder="Dán chuỗi ghép đôi hoặc URL #pair=... từ Desktop"></textarea>
            <button type="button" class="btn btn-sm" id="btn-pair-manual">Xác nhận ghép đôi thủ công</button>
          </div>
        </details>
      </div>

      <div class="row" style="padding-top:6px;border-top:1px solid var(--border);flex-wrap:wrap;gap:8px;">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);">
          <input type="checkbox" id="chk-wake-lock" ${S.wakeLockEnabled?"checked":""} />
          Giữ sáng màn hình khi truyền tệp lớn ${t.wakeLockActive?"(Đang bật)":""}
        </label>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm" id="btn-toggle-sync-diag">${Me?"Ẩn chẩn đoán":"Chẩn đoán"}</button>
          <button type="button" class="btn btn-sm" id="btn-toggle-offline-sdp">${Le?"Ẩn Offline SDP":"Offline SDP"}</button>
        </div>
      </div>

      ${Me?`<div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:11.5px;display:flex;flex-direction:column;gap:4px;">
              <div><strong>Trạng thái:</strong> ${f(t.connectionState)} · <strong>ICE:</strong> ${f(t.iceState)}</div>
              <div><strong>LAN STUN:</strong> <span class="mono">${f(t.localStun||"—")}</span></div>
              <div><strong>Signaling (mã hóa AES-GCM):</strong> <span class="mono">${f(t.signalingBroker||"Chưa kết nối")}</span></div>
              <div><strong>Wake Lock:</strong> ${t.wakeLockSupported?t.wakeLockActive?"Đang giữ sáng":"Hỗ trợ":"Không hỗ trợ trên trình duyệt này"}</div>
              ${t.lifecycleNote?`<div style="color:var(--games);">${f(t.lifecycleNote)}</div>`:""}
              ${t.lastError?`<div style="color:var(--fail);"><strong>Lỗi gần nhất:</strong> ${f(t.lastError)}</div>`:""}
              <div class="muted" style="margin-top:4px;">Lưu ý iOS: PWA cần giữ mở ở tiền cảnh khi truyền tệp lớn. Nếu khóa màn hình, tiến trình sẽ lưu điểm khôi phục để tiếp tục khi mở lại.</div>
            </div>`:""}

      ${Le&&i.length>0?`<div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-weight:700;">Chế độ Signaling 100% Offline (không cần Internet)</div>
              <textarea id="input-offline-offer" class="input-box mono" rows="2" placeholder="Dán mã Offer từ Desktop vào đây..."></textarea>
              <button type="button" class="btn btn-sm btn-video" id="btn-create-offline-answer">Tạo mã Answer</button>
              ${Ue?`<textarea readonly class="input-box mono" rows="2" id="output-offline-answer">${f(Ue)}</textarea>`:""}
            </div>`:""}
    </div>
  `}function Oi(){const s=B.filter(e=>e.importState!=="Ready");return`
    <div>
      <div class="eyebrow">THÊM VÀO MÁY</div>
      <h1 class="page-title">Đồng bộ &amp; Nhập video</h1>
    </div>

    ${Ri()}

    <div class="eyebrow-muted">NHẬP THỦ CÔNG TỪ ỨNG DỤNG TỆP (DỰ PHÒNG)</div>
    <div class="card card-dashed">
      <div style="color:var(--video)">${k.importBig}</div>
      <div style="font-size:16px;font-weight:700;">Chọn video trong Tệp</div>
      <div class="muted">MP4 H.264 + AAC chạy mượt nhất · Sao chép từng phần 4 MB vào OPFS</div>
      <button type="button" class="btn btn-video btn-full" id="btn-import-opfs">Chọn tệp để lưu offline</button>
      <button type="button" class="btn btn-full" id="btn-play-direct">Phát trực tiếp từ Tệp (không sao chép)</button>
    </div>

    ${T.active?`
          <div class="eyebrow-muted">ĐANG NHẬP</div>
          <div class="card">
            <div class="row">
              <div style="font-weight:700;font-size:14px;flex:1;word-break:break-word;">${f(T.fileName)}</div>
              <div class="mono" id="live-import-pct" style="color:var(--video);font-weight:700;">${T.percent.toFixed(0)}%</div>
            </div>
            <div class="progress-track"><div class="progress-fill-video" id="live-import-bar" style="width:${T.percent.toFixed(1)}%"></div></div>
            <div class="row">
              <div class="muted" id="live-import-meta">${E(T.writtenBytes)} / ${E(T.totalBytes)} · ${T.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong</div>
              <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-import">Hủy</button>
            </div>
          </div>
        `:""}

    ${T.warning?`<div class="card" style="border-color:rgba(255,179,71,0.45);color:var(--games);font-size:13px;">${f(T.warning)}</div>`:""}

    ${s.length>0?`<div class="card">
             <div class="eyebrow-muted">LẦN NHẬP CHƯA HOÀN TẤT (${s.length})</div>
             ${s.map(e=>`<div class="row"><span class="muted">${f(e.title)} (${e.importState})</span><button type="button" class="btn btn-sm btn-danger" data-del-rec="${f(e.id)}">Dọn</button></div>`).join("")}
           </div>`:""}

    <div class="eyebrow-muted">TỪ LAPTOP</div>
    <div class="card" style="gap:14px;">
      <div class="step-item">
        <div class="step-num">1</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Cùng mạng Wi-Fi</div>
          <div class="muted">Mở FlightOS Desktop (START_FLIGHTOS.bat) trên laptop</div>
        </div>
      </div>
      <div class="step-item">
        <div class="step-num">2</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Quét mã QR</div>
          <div class="muted">Trang tải cục bộ mở trong Safari (có mã ghép đôi an toàn)</div>
        </div>
      </div>
      <div class="step-item">
        <div class="step-num">3</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Lưu vào Tệp</div>
          <div class="muted">Tải video vào Tệp rồi quay lại đây bấm Chọn tệp để lưu offline</div>
        </div>
      </div>
    </div>
  `}function Fi(){const s=ie(),e=B.filter(w=>w.importState!=="Ready").length,t=Ae(),i=M,n=!!i?.isStandalone,a=!!(i?.sw.cacheReady&&i?.sw.controlled),r=!!(i?.opfs.available&&i?.idb.ok),o=s.length>0&&$e===s.length,l=!!P.airplaneModeConfirmedAt,c=n&&a&&r&&o&&e===0;let d="CHƯA SẴN SÀNG",h="var(--fail)",u="Hoàn tất các mục kiểm tra tự động bên dưới trước khi bay.";c&&l?(d="SẴN SÀNG BAY",h="var(--ok)",u="Đã kiểm tra tự động và xác nhận chế độ máy bay trên thiết bị."):c?(d="CÒN 1 BƯỚC",h="var(--games)",u="Hãy bật Chế độ máy bay, đóng app rồi mở lại để xác nhận thực tế."):a&&r&&(d="ĐANG CHUẨN BỊ",h="var(--games)",u=n?s.length===0?"Hãy nhập ít nhất 1 video và kiểm tra phát thử.":"Một số video chưa xác minh đọc được từ OPFS.":"Thêm FlightOS vào Màn hình chính trong Safari rồi mở từ biểu tượng.");const p=i?.storage.quotaBytes??0,b=i?.storage.usageBytes??t.totalBytes,m=p>0?Math.min(100,b/p*100):0,y=(w,g,x,F)=>`
    <div class="list-row">
      <div style="color:${w?"var(--ok)":g?"var(--games)":"var(--fail)"}">
        ${w?k.check:k.warn}
      </div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:600;">${x}</div>
        <div class="muted">${F}</div>
      </div>
    </div>
  `;return`
    <div>
      <div class="eyebrow">KIỂM TRA TRƯỚC KHI BAY</div>
      <h1 class="page-title">Sẵn sàng offline</h1>
    </div>

    <div class="card" style="align-items:center;text-align:center;padding:20px;">
      <div class="eyebrow-muted">TRẠNG THÁI</div>
      <div class="mono" style="font-size:28px;font-weight:800;color:${h};">${d}</div>
      <div class="muted">${u}</div>
    </div>

    <div class="card" style="gap:0;padding:4px 16px;">
      ${y(n,!n,n?"Đã thêm vào Màn hình chính":"Chưa mở từ Màn hình chính","Tự động kiểm tra (Standalone PWA)")}
      ${y(a,!!i?.sw.registered,a?`App đã lưu trong máy (${i?.sw.cachedCount}/${i?.sw.expectedCount||i?.sw.cachedCount})`:"Bộ đệm ứng dụng chưa đầy đủ","Tự động kiểm tra (Service Worker + Cache Storage)")}
      ${y(r,!1,r?`OPFS & IndexedDB sẵn sàng (${i?.opfs.preferredMode})`:"Lỗi bộ nhớ cục bộ","Tự động kiểm tra")}
      ${y(o,s.length===0,`Video đọc được: ${$e}/${s.length}`,e>0?`Cảnh báo: ${e} lần nhập chưa hoàn tất`:"Tự động kiểm tra OPFS")}
      ${y($.total===0||$.verifiedFiles===$.total,$.total>0&&$.runtimeVerified<$.total,$.total===0?"Games đã cài: 0 (chưa cài game)":`Games: ${$.verifiedFiles}/${$.total} tệp OPFS · ${$.runtimeVerified}/${$.total} đã chạy thử`,$.total>0?`Tổng dung lượng game: ${E($.totalBytes)}${$.incomplete>0?` · ${$.incomplete} cài dở`:""}`:"Nhập .flightgame ở chế độ Games")}
      <div class="list-row">
        <div style="color:${l?"var(--ok)":"var(--games)"}">${k.plane}</div>
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:600;">Thử chế độ máy bay trên iPhone</div>
          <div class="muted">${l?`Đã xác nhận lúc ${new Date(P.airplaneModeConfirmedAt).toLocaleTimeString()}`:"Bắt buộc bạn tự xác nhận trên iPhone thật"}</div>
        </div>
        <button type="button" class="btn btn-sm ${l?"":"btn-games"}" id="btn-confirm-airplane">
          ${l?"Đã xác nhận":"Xác nhận"}
        </button>
      </div>
    </div>

    <div class="card" style="gap:8px;">
      <div class="row">
        <span style="font-size:13px;font-weight:600;">Bộ nhớ app đang dùng</span>
        <span class="mono muted">${E(b)}${p>0?` / ${E(p)}`:""}</span>
      </div>
      <div class="progress-track"><div class="progress-fill-video" style="width:${m.toFixed(1)}%"></div></div>
      <div class="muted">Lưu ý: iOS không cam kết tuyệt đối bộ nhớ web không bị dọn khi máy quá đầy. Hãy giữ thêm dung lượng trống an toàn.</div>
    </div>

    <div class="row">
      <button type="button" class="btn btn-games" style="flex:1;" id="btn-verify-all">Kiểm tra lại</button>
      <button type="button" class="btn" id="btn-req-persist">Xin lưu bền vững</button>
    </div>

    <div class="card">
      <div class="row">
        <span class="eyebrow-muted">CHẨN ĐOÁN KỸ THUẬT CHI TIẾT (PHASE 0 PROBE)</span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-sm" id="btn-toggle-adv">${Te?"Thu gọn":"Mở chi tiết"}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-diag">Sao chép báo cáo</button>
        </div>
      </div>
      ${Te&&i?`<div style="display:flex;flex-direction:column;gap:8px;">
              ${i.items.map(w=>`
                  <div class="row" style="padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:10px;align-items:flex-start;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;">${f(w.label)}</div>
                      <div class="muted" style="word-break:break-word;">${f(w.value)}</div>
                      ${w.detail?`<div class="muted" style="font-size:11px;">${f(w.detail)}</div>`:""}
                    </div>
                    <span class="badge ${Mi(w.status)}">${f(w.status)}</span>
                  </div>
                `).join("")}
            </div>`:'<div class="muted">Gồm 25 chỉ số kỹ thuật: OPFS, Worker, IndexedDB, thời gian khung hình đầu, kiểm tra tua 85%, và Service Worker.</div>'}
    </div>
  `}function Ni(){const s=(e,t,i)=>`
    <button type="button" class="toggle-btn" data-toggle="${e}" data-on="${t}" aria-label="${i}: ${t?"bật":"tắt"}">
      <span class="toggle-knob"></span>
    </button>
  `;return`
    <div>
      <div class="eyebrow">FLIGHTOS</div>
      <h1 class="page-title">Cài đặt</h1>
    </div>

    <div class="eyebrow-muted">TRÌNH PHÁT</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Bước tua khi chạm đúp</div>
        <select id="set-seek-step" class="select-box" style="width:auto;height:36px;">
          ${[5,10,15,30].map(e=>`<option value="${e}" ${P.seekStepSec===e?"selected":""}>${e} giây</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tốc độ khi nhấn giữ</div>
        <select id="set-hold-speed" class="select-box" style="width:auto;height:36px;">
          ${[1.5,2,2.5,3].map(e=>`<option value="${e}" ${P.holdSpeedRate===e?"selected":""}>${e}x</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tự phát video tiếp theo</div>
        ${s("autoplayNext",P.autoplayNext,"Tự phát video tiếp theo")}
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nhớ tốc độ phát</div>
        ${s("rememberPlaybackRate",P.rememberPlaybackRate,"Nhớ tốc độ phát")}
      </div>
    </div>

    <div class="eyebrow-muted">TIẾT KIỆM PIN &amp; HIỂN THỊ</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nền đen hoàn toàn (OLED)</div>
        ${s("pureBlackBg",P.pureBlackBg,"Nền đen hoàn toàn")}
      </div>
    </div>

    <div class="eyebrow-muted">AN TOÀN DỮ LIỆU &amp; CHUYẾN BAY</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Khóa cập nhật khi đang bay</div>
        ${s("lockUpdatesDuringFlight",P.lockUpdatesDuringFlight,"Khóa cập nhật khi đang bay")}
      </div>
      ${M?.sw.waitingUpdate?`<div class="list-row">
               <div style="flex:1;font-weight:600;font-size:14px;color:var(--games);">Có bản cập nhật mới đang chờ</div>
               <button type="button" class="btn btn-sm btn-games" id="btn-apply-sw-update">Cập nhật thủ công</button>
             </div>`:""}
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Đồng hồ chuyến bay</div>
        <button type="button" class="btn btn-sm" id="btn-open-flight">Mở</button>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Xóa video đã xem</div>
        <button type="button" class="btn btn-sm btn-danger" id="btn-delete-watched">Hỏi trước</button>
      </div>
    </div>
  `}function Hi(){const s=yt(C),e=Ae(),t=e.unwatchedDur/Math.max(.25,Ne),i=2*Math.PI*84,n=s.progressPercent/100*i;return`
    ${Ie()}
    <div>
      <div class="eyebrow">ĐỒNG HỒ HÀNH TRÌNH (ƯỚC TÍNH)</div>
      <h1 class="page-title">Chuyến bay</h1>
    </div>

    <div class="ring-wrap">
      <svg role="img" aria-label="Còn ${de(s.remainingMinutes)}" width="196" height="196" viewBox="0 0 190 190">
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--border)" stroke-width="12" />
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--games)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${n.toFixed(1)} ${i.toFixed(1)}" transform="rotate(-90 95 95)" />
      </svg>
      <div class="ring-center">
        <div class="eyebrow-muted">${s.status==="arrived"?"ĐÃ ĐẾN":"CÒN LẠI"}</div>
        <div class="mono" style="font-size:38px;font-weight:700;line-height:1.15;">${de(s.remainingMinutes)}</div>
        <div class="muted">trên ${(C.durationMinutes/60).toFixed(1)} giờ · ${s.progressPercent.toFixed(0)}%</div>
      </div>
    </div>

    <div class="card" style="gap:6px;">
      <div class="row">
        <span class="muted">Đã bay</span>
        <span class="mono" style="font-weight:700;">${de(s.elapsedMinutes)}</span>
      </div>
      <div class="row">
        <span class="muted">Dự kiến hạ cánh (giờ nơi đến)</span>
        <span class="mono" style="font-weight:700;color:var(--games);">${f(s.estimatedArrivalDest)}</span>
      </div>
      <div class="row">
        <span class="muted">Video chưa xem trong máy</span>
        <span class="mono" style="font-weight:700;color:var(--video);">${Y(e.unwatchedDur)}</span>
      </div>
      <div class="row">
        <span class="muted">Thời lượng xem ở tốc độ
          <select id="flight-speed" class="select-box" style="width:auto;height:28px;padding:0 6px;display:inline-block;font-size:12px;">
            ${[1,1.25,1.5,1.75,2].map(a=>`<option value="${a}" ${Ne===a?"selected":""}>${a}x</option>`).join("")}
          </select>
        </span>
        <span class="mono" style="font-weight:700;color:var(--ok);">${Y(t)}</span>
      </div>
    </div>

    <div class="grid-2">
      <label class="field-label">
        <span>TỪ (SÂN BAY)</span>
        <input id="fc-from" class="input-box" value="${f(C.fromAirport)}" maxlength="6" />
      </label>
      <label class="field-label">
        <span>ĐẾN (SÂN BAY)</span>
        <input id="fc-to" class="input-box" value="${f(C.toAirport)}" maxlength="6" />
      </label>
      <label class="field-label" style="grid-column: span 2;">
        <span>NGÀY &amp; GIỜ CẤT CÁNH</span>
        <input id="fc-dep" type="datetime-local" class="input-box" value="${f(C.departureIso)}" />
      </label>
      <label class="field-label">
        <span>THỜI LƯỢNG (GIỜ)</span>
        <input id="fc-dur" type="number" step="0.5" min="0.5" max="48" class="input-box" value="${(C.durationMinutes/60).toFixed(1)}" />
      </label>
      <label class="field-label">
        <span>MÚI GIỜ ĐẾN (UTC±)</span>
        <input id="fc-tz" type="number" step="0.5" min="-12" max="14" class="input-box" value="${C.destUtcOffsetHours}" />
      </label>
    </div>

    <div class="muted">Nhập tay, tính hoàn toàn bằng đồng hồ thiết bị. Không dùng GPS, không cần mạng — đây là ước tính, không phải dữ liệu radar trực tiếp.</div>
  `}function Ui(){const s=yt(C),e=U.filter(u=>u.installState==="Ready"),t=e.reduce((u,p)=>u+(p.totalBytes||0),0),i=e.reduce((u,p)=>u+(p.playtimeSec||0),0),n=e.find(u=>u.lastPlayedAt),a=He.trim().toLowerCase(),r=e.filter(u=>!(Ee&&!u.favorite||a&&!`${u.manifest.name} ${u.manifest.id} ${u.manifest.genre||""} ${u.manifest.description||""}`.toLowerCase().includes(a))),o=u=>u==="landscape"?"Ngang":u==="portrait"?"Dọc":"Tự do",l=z==="home"?`
        <div class="card">
          <div class="row">
            <div>
              <div class="eyebrow-muted">KHỞI HÀNH</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${f(C.fromAirport||"---")}</div>
            </div>
            <div style="text-align:center;color:var(--games);">
              ${k.plane}
              <div class="muted" style="font-size:11px;">ước tính offline</div>
            </div>
            <div style="text-align:right;">
              <div class="eyebrow-muted">ĐẾN</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${f(C.toAirport||"---")}</div>
            </div>
          </div>
          <div style="border-top:2px dashed var(--border);"></div>
          <div class="row" style="align-items:flex-end;">
            <div>
              <div class="eyebrow-muted">CÒN LẠI</div>
              <div class="mono" style="font-size:32px;font-weight:700;color:var(--games);">${de(s.remainingMinutes)}</div>
            </div>
            <div class="muted">Đã bay ${de(s.elapsedMinutes)}</div>
          </div>
          <div class="progress-track"><div class="progress-fill-games" style="width:${s.progressPercent.toFixed(1)}%"></div></div>
        </div>
      `:"",c=z==="home"&&n?`
        <div class="eyebrow-muted">CHƠI GẦN ĐÂY</div>
        <div class="card" style="padding:12px;">
          <div class="row">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:15px;">${f(n.manifest.name)}</div>
              <div class="muted">v${f(n.manifest.version)} · ${o(n.manifest.orientation)} · Đã chơi ${Y(n.playtimeSec)}</div>
            </div>
            <button type="button" class="btn btn-games btn-sm" data-launch-game="${f(n.id)}">Play</button>
          </div>
        </div>
      `:"",d=ee.active?`
      <div class="card">
        <div class="row">
          <strong style="font-size:13px;">${f(ee.text)}</strong>
          <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-game-install">Hủy</button>
        </div>
        <div class="progress-track"><div class="progress-fill-games" style="width:${ee.percent}%"></div></div>
      </div>
    `:"",h=r.length===0?`
        <div class="card" style="align-items:center;text-align:center;padding:24px 16px;">
          <div style="color:var(--games);">${k.gamepadTab}</div>
          <div style="font-size:16px;font-weight:700;">${e.length===0?"Chưa có game offline nào được cài đặt":"Không tìm thấy game phù hợp"}</div>
          <div class="muted">
            ${e.length===0?"Nhập tệp <strong>.flightgame</strong>, <strong>.zip</strong> hoặc <strong>.html</strong> từ Tệp để cài đặt và chơi hoàn toàn offline trong môi trường sandbox.":"Thử xóa từ khóa tìm kiếm hoặc tắt bộ lọc yêu thích."}
          </div>
          <button type="button" class="btn btn-games" id="btn-import-game-empty">Nhập game (.flightgame / .zip)</button>
        </div>
      `:`
        <div class="game-grid">
          ${r.map(u=>`
              <div class="game-card">
                <div class="game-cover">
                  ${u.coverDataUrl||u.iconDataUrl?`<img src="${u.coverDataUrl||u.iconDataUrl}" alt="" loading="lazy" />`:k.gamepadTab}
                  <span class="game-ori-badge">${o(u.manifest.orientation)}</span>
                </div>
                <div style="flex:1;">
                  <div style="font-size:14px;font-weight:700;line-height:1.3;">${f(u.manifest.name)}</div>
                  <div class="muted" style="font-size:11px;">
                    v${f(u.manifest.version)} · ${E(u.totalBytes)}
                    ${u.manifest.genre?` · ${f(u.manifest.genre)}`:""}
                  </div>
                </div>
                <button type="button" class="btn btn-games btn-sm btn-full" data-launch-game="${f(u.id)}">Play</button>
                <div class="row" style="gap:4px;">
                  <button type="button" class="icon-ghost" data-fav-game="${f(u.id)}" aria-label="Yêu thích">${u.favorite?k.starFilled:k.star}</button>
                  <button type="button" class="icon-ghost" data-export-save="${f(u.id)}" title="Xuất save" style="font-size:11px;">Save↓</button>
                  <button type="button" class="icon-ghost" data-import-save="${f(u.id)}" title="Nhập save" style="font-size:11px;">Save↑</button>
                  <button type="button" class="icon-ghost" data-uninstall-game="${f(u.id)}" title="Gỡ cài đặt" style="font-size:11px;color:var(--fail);">Gỡ</button>
                </div>
              </div>
            `).join("")}
        </div>
      `;return`
    ${Ie()}
    ${l}
    ${c}

    <div class="row">
      <div>
        <div class="eyebrow">THƯ VIỆN OFFLINE</div>
        <h1 class="page-title">${z==="home"?"Game của bạn":"Thư viện Games"}</h1>
      </div>
      <button type="button" class="btn btn-games btn-sm" id="btn-import-game">+ Nhập game</button>
    </div>

    ${e.length>0?`<div class="card" style="padding:10px 14px;gap:4px;">
             <div class="row">
               <span class="muted">Đã cài: <strong style="color:var(--text)">${e.length} game</strong> · Tổng chơi: ${Y(i)}</span>
               <span class="mono muted">${E(t)}</span>
             </div>
           </div>
           <div class="search-bar">
             <div class="search-wrap">
               ${k.search}
               <input type="search" id="game-search" class="input-box" placeholder="Tìm game..." value="${f(He)}" />
             </div>
             <button type="button" class="chip ${Ee?"active-video":""}" id="btn-game-fav-filter">Yêu thích</button>
           </div>`:""}

    ${d}
    ${h}
  `}function qi(){const s=Ae();return`
    ${Ie()}
    <div>
      <div class="eyebrow">HỒ SƠ CÁ NHÂN</div>
      <h1 class="page-title">Tổng quan offline</h1>
    </div>
    <div class="card">
      <div class="row"><span class="muted">Video sẵn sàng offline</span><strong class="mono">${s.count}</strong></div>
      <div class="row"><span class="muted">Tổng thời lượng video</span><strong class="mono">${Y(s.totalDur)}</strong></div>
      <div class="row"><span class="muted">Thời lượng chưa xem</span><strong class="mono" style="color:var(--video);">${Y(s.unwatchedDur)}</strong></div>
      <div class="row"><span class="muted">Dung lượng video đã nhập</span><strong class="mono">${E(s.totalBytes)}</strong></div>
    </div>
    <button type="button" class="btn btn-video btn-full" id="btn-go-offline-check">Mở trung tâm Sẵn sàng offline</button>
  `}function zi(){return q==="video"?`
      <nav class="bottom-nav" aria-label="Điều hướng Video">
        <div class="bottom-nav-inner">
          ${[["library",k.videoTab,"Video"],["import",k.importTab,"Nhập"],["offline",k.check,"Offline"],["settings",k.settings,"Cài đặt"]].map(([t,i,n])=>`<button type="button" class="nav-tab ${N===t?"active-video":""}" data-vtab="${t}">${i}<span>${n}</span></button>`).join("")}
        </div>
      </nav>
    `:`
    <nav class="bottom-nav" aria-label="Điều hướng Games">
      <div class="bottom-nav-inner">
        ${[["home",k.home,"Trang chủ"],["games",k.gamepadTab,"Games"],["flight",k.plane,"Chuyến bay"],["profile",k.user,"Hồ sơ"]].map(([e,t,i])=>`<button type="button" class="nav-tab ${z===e?"active-games":""}" data-gtab="${e}">${t}<span>${i}</span></button>`).join("")}
      </div>
    </nav>
  `}function v(){const s=document.getElementById("main-content"),e=document.getElementById("nav-mount");if(!s||!e)return;const t=Di();q==="video"?N==="library"?s.innerHTML=t+Ci():N==="import"?s.innerHTML=t+Oi():N==="offline"?s.innerHTML=t+Fi():s.innerHTML=t+Ni():z==="flight"?s.innerHTML=t+Hi():z==="profile"?s.innerHTML=t+qi():s.innerHTML=t+Ui(),e.innerHTML=zi(),_i()}function _i(){document.querySelectorAll("[data-mode]").forEach(n=>{n.addEventListener("click",()=>{q=n.dataset.mode,v()})}),document.getElementById("btn-sync-pill")?.addEventListener("click",()=>{q="video",N="import",v()}),document.getElementById("btn-sync-cancel")?.addEventListener("click",()=>{S.cancelActiveTransfer(!0)}),document.getElementById("btn-sync-disconnect")?.addEventListener("click",()=>{S.disconnect()}),document.querySelectorAll("[data-sync-reconnect]").forEach(n=>{n.addEventListener("click",()=>{const a=S.pairedDesktops.find(r=>r.deviceId===n.dataset.syncReconnect);a&&S.connectToDesktop(a,!1)})}),document.querySelectorAll("[data-sync-forget]").forEach(n=>{n.addEventListener("click",async()=>{const a=n.dataset.syncForget;confirm("Quên Desktop này và xóa khóa ghép đôi khỏi thiết bị?")&&await S.forgetDesktop(a)})}),document.querySelectorAll("[data-clear-cp]").forEach(n=>{n.addEventListener("click",()=>{S.clearCheckpoint(n.dataset.clearCp)})}),document.getElementById("btn-pair-short-code")?.addEventListener("click",async()=>{const a=document.getElementById("input-pair-code")?.value.trim()||"";if(a)try{wt("Đang tìm phiên ghép đôi từ Desktop...");const r=await S.pairWithShortCode(a);confirm(`Xác nhận ghép đôi với "${r.desktopName}" (LAN ${r.lanIp})?`)&&await S.approveAndSavePairing(r)}catch(r){alert(r instanceof Error?r.message:String(r))}}),document.getElementById("btn-pair-manual")?.addEventListener("click",async()=>{const a=document.getElementById("input-pair-manual")?.value.trim()||"",r=S.parseManualPairPayload(a);if(!r){alert("Chuỗi ghép đôi không hợp lệ.");return}confirm(`Xác nhận ghép đôi với "${r.desktopName}"?`)&&await S.approveAndSavePairing(r)}),document.getElementById("chk-wake-lock")?.addEventListener("change",n=>{S.wakeLockEnabled=n.target.checked}),document.getElementById("btn-toggle-sync-diag")?.addEventListener("click",()=>{Me=!Me,v()}),document.getElementById("btn-toggle-offline-sdp")?.addEventListener("click",()=>{Le=!Le,v()}),document.getElementById("btn-create-offline-answer")?.addEventListener("click",async()=>{const a=document.getElementById("input-offline-offer")?.value.trim()||"",r=S.pairedDesktops[0];if(!(!a||!r))try{Ue=await S.createOfflineAnswer(r,a),v()}catch(o){alert(`Lỗi tạo Offline Answer: ${o instanceof Error?o.message:String(o)}`)}}),document.querySelectorAll("[data-vtab]").forEach(n=>{n.addEventListener("click",async()=>{N=n.dataset.vtab,N==="offline"&&(await oe(),M=await j(L)),v()})}),document.querySelectorAll("[data-gtab]").forEach(n=>{n.addEventListener("click",()=>{z=n.dataset.gtab,v()})}),document.getElementById("btn-go-import")?.addEventListener("click",()=>{N="import",v()}),document.getElementById("btn-toggle-multi")?.addEventListener("click",()=>{Z=!Z,D.clear(),v()}),document.getElementById("lib-search")?.addEventListener("input",n=>{Ve=n.target.value,v()}),document.getElementById("lib-sort")?.addEventListener("change",n=>{X=n.target.value,v()}),document.querySelectorAll("[data-filter]").forEach(n=>{n.addEventListener("click",()=>{ae=n.dataset.filter,v()})}),document.querySelectorAll("[data-play-id]").forEach(n=>{n.addEventListener("click",()=>{const a=B.find(r=>r.id===n.dataset.playId);a&&ze(a)})}),document.querySelectorAll("[data-fav-id]").forEach(n=>{n.addEventListener("click",async a=>{a.stopPropagation();const r=B.find(o=>o.id===n.dataset.favId);r&&(await ye(r.id,{favorite:!r.favorite}),B=await A(),v())})}),document.querySelectorAll("[data-edit-id]").forEach(n=>{n.addEventListener("click",async a=>{a.stopPropagation();const r=B.find(d=>d.id===n.dataset.editId);if(!r)return;const o=prompt("Tên hiển thị của video:",r.title);if(o===null)return;const l=prompt("Danh sách phát (để trống nếu không):",r.playlist||"")??"",c=prompt("Kênh / Nguồn (để trống nếu không):",r.channel||"")??"";await ye(r.id,{title:o.trim()||r.title,playlist:l.trim()||void 0,channel:c.trim()||void 0}),B=await A(),v()})}),document.querySelectorAll(".multi-chk").forEach(n=>{n.addEventListener("change",()=>{const a=n.dataset.id;n.checked?D.add(a):D.delete(a),v()})}),document.getElementById("btn-bulk-playlist")?.addEventListener("click",async()=>{if(D.size===0)return;const n=prompt("Nhập tên danh sách phát cho các video đã chọn:");if(n!==null){for(const a of D)await ye(a,{playlist:n.trim()||void 0});B=await A(),Z=!1,D.clear(),v()}}),document.getElementById("btn-bulk-delete")?.addEventListener("click",async()=>{if(D.size!==0&&confirm(`Xóa ${D.size} video khỏi bộ nhớ FlightOS? (Tệp gốc trong Tệp không bị ảnh hưởng.)`)){for(const n of D){const a=B.find(r=>r.id===n);a?.opfsPath&&await J(a.opfsPath),await ve(n)}B=await A(),Z=!1,D.clear(),v()}});const s=document.getElementById("file-input-opfs"),e=document.getElementById("file-input-direct");document.getElementById("btn-import-opfs")?.addEventListener("click",()=>{s.value="",s.click()}),document.getElementById("btn-play-direct")?.addEventListener("click",()=>{e.value="",e.click()}),document.getElementById("btn-cancel-import")?.addEventListener("click",()=>{we?.abort()}),document.querySelectorAll("[data-del-rec]").forEach(n=>{n.addEventListener("click",async()=>{const a=n.dataset.delRec,r=B.find(o=>o.id===a);r?.opfsPath&&await J(r.opfsPath),await ve(a),B=await A(),v()})}),document.getElementById("btn-verify-all")?.addEventListener("click",async()=>{await oe(),$=await Q(),M=await j(L),v()}),document.getElementById("btn-req-persist")?.addEventListener("click",async()=>{const n=await ot();alert(n.supported?n.granted?"Trình duyệt ĐÃ CẤP quyền lưu trữ bền vững.":"Trình duyệt CHƯA CẤP quyền lưu trữ bền vững.":"Trình duyệt không hỗ trợ API lưu trữ bền vững."),M=await j(L),v()}),document.getElementById("btn-confirm-airplane")?.addEventListener("click",async()=>{const n=P.airplaneModeConfirmedAt?null:Date.now();await me({airplaneModeConfirmedAt:n}),v()}),document.getElementById("btn-toggle-adv")?.addEventListener("click",()=>{Te=!Te,v()}),document.getElementById("btn-copy-diag")?.addEventListener("click",async()=>{M||(M=await j(L));const n=JSON.stringify({version:"0.2.0",checkedAt:new Date().toISOString(),standalone:M.isStandalone,verifiedVideos:`${$e}/${ie().length}`,items:M.items.map(a=>({id:a.id,status:a.status,value:a.value}))},null,2);try{await navigator.clipboard.writeText(n),alert("Đã sao chép báo cáo chẩn đoán vào bộ nhớ tạm.")}catch{prompt("Sao chép báo cáo:",n)}}),document.getElementById("set-seek-step")?.addEventListener("change",async n=>{await me({seekStepSec:Number(n.target.value)||10})}),document.getElementById("set-hold-speed")?.addEventListener("change",async n=>{await me({holdSpeedRate:Number(n.target.value)||2})}),document.querySelectorAll("[data-toggle]").forEach(n=>{n.addEventListener("click",async()=>{const a=n.dataset.toggle,r=!!P[a];await me({[a]:!r}),v()})}),document.getElementById("btn-apply-sw-update")?.addEventListener("click",async()=>{P.lockUpdatesDuringFlight&&!confirm('Đang bật "Khóa cập nhật khi đang bay". Bạn vẫn muốn áp dụng bản cập nhật mới?')||await Vt()&&window.location.reload()}),document.getElementById("btn-open-flight")?.addEventListener("click",()=>{q="games",z="flight",v()}),document.getElementById("btn-delete-watched")?.addEventListener("click",async()=>{const n=ie().filter(a=>a.watched);if(n.length===0){alert("Không có video nào đã xem xong.");return}if(confirm(`Xóa ${n.length} video đã xem khỏi bộ nhớ FlightOS?`)){for(const a of n)a.opfsPath&&await J(a.opfsPath),await ve(a.id);B=await A(),v()}});const t=(n,a)=>{document.getElementById(n)?.addEventListener("change",async r=>{await Li(a(r.target.value)),v()})};t("fc-from",n=>({fromAirport:n.trim().toUpperCase()||"SGN"})),t("fc-to",n=>({toAirport:n.trim().toUpperCase()||"JFK"})),t("fc-dep",n=>({departureIso:n})),t("fc-dur",n=>({durationMinutes:Math.max(30,Math.round(Number(n)*60))})),t("fc-tz",n=>({destUtcOffsetHours:Number(n)||0})),document.getElementById("flight-speed")?.addEventListener("change",n=>{Ne=Number(n.target.value)||1,v()});const i=()=>{const n=document.getElementById("file-input-game");n.value="",n.click()};document.getElementById("btn-import-game")?.addEventListener("click",i),document.getElementById("btn-import-game-empty")?.addEventListener("click",i),document.getElementById("btn-cancel-game-install")?.addEventListener("click",()=>{be?.abort()}),document.getElementById("game-search")?.addEventListener("input",n=>{He=n.target.value,v()}),document.getElementById("btn-game-fav-filter")?.addEventListener("click",()=>{Ee=!Ee,v()}),document.querySelectorAll("[data-launch-game]").forEach(n=>{n.addEventListener("click",()=>{const a=U.find(r=>r.id===n.dataset.launchGame);a&&bt.launch(a)})}),document.querySelectorAll("[data-fav-game]").forEach(n=>{n.addEventListener("click",async()=>{const a=U.find(r=>r.id===n.dataset.favGame);a&&(await re({...a,favorite:!a.favorite}),U=await K(),v())})}),document.querySelectorAll("[data-export-save]").forEach(n=>{n.addEventListener("click",async()=>{const a=n.dataset.exportSave,r=await Pe(a);if(r.length===0){alert("Game này chưa có dữ liệu save nào.");return}const o=new Blob([JSON.stringify({gameId:a,exportedAt:Date.now(),saves:r},null,2)],{type:"application/json"}),l=URL.createObjectURL(o),c=document.createElement("a");c.href=l,c.download=`${a}-saves.json`,c.click(),setTimeout(()=>URL.revokeObjectURL(l),2e3)})}),document.querySelectorAll("[data-import-save]").forEach(n=>{n.addEventListener("click",()=>{const a=n.dataset.importSave,r=document.getElementById("file-input-save");r.dataset.targetGameId=a,r.value="",r.click()})}),document.querySelectorAll("[data-uninstall-game]").forEach(n=>{n.addEventListener("click",async()=>{const a=U.find(o=>o.id===n.dataset.uninstallGame);if(!a||!confirm(`Gỡ cài đặt "${a.manifest.name}" khỏi FlightOS?`))return;const r=confirm(`Bạn có muốn GIỮ LẠI dữ liệu save của game này không?
(OK = Giữ save, Cancel = Xóa luôn save)`);await ht(a.id,r),U=await K(),$=await Q(),v()})}),document.getElementById("btn-go-offline-check")?.addEventListener("click",async()=>{q="video",N="offline",await oe(),$=await Q(),M=await j(L),v()})}async function Gi(){const s=document.getElementById("app");s.innerHTML=`
    <div class="app-frame">
      <main id="main-content" class="app-content"></main>
      <div id="nav-mount"></div>
    </div>
    <div id="player-mount"></div>
    <div id="game-runtime-mount"></div>
    <input type="file" id="file-input-opfs" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
    <input type="file" id="file-input-direct" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
    <input type="file" id="file-input-game" class="hidden" accept=".flightgame,.zip,.html,.htm" />
    <input type="file" id="file-input-save" class="hidden" accept=".json,application/json" />
  `;const e=await Se("flightos_settings");e&&(P={...vt,...e}),kt();const t=await Se("flightos_flight_config");t&&(C=t),W=new pi(document.getElementById("player-mount"),P,{onProgressSave:(c,d)=>{ye(c,d).then(async()=>{B=await A(),W.isOpen()||v()})},onMetricsUpdate:c=>{Object.assign(L,c)},onClose:()=>{A().then(c=>{B=c,v()})},onRequestNext:c=>{const d=qe(),h=d.findIndex(u=>u.id===c);h>=0&&h+1<d.length&&ze(d[h+1])},onRequestPrev:c=>{const d=qe(),h=d.findIndex(u=>u.id===c);h>0&&ze(d[h-1])}}),bt=new li(document.getElementById("game-runtime-mount"),{onExit:async()=>{U=await K(),$=await Q(),v()}});const i=document.getElementById("file-input-opfs"),n=document.getElementById("file-input-direct"),a=document.getElementById("file-input-game"),r=document.getElementById("file-input-save");i.addEventListener("change",()=>{const c=i.files?.[0];c&&Ai(c)}),n.addEventListener("change",()=>{const c=n.files?.[0];c&&Ii(c)}),a.addEventListener("change",async()=>{const c=a.files?.[0];if(c){be=new AbortController,ee={active:!0,text:`Đang cài ${c.name}...`,percent:5},v();try{await dt(c,d=>{ee={active:!0,text:`${d.phase==="extracting"?"Giải nén":d.phase==="verifying"?"Xác minh":"Kiểm tra"}: ${d.currentFile}`,percent:d.percent},v()},async(d,h)=>confirm(`Game "${d.manifest.name}" (v${d.manifest.version}) đã được cài.
Cập nhật sang "${h.name}" (v${h.version})?
(Dữ liệu save của bạn sẽ được giữ nguyên.)`),be.signal),ee.active=!1,U=await K(),$=await Q(),v()}catch(d){ee.active=!1,d instanceof DOMException&&d.name==="AbortError"||alert(`Cài đặt game thất bại:
${d instanceof Error?d.message:String(d)}`),v()}finally{be=null}}}),r.addEventListener("change",async()=>{const c=r.files?.[0],d=r.dataset.targetGameId;if(!(!c||!d))try{const h=JSON.parse(await c.text());if(h.gameId&&h.gameId!==d&&!confirm(`Tệp save này thuộc game "${h.gameId}", khác với "${d}". Vẫn nhập?`))return;for(const u of h.saves||[]){const p=JSON.stringify(u.data??null);await _e({key:`${d}::${u.slot}`,gameId:d,slot:u.slot,saveVersion:u.saveVersion||1,savedAt:u.savedAt||Date.now(),sizeBytes:p.length,data:u.data??null})}alert(`Đã nhập ${(h.saves||[]).length} ô save thành công.`)}catch(h){alert(`Lỗi nhập tệp save: ${h instanceof Error?h.message:String(h)}`)}}),await Gt(),B=await A(),U=await K();const o=new Set(B.filter(c=>c.importState==="Ready"&&c.opfsPath).map(c=>c.opfsPath));await zt(o),await oe(),$=await Q(),M=await j(L),S=new $i({onStateChange:()=>{W.isOpen()||v()},onLibraryUpdated:async()=>{B=await A(),U=await K(),await oe(),$=await Q(),W.isOpen()||v()},onConfirmAction:async c=>confirm(c),onToast:c=>wt(c)}),window.__flightosSync=S;const l=await S.init();v(),l&&(q="video",N="import",v(),confirm(`Ghép đôi FlightOS với "${l.desktopName}" (LAN ${l.lanIp||"local"})?`)&&S.approveAndSavePairing(l)),Oe&&clearInterval(Oe),Oe=setInterval(()=>{q==="games"&&(z==="flight"||z==="home")&&!W.isOpen()&&v()},3e4)}Gi();
