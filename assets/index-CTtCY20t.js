(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const a of i)if(a.type==="childList")for(const o of a.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function e(i){const a={};return i.integrity&&(a.integrity=i.integrity),i.referrerPolicy&&(a.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?a.credentials="include":i.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function n(i){if(i.ep)return;i.ep=!0;const a=e(i);fetch(i.href,a)}})();const Ze="flightos-db",Je=2,N="videos",R="kv",O="games",D="game_saves";function L(){return new Promise((s,t)=>{if(!("indexedDB"in window)){t(new Error("IndexedDB is not available in this browser."));return}const e=indexedDB.open(Ze,Je);e.onupgradeneeded=()=>{const n=e.result;if(!n.objectStoreNames.contains(N)){const i=n.createObjectStore(N,{keyPath:"id"});i.createIndex("addedAt","addedAt",{unique:!1}),i.createIndex("lastPlayedAt","lastPlayedAt",{unique:!1})}n.objectStoreNames.contains(R)||n.createObjectStore(R,{keyPath:"key"}),n.objectStoreNames.contains(O)||n.createObjectStore(O,{keyPath:"id"}).createIndex("lastPlayedAt","lastPlayedAt",{unique:!1}),n.objectStoreNames.contains(D)||n.createObjectStore(D,{keyPath:"key"}).createIndex("gameId","gameId",{unique:!1})},e.onsuccess=()=>s(e.result),e.onerror=()=>t(e.error??new Error("Failed to open IndexedDB"))})}async function et(){try{const s=await L(),t="__idb_probe__",e={key:t,ts:Date.now()};await new Promise((i,a)=>{const o=s.transaction(R,"readwrite");o.objectStore(R).put(e),o.oncomplete=()=>i(),o.onerror=()=>a(o.error)});const n=await new Promise((i,a)=>{const r=s.transaction(R,"readonly").objectStore(R).get(t);r.onsuccess=()=>i(r.result),r.onerror=()=>a(r.error)});return await new Promise((i,a)=>{const o=s.transaction(R,"readwrite");o.objectStore(R).delete(t),o.oncomplete=()=>i(),o.onerror=()=>a(o.error)}),s.close(),!n||n.ts!==e.ts?{ok:!1,detail:"Read-back verification mismatch."}:{ok:!0,detail:"Open, write, read, and delete verified."}}catch(s){return{ok:!1,detail:s instanceof Error?s.message:String(s)}}}async function ye(s){const t=await L();try{await new Promise((e,n)=>{const i=t.transaction(N,"readwrite");i.objectStore(N).put(s),i.oncomplete=()=>e(),i.onerror=()=>n(i.error)})}finally{t.close()}}async function C(){const s=await L();try{return(await new Promise((e,n)=>{const a=s.transaction(N,"readonly").objectStore(N).getAll();a.onsuccess=()=>e(a.result??[]),a.onerror=()=>n(a.error)})).sort((e,n)=>n.addedAt-e.addedAt)}finally{s.close()}}async function be(s){const t=await L();try{await new Promise((e,n)=>{const i=t.transaction(N,"readwrite");i.objectStore(N).delete(s),i.oncomplete=()=>e(),i.onerror=()=>n(i.error)})}finally{t.close()}}async function re(s,t){const e=await L();try{await new Promise((n,i)=>{const a=e.transaction(N,"readwrite"),o=a.objectStore(N),r=o.get(s);r.onsuccess=()=>{const l=r.result;l&&o.put({...l,...t})},a.oncomplete=()=>n(),a.onerror=()=>i(a.error)})}finally{e.close()}}async function Ne(s,t){const e=await L();try{await new Promise((n,i)=>{const a=e.transaction(R,"readwrite");a.objectStore(R).put({key:s,value:t}),a.oncomplete=()=>n(),a.onerror=()=>i(a.error)})}finally{e.close()}}async function Le(s){const t=await L();try{return await new Promise((e,n)=>{const a=t.transaction(R,"readonly").objectStore(R).get(s);a.onsuccess=()=>{const o=a.result;e(o?o.value:null)},a.onerror=()=>n(a.error)})}finally{t.close()}}async function ee(s){const t=await L();try{await new Promise((e,n)=>{const i=t.transaction(O,"readwrite");i.objectStore(O).put(s),i.oncomplete=()=>e(),i.onerror=()=>n(i.error)})}finally{t.close()}}async function tt(s){const t=await L();try{return await new Promise((e,n)=>{const a=t.transaction(O,"readonly").objectStore(O).get(s);a.onsuccess=()=>e(a.result??null),a.onerror=()=>n(a.error)})}finally{t.close()}}async function Z(){const s=await L();try{return(await new Promise((e,n)=>{const a=s.transaction(O,"readonly").objectStore(O).getAll();a.onsuccess=()=>e(a.result??[]),a.onerror=()=>n(a.error)})).sort((e,n)=>(n.lastPlayedAt??n.installedAt)-(e.lastPlayedAt??e.installedAt))}finally{s.close()}}async function it(s){const t=await L();try{await new Promise((e,n)=>{const i=t.transaction(O,"readwrite");i.objectStore(O).delete(s),i.oncomplete=()=>e(),i.onerror=()=>n(i.error)})}finally{t.close()}}async function Oe(s){const t=await L();try{await new Promise((e,n)=>{const i=t.transaction(D,"readwrite");i.objectStore(D).put(s),i.oncomplete=()=>e(),i.onerror=()=>n(i.error)})}finally{t.close()}}async function st(s,t){const e=await L();try{return await new Promise((n,i)=>{const o=e.transaction(D,"readonly").objectStore(D).get(`${s}::${t}`);o.onsuccess=()=>n(o.result??null),o.onerror=()=>i(o.error)})}finally{e.close()}}async function Be(s){const t=await L();try{return await new Promise((e,n)=>{const o=t.transaction(D,"readonly").objectStore(D).index("gameId").getAll(IDBKeyRange.only(s));o.onsuccess=()=>e(o.result??[]),o.onerror=()=>n(o.error)})}finally{t.close()}}async function nt(s,t){const e=await L();try{await new Promise((n,i)=>{const a=e.transaction(D,"readwrite");a.objectStore(D).delete(`${s}::${t}`),a.oncomplete=()=>n(),a.onerror=()=>i(a.error)})}finally{e.close()}}async function at(s){const t=await Be(s),e=await L();try{await new Promise((n,i)=>{const a=e.transaction(D,"readwrite"),o=a.objectStore(D);for(const r of t)o.delete(r.key);a.oncomplete=()=>n(),a.onerror=()=>i(a.error)})}finally{e.close()}}const ae="flightos-media",ot=4*1024*1024;let we=!1;async function ze(){if(!navigator.storage||typeof navigator.storage.estimate!="function")return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null};try{const s=await navigator.storage.estimate(),t=typeof s.quota=="number"?s.quota:null,e=typeof s.usage=="number"?s.usage:null,n=t!==null&&e!==null?Math.max(0,t-e):null;return{supported:!0,quotaBytes:t,usageBytes:e,remainingBytes:n}}catch{return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null}}}async function rt(){if(!navigator.storage||typeof navigator.storage.persisted!="function")return{supported:!1,persisted:!1};try{return{supported:!0,persisted:await navigator.storage.persisted()}}catch{return{supported:!1,persisted:!1}}}async function He(){if(!navigator.storage||typeof navigator.storage.persist!="function")return{supported:!1,granted:!1};try{return{supported:!0,granted:await navigator.storage.persist()}}catch{return{supported:!1,granted:!1}}}function lt(){return new Promise(s=>{try{const t=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),e=window.setTimeout(()=>{t.terminate(),s({ok:!1,detail:"Worker OPFS probe timed out."})},5e3);t.onmessage=n=>{n.data?.type==="probe-result"&&(window.clearTimeout(e),t.terminate(),s({ok:!!n.data.ok,detail:String(n.data.detail??"")}))},t.onerror=n=>{window.clearTimeout(e),t.terminate(),s({ok:!1,detail:n.message||"Worker error during OPFS probe."})},t.postMessage({type:"probe"})}catch(t){s({ok:!1,detail:t instanceof Error?t.message:String(t)})}})}async function dt(){try{const t=await(await navigator.storage.getDirectory()).getDirectoryHandle(ae,{create:!0}),e=`__probe_w_${Date.now()}.tmp`,n=await t.getFileHandle(e,{create:!0});if(typeof n.createWritable!="function")return await t.removeEntry(e).catch(()=>{}),{ok:!1,detail:"createWritable not available"};const i=await n.createWritable();await i.write(new TextEncoder().encode("FlightOS-Writable-OK")),await i.close();const o=await(await n.getFile()).text();return await t.removeEntry(e).catch(()=>{}),o!=="FlightOS-Writable-OK"?{ok:!1,detail:"createWritable read-back mismatch"}:{ok:!0,detail:"OPFS createWritable verified."}}catch(s){return{ok:!1,detail:s instanceof Error?s.message:String(s)}}}async function ct(){if(!navigator.storage||typeof navigator.storage.getDirectory!="function")return{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:"navigator.storage.getDirectory is not supported in this context."};const[s,t]=await Promise.all([lt(),dt()]);return s.ok?{available:!0,preferredMode:"opfs-sync-worker",syncAccessSupported:!0,writableSupported:t.ok,detail:`${s.detail}${t.ok?" (createWritable also available)":" (iOS WebKit worker mode)"}`}:t.ok?{available:!0,preferredMode:"opfs-writable",syncAccessSupported:!1,writableSupported:!0,detail:t.detail}:{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:`SyncAccess: ${s.detail} | Writable: ${t.detail}`}}function ut(s,t,e,n){return new Promise((i,a)=>{const o=`job_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,r=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{r.postMessage({type:"cancel",jobId:o})};n?.addEventListener("abort",l,{once:!0});const d=()=>{n?.removeEventListener("abort",l),r.terminate()};r.onmessage=h=>{const u=h.data;if(u.jobId===o)if(u.type==="progress"){const c=u.totalBytes>0?Math.min(100,u.writtenBytes/u.totalBytes*100):0;e({writtenBytes:u.writtenBytes,totalBytes:u.totalBytes,percent:c,throughputMBps:u.throughputMBps})}else u.type==="done"?(d(),i({opfsPath:t,sizeBytes:u.sizeBytes,durationMs:u.durationMs,throughputMBps:u.throughputMBps,strategy:"opfs-sync-worker"})):u.type==="cancelled"?(d(),a(new DOMException("Import cancelled","AbortError"))):u.type==="error"&&(d(),a(new Error(u.error||"OPFS worker import failed")))},r.onerror=h=>{d(),a(new Error(h.message||"OPFS worker crashed during import"))},r.postMessage({type:"write",jobId:o,fileName:t,file:s})})}async function ht(s,t,e,n){const i=performance.now(),o=await(await navigator.storage.getDirectory()).getDirectoryHandle(ae,{create:!0}),r=await o.getFileHandle(t,{create:!0}),l=await r.createWritable();let d=0;const h=s.size;try{for(;d<h;){if(n?.aborted)throw new DOMException("Import cancelled","AbortError");const g=Math.min(d+ot,h),y=await s.slice(d,g).arrayBuffer();await l.write(y),d=g;const w=Math.max((performance.now()-i)/1e3,.001);e({writtenBytes:d,totalBytes:h,percent:h>0?Math.min(100,d/h*100):100,throughputMBps:d/(1024*1024)/w})}await l.close()}catch(g){throw await l.abort().catch(()=>{}),await o.removeEntry(t).catch(()=>{}),g}const u=await r.getFile();if(u.size!==h)throw await o.removeEntry(t).catch(()=>{}),new Error(`Size verification failed: expected ${h}, got ${u.size}`);const c=Math.max(1,Math.round(performance.now()-i));return{opfsPath:t,sizeBytes:u.size,durationMs:c,throughputMBps:h/(1024*1024)/(c/1e3),strategy:"opfs-writable"}}async function pt(s,t,e,n,i){if(we)throw new Error("Another import is already in progress. Wait or cancel it first.");we=!0;const a=(s.name.split(".").pop()||"mp4").replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||"mp4",o=`${t}.${a}`;try{const r=e==="opfs-sync-worker"?await ut(s,o,n,i):await ht(s,o,n,i),l=await pe(r.opfsPath);if(!l||l.size!==s.size)throw await te(r.opfsPath),new Error("Stored file failed post-import readability check.");const d=await l.slice(0,Math.min(16,l.size)).arrayBuffer();if(s.size>0&&d.byteLength===0)throw await te(r.opfsPath),new Error("Stored file header could not be read.");return r}finally{we=!1}}async function pe(s){try{return await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(ae,{create:!1})).getFileHandle(s,{create:!1})).getFile()}catch{return null}}async function te(s){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(ae,{create:!1})).removeEntry(s)}catch{}}async function mt(s){let t=0;try{const n=await(await navigator.storage.getDirectory()).getDirectoryHandle(ae,{create:!1});for await(const[i]of n.entries())s.has(i)||(await n.removeEntry(i).catch(()=>{}),t++)}catch{}return t}let ne=null;async function vt(){if(!("serviceWorker"in navigator))return null;try{const s=await navigator.serviceWorker.register("./sw.js",{scope:"./"});return ne=s,s}catch(s){return console.error("[FlightOS SW] Registration failed:",s),null}}async function gt(){return ne?.waiting?(ne.waiting.postMessage({type:"FLIGHTOS_SKIP_WAITING"}),!0):!1}async function ft(){const s={supported:"serviceWorker"in navigator,registered:!1,controlled:!!("serviceWorker"in navigator&&navigator.serviceWorker.controller),waitingUpdate:!1,scope:null,cacheReady:!1,cachedCount:0,expectedCount:0,cacheName:null,missingAssets:[],error:null};if(!s.supported)return s.error="Service Worker API not supported in this browser.",s;try{const t=ne||await navigator.serviceWorker.getRegistration("./");if(t&&(ne=t,s.registered=!!(t.active||t.installing||t.waiting),s.waitingUpdate=!!t.waiting,s.scope=t.scope),"caches"in window){const n=(await caches.keys()).filter(a=>a.startsWith("flightos-shell-")).sort(),i=n[n.length-1]??null;if(s.cacheName=i,i){const a=await caches.open(i),o=await a.keys();s.cachedCount=o.length;const r=new URL("./precache-manifest.json",window.location.href),l=await a.match(r);if(l){const d=await l.json();s.expectedCount=d.assets.length;const h=[],u=t?.scope??new URL("./",window.location.href).href;for(const c of d.assets){const g=new URL(c,u);await a.match(g)||h.push(c)}s.missingAssets=h,s.cacheReady=h.length===0&&d.assets.length>0}else s.cacheReady=s.cachedCount>0}}}catch(t){s.error=t instanceof Error?t.message:String(t)}return s}function x(s){if(s==null||!Number.isFinite(s))return"N/A";if(s<1024)return`${Math.round(s)} B`;const t=["KB","MB","GB","TB"];let e=s/1024,n=0;for(;e>=1024&&n<t.length-1;)e/=1024,n++;return`${e.toFixed(e>=100?0:e>=10?1:2)} ${t[n]}`}function H(s){if(s==null||!Number.isFinite(s)||s<0)return"--:--";const t=Math.floor(s),e=Math.floor(t/3600),n=Math.floor(t%3600/60),i=t%60,a=String(n).padStart(2,"0"),o=String(i).padStart(2,"0");return e>0?`${e}:${a}:${o}`:`${n}:${o}`}function yt(s){if(!s)return"Never";try{return new Date(s).toLocaleString()}catch{return String(s)}}function v(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function bt(){const s=window.matchMedia?.("(display-mode: standalone)")?.matches??!1,t=!!navigator.standalone;return s||t}function wt(){const s=navigator.userAgent||"";return/iPhone|iPad|iPod/i.test(s)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1}async function q(s){const[t,e,n,i,a]=await Promise.all([ft(),ct(),et(),ze(),rt()]),o=bt(),r=window.isSecureContext,l=wt(),d=[{id:"browser",label:"Browser Information",value:`${l?"iOS / iPadOS":"Non-iOS"} — ${navigator.userAgent}`,status:l?"PASS":"WARNING",detail:l?"Running on an iOS/iPadOS device.":"Running on desktop/non-iOS. Physical iPhone test still required."},{id:"standalone",label:"Standalone PWA Status",value:o?"Installed Standalone PWA":"Running in Browser Tab",status:o?"PASS":"WARNING",detail:o?"Launched from Home Screen.":"Add to Home Screen in Safari and launch from the icon to test standalone persistence."},{id:"secure",label:"Secure Context (HTTPS)",value:r?"Yes (Secure Context)":"No (Insecure)",status:r?"PASS":"FAIL",detail:window.location.origin},{id:"sw-reg",label:"Service Worker Registration",value:t.registered?`Registered (${t.scope??"./"})`:t.error??"Not Registered",status:t.registered?"PASS":"FAIL"},{id:"sw-ctrl",label:"Service Worker Control",value:t.controlled?"Controlling Page":"Not Controlling Yet (Reload once after install)",status:t.controlled?"PASS":"WARNING"},{id:"cache",label:"Offline App Shell Cache",value:t.cacheReady?`Ready (${t.cachedCount}/${t.expectedCount||t.cachedCount} assets cached)`:`Incomplete (${t.cachedCount}/${t.expectedCount})`,status:t.cacheReady?"PASS":t.cachedCount>0?"WARNING":"FAIL",detail:t.missingAssets.length>0?`Missing: ${t.missingAssets.join(", ")}`:t.cacheName??"No cache yet"},{id:"opfs",label:"OPFS Availability",value:e.available?`Available (${e.preferredMode})`:"Unavailable",status:e.available?"PASS":"FAIL",detail:e.detail},{id:"idb",label:"IndexedDB Availability",value:n.ok?"Available & Verified":"Failed",status:n.ok?"PASS":"FAIL",detail:n.detail},{id:"quota",label:"Estimated Storage Quota",value:i.supported?x(i.quotaBytes):"Unsupported",status:i.supported&&(i.quotaBytes??0)>0?"PASS":"WARNING",detail:"Estimate only — not a hard OS guarantee."},{id:"usage",label:"Estimated Storage Usage",value:i.supported?x(i.usageBytes):"Unsupported",status:i.supported?"PASS":"WARNING"},{id:"remaining",label:"Estimated Remaining Storage",value:i.supported?x(i.remainingBytes):"Unsupported",status:i.supported?(i.remainingBytes??0)<512*1024*1024?"WARNING":"PASS":"WARNING"},{id:"persist",label:"Persistent Storage Status",value:a.supported?a.persisted?"Granted (Persisted)":"Not Granted Yet":"API Unsupported",status:a.persisted?"PASS":"WARNING",detail:"iOS Safari does not guarantee storage can never be evicted under extreme disk pressure."},{id:"sel-size",label:"Selected Video Size",value:s.selectedVideoSizeBytes!==null?x(s.selectedVideoSizeBytes):"None selected",status:s.selectedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-size",label:"Imported Video Size",value:s.importedVideoSizeBytes!==null?x(s.importedVideoSizeBytes):"Not imported",status:s.importedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-dur",label:"Import Duration",value:s.importDurationMs!==null?`${(s.importDurationMs/1e3).toFixed(2)} s`:"Not measured",status:s.importDurationMs!==null?"PASS":"UNTESTED"},{id:"imp-tput",label:"Import Throughput",value:s.importThroughputMBps!==null?`${s.importThroughputMBps.toFixed(1)} MB/s`:"Not measured",status:s.importThroughputMBps!==null?"PASS":"UNTESTED"},{id:"vid-dur",label:"Video Duration",value:s.videoDurationSec!==null?H(s.videoDurationSec):"Not loaded",status:s.videoDurationSec!==null?"PASS":"UNTESTED"},{id:"vid-res",label:"Video Resolution",value:s.videoWidth&&s.videoHeight?`${s.videoWidth} × ${s.videoHeight}`:"Not loaded",status:s.videoWidth&&s.videoHeight?"PASS":"UNTESTED"},{id:"vid-codec",label:"Video Codec Information",value:s.codecInfo??"Not loaded",status:s.codecInfo?"PASS":"UNTESTED"},{id:"ttff",label:"Time to First Frame",value:s.timeToFirstFrameMs!==null?`${s.timeToFirstFrameMs} ms`:"Not measured",status:s.timeToFirstFrameMs!==null?"PASS":"UNTESTED"},{id:"play-err",label:"Playback Errors",value:s.playbackError??"None",status:s.playbackError?"FAIL":"PASS"},{id:"seek-test",label:"Seeking Test Results",value:s.seekTestResult??"Run Seek Test in player",status:s.seekTestStatus},{id:"last-play",label:"Last Successful Playback",value:yt(s.lastSuccessfulPlaybackAt),status:s.lastSuccessfulPlaybackAt?"PASS":"UNTESTED"},{id:"phys-airplane",label:"Airplane Mode Cold Startup",value:"Close app, enable Airplane Mode + Wi-Fi Off, reopen from Home Screen",status:"REQUIRES PHYSICAL DEVICE TEST"},{id:"phys-restart",label:"iPhone Restart Persistence",value:"Reboot iPhone, reopen FlightOS offline, verify imported video plays",status:"REQUIRES PHYSICAL DEVICE TEST"}];return{timestamp:Date.now(),isStandalone:o,isSecureContext:r,isIOS:l,sw:t,opfs:e,idb:n,storage:i,persistent:a,items:d}}const Ie=2e3,qe=256*1024*1024,St=120;function Ue(s){return!s||s.startsWith("/")||s.startsWith("\\")||s.includes("\0")||s.split("/")[0].includes(":")?!1:s.replace(/\\/g,"/").split("/").every(n=>n!==""&&n!=="."&&n!=="..")}async function kt(s){const t=Math.min(s.size,65557),e=new Uint8Array(await s.slice(s.size-t,s.size).arrayBuffer()),n=new DataView(e.buffer);let i=-1;for(let p=e.length-22;p>=0;p--)if(n.getUint32(p,!0)===101010256){i=p;break}if(i<0)throw new Error("Tệp không phải gói ZIP/.flightgame hợp lệ (thiếu EOCD).");const a=n.getUint16(i+10,!0),o=n.getUint32(i+12,!0),r=n.getUint32(i+16,!0);if(a>Ie)throw new Error(`Chặn ZIP bomb: quá nhiều tệp (${a} > ${Ie}).`);if(r+o>s.size)throw new Error("Cấu trúc Central Directory của gói nén bị hỏng.");const l=new Uint8Array(await s.slice(r,r+o).arrayBuffer()),d=new DataView(l.buffer),h=new TextDecoder("utf-8"),u=[];let c=0;for(let p=0;p<a;p++){if(c+46>l.length||d.getUint32(c,!0)!==33639248)throw new Error("Header Central Directory không hợp lệ.");const S=d.getUint16(c+10,!0),z=d.getUint32(c+20,!0),Ke=d.getUint32(c+24,!0),Pe=d.getUint16(c+28,!0),Ye=d.getUint16(c+30,!0),Xe=d.getUint16(c+32,!0),Qe=d.getUint32(c+42,!0),fe=h.decode(l.subarray(c+46,c+46+Pe)).replace(/\\/g,"/");c+=46+Pe+Ye+Xe,!fe.endsWith("/")&&u.push({name:fe,rawName:fe,compressionMethod:S,compressedSize:z,uncompressedSize:Ke,localHeaderOffset:Qe})}let g="";const y=u.map(p=>p.rawName);if(y.length>0&&y.every(p=>p.includes("/"))&&!y.includes("game.json")){const p=new Set(y.map(S=>S.split("/")[0]));p.size===1&&(g=`${Array.from(p)[0]}/`)}const w=new Set;let P=0;const $=[];for(const p of u){const S=g&&p.rawName.startsWith(g)?p.rawName.slice(g.length):p.rawName;if(!Ue(S))throw new Error(`Chặn đường dẫn không an toàn trong gói nén: "${p.rawName}"`);if(w.has(S))throw new Error(`Trùng lặp đường dẫn trong gói nén: "${S}"`);if(p.compressionMethod!==0&&p.compressionMethod!==8)throw new Error(`Phương thức nén không được hỗ trợ (${p.compressionMethod}) ở tệp "${S}"`);if(p.compressedSize>0&&p.uncompressedSize>1024*1024&&p.uncompressedSize/p.compressedSize>St)throw new Error(`Chặn ZIP bomb: tỷ lệ nén bất thường ở tệp "${S}"`);if(P+=p.uncompressedSize,P>qe)throw new Error("Chặn ZIP bomb: tổng dung lượng giải nén vượt quá 256 MB.");w.add(S),$.push({...p,name:S})}return{entries:$,totalUncompressedBytes:P}}async function Ae(s,t){const e=new Uint8Array(await s.slice(t.localHeaderOffset,t.localHeaderOffset+30).arrayBuffer()),n=new DataView(e.buffer);if(n.getUint32(0,!0)!==67324752)throw new Error(`Local file header không hợp lệ cho "${t.name}"`);const i=n.getUint16(26,!0),a=n.getUint16(28,!0),o=t.localHeaderOffset+30+i+a,r=s.slice(o,o+t.compressedSize);if(t.compressionMethod===0)return new Uint8Array(await r.arrayBuffer());if(typeof DecompressionStream>"u")throw new Error("Trình duyệt không hỗ trợ DecompressionStream để giải nén .flightgame.");const d=r.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),h=[];let u=0;for(;;){const{done:y,value:w}=await d.read();if(y)break;if(u+=w.byteLength,u>qe||t.uncompressedSize>0&&u>t.uncompressedSize+65536)throw await d.cancel(),new Error(`Chặn ZIP bomb khi giải nén tệp "${t.name}".`);h.push(w)}const c=new Uint8Array(u);let g=0;for(const y of h)c.set(y,g),g+=y.byteLength;return c}const me="flightos-games",Et=/^[a-z0-9][a-z0-9-]{1,47}$/,Tt=/^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$/,xt=new Set(["portrait","landscape","any"]);function $t(s,t){if(!s||typeof s!="object")throw new Error("game.json phải là đối tượng JSON hợp lệ.");const e=s;if(e.schemaVersion!==1)throw new Error(`schemaVersion không được hỗ trợ: ${String(e.schemaVersion)} (cần 1).`);if(typeof e.id!="string"||!Et.test(e.id))throw new Error(`Game id không hợp lệ: "${String(e.id)}".`);if(typeof e.name!="string"||!e.name.trim())throw new Error("Thiếu tên game (name) trong game.json.");if(typeof e.version!="string"||!Tt.test(e.version))throw new Error(`Phiên bản game không hợp lệ: "${String(e.version)}".`);if(typeof e.entry!="string"||!Ue(e.entry)||!t.has(e.entry))throw new Error(`Tệp khởi chạy entry "${String(e.entry)}" không tồn tại trong gói.`);if(typeof e.orientation!="string"||!xt.has(e.orientation))throw new Error(`orientation không hợp lệ: "${String(e.orientation)}".`);if(e.offline!==!0)throw new Error('game.json phải khai báo "offline": true.');if(e.sdkVersion!==1)throw new Error(`sdkVersion không được hỗ trợ: ${String(e.sdkVersion)}.`);if(typeof e.saveVersion!="number"||e.saveVersion<1)throw new Error("saveVersion phải là số nguyên >= 1.");return e}function Re(s){const t=s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");return(t.length>=2?t:`game-${Date.now().toString(36)}`).slice(0,48)}async function Bt(s,t,e,n){const r=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(me,{create:!0})).getDirectoryHandle(s,{create:!0})).getDirectoryHandle(t,{create:!0}),l=e.split("/");let d=r;for(let u=0;u<l.length-1;u++)d=await d.getDirectoryHandle(l[u],{create:!0});const h=await d.getFileHandle(l[l.length-1],{create:!0});if(typeof h.createWritable=="function"){const u=await h.createWritable();await u.write(n),await u.close();return}await new Promise((u,c)=>{const g=new Worker(new URL(""+new URL("game-opfs-worker-BJnKfehC.js",import.meta.url).href,import.meta.url),{type:"module"});g.onmessage=y=>{g.terminate(),y.data?.ok?u():c(new Error(y.data?.error||"Game OPFS worker write failed"))},g.onerror=y=>{g.terminate(),c(new Error(y.message||"Game OPFS worker crashed"))},g.postMessage({gameId:s,installDir:t,relPath:e,bytes:n},[n.buffer])})}function Ce(s,t){let e="";for(let n=0;n<s.length;n+=8192)e+=String.fromCharCode(...s.subarray(n,n+8192));return`data:${t};base64,${btoa(e)}`}function De(s){const t=s.toLowerCase();return t.endsWith(".webp")?"image/webp":t.endsWith(".jpg")||t.endsWith(".jpeg")?"image/jpeg":t.endsWith(".svg")?"image/svg+xml":"image/png"}async function Mt(s,t,e,n){const i=s.name.toLowerCase(),a=i.endsWith(".html")||i.endsWith(".htm"),o=i.endsWith(".flightgame")||i.endsWith(".zip");if(!a&&!o)throw new Error("Chỉ hỗ trợ cài đặt tệp .flightgame, .zip, hoặc .html.");t({phase:"validating",currentFile:s.name,extractedFiles:0,totalFiles:1,percent:5});let r,l=1,d=s.size,h=[];if(a){const w=s.name.replace(/\.(html|htm)$/i,"");r={schemaVersion:1,id:Re(w),name:w,version:"1.0.0",description:"Standalone HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30};const P=new TextEncoder().encode(JSON.stringify(r,null,2));h=[{name:"game.json",load:async()=>P},{name:"index.html",load:async()=>new Uint8Array(await s.arrayBuffer())}],l=2}else{const w=await kt(s),P=new Set(w.entries.map(p=>p.name)),$=w.entries.find(p=>p.name==="game.json");if($){const p=await Ae(s,$),S=JSON.parse(new TextDecoder("utf-8").decode(p));r=$t(S,P)}else if(P.has("index.html")){const p=s.name.replace(/\.(flightgame|zip)$/i,"");r={schemaVersion:1,id:Re(p),name:p,version:"1.0.0",description:"Offline HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30}}else throw new Error("Gói game thiếu game.json và không có index.html ở thư mục gốc.");l=w.entries.length,d=w.totalUncompressedBytes,h=w.entries.map(p=>({name:p.name,load:()=>Ae(s,p)}))}const u=await tt(r.id);if(u&&!await e(u,r))throw new DOMException("User cancelled update","AbortError");const c=`v_${Date.now().toString(36)}`;let g=u?.iconDataUrl,y=u?.coverDataUrl;try{for(let p=0;p<h.length;p++){if(n?.aborted)throw new DOMException("Install cancelled","AbortError");const S=h[p];t({phase:"extracting",currentFile:S.name,extractedFiles:p,totalFiles:l,percent:Math.round((p+1)/l*90)});const z=await S.load();r.icon&&S.name===r.icon&&z.byteLength<512*1024&&(g=Ce(z,De(S.name))),r.cover&&S.name===r.cover&&z.byteLength<1024*1024&&(y=Ce(z,De(S.name))),await Bt(r.id,c,S.name,z)}if(t({phase:"verifying",currentFile:r.entry,extractedFiles:l,totalFiles:l,percent:95}),!await Ve(r.id,c,r.entry))throw new Error(`Xác minh thất bại: không thể đọc tệp ${r.entry} sau khi giải nén.`);const P=Date.now(),$={id:r.id,manifest:r,installDir:c,installState:"Ready",totalBytes:d,fileCount:l,iconDataUrl:g,coverDataUrl:y,installedAt:u?.installedAt??P,updatedAt:P,lastPlayedAt:u?.lastPlayedAt??null,playtimeSec:u?.playtimeSec??0,favorite:u?.favorite??!1,achievements:u?.achievements??[],runtimeVerifiedAt:null};return await ee($),u&&u.installDir!==c&&await Fe(r.id,u.installDir).catch(()=>{}),t({phase:"verifying",currentFile:r.entry,extractedFiles:l,totalFiles:l,percent:100}),$}catch(w){throw await Fe(r.id,c).catch(()=>{}),w}}async function Ve(s,t,e){try{let o=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(me,{create:!1})).getDirectoryHandle(s,{create:!1})).getDirectoryHandle(t,{create:!1});const r=e.split("/");for(let h=0;h<r.length-1;h++)o=await o.getDirectoryHandle(r[h],{create:!1});return(await(await o.getFileHandle(r[r.length-1],{create:!1})).getFile()).size>=0}catch{return!1}}async function Fe(s,t){await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(me,{create:!1})).getDirectoryHandle(s,{create:!1})).removeEntry(t,{recursive:!0})}async function Pt(s,t){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(me,{create:!1})).removeEntry(s,{recursive:!0})}catch{}await it(s),t||await at(s)}async function J(){const s=await Z();let t=0,e=0,n=0,i=0;for(const a of s){if(a.installState!=="Ready"){n++;continue}i+=a.totalBytes||0,await Ve(a.id,a.installDir,a.manifest.entry)&&t++,a.runtimeVerifiedAt&&e++}return{total:s.length,verifiedFiles:t,runtimeVerified:e,incomplete:n,totalBytes:i}}const ke="flightos-sdk-v1",Lt=2*1024*1024;function It(s,t){if(!s||typeof s!="object")return null;const e=s;if(e.protocol!==ke||typeof e.token!="string"||e.token!==t||typeof e.requestId!="string"||!e.requestId||typeof e.action!="string"||!e.action)return null;const n=e.payload&&typeof e.payload=="object"?e.payload:{};return{requestId:e.requestId,action:e.action,payload:n}}class At{root;callbacks;activeGame=null;iframe=null;sessionToken="";paused=!1;startedWallMs=0;onMessageBound;onVisibilityBound;onResizeBound;constructor(t,e){this.root=t,this.callbacks=e,this.onMessageBound=n=>void this.handleMessage(n),this.onVisibilityBound=()=>{document.hidden&&this.activeGame&&!this.paused&&this.setPaused(!0)},this.onResizeBound=()=>this.updateOrientationBanner()}isRunning(){return this.activeGame!==null}launch(t){if(this.activeGame&&this.exit(),!navigator.serviceWorker?.controller){alert("Service Worker chưa sẵn sàng điều khiển trang. Hãy tải lại ứng dụng một lần (khi có mạng hoặc từ Màn hình chính) rồi mở lại game.");return}this.activeGame={...t,lastPlayedAt:Date.now()},this.paused=!1,this.startedWallMs=Date.now(),this.sessionToken=`${Date.now().toString(36)}_${Math.random().toString(36).slice(2,12)}`;const e=`./__flightos_game__/${encodeURIComponent(t.id)}/${encodeURIComponent(t.installDir)}/${t.manifest.entry}#flightos_token=${this.sessionToken}`;this.root.innerHTML=`
      <div class="gr-overlay" role="dialog" aria-label="Đang chạy game">
        <iframe
          class="gr-iframe"
          sandbox="allow-scripts allow-pointer-lock"
          allow="autoplay"
          referrerpolicy="no-referrer"
          src="${e}"
          title="${t.manifest.name.replace(/"/g,"")}"
        ></iframe>

        <div class="gr-rotate-banner hidden" id="gr-rotate-banner">
          <div style="font-size:16px;font-weight:800;color:var(--games);">Xoay ngang điện thoại</div>
          <div class="muted">Game này được thiết kế cho màn hình ngang (Landscape).</div>
        </div>

        <div class="gr-hud-pill">
          <button type="button" class="gr-hud-btn" id="gr-btn-pause">Tạm dừng</button>
          <button type="button" class="gr-hud-btn" id="gr-btn-restart">Chơi lại</button>
          <button type="button" class="gr-hud-btn gr-hud-exit" id="gr-btn-exit">Thoát</button>
        </div>
      </div>
    `,this.iframe=this.root.querySelector(".gr-iframe"),document.body.classList.add("player-expanded-lock"),window.addEventListener("message",this.onMessageBound),document.addEventListener("visibilitychange",this.onVisibilityBound),window.addEventListener("resize",this.onResizeBound),this.root.querySelector("#gr-btn-pause")?.addEventListener("click",()=>{this.setPaused(!this.paused)}),this.root.querySelector("#gr-btn-restart")?.addEventListener("click",()=>{if(this.iframe){this.iframe.src=e,this.paused=!1;const n=this.root.querySelector("#gr-btn-pause");n&&(n.textContent="Tạm dừng")}}),this.root.querySelector("#gr-btn-exit")?.addEventListener("click",()=>{this.exit()}),this.updateOrientationBanner()}setPaused(t){this.paused=t;const e=this.root.querySelector("#gr-btn-pause");e&&(e.textContent=t?"Tiếp tục":"Tạm dừng"),this.postEvent(t?"pause":"resume")}async exit(){if(!this.activeGame)return;this.postEvent("pause"),await new Promise(n=>setTimeout(n,120));const t=Math.max(0,Math.round((Date.now()-this.startedWallMs)/1e3)),e={...this.activeGame,playtimeSec:(this.activeGame.playtimeSec||0)+t,lastPlayedAt:Date.now()};window.removeEventListener("message",this.onMessageBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),window.removeEventListener("resize",this.onResizeBound),this.iframe&&(this.iframe.src="about:blank",this.iframe.remove(),this.iframe=null),this.root.innerHTML="",this.activeGame=null,this.sessionToken="",document.body.classList.remove("player-expanded-lock"),await ee(e),this.callbacks.onExit(e)}updateOrientationBanner(){const t=this.root.querySelector("#gr-rotate-banner");if(!t||!this.activeGame)return;const e=this.activeGame.manifest.orientation==="landscape",n=window.innerHeight>window.innerWidth;t.classList.toggle("hidden",!(e&&n))}postEvent(t){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:ke,token:this.sessionToken,type:"event",event:t},"*")}postResponse(t,e,n,i){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:ke,token:this.sessionToken,type:"response",requestId:t,ok:e,result:n,error:i},"*")}async handleMessage(t){if(!this.activeGame||!this.iframe||t.source!==this.iframe.contentWindow)return;const e=It(t.data,this.sessionToken);if(!e)return;const n=this.activeGame.id,i=this.activeGame.manifest.saveVersion||1;try{if(e.action==="ready"){this.activeGame.runtimeVerifiedAt=Date.now(),await ee(this.activeGame),this.postResponse(e.requestId,!0,{hosted:!0,sdkVersion:1,settings:{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1},capabilities:{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)}});return}if(e.action==="save"){const a=String(e.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=JSON.stringify(e.payload.data??null);if(o.length>Lt){this.postResponse(e.requestId,!1,void 0,"Save payload exceeds 2 MB limit.");return}const r=Date.now();await Oe({key:`${n}::${a}`,gameId:n,slot:a,saveVersion:i,savedAt:r,sizeBytes:o.length,data:e.payload.data??null}),this.postResponse(e.requestId,!0,{ok:!0,slot:a,savedAt:r});return}if(e.action==="load"){const a=String(e.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=await st(n,a);this.postResponse(e.requestId,!0,o?o.data:null);return}if(e.action==="listSaves"){const a=await Be(n);this.postResponse(e.requestId,!0,a.map(o=>({slot:o.slot,savedAt:o.savedAt,saveVersion:o.saveVersion,sizeBytes:o.sizeBytes})));return}if(e.action==="deleteSave"){const a=String(e.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto";await nt(n,a),this.postResponse(e.requestId,!0,{ok:!0});return}if(e.action==="getSettings"){this.postResponse(e.requestId,!0,{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1});return}if(e.action==="getCapabilities"){this.postResponse(e.requestId,!0,{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)});return}if(e.action==="reportAchievement"){const a=String(e.payload.id||"").slice(0,64);if(a){const o=new Set(this.activeGame.achievements||[]);o.add(a),this.activeGame.achievements=Array.from(o),await ee(this.activeGame)}this.postResponse(e.requestId,!0,{ok:!0,id:a});return}if(e.action==="exit"){this.postResponse(e.requestId,!0,{ok:!0}),this.exit();return}this.postResponse(e.requestId,!1,void 0,`Unknown SDK action: ${e.action}`)}catch(a){this.postResponse(e.requestId,!1,void 0,a instanceof Error?a.message:String(a))}}}class Rt{state="IDLE";activePointerId=null;downX=0;downY=0;downSide="center";movedTooFar=!1;holdTimer=null;singleTapTimer=null;seekBurstTimer=null;lastTapTime=0;lastTapSide=null;seekBurstSide=null;seekAccumulatedSec=0;savedPlaybackRate=1;seekStepSec;doubleTapWindowMs;seekBurstWindowMs;holdDelayMs;holdMoveTolerancePx;holdSpeedRate;callbacks;constructor(t,e={}){this.callbacks=t,this.seekStepSec=e.seekStepSec??10,this.doubleTapWindowMs=e.doubleTapWindowMs??250,this.seekBurstWindowMs=e.seekBurstWindowMs??750,this.holdDelayMs=e.holdDelayMs??260,this.holdMoveTolerancePx=e.holdMoveTolerancePx??16,this.holdSpeedRate=e.holdSpeedRate??2}getState(){return this.state}classifySide(t,e,n){if(n<=0)return"center";const i=(t-e)/n;return i<.36?"left":i>.64?"right":"center"}handlePointerDown(t,e,n,i,a,o=Date.now()){this.activePointerId!==null&&this.activePointerId!==t||(this.activePointerId=t,this.downX=e,this.downY=n,this.movedTooFar=!1,this.downSide=this.classifySide(e,i,a),!(this.state==="SEEK_BURST"&&this.downSide===this.seekBurstSide)&&(this.state="POINTER_DOWN",this.clearHoldTimer(),this.holdTimer=setTimeout(()=>{this.state==="POINTER_DOWN"&&!this.movedTooFar&&(this.clearSingleTapTimer(),this.clearSeekBurst(),this.savedPlaybackRate=this.callbacks.getCurrentPlaybackRate(),this.state="HOLD_2X",this.callbacks.onHoldSpeedStart(this.holdSpeedRate))},this.holdDelayMs)))}handlePointerMove(t,e,n){if(this.activePointerId!==t)return;Math.hypot(e-this.downX,n-this.downY)>this.holdMoveTolerancePx&&(this.movedTooFar=!0,this.state==="POINTER_DOWN"&&this.clearHoldTimer())}handlePointerUp(t,e=Date.now()){if(this.activePointerId!==t)return;if(this.activePointerId=null,this.clearHoldTimer(),this.state==="HOLD_2X"){this.endHoldSpeed();return}if(this.movedTooFar){this.state="IDLE";return}const n=this.downSide;if(this.state==="SEEK_BURST"&&this.seekBurstSide&&n===this.seekBurstSide){const i=n==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec+=i,this.callbacks.onDoubleTapSeek(n,this.seekAccumulatedSec,i),this.armSeekBurstTimer(),this.lastTapTime=e,this.lastTapSide=n;return}if((n==="left"||n==="right")&&this.lastTapSide===n&&e-this.lastTapTime<=this.doubleTapWindowMs){this.clearSingleTapTimer(),this.state="SEEK_BURST",this.seekBurstSide=n;const i=n==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec=i,this.callbacks.onDoubleTapSeek(n,this.seekAccumulatedSec,i),this.armSeekBurstTimer(),this.lastTapTime=e,this.lastTapSide=n;return}this.lastTapTime=e,this.lastTapSide=n,this.state="IDLE",n==="center"?(this.clearSingleTapTimer(),this.callbacks.onSingleTap()):(this.clearSingleTapTimer(),this.singleTapTimer=setTimeout(()=>{this.singleTapTimer=null,this.state==="IDLE"&&this.callbacks.onSingleTap()},this.doubleTapWindowMs))}handleCancel(){this.activePointerId=null,this.clearHoldTimer(),this.clearSingleTapTimer(),this.state==="HOLD_2X"?this.endHoldSpeed():(this.clearSeekBurst(),this.state="IDLE")}dispose(){this.handleCancel()}endHoldSpeed(){const t=this.savedPlaybackRate;this.state="IDLE",this.lastTapTime=0,this.lastTapSide=null,this.callbacks.onHoldSpeedEnd(t)}armSeekBurstTimer(){this.seekBurstTimer!==null&&clearTimeout(this.seekBurstTimer),this.seekBurstTimer=setTimeout(()=>{this.clearSeekBurst(),this.state="IDLE"},this.seekBurstWindowMs)}clearSeekBurst(){this.seekBurstTimer!==null&&(clearTimeout(this.seekBurstTimer),this.seekBurstTimer=null),this.seekBurstSide!==null&&(this.seekBurstSide=null,this.seekAccumulatedSec=0,this.callbacks.onSeekBurstEnd?.())}clearHoldTimer(){this.holdTimer!==null&&(clearTimeout(this.holdTimer),this.holdTimer=null)}clearSingleTapTimer(){this.singleTapTimer!==null&&(clearTimeout(this.singleTapTimer),this.singleTapTimer=null)}}const f={gamepad:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',video:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',videoTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',importTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',importBig:'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',check:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',settings:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',home:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',gamepadTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',plane:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>',user:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',back:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',lock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',unlock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-1.9"/></svg>',play:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l13 7-13 7z"/></svg>',pause:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg>',star:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',starFilled:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#FFB347" stroke="#FFB347" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',search:'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',warn:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18.2A2 2 0 003.5 21h17a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'};function Ct(s){const t=s.replace(/^\uFEFF/,"").replace(/\r\n/g,`
`);return t.trimStart().startsWith("WEBVTT")?t:`WEBVTT

${t.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2").trimStart()}`}const Dt=[.25,.5,.75,1,1.25,1.5,1.75,2,2.5,3],Ft=[{label:"Tắt",minutes:0},{label:"15 phút",minutes:15},{label:"30 phút",minutes:30},{label:"45 phút",minutes:45},{label:"60 phút",minutes:60},{label:"Hết video này",minutes:-1}];class Nt{root;callbacks;settings;overlayRoot;videoEl;gestureLayer;controlsOverlay;seekInput;timeCurrentEl;timeRemSpeedEl;playBtn;seekBackBtn;seekFwdBtn;speedBtn;subBtn;fitBtn;sleepBtn;lockBtn;titleEl;holdPill;seekPillLeft;seekPillRight;errorBanner;quickMenu;subFileInput;gestures;currentRecord=null;currentObjectUrl=null;currentSubUrl=null;controlsVisible=!0;controlsLocked=!1;isFillMode=!1;isScrubbing=!1;hideControlsTimer=null;sleepTimer=null;sleepModeMinutes=0;lastSavedTime=-1;lastSaveWallMs=0;loadStartMs=0;firstFrameRecorded=!1;pendingResumeSec=0;constructor(t,e,n){this.root=t,this.settings=e,this.callbacks=n,this.root.innerHTML=`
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
              <button type="button" class="vp-circle-btn" data-role="back" aria-label="Quay lại">${f.back}</button>
              <div class="vp-title">Chưa chọn video</div>
              <button type="button" class="vp-circle-btn" data-role="more" title="Tùy chọn nâng cao" aria-label="Tùy chọn">⋯</button>
              <button type="button" class="vp-circle-btn" data-role="lock" aria-label="Khóa điều khiển">${f.unlock}</button>
            </div>

            <div class="vp-center">
              <button type="button" class="vp-seek-circle" data-role="seek-back" aria-label="Lùi">−${e.seekStepSec}</button>
              <button type="button" class="vp-play-circle" data-role="play" aria-label="Phát hoặc tạm dừng">${f.play}</button>
              <button type="button" class="vp-seek-circle" data-role="seek-fwd" aria-label="Tới">+${e.seekStepSec}</button>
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
    `,this.overlayRoot=this.root.querySelector(".vp-overlay"),this.videoEl=this.root.querySelector(".vp-video"),this.gestureLayer=this.root.querySelector(".vp-gesture-layer"),this.controlsOverlay=this.root.querySelector(".vp-controls"),this.seekInput=this.root.querySelector('[data-role="seek"]'),this.timeCurrentEl=this.root.querySelector('[data-role="time-current"]'),this.timeRemSpeedEl=this.root.querySelector('[data-role="time-rem-speed"]'),this.playBtn=this.root.querySelector('[data-role="play"]'),this.seekBackBtn=this.root.querySelector('[data-role="seek-back"]'),this.seekFwdBtn=this.root.querySelector('[data-role="seek-fwd"]'),this.speedBtn=this.root.querySelector('[data-role="speed"]'),this.subBtn=this.root.querySelector('[data-role="sub"]'),this.fitBtn=this.root.querySelector('[data-role="fit"]'),this.sleepBtn=this.root.querySelector('[data-role="sleep"]'),this.lockBtn=this.root.querySelector('[data-role="lock"]'),this.titleEl=this.root.querySelector(".vp-title"),this.holdPill=this.root.querySelector(".vp-hold-pill"),this.seekPillLeft=this.root.querySelector(".vp-seek-left"),this.seekPillRight=this.root.querySelector(".vp-seek-right"),this.errorBanner=this.root.querySelector(".vp-error-banner"),this.quickMenu=this.root.querySelector('[data-role="quick-menu"]'),this.subFileInput=this.root.querySelector('[data-role="sub-file"]');const i=this.videoEl;"preservesPitch"in i&&(i.preservesPitch=!0),"webkitPreservesPitch"in i&&(i.webkitPreservesPitch=!0),this.initGestureController(),this.bindEvents()}updateSettings(t){this.settings=t,this.seekBackBtn.textContent=`−${t.seekStepSec}`,this.seekFwdBtn.textContent=`+${t.seekStepSec}`,this.holdPill.textContent=`${t.holdSpeedRate}x khi giữ tay`,this.gestures.dispose(),this.initGestureController()}isOpen(){return!this.overlayRoot.classList.contains("hidden")}loadFile(t,e){this.releaseCurrentMedia(),this.currentRecord=e,this.pendingResumeSec=e.currentTimeSec>1?e.currentTimeSec:0,this.lastSavedTime=e.currentTimeSec,this.firstFrameRecorded=!1,this.loadStartMs=performance.now(),this.errorBanner.classList.add("hidden"),this.errorBanner.textContent="",this.titleEl.textContent=e.title,this.overlayRoot.classList.remove("hidden"),document.body.classList.add("player-expanded-lock");const n=URL.createObjectURL(t);this.currentObjectUrl=n,this.videoEl.src=n;const i=this.settings.rememberPlaybackRate&&(e.playbackRate||this.settings.defaultPlaybackRate)||1;this.videoEl.playbackRate=i,this.speedBtn.textContent=`Tốc độ ${i}x`,e.subtitleVtt&&this.attachSubtitleTrack(e.subtitleVtt,e.subtitleLabel||"Phụ đề"),this.videoEl.load(),this.setControlsVisible(!0),this.callbacks.onMetricsUpdate({playbackError:null,timeToFirstFrameMs:null}),this.videoEl.play().catch(()=>{this.setControlsVisible(!0)})}close(){this.releaseCurrentMedia(),this.clearSleepTimer(),this.closeQuickMenu(),this.overlayRoot.classList.add("hidden"),document.body.classList.remove("player-expanded-lock"),this.callbacks.onClose?.()}releaseCurrentMedia(){this.flushProgress(!0),this.gestures.handleCancel(),this.videoEl.pause(),this.videoEl.removeAttribute("src"),this.clearSubtitleTrack(),this.videoEl.load(),this.currentObjectUrl&&(URL.revokeObjectURL(this.currentObjectUrl),this.currentObjectUrl=null),this.currentRecord=null}async runSeekTest(){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration)||this.videoEl.duration<2)return{ok:!1,detail:"Cần mở video dài >= 2 giây trước khi thử tua."};const t=this.videoEl.duration,e=Math.max(0,Math.min(t-1.5,t*.85)),n=this.videoEl.currentTime,i=a=>new Promise((o,r)=>{const l=performance.now(),d=window.setTimeout(()=>{c(),r(new Error(`Tua tới ${H(a)} quá thời gian (>8s)`))},8e3),h=()=>{c(),o(Math.round(performance.now()-l))},u=()=>{c(),r(new Error("Lỗi video khi thử tua"))},c=()=>{window.clearTimeout(d),this.videoEl.removeEventListener("seeked",h),this.videoEl.removeEventListener("error",u)};this.videoEl.addEventListener("seeked",h,{once:!0}),this.videoEl.addEventListener("error",u,{once:!0}),this.videoEl.currentTime=a});try{const a=await i(e),o=await i(n),r=`Tua 85%: ${a} ms | Quay lại: ${o} ms`;return this.callbacks.onMetricsUpdate({seekTestResult:r,seekTestStatus:"PASS"}),{ok:!0,detail:r}}catch(a){const o=a instanceof Error?a.message:String(a);return this.callbacks.onMetricsUpdate({seekTestResult:o,seekTestStatus:"FAIL"}),{ok:!1,detail:o}}}initGestureController(){this.gestures=new Rt({onSingleTap:()=>{if(!this.quickMenu.classList.contains("hidden")){this.closeQuickMenu();return}if(this.controlsLocked){this.setControlsVisible(!0),this.scheduleControlsHide();return}this.setControlsVisible(!this.controlsVisible)},onDoubleTapSeek:(t,e,n)=>{this.controlsLocked||(this.seekBy(n),this.showSeekFeedback(t,e))},onSeekBurstEnd:()=>{this.seekPillLeft.classList.add("hidden"),this.seekPillRight.classList.add("hidden")},onHoldSpeedStart:t=>{this.controlsLocked||!this.videoEl.src||(this.videoEl.playbackRate=t,this.holdPill.textContent=`${t}x khi giữ tay`,this.holdPill.classList.remove("hidden"))},onHoldSpeedEnd:t=>{this.videoEl.playbackRate=t,this.speedBtn.textContent=`Tốc độ ${t}x`,this.holdPill.classList.add("hidden"),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)},getCurrentPlaybackRate:()=>this.videoEl.playbackRate||1},{seekStepSec:this.settings.seekStepSec,holdSpeedRate:this.settings.holdSpeedRate})}bindEvents(){this.gestureLayer.addEventListener("contextmenu",e=>e.preventDefault()),this.gestureLayer.addEventListener("pointerdown",e=>{if(e.button!==0&&e.pointerType==="mouse")return;const n=this.gestureLayer.getBoundingClientRect();this.gestures.handlePointerDown(e.pointerId,e.clientX,e.clientY,n.left,n.width)}),this.gestureLayer.addEventListener("pointermove",e=>{this.gestures.handlePointerMove(e.pointerId,e.clientX,e.clientY)}),this.gestureLayer.addEventListener("pointerup",e=>{this.gestures.handlePointerUp(e.pointerId)}),this.gestureLayer.addEventListener("pointercancel",()=>this.gestures.handleCancel()),this.gestureLayer.addEventListener("touchcancel",()=>this.gestures.handleCancel()),window.addEventListener("blur",()=>this.gestures.handleCancel()),document.addEventListener("visibilitychange",()=>{document.hidden&&(this.gestures.handleCancel(),this.flushProgress(!0))}),window.addEventListener("pagehide",()=>{this.gestures.handleCancel(),this.flushProgress(!0)}),this.root.querySelector('[data-role="back"]')?.addEventListener("click",e=>{e.stopPropagation(),this.close()}),this.playBtn.addEventListener("click",e=>{e.stopPropagation(),!(this.controlsLocked||!this.videoEl.src)&&(this.videoEl.paused?this.videoEl.play().catch(()=>{}):this.videoEl.pause())}),this.seekBackBtn.addEventListener("click",e=>{e.stopPropagation(),this.controlsLocked||this.seekBy(-this.settings.seekStepSec)}),this.seekFwdBtn.addEventListener("click",e=>{e.stopPropagation(),this.controlsLocked||this.seekBy(this.settings.seekStepSec)}),this.lockBtn.addEventListener("click",e=>{e.stopPropagation(),this.controlsLocked=!this.controlsLocked,this.lockBtn.innerHTML=this.controlsLocked?f.lock:f.unlock,this.controlsOverlay.classList.toggle("vp-locked",this.controlsLocked),this.closeQuickMenu()}),this.fitBtn.addEventListener("click",e=>{e.stopPropagation(),this.isFillMode=!this.isFillMode,this.videoEl.style.objectFit=this.isFillMode?"cover":"contain",this.fitBtn.textContent=this.isFillMode?"Lấp đầy":"Vừa khung"}),this.speedBtn.addEventListener("click",e=>{e.stopPropagation(),this.openSpeedMenu()}),this.sleepBtn.addEventListener("click",e=>{e.stopPropagation(),this.openSleepMenu()}),this.subBtn.addEventListener("click",e=>{e.stopPropagation(),this.openSubtitleMenu()}),this.root.querySelector('[data-role="more"]')?.addEventListener("click",e=>{e.stopPropagation(),this.openMoreMenu()}),this.subFileInput.addEventListener("change",async()=>{const e=this.subFileInput.files?.[0];if(!e)return;const n=await e.text(),i=Ct(n);this.attachSubtitleTrack(i,e.name),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{subtitleVtt:i,subtitleLabel:e.name}),this.closeQuickMenu()}),this.seekInput.addEventListener("input",()=>{this.isScrubbing=!0,this.updateTimeLabels(Number(this.seekInput.value),this.videoEl.duration||0)}),this.seekInput.addEventListener("change",()=>{const e=Number(this.seekInput.value);Number.isFinite(e)&&(this.videoEl.currentTime=e),this.isScrubbing=!1,this.flushProgress(!0)}),this.videoEl.addEventListener("loadedmetadata",()=>{const e=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:0;this.seekInput.max=String(e||100),this.pendingResumeSec>1&&e>0&&this.pendingResumeSec<e-2&&(this.videoEl.currentTime=this.pendingResumeSec),this.pendingResumeSec=0;const n=this.detectCodecInfo();this.callbacks.onMetricsUpdate({videoDurationSec:e,videoWidth:this.videoEl.videoWidth||null,videoHeight:this.videoEl.videoHeight||null,codecInfo:n}),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{durationSec:e,width:this.videoEl.videoWidth||null,height:this.videoEl.videoHeight||null,codecInfo:n,offlineVerifiedAt:Date.now()}),this.updateTimeLabels(this.videoEl.currentTime,e)});const t=()=>{if(this.firstFrameRecorded||this.loadStartMs<=0)return;this.firstFrameRecorded=!0;const e=Math.max(1,Math.round(performance.now()-this.loadStartMs));this.callbacks.onMetricsUpdate({timeToFirstFrameMs:e,lastSuccessfulPlaybackAt:Date.now()})};this.videoEl.addEventListener("loadeddata",t),this.videoEl.addEventListener("playing",()=>{t(),this.playBtn.innerHTML=f.pause,this.scheduleControlsHide()}),this.videoEl.addEventListener("pause",()=>{this.playBtn.innerHTML=f.play,this.flushProgress(!0),this.setControlsVisible(!0)}),this.videoEl.addEventListener("timeupdate",()=>{this.isScrubbing||(this.seekInput.value=String(this.videoEl.currentTime||0),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)),this.flushProgress(!1)}),this.videoEl.addEventListener("ended",()=>{this.playBtn.innerHTML=f.play;const e=this.currentRecord?.id;if(this.flushProgress(!0,!0),this.sleepModeMinutes===-1){this.clearSleepTimer(),this.setControlsVisible(!0);return}this.settings.autoplayNext&&e&&this.callbacks.onRequestNext?this.callbacks.onRequestNext(e):this.setControlsVisible(!0)}),this.videoEl.addEventListener("error",()=>{const e=this.videoEl.error,n=e?`MediaError mã ${e.code}${e.message?`: ${e.message}`:""}`:"Không thể giải mã hoặc phát video này.";this.errorBanner.textContent=`Lỗi phát video: ${n}`,this.errorBanner.classList.remove("hidden"),this.callbacks.onMetricsUpdate({playbackError:n})})}openSpeedMenu(){const t=this.videoEl.playbackRate||1;this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tốc độ phát</div>
      <div class="vp-menu-grid">
        ${Dt.map(e=>`<button type="button" class="vp-menu-chip ${e===t?"active":""}" data-rate="${e}">${e}x</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-rate]").forEach(e=>{e.addEventListener("click",n=>{n.stopPropagation();const i=Number(e.dataset.rate)||1;this.videoEl.playbackRate=i,this.speedBtn.textContent=`Tốc độ ${i}x`,this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0),this.flushProgress(!0),this.closeQuickMenu()})})}openSleepMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Hẹn giờ ngủ</div>
      <div class="vp-menu-list">
        ${Ft.map(t=>`<button type="button" class="vp-menu-item ${this.sleepModeMinutes===t.minutes?"active":""}" data-mins="${t.minutes}">${t.label}</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-mins]").forEach(t=>{t.addEventListener("click",e=>{e.stopPropagation();const n=Number(t.dataset.mins);this.setSleepTimer(n),this.closeQuickMenu()})})}openSubtitleMenu(){const t=Array.from(this.videoEl.textTracks),e=t.some(n=>n.mode==="showing");this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Phụ đề (.vtt / .srt)</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item ${e?"":"active"}" data-sub-act="off">Tắt phụ đề</button>
        ${t.map((n,i)=>`<button type="button" class="vp-menu-item ${n.mode==="showing"?"active":""}" data-sub-idx="${i}">${n.label||`Phụ đề #${i+1}`}</button>`).join("")}
        <button type="button" class="vp-menu-item" data-sub-act="load">+ Chọn tệp .vtt / .srt từ Tệp</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelector('[data-sub-act="off"]')?.addEventListener("click",n=>{n.stopPropagation();for(const i of Array.from(this.videoEl.textTracks))i.mode="disabled";this.subBtn.textContent="Phụ đề",this.closeQuickMenu()}),this.quickMenu.querySelector('[data-sub-act="load"]')?.addEventListener("click",n=>{n.stopPropagation(),this.subFileInput.value="",this.subFileInput.click()}),this.quickMenu.querySelectorAll("[data-sub-idx]").forEach(n=>{n.addEventListener("click",i=>{i.stopPropagation();const a=Number(n.dataset.subIdx);Array.from(this.videoEl.textTracks).forEach((o,r)=>{o.mode=r===a?"showing":"disabled"}),this.subBtn.textContent="Phụ đề: Bật",this.closeQuickMenu()})})}openMoreMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tùy chọn nâng cao</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item" data-more="prev">Video trước</button>
        <button type="button" class="vp-menu-item" data-more="next">Video tiếp theo</button>
        <button type="button" class="vp-menu-item" data-more="restart">Phát lại từ đầu</button>
        <button type="button" class="vp-menu-item" data-more="native-fs">Toàn màn hình gốc (iOS)</button>
        <button type="button" class="vp-menu-item" data-more="seek-test">Chạy kiểm tra tua 85% (Probe)</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-more]").forEach(t=>{t.addEventListener("click",async e=>{e.stopPropagation();const n=t.dataset.more;if(this.closeQuickMenu(),n==="prev"&&this.currentRecord)this.callbacks.onRequestPrev?.(this.currentRecord.id);else if(n==="next"&&this.currentRecord)this.callbacks.onRequestNext?.(this.currentRecord.id);else if(n==="restart")this.videoEl.currentTime=0,this.videoEl.play().catch(()=>{});else if(n==="native-fs"){const i=this.videoEl;typeof i.webkitEnterFullscreen=="function"?i.webkitEnterFullscreen():typeof this.videoEl.requestFullscreen=="function"&&this.videoEl.requestFullscreen().catch(()=>{})}else if(n==="seek-test"){const i=await this.runSeekTest();alert(i.ok?`Kiểm tra tua thành công:
${i.detail}`:`Kiểm tra tua lỗi:
${i.detail}`)}})})}closeQuickMenu(){this.quickMenu.classList.add("hidden")}setSleepTimer(t){if(this.clearSleepTimer(),this.sleepModeMinutes=t,t===0){this.sleepBtn.textContent="Hẹn giờ ngủ";return}if(t===-1){this.sleepBtn.textContent="Ngủ: Hết video";return}this.sleepBtn.textContent=`Ngủ: ${t}p`,this.sleepTimer=setTimeout(()=>{this.videoEl.pause(),this.clearSleepTimer()},t*6e4)}clearSleepTimer(){this.sleepTimer&&(clearTimeout(this.sleepTimer),this.sleepTimer=null),this.sleepModeMinutes=0,this.sleepBtn.textContent="Hẹn giờ ngủ"}attachSubtitleTrack(t,e){this.clearSubtitleTrack();const n=new Blob([t],{type:"text/vtt;charset=utf-8"});this.currentSubUrl=URL.createObjectURL(n);const i=document.createElement("track");i.kind="subtitles",i.label=e,i.srclang="vi",i.src=this.currentSubUrl,i.default=!0,this.videoEl.appendChild(i),i.track.mode="showing",this.subBtn.textContent="Phụ đề: Bật"}clearSubtitleTrack(){this.videoEl.querySelectorAll("track").forEach(t=>t.remove()),this.currentSubUrl&&(URL.revokeObjectURL(this.currentSubUrl),this.currentSubUrl=null),this.subBtn.textContent="Phụ đề"}detectCodecInfo(){const t=this.currentRecord?.mimeType||"video/mp4",e=this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),n=this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"'),i=this.videoEl.videoWidth&&this.videoEl.videoHeight?`${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`:"không rõ";return`${t} (${i}) | H.264:${e||"no"} HEVC:${n||"no"}`}seekBy(t){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration))return;const e=Math.max(0,Math.min(this.videoEl.duration,this.videoEl.currentTime+t));this.videoEl.currentTime=e,this.seekInput.value=String(e),this.updateTimeLabels(e,this.videoEl.duration),this.flushProgress(!0)}showSeekFeedback(t,e){const n=t==="left"?this.seekPillLeft:this.seekPillRight;(t==="left"?this.seekPillRight:this.seekPillLeft).classList.add("hidden"),n.textContent=`${e>0?"+":"−"}${Math.abs(e)}s`,n.classList.remove("hidden")}updateTimeLabels(t,e){this.timeCurrentEl.textContent=`${H(t)} / ${H(e)}`;const n=this.videoEl.playbackRate||1,i=Math.max(0,(Number.isFinite(e)?e:0)-t),a=i/n;this.timeRemSpeedEl.textContent=i>0?n!==1?`Còn ${H(a)} (${n}x)`:`Còn ${H(i)}`:""}setControlsVisible(t){this.controlsVisible=t,this.controlsOverlay.dataset.visible=String(t),t&&!this.videoEl.paused?this.scheduleControlsHide():this.hideControlsTimer&&(clearTimeout(this.hideControlsTimer),this.hideControlsTimer=null)}scheduleControlsHide(){this.hideControlsTimer&&clearTimeout(this.hideControlsTimer),this.hideControlsTimer=setTimeout(()=>{!this.videoEl.paused&&!this.isScrubbing&&this.quickMenu.classList.contains("hidden")&&(this.controlsVisible=!1,this.controlsOverlay.dataset.visible="false")},3200)}flushProgress(t,e=!1){if(!this.currentRecord||this.currentRecord.storageMode==="direct-files")return;const n=Date.now(),i=this.videoEl.currentTime||0;if(!t&&(n-this.lastSaveWallMs<3e3||Math.abs(i-this.lastSavedTime)<1))return;this.lastSaveWallMs=n,this.lastSavedTime=i;const a=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:this.currentRecord.durationSec??0,o=e||a>0&&i/a>=.92;this.callbacks.onProgressSave(this.currentRecord.id,{currentTimeSec:e?0:i,playbackRate:this.videoEl.playbackRate||1,watched:o,lastPlayedAt:n})}}const Ge={seekStepSec:10,holdSpeedRate:2,autoplayNext:!0,rememberPlaybackRate:!0,defaultPlaybackRate:1,pureBlackBg:!1,lockUpdatesDuringFlight:!0,airplaneModeConfirmedAt:null,physicalDeviceConfirmedAt:null};function Ot(){const s=new Date;s.setMinutes(0,0,0);const t=n=>String(n).padStart(2,"0");return{fromAirport:"SGN",toAirport:"JFK",departureIso:`${s.getFullYear()}-${t(s.getMonth()+1)}-${t(s.getDate())}T${t(s.getHours())}:${t(s.getMinutes())}`,durationMinutes:1320,destUtcOffsetHours:-5}}function We(s,t=Date.now()){const e=Date.parse(s.departureIso);if(!Number.isFinite(e)||s.durationMinutes<=0)return{configured:!1,status:"unconfigured",elapsedMinutes:0,remainingMinutes:0,progressPercent:0,estimatedArrivalLocal:"--:--",estimatedArrivalDest:"--:--"};const n=s.durationMinutes*6e4,i=e+n;let a,o=0,r=n;t<e?(a="not_started",o=0,r=n):t>=i?(a="arrived",o=n,r=0):(a="in_flight",o=t-e,r=i-t);const l=Math.max(0,Math.min(100,o/n*100)),d=new Date(i),h=w=>String(w).padStart(2,"0"),u=`${h(d.getHours())}:${h(d.getMinutes())}`,c=i+s.destUtcOffsetHours*36e5,g=new Date(c),y=`${h(g.getUTCHours())}:${h(g.getUTCMinutes())} (UTC${s.destUtcOffsetHours>=0?"+":""}${s.destUtcOffsetHours})`;return{configured:!0,status:a,elapsedMinutes:Math.floor(o/6e4),remainingMinutes:Math.ceil(r/6e4),progressPercent:l,estimatedArrivalLocal:u,estimatedArrivalDest:y}}function ie(s){const t=Math.max(0,Math.round(s)),e=Math.floor(t/60),n=t%60;return`${e}:${String(n).padStart(2,"0")}`}function G(s){const t=Math.max(0,Math.round(s)),e=Math.floor(t/3600),n=Math.floor(t%3600/60);return e>0?`${e} giờ ${n} phút`:n>0?`${n} phút`:`${t} giây`}const B={selectedVideoSizeBytes:null,importedVideoSizeBytes:null,importDurationMs:null,importThroughputMBps:null,videoDurationSec:null,videoWidth:null,videoHeight:null,codecInfo:null,timeToFirstFrameMs:null,playbackError:null,seekTestResult:null,seekTestStatus:"UNTESTED",lastSuccessfulPlaybackAt:null};let j="video",V="library",F="flight",Q="recent",W="date",Me="",_=!1;const A=new Set;let ce=!1,Ee=1,M={...Ge},I=Ot(),E=[],U=[],Te="",ue=!1,k={total:0,verifiedFiles:0,runtimeVerified:0,incomplete:0,totalBytes:0},K={active:!1,text:"",percent:0},le=null,T=null,he=0,de=null,je,b={active:!1,fileName:"",percent:0,writtenBytes:0,totalBytes:0,throughputMBps:0,warning:""},Y,Se=null;function zt(s){return s==="REQUIRES PHYSICAL DEVICE TEST"?"badge-PHYSICAL":`badge-${s}`}function _e(){document.documentElement.dataset.oled=String(M.pureBlackBg)}async function oe(s){M={...M,...s},_e(),Y?.updateSettings(M),await Ne("flightos_settings",M)}async function Ht(s){I={...I,...s},await Ne("flightos_flight_config",I)}function X(){return E.filter(s=>s.importState==="Ready")}function xe(){const s=X(),t=Me.trim().toLowerCase();return s.filter(n=>t&&!`${n.title} ${n.fileName} ${n.playlist||""} ${n.channel||""} ${n.category||""}`.toLowerCase().includes(t)?!1:Q==="unwatched"?!n.watched:Q==="favorites"?!!n.favorite:Q==="playlists"?!!n.playlist:Q==="channels"?!!n.channel:!0).sort((n,i)=>W==="title"?n.title.localeCompare(i.title,"vi"):W==="duration"?(i.durationSec??0)-(n.durationSec??0):W==="size"?(i.importedSizeBytes||i.sizeBytes)-(n.importedSizeBytes||n.sizeBytes):i.addedAt-n.addedAt)}function ve(){const s=X();let t=0,e=0,n=0;for(const i of s){const a=i.durationSec??0;t+=a,i.watched||(e+=Math.max(0,a-(i.currentTimeSec||0))),n+=i.importedSizeBytes||i.sizeBytes||0}return{count:s.length,totalDur:t,unwatchedDur:e,totalBytes:n}}async function se(){const s=X();let t=0;for(const e of s){if(!e.opfsPath)continue;const n=await pe(e.opfsPath);n&&n.size===(e.importedSizeBytes||e.sizeBytes)&&t++}return he=t,t}async function $e(s){if(!s.opfsPath)return;const t=await pe(s.opfsPath);if(!t){alert("Không thể đọc tệp video từ OPFS. Hệ điều hành có thể đã dọn bộ nhớ tạm.");return}B.selectedVideoSizeBytes=s.sizeBytes,B.importedVideoSizeBytes=t.size,B.importDurationMs=s.importDurationMs,B.importThroughputMBps=s.importThroughputMbps,Y.loadFile(t,s)}async function qt(s){return new Promise(t=>{const e=URL.createObjectURL(s),n=document.createElement("video");n.muted=!0,n.playsInline=!0,n.preload="metadata";const i=o=>{URL.revokeObjectURL(e),n.removeAttribute("src"),n.load(),t(o)},a=window.setTimeout(()=>i(void 0),3500);n.onloadeddata=()=>{try{n.currentTime=Math.min(2,(n.duration||0)*.1)}catch{clearTimeout(a),i(void 0)}},n.onseeked=()=>{clearTimeout(a);try{const r=Math.round(n.videoHeight/Math.max(1,n.videoWidth)*320)||180,l=document.createElement("canvas");l.width=320,l.height=r;const d=l.getContext("2d");if(!d)return i(void 0);d.drawImage(n,0,0,320,r),i(l.toDataURL("image/jpeg",.65))}catch{i(void 0)}},n.onerror=()=>{clearTimeout(a),i(void 0)},n.src=e})}async function Ut(s){if(B.selectedVideoSizeBytes=s.size,T||(T=await q(B)),!T.opfs.available||!T.opfs.preferredMode){b.warning='Trình duyệt hiện tại không hỗ trợ OPFS. Hãy dùng "Phát trực tiếp từ Tệp (không sao chép)".',m();return}await He();const t=await ze(),e=256*1024*1024;t.remainingBytes!==null&&s.size+e>t.remainingBytes?b.warning=`Cảnh báo: Video (${x(s.size)}) gần vượt dung lượng trống ước tính (${x(t.remainingBytes)}). Đang thử nhập an toàn...`:b.warning="Lưu ý: Tệp gốc trong ứng dụng Tệp của bạn không bao giờ bị tự động xóa.";const n=`vid_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,i={id:n,title:s.name.replace(/\.[^.]+$/,""),fileName:s.name,mimeType:s.type||"video/mp4",sizeBytes:s.size,importedSizeBytes:0,storageMode:T.opfs.preferredMode,opfsPath:null,importState:"Importing",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:M.defaultPlaybackRate||1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};await ye(i),E=await C(),de=new AbortController,b.active=!0,b.fileName=s.name,b.percent=0,b.writtenBytes=0,b.totalBytes=s.size,b.throughputMBps=0,m();try{const a=await pt(s,n,T.opfs.preferredMode,l=>{b.percent=l.percent,b.writtenBytes=l.writtenBytes,b.totalBytes=l.totalBytes,b.throughputMBps=l.throughputMBps;const d=document.getElementById("live-import-bar"),h=document.getElementById("live-import-pct"),u=document.getElementById("live-import-meta");d&&(d.style.width=`${l.percent.toFixed(1)}%`),h&&(h.textContent=`${l.percent.toFixed(0)}%`),u&&(u.textContent=`${x(l.writtenBytes)} / ${x(l.totalBytes)} · ${l.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong`)},de.signal),o=await pe(a.opfsPath),r=o?await qt(o):void 0;i.importState="Ready",i.opfsPath=a.opfsPath,i.importedSizeBytes=a.sizeBytes,i.importDurationMs=a.durationMs,i.importThroughputMbps=a.throughputMBps,i.thumbnailDataUrl=r,i.offlineVerifiedAt=Date.now(),await ye(i),B.importedVideoSizeBytes=a.sizeBytes,B.importDurationMs=a.durationMs,B.importThroughputMBps=a.throughputMBps,b.active=!1,E=await C(),await se(),T=await q(B),V="library",m(),o&&Y.loadFile(o,i)}catch(a){const o=a instanceof DOMException&&a.name==="AbortError";i.importState=o?"Cancelled":"Failed",await ye(i),b.active=!1,b.warning=o?"Đã hủy nhập video. Dữ liệu tạm chưa hoàn tất đã được dọn sạch.":`Nhập thất bại: ${a instanceof Error?a.message:String(a)}`,E=await C(),T=await q(B),m()}finally{de=null}}function Vt(s){B.selectedVideoSizeBytes=s.size;const t={id:`direct_${Date.now()}`,title:`${s.name} (Phát trực tiếp)`,fileName:s.name,mimeType:s.type||"video/mp4",sizeBytes:s.size,importedSizeBytes:0,storageMode:"direct-files",opfsPath:null,importState:"Ready",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};Y.loadFile(s,t)}function ge(){return`
    <div class="mode-switch" role="tablist" aria-label="Chế độ FlightOS">
      <button type="button" class="mode-btn ${j==="games"?"active-games":""}" data-mode="games">
        ${f.gamepad} Games
      </button>
      <button type="button" class="mode-btn ${j==="video"?"active-video":""}" data-mode="video">
        ${f.video} Video
      </button>
    </div>
  `}function Gt(){const s=X(),t=ve(),e=[...s].filter(r=>!r.watched&&r.currentTimeSec>2).sort((r,l)=>(l.lastPlayedAt??0)-(r.lastPlayedAt??0))[0],n=xe(),i=T?.storage.supported?x(T.storage.remainingBytes):"Chưa rõ",a=e?(()=>{const r=e.durationSec||0,l=r>0?Math.min(100,e.currentTimeSec/r*100):0,d=Math.max(0,r-e.currentTimeSec);return`
          <div class="eyebrow-muted">XEM TIẾP</div>
          <div class="hero-card" data-play-id="${v(e.id)}">
            <div class="hero-thumb">
              ${e.thumbnailDataUrl?`<img src="${e.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${f.videoTab}<span class="muted">${v(e.fileName)}</span></div>`}
              <span class="thumb-badge">${H(e.currentTimeSec)} / ${H(r)}</span>
            </div>
            <div class="progress-track"><div class="progress-fill-video" style="width:${l.toFixed(1)}%"></div></div>
            <div style="font-size:16px;font-weight:700;">${v(e.title)}</div>
            <div class="muted">
              Còn ${G(d)}
              ${e.height?` · ${e.height}p`:""}
              · ${x(e.importedSizeBytes||e.sizeBytes)}
            </div>
          </div>
        `})():"",o=n.length===0?`<div class="card" style="text-align:center;padding:24px 16px;">
           <div style="font-weight:700;font-size:15px;">${s.length===0?"Chưa có video nào trong máy":"Không tìm thấy video phù hợp"}</div>
           <div class="muted">${s.length===0?"Chuyển sang tab Nhập để thêm video MP4 từ Tệp vào bộ nhớ offline.":"Thử đổi bộ lọc hoặc từ khóa tìm kiếm."}</div>
           ${s.length===0?'<button type="button" class="btn btn-video" id="btn-go-import">Nhập video ngay</button>':""}
         </div>`:n.map(r=>{const l=r.durationSec||0,d=l>0?Math.min(100,r.currentTimeSec/l*100):0,h=A.has(r.id);return`
              <div class="video-row">
                ${_?`<input type="checkbox" class="multi-chk" data-id="${v(r.id)}" ${h?"checked":""} style="width:20px;height:20px;accent-color:var(--video);" />`:""}
                <div class="video-thumb" data-play-id="${v(r.id)}">
                  ${r.thumbnailDataUrl?`<img src="${r.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${f.video}</div>`}
                  ${l>0?`<span class="thumb-badge">${H(l)}</span>`:""}
                </div>
                <div class="video-info" data-play-id="${v(r.id)}">
                  <div class="video-title">${v(r.title)}</div>
                  <div class="muted">
                    ${r.height?`${r.height}p · `:""}${x(r.importedSizeBytes||r.sizeBytes)}
                    ${r.watched?" · Đã xem":""}
                    ${r.playlist?` · ${v(r.playlist)}`:""}
                    ${r.channel?` · ${v(r.channel)}`:""}
                  </div>
                  ${d>1&&!r.watched?`<div class="progress-track"><div class="progress-fill-video" style="width:${d.toFixed(1)}%"></div></div>`:""}
                </div>
                <div class="video-actions">
                  <button type="button" class="icon-ghost" data-fav-id="${v(r.id)}" aria-label="Yêu thích">
                    ${r.favorite?f.starFilled:f.star}
                  </button>
                  <button type="button" class="icon-ghost" data-edit-id="${v(r.id)}" aria-label="Sửa thông tin" style="font-size:12px;">⋯</button>
                </div>
              </div>
            `}).join("");return`
    ${ge()}
    <div class="row">
      <div>
        <div class="eyebrow">LƯU TRÊN MÁY</div>
        <h1 class="page-title">Video của bạn</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-toggle-multi">${_?"Xong":"Chọn nhiều"}</button>
    </div>

    <div class="card" style="padding:12px 14px;gap:6px;">
      <div class="row">
        <span class="muted">Tổng offline: <strong style="color:var(--text)">${t.count} video</strong> (${G(t.totalDur)})</span>
        <span class="mono muted">${x(t.totalBytes)}</span>
      </div>
      <div class="row">
        <span class="muted">Chưa xem: <strong style="color:var(--video)">${G(t.unwatchedDur)}</strong></span>
        <span class="muted">Trống ước tính: ${i}</span>
      </div>
    </div>

    ${a}

    <div class="search-bar">
      <div class="search-wrap">
        ${f.search}
        <input type="search" id="lib-search" class="input-box" placeholder="Tìm video, danh sách, kênh..." value="${v(Me)}" />
      </div>
      <select id="lib-sort" class="select-box" style="width:auto;min-width:118px;" aria-label="Sắp xếp">
        <option value="date" ${W==="date"?"selected":""}>Mới thêm</option>
        <option value="title" ${W==="title"?"selected":""}>Tên A–Z</option>
        <option value="duration" ${W==="duration"?"selected":""}>Thời lượng</option>
        <option value="size" ${W==="size"?"selected":""}>Dung lượng</option>
      </select>
    </div>

    <div class="chips-row">
      ${[["recent","Mới thêm"],["unwatched","Chưa xem"],["favorites","Yêu thích"],["playlists","Danh sách"],["channels","Kênh / Nguồn"]].map(([r,l])=>`<button type="button" class="chip ${Q===r?"active-video":""}" data-filter="${r}">${l}</button>`).join("")}
    </div>

    ${_?`<div class="row card" style="padding:10px 12px;">
             <span class="muted">Đã chọn ${A.size} video</span>
             <div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-sm" id="btn-bulk-playlist">Gán danh sách</button>
               <button type="button" class="btn btn-sm btn-danger" id="btn-bulk-delete">Xóa đã chọn</button>
             </div>
           </div>`:""}

    <div style="display:flex;flex-direction:column;gap:4px;">${o}</div>
  `}function Wt(){const s=E.filter(t=>t.importState!=="Ready");return`
    <div>
      <div class="eyebrow">THÊM VÀO MÁY</div>
      <h1 class="page-title">Nhập video</h1>
    </div>

    <div class="card card-dashed">
      <div style="color:var(--video)">${f.importBig}</div>
      <div style="font-size:16px;font-weight:700;">Chọn video trong Tệp</div>
      <div class="muted">MP4 H.264 + AAC chạy mượt nhất · Sao chép từng phần 4 MB vào OPFS</div>
      <button type="button" class="btn btn-video btn-full" id="btn-import-opfs">Chọn tệp để lưu offline</button>
      <button type="button" class="btn btn-full" id="btn-play-direct">Phát trực tiếp từ Tệp (không sao chép)</button>
    </div>

    ${b.active?`
          <div class="eyebrow-muted">ĐANG NHẬP</div>
          <div class="card">
            <div class="row">
              <div style="font-weight:700;font-size:14px;flex:1;word-break:break-word;">${v(b.fileName)}</div>
              <div class="mono" id="live-import-pct" style="color:var(--video);font-weight:700;">${b.percent.toFixed(0)}%</div>
            </div>
            <div class="progress-track"><div class="progress-fill-video" id="live-import-bar" style="width:${b.percent.toFixed(1)}%"></div></div>
            <div class="row">
              <div class="muted" id="live-import-meta">${x(b.writtenBytes)} / ${x(b.totalBytes)} · ${b.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong</div>
              <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-import">Hủy</button>
            </div>
          </div>
        `:""}

    ${b.warning?`<div class="card" style="border-color:rgba(255,179,71,0.45);color:var(--games);font-size:13px;">${v(b.warning)}</div>`:""}

    ${s.length>0?`<div class="card">
             <div class="eyebrow-muted">LẦN NHẬP CHƯA HOÀN TẤT (${s.length})</div>
             ${s.map(t=>`<div class="row"><span class="muted">${v(t.title)} (${t.importState})</span><button type="button" class="btn btn-sm btn-danger" data-del-rec="${v(t.id)}">Dọn</button></div>`).join("")}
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
  `}function jt(){const s=X(),t=E.filter($=>$.importState!=="Ready").length,e=ve(),n=T,i=!!n?.isStandalone,a=!!(n?.sw.cacheReady&&n?.sw.controlled),o=!!(n?.opfs.available&&n?.idb.ok),r=s.length>0&&he===s.length,l=!!M.airplaneModeConfirmedAt,d=i&&a&&o&&r&&t===0;let h="CHƯA SẴN SÀNG",u="var(--fail)",c="Hoàn tất các mục kiểm tra tự động bên dưới trước khi bay.";d&&l?(h="SẴN SÀNG BAY",u="var(--ok)",c="Đã kiểm tra tự động và xác nhận chế độ máy bay trên thiết bị."):d?(h="CÒN 1 BƯỚC",u="var(--games)",c="Hãy bật Chế độ máy bay, đóng app rồi mở lại để xác nhận thực tế."):a&&o&&(h="ĐANG CHUẨN BỊ",u="var(--games)",c=i?s.length===0?"Hãy nhập ít nhất 1 video và kiểm tra phát thử.":"Một số video chưa xác minh đọc được từ OPFS.":"Thêm FlightOS vào Màn hình chính trong Safari rồi mở từ biểu tượng.");const g=n?.storage.quotaBytes??0,y=n?.storage.usageBytes??e.totalBytes,w=g>0?Math.min(100,y/g*100):0,P=($,p,S,z)=>`
    <div class="list-row">
      <div style="color:${$?"var(--ok)":p?"var(--games)":"var(--fail)"}">
        ${$?f.check:f.warn}
      </div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:600;">${S}</div>
        <div class="muted">${z}</div>
      </div>
    </div>
  `;return`
    <div>
      <div class="eyebrow">KIỂM TRA TRƯỚC KHI BAY</div>
      <h1 class="page-title">Sẵn sàng offline</h1>
    </div>

    <div class="card" style="align-items:center;text-align:center;padding:20px;">
      <div class="eyebrow-muted">TRẠNG THÁI</div>
      <div class="mono" style="font-size:28px;font-weight:800;color:${u};">${h}</div>
      <div class="muted">${c}</div>
    </div>

    <div class="card" style="gap:0;padding:4px 16px;">
      ${P(i,!i,i?"Đã thêm vào Màn hình chính":"Chưa mở từ Màn hình chính","Tự động kiểm tra (Standalone PWA)")}
      ${P(a,!!n?.sw.registered,a?`App đã lưu trong máy (${n?.sw.cachedCount}/${n?.sw.expectedCount||n?.sw.cachedCount})`:"Bộ đệm ứng dụng chưa đầy đủ","Tự động kiểm tra (Service Worker + Cache Storage)")}
      ${P(o,!1,o?`OPFS & IndexedDB sẵn sàng (${n?.opfs.preferredMode})`:"Lỗi bộ nhớ cục bộ","Tự động kiểm tra")}
      ${P(r,s.length===0,`Video đọc được: ${he}/${s.length}`,t>0?`Cảnh báo: ${t} lần nhập chưa hoàn tất`:"Tự động kiểm tra OPFS")}
      ${P(k.total===0||k.verifiedFiles===k.total,k.total>0&&k.runtimeVerified<k.total,k.total===0?"Games đã cài: 0 (chưa cài game)":`Games: ${k.verifiedFiles}/${k.total} tệp OPFS · ${k.runtimeVerified}/${k.total} đã chạy thử`,k.total>0?`Tổng dung lượng game: ${x(k.totalBytes)}${k.incomplete>0?` · ${k.incomplete} cài dở`:""}`:"Nhập .flightgame ở chế độ Games")}
      <div class="list-row">
        <div style="color:${l?"var(--ok)":"var(--games)"}">${f.plane}</div>
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:600;">Thử chế độ máy bay trên iPhone</div>
          <div class="muted">${l?`Đã xác nhận lúc ${new Date(M.airplaneModeConfirmedAt).toLocaleTimeString()}`:"Bắt buộc bạn tự xác nhận trên iPhone thật"}</div>
        </div>
        <button type="button" class="btn btn-sm ${l?"":"btn-games"}" id="btn-confirm-airplane">
          ${l?"Đã xác nhận":"Xác nhận"}
        </button>
      </div>
    </div>

    <div class="card" style="gap:8px;">
      <div class="row">
        <span style="font-size:13px;font-weight:600;">Bộ nhớ app đang dùng</span>
        <span class="mono muted">${x(y)}${g>0?` / ${x(g)}`:""}</span>
      </div>
      <div class="progress-track"><div class="progress-fill-video" style="width:${w.toFixed(1)}%"></div></div>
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
          <button type="button" class="btn btn-sm" id="btn-toggle-adv">${ce?"Thu gọn":"Mở chi tiết"}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-diag">Sao chép báo cáo</button>
        </div>
      </div>
      ${ce&&n?`<div style="display:flex;flex-direction:column;gap:8px;">
              ${n.items.map($=>`
                  <div class="row" style="padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:10px;align-items:flex-start;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;">${v($.label)}</div>
                      <div class="muted" style="word-break:break-word;">${v($.value)}</div>
                      ${$.detail?`<div class="muted" style="font-size:11px;">${v($.detail)}</div>`:""}
                    </div>
                    <span class="badge ${zt($.status)}">${v($.status)}</span>
                  </div>
                `).join("")}
            </div>`:'<div class="muted">Gồm 25 chỉ số kỹ thuật: OPFS, Worker, IndexedDB, thời gian khung hình đầu, kiểm tra tua 85%, và Service Worker.</div>'}
    </div>
  `}function _t(){const s=(t,e,n)=>`
    <button type="button" class="toggle-btn" data-toggle="${t}" data-on="${e}" aria-label="${n}: ${e?"bật":"tắt"}">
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
          ${[5,10,15,30].map(t=>`<option value="${t}" ${M.seekStepSec===t?"selected":""}>${t} giây</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tốc độ khi nhấn giữ</div>
        <select id="set-hold-speed" class="select-box" style="width:auto;height:36px;">
          ${[1.5,2,2.5,3].map(t=>`<option value="${t}" ${M.holdSpeedRate===t?"selected":""}>${t}x</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tự phát video tiếp theo</div>
        ${s("autoplayNext",M.autoplayNext,"Tự phát video tiếp theo")}
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nhớ tốc độ phát</div>
        ${s("rememberPlaybackRate",M.rememberPlaybackRate,"Nhớ tốc độ phát")}
      </div>
    </div>

    <div class="eyebrow-muted">TIẾT KIỆM PIN &amp; HIỂN THỊ</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nền đen hoàn toàn (OLED)</div>
        ${s("pureBlackBg",M.pureBlackBg,"Nền đen hoàn toàn")}
      </div>
    </div>

    <div class="eyebrow-muted">AN TOÀN DỮ LIỆU &amp; CHUYẾN BAY</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Khóa cập nhật khi đang bay</div>
        ${s("lockUpdatesDuringFlight",M.lockUpdatesDuringFlight,"Khóa cập nhật khi đang bay")}
      </div>
      ${T?.sw.waitingUpdate?`<div class="list-row">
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
  `}function Kt(){const s=We(I),t=ve(),e=t.unwatchedDur/Math.max(.25,Ee),n=2*Math.PI*84,i=s.progressPercent/100*n;return`
    ${ge()}
    <div>
      <div class="eyebrow">ĐỒNG HỒ HÀNH TRÌNH (ƯỚC TÍNH)</div>
      <h1 class="page-title">Chuyến bay</h1>
    </div>

    <div class="ring-wrap">
      <svg role="img" aria-label="Còn ${ie(s.remainingMinutes)}" width="196" height="196" viewBox="0 0 190 190">
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--border)" stroke-width="12" />
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--games)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${i.toFixed(1)} ${n.toFixed(1)}" transform="rotate(-90 95 95)" />
      </svg>
      <div class="ring-center">
        <div class="eyebrow-muted">${s.status==="arrived"?"ĐÃ ĐẾN":"CÒN LẠI"}</div>
        <div class="mono" style="font-size:38px;font-weight:700;line-height:1.15;">${ie(s.remainingMinutes)}</div>
        <div class="muted">trên ${(I.durationMinutes/60).toFixed(1)} giờ · ${s.progressPercent.toFixed(0)}%</div>
      </div>
    </div>

    <div class="card" style="gap:6px;">
      <div class="row">
        <span class="muted">Đã bay</span>
        <span class="mono" style="font-weight:700;">${ie(s.elapsedMinutes)}</span>
      </div>
      <div class="row">
        <span class="muted">Dự kiến hạ cánh (giờ nơi đến)</span>
        <span class="mono" style="font-weight:700;color:var(--games);">${v(s.estimatedArrivalDest)}</span>
      </div>
      <div class="row">
        <span class="muted">Video chưa xem trong máy</span>
        <span class="mono" style="font-weight:700;color:var(--video);">${G(t.unwatchedDur)}</span>
      </div>
      <div class="row">
        <span class="muted">Thời lượng xem ở tốc độ
          <select id="flight-speed" class="select-box" style="width:auto;height:28px;padding:0 6px;display:inline-block;font-size:12px;">
            ${[1,1.25,1.5,1.75,2].map(a=>`<option value="${a}" ${Ee===a?"selected":""}>${a}x</option>`).join("")}
          </select>
        </span>
        <span class="mono" style="font-weight:700;color:var(--ok);">${G(e)}</span>
      </div>
    </div>

    <div class="grid-2">
      <label class="field-label">
        <span>TỪ (SÂN BAY)</span>
        <input id="fc-from" class="input-box" value="${v(I.fromAirport)}" maxlength="6" />
      </label>
      <label class="field-label">
        <span>ĐẾN (SÂN BAY)</span>
        <input id="fc-to" class="input-box" value="${v(I.toAirport)}" maxlength="6" />
      </label>
      <label class="field-label" style="grid-column: span 2;">
        <span>NGÀY &amp; GIỜ CẤT CÁNH</span>
        <input id="fc-dep" type="datetime-local" class="input-box" value="${v(I.departureIso)}" />
      </label>
      <label class="field-label">
        <span>THỜI LƯỢNG (GIỜ)</span>
        <input id="fc-dur" type="number" step="0.5" min="0.5" max="48" class="input-box" value="${(I.durationMinutes/60).toFixed(1)}" />
      </label>
      <label class="field-label">
        <span>MÚI GIỜ ĐẾN (UTC±)</span>
        <input id="fc-tz" type="number" step="0.5" min="-12" max="14" class="input-box" value="${I.destUtcOffsetHours}" />
      </label>
    </div>

    <div class="muted">Nhập tay, tính hoàn toàn bằng đồng hồ thiết bị. Không dùng GPS, không cần mạng — đây là ước tính, không phải dữ liệu radar trực tiếp.</div>
  `}function Yt(){const s=We(I),t=U.filter(c=>c.installState==="Ready"),e=t.reduce((c,g)=>c+(g.totalBytes||0),0),n=t.reduce((c,g)=>c+(g.playtimeSec||0),0),i=t.find(c=>c.lastPlayedAt),a=Te.trim().toLowerCase(),o=t.filter(c=>!(ue&&!c.favorite||a&&!`${c.manifest.name} ${c.manifest.id} ${c.manifest.genre||""} ${c.manifest.description||""}`.toLowerCase().includes(a))),r=c=>c==="landscape"?"Ngang":c==="portrait"?"Dọc":"Tự do",l=F==="home"?`
        <div class="card">
          <div class="row">
            <div>
              <div class="eyebrow-muted">KHỞI HÀNH</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${v(I.fromAirport||"---")}</div>
            </div>
            <div style="text-align:center;color:var(--games);">
              ${f.plane}
              <div class="muted" style="font-size:11px;">ước tính offline</div>
            </div>
            <div style="text-align:right;">
              <div class="eyebrow-muted">ĐẾN</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${v(I.toAirport||"---")}</div>
            </div>
          </div>
          <div style="border-top:2px dashed var(--border);"></div>
          <div class="row" style="align-items:flex-end;">
            <div>
              <div class="eyebrow-muted">CÒN LẠI</div>
              <div class="mono" style="font-size:32px;font-weight:700;color:var(--games);">${ie(s.remainingMinutes)}</div>
            </div>
            <div class="muted">Đã bay ${ie(s.elapsedMinutes)}</div>
          </div>
          <div class="progress-track"><div class="progress-fill-games" style="width:${s.progressPercent.toFixed(1)}%"></div></div>
        </div>
      `:"",d=F==="home"&&i?`
        <div class="eyebrow-muted">CHƠI GẦN ĐÂY</div>
        <div class="card" style="padding:12px;">
          <div class="row">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:15px;">${v(i.manifest.name)}</div>
              <div class="muted">v${v(i.manifest.version)} · ${r(i.manifest.orientation)} · Đã chơi ${G(i.playtimeSec)}</div>
            </div>
            <button type="button" class="btn btn-games btn-sm" data-launch-game="${v(i.id)}">Play</button>
          </div>
        </div>
      `:"",h=K.active?`
      <div class="card">
        <div class="row">
          <strong style="font-size:13px;">${v(K.text)}</strong>
          <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-game-install">Hủy</button>
        </div>
        <div class="progress-track"><div class="progress-fill-games" style="width:${K.percent}%"></div></div>
      </div>
    `:"",u=o.length===0?`
        <div class="card" style="align-items:center;text-align:center;padding:24px 16px;">
          <div style="color:var(--games);">${f.gamepadTab}</div>
          <div style="font-size:16px;font-weight:700;">${t.length===0?"Chưa có game offline nào được cài đặt":"Không tìm thấy game phù hợp"}</div>
          <div class="muted">
            ${t.length===0?"Nhập tệp <strong>.flightgame</strong>, <strong>.zip</strong> hoặc <strong>.html</strong> từ Tệp để cài đặt và chơi hoàn toàn offline trong môi trường sandbox.":"Thử xóa từ khóa tìm kiếm hoặc tắt bộ lọc yêu thích."}
          </div>
          <button type="button" class="btn btn-games" id="btn-import-game-empty">Nhập game (.flightgame / .zip)</button>
        </div>
      `:`
        <div class="game-grid">
          ${o.map(c=>`
              <div class="game-card">
                <div class="game-cover">
                  ${c.coverDataUrl||c.iconDataUrl?`<img src="${c.coverDataUrl||c.iconDataUrl}" alt="" loading="lazy" />`:f.gamepadTab}
                  <span class="game-ori-badge">${r(c.manifest.orientation)}</span>
                </div>
                <div style="flex:1;">
                  <div style="font-size:14px;font-weight:700;line-height:1.3;">${v(c.manifest.name)}</div>
                  <div class="muted" style="font-size:11px;">
                    v${v(c.manifest.version)} · ${x(c.totalBytes)}
                    ${c.manifest.genre?` · ${v(c.manifest.genre)}`:""}
                  </div>
                </div>
                <button type="button" class="btn btn-games btn-sm btn-full" data-launch-game="${v(c.id)}">Play</button>
                <div class="row" style="gap:4px;">
                  <button type="button" class="icon-ghost" data-fav-game="${v(c.id)}" aria-label="Yêu thích">${c.favorite?f.starFilled:f.star}</button>
                  <button type="button" class="icon-ghost" data-export-save="${v(c.id)}" title="Xuất save" style="font-size:11px;">Save↓</button>
                  <button type="button" class="icon-ghost" data-import-save="${v(c.id)}" title="Nhập save" style="font-size:11px;">Save↑</button>
                  <button type="button" class="icon-ghost" data-uninstall-game="${v(c.id)}" title="Gỡ cài đặt" style="font-size:11px;color:var(--fail);">Gỡ</button>
                </div>
              </div>
            `).join("")}
        </div>
      `;return`
    ${ge()}
    ${l}
    ${d}

    <div class="row">
      <div>
        <div class="eyebrow">THƯ VIỆN OFFLINE</div>
        <h1 class="page-title">${F==="home"?"Game của bạn":"Thư viện Games"}</h1>
      </div>
      <button type="button" class="btn btn-games btn-sm" id="btn-import-game">+ Nhập game</button>
    </div>

    ${t.length>0?`<div class="card" style="padding:10px 14px;gap:4px;">
             <div class="row">
               <span class="muted">Đã cài: <strong style="color:var(--text)">${t.length} game</strong> · Tổng chơi: ${G(n)}</span>
               <span class="mono muted">${x(e)}</span>
             </div>
           </div>
           <div class="search-bar">
             <div class="search-wrap">
               ${f.search}
               <input type="search" id="game-search" class="input-box" placeholder="Tìm game..." value="${v(Te)}" />
             </div>
             <button type="button" class="chip ${ue?"active-video":""}" id="btn-game-fav-filter">Yêu thích</button>
           </div>`:""}

    ${h}
    ${u}
  `}function Xt(){const s=ve();return`
    ${ge()}
    <div>
      <div class="eyebrow">HỒ SƠ CÁ NHÂN</div>
      <h1 class="page-title">Tổng quan offline</h1>
    </div>
    <div class="card">
      <div class="row"><span class="muted">Video sẵn sàng offline</span><strong class="mono">${s.count}</strong></div>
      <div class="row"><span class="muted">Tổng thời lượng video</span><strong class="mono">${G(s.totalDur)}</strong></div>
      <div class="row"><span class="muted">Thời lượng chưa xem</span><strong class="mono" style="color:var(--video);">${G(s.unwatchedDur)}</strong></div>
      <div class="row"><span class="muted">Dung lượng video đã nhập</span><strong class="mono">${x(s.totalBytes)}</strong></div>
    </div>
    <button type="button" class="btn btn-video btn-full" id="btn-go-offline-check">Mở trung tâm Sẵn sàng offline</button>
  `}function Qt(){return j==="video"?`
      <nav class="bottom-nav" aria-label="Điều hướng Video">
        <div class="bottom-nav-inner">
          ${[["library",f.videoTab,"Video"],["import",f.importTab,"Nhập"],["offline",f.check,"Offline"],["settings",f.settings,"Cài đặt"]].map(([e,n,i])=>`<button type="button" class="nav-tab ${V===e?"active-video":""}" data-vtab="${e}">${n}<span>${i}</span></button>`).join("")}
        </div>
      </nav>
    `:`
    <nav class="bottom-nav" aria-label="Điều hướng Games">
      <div class="bottom-nav-inner">
        ${[["home",f.home,"Trang chủ"],["games",f.gamepadTab,"Games"],["flight",f.plane,"Chuyến bay"],["profile",f.user,"Hồ sơ"]].map(([t,e,n])=>`<button type="button" class="nav-tab ${F===t?"active-games":""}" data-gtab="${t}">${e}<span>${n}</span></button>`).join("")}
      </div>
    </nav>
  `}function m(){const s=document.getElementById("main-content"),t=document.getElementById("nav-mount");!s||!t||(j==="video"?V==="library"?s.innerHTML=Gt():V==="import"?s.innerHTML=Wt():V==="offline"?s.innerHTML=jt():s.innerHTML=_t():F==="flight"?s.innerHTML=Kt():F==="profile"?s.innerHTML=Xt():s.innerHTML=Yt(),t.innerHTML=Qt(),Zt())}function Zt(){document.querySelectorAll("[data-mode]").forEach(i=>{i.addEventListener("click",()=>{j=i.dataset.mode,m()})}),document.querySelectorAll("[data-vtab]").forEach(i=>{i.addEventListener("click",async()=>{V=i.dataset.vtab,V==="offline"&&(await se(),T=await q(B)),m()})}),document.querySelectorAll("[data-gtab]").forEach(i=>{i.addEventListener("click",()=>{F=i.dataset.gtab,m()})}),document.getElementById("btn-go-import")?.addEventListener("click",()=>{V="import",m()}),document.getElementById("btn-toggle-multi")?.addEventListener("click",()=>{_=!_,A.clear(),m()}),document.getElementById("lib-search")?.addEventListener("input",i=>{Me=i.target.value,m()}),document.getElementById("lib-sort")?.addEventListener("change",i=>{W=i.target.value,m()}),document.querySelectorAll("[data-filter]").forEach(i=>{i.addEventListener("click",()=>{Q=i.dataset.filter,m()})}),document.querySelectorAll("[data-play-id]").forEach(i=>{i.addEventListener("click",()=>{const a=E.find(o=>o.id===i.dataset.playId);a&&$e(a)})}),document.querySelectorAll("[data-fav-id]").forEach(i=>{i.addEventListener("click",async a=>{a.stopPropagation();const o=E.find(r=>r.id===i.dataset.favId);o&&(await re(o.id,{favorite:!o.favorite}),E=await C(),m())})}),document.querySelectorAll("[data-edit-id]").forEach(i=>{i.addEventListener("click",async a=>{a.stopPropagation();const o=E.find(h=>h.id===i.dataset.editId);if(!o)return;const r=prompt("Tên hiển thị của video:",o.title);if(r===null)return;const l=prompt("Danh sách phát (để trống nếu không):",o.playlist||"")??"",d=prompt("Kênh / Nguồn (để trống nếu không):",o.channel||"")??"";await re(o.id,{title:r.trim()||o.title,playlist:l.trim()||void 0,channel:d.trim()||void 0}),E=await C(),m()})}),document.querySelectorAll(".multi-chk").forEach(i=>{i.addEventListener("change",()=>{const a=i.dataset.id;i.checked?A.add(a):A.delete(a),m()})}),document.getElementById("btn-bulk-playlist")?.addEventListener("click",async()=>{if(A.size===0)return;const i=prompt("Nhập tên danh sách phát cho các video đã chọn:");if(i!==null){for(const a of A)await re(a,{playlist:i.trim()||void 0});E=await C(),_=!1,A.clear(),m()}}),document.getElementById("btn-bulk-delete")?.addEventListener("click",async()=>{if(A.size!==0&&confirm(`Xóa ${A.size} video khỏi bộ nhớ FlightOS? (Tệp gốc trong Tệp không bị ảnh hưởng.)`)){for(const i of A){const a=E.find(o=>o.id===i);a?.opfsPath&&await te(a.opfsPath),await be(i)}E=await C(),_=!1,A.clear(),m()}});const s=document.getElementById("file-input-opfs"),t=document.getElementById("file-input-direct");document.getElementById("btn-import-opfs")?.addEventListener("click",()=>{s.value="",s.click()}),document.getElementById("btn-play-direct")?.addEventListener("click",()=>{t.value="",t.click()}),document.getElementById("btn-cancel-import")?.addEventListener("click",()=>{de?.abort()}),document.querySelectorAll("[data-del-rec]").forEach(i=>{i.addEventListener("click",async()=>{const a=i.dataset.delRec,o=E.find(r=>r.id===a);o?.opfsPath&&await te(o.opfsPath),await be(a),E=await C(),m()})}),document.getElementById("btn-verify-all")?.addEventListener("click",async()=>{await se(),k=await J(),T=await q(B),m()}),document.getElementById("btn-req-persist")?.addEventListener("click",async()=>{const i=await He();alert(i.supported?i.granted?"Trình duyệt ĐÃ CẤP quyền lưu trữ bền vững.":"Trình duyệt CHƯA CẤP quyền lưu trữ bền vững.":"Trình duyệt không hỗ trợ API lưu trữ bền vững."),T=await q(B),m()}),document.getElementById("btn-confirm-airplane")?.addEventListener("click",async()=>{const i=M.airplaneModeConfirmedAt?null:Date.now();await oe({airplaneModeConfirmedAt:i}),m()}),document.getElementById("btn-toggle-adv")?.addEventListener("click",()=>{ce=!ce,m()}),document.getElementById("btn-copy-diag")?.addEventListener("click",async()=>{T||(T=await q(B));const i=JSON.stringify({version:"0.2.0",checkedAt:new Date().toISOString(),standalone:T.isStandalone,verifiedVideos:`${he}/${X().length}`,items:T.items.map(a=>({id:a.id,status:a.status,value:a.value}))},null,2);try{await navigator.clipboard.writeText(i),alert("Đã sao chép báo cáo chẩn đoán vào bộ nhớ tạm.")}catch{prompt("Sao chép báo cáo:",i)}}),document.getElementById("set-seek-step")?.addEventListener("change",async i=>{await oe({seekStepSec:Number(i.target.value)||10})}),document.getElementById("set-hold-speed")?.addEventListener("change",async i=>{await oe({holdSpeedRate:Number(i.target.value)||2})}),document.querySelectorAll("[data-toggle]").forEach(i=>{i.addEventListener("click",async()=>{const a=i.dataset.toggle,o=!!M[a];await oe({[a]:!o}),m()})}),document.getElementById("btn-apply-sw-update")?.addEventListener("click",async()=>{M.lockUpdatesDuringFlight&&!confirm('Đang bật "Khóa cập nhật khi đang bay". Bạn vẫn muốn áp dụng bản cập nhật mới?')||await gt()&&window.location.reload()}),document.getElementById("btn-open-flight")?.addEventListener("click",()=>{j="games",F="flight",m()}),document.getElementById("btn-delete-watched")?.addEventListener("click",async()=>{const i=X().filter(a=>a.watched);if(i.length===0){alert("Không có video nào đã xem xong.");return}if(confirm(`Xóa ${i.length} video đã xem khỏi bộ nhớ FlightOS?`)){for(const a of i)a.opfsPath&&await te(a.opfsPath),await be(a.id);E=await C(),m()}});const e=(i,a)=>{document.getElementById(i)?.addEventListener("change",async o=>{await Ht(a(o.target.value)),m()})};e("fc-from",i=>({fromAirport:i.trim().toUpperCase()||"SGN"})),e("fc-to",i=>({toAirport:i.trim().toUpperCase()||"JFK"})),e("fc-dep",i=>({departureIso:i})),e("fc-dur",i=>({durationMinutes:Math.max(30,Math.round(Number(i)*60))})),e("fc-tz",i=>({destUtcOffsetHours:Number(i)||0})),document.getElementById("flight-speed")?.addEventListener("change",i=>{Ee=Number(i.target.value)||1,m()});const n=()=>{const i=document.getElementById("file-input-game");i.value="",i.click()};document.getElementById("btn-import-game")?.addEventListener("click",n),document.getElementById("btn-import-game-empty")?.addEventListener("click",n),document.getElementById("btn-cancel-game-install")?.addEventListener("click",()=>{le?.abort()}),document.getElementById("game-search")?.addEventListener("input",i=>{Te=i.target.value,m()}),document.getElementById("btn-game-fav-filter")?.addEventListener("click",()=>{ue=!ue,m()}),document.querySelectorAll("[data-launch-game]").forEach(i=>{i.addEventListener("click",()=>{const a=U.find(o=>o.id===i.dataset.launchGame);a&&je.launch(a)})}),document.querySelectorAll("[data-fav-game]").forEach(i=>{i.addEventListener("click",async()=>{const a=U.find(o=>o.id===i.dataset.favGame);a&&(await ee({...a,favorite:!a.favorite}),U=await Z(),m())})}),document.querySelectorAll("[data-export-save]").forEach(i=>{i.addEventListener("click",async()=>{const a=i.dataset.exportSave,o=await Be(a);if(o.length===0){alert("Game này chưa có dữ liệu save nào.");return}const r=new Blob([JSON.stringify({gameId:a,exportedAt:Date.now(),saves:o},null,2)],{type:"application/json"}),l=URL.createObjectURL(r),d=document.createElement("a");d.href=l,d.download=`${a}-saves.json`,d.click(),setTimeout(()=>URL.revokeObjectURL(l),2e3)})}),document.querySelectorAll("[data-import-save]").forEach(i=>{i.addEventListener("click",()=>{const a=i.dataset.importSave,o=document.getElementById("file-input-save");o.dataset.targetGameId=a,o.value="",o.click()})}),document.querySelectorAll("[data-uninstall-game]").forEach(i=>{i.addEventListener("click",async()=>{const a=U.find(r=>r.id===i.dataset.uninstallGame);if(!a||!confirm(`Gỡ cài đặt "${a.manifest.name}" khỏi FlightOS?`))return;const o=confirm(`Bạn có muốn GIỮ LẠI dữ liệu save của game này không?
(OK = Giữ save, Cancel = Xóa luôn save)`);await Pt(a.id,o),U=await Z(),k=await J(),m()})}),document.getElementById("btn-go-offline-check")?.addEventListener("click",async()=>{j="video",V="offline",await se(),k=await J(),T=await q(B),m()})}async function Jt(){const s=document.getElementById("app");s.innerHTML=`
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
  `;const t=await Le("flightos_settings");t&&(M={...Ge,...t}),_e();const e=await Le("flightos_flight_config");e&&(I=e),Y=new Nt(document.getElementById("player-mount"),M,{onProgressSave:(l,d)=>{re(l,d).then(async()=>{E=await C(),Y.isOpen()||m()})},onMetricsUpdate:l=>{Object.assign(B,l)},onClose:()=>{C().then(l=>{E=l,m()})},onRequestNext:l=>{const d=xe(),h=d.findIndex(u=>u.id===l);h>=0&&h+1<d.length&&$e(d[h+1])},onRequestPrev:l=>{const d=xe(),h=d.findIndex(u=>u.id===l);h>0&&$e(d[h-1])}}),je=new At(document.getElementById("game-runtime-mount"),{onExit:async()=>{U=await Z(),k=await J(),m()}});const n=document.getElementById("file-input-opfs"),i=document.getElementById("file-input-direct"),a=document.getElementById("file-input-game"),o=document.getElementById("file-input-save");n.addEventListener("change",()=>{const l=n.files?.[0];l&&Ut(l)}),i.addEventListener("change",()=>{const l=i.files?.[0];l&&Vt(l)}),a.addEventListener("change",async()=>{const l=a.files?.[0];if(l){le=new AbortController,K={active:!0,text:`Đang cài ${l.name}...`,percent:5},m();try{await Mt(l,d=>{K={active:!0,text:`${d.phase==="extracting"?"Giải nén":d.phase==="verifying"?"Xác minh":"Kiểm tra"}: ${d.currentFile}`,percent:d.percent},m()},async(d,h)=>confirm(`Game "${d.manifest.name}" (v${d.manifest.version}) đã được cài.
Cập nhật sang "${h.name}" (v${h.version})?
(Dữ liệu save của bạn sẽ được giữ nguyên.)`),le.signal),K.active=!1,U=await Z(),k=await J(),m()}catch(d){K.active=!1,d instanceof DOMException&&d.name==="AbortError"||alert(`Cài đặt game thất bại:
${d instanceof Error?d.message:String(d)}`),m()}finally{le=null}}}),o.addEventListener("change",async()=>{const l=o.files?.[0],d=o.dataset.targetGameId;if(!(!l||!d))try{const h=JSON.parse(await l.text());if(h.gameId&&h.gameId!==d&&!confirm(`Tệp save này thuộc game "${h.gameId}", khác với "${d}". Vẫn nhập?`))return;for(const u of h.saves||[]){const c=JSON.stringify(u.data??null);await Oe({key:`${d}::${u.slot}`,gameId:d,slot:u.slot,saveVersion:u.saveVersion||1,savedAt:u.savedAt||Date.now(),sizeBytes:c.length,data:u.data??null})}alert(`Đã nhập ${(h.saves||[]).length} ô save thành công.`)}catch(h){alert(`Lỗi nhập tệp save: ${h instanceof Error?h.message:String(h)}`)}}),await vt(),E=await C(),U=await Z();const r=new Set(E.filter(l=>l.importState==="Ready"&&l.opfsPath).map(l=>l.opfsPath));await mt(r),await se(),k=await J(),T=await q(B),m(),Se&&clearInterval(Se),Se=setInterval(()=>{j==="games"&&(F==="flight"||F==="home")&&!Y.isOpen()&&m()},3e4)}Jt();
