(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&n(r)}).observe(document,{childList:!0,subtree:!0});function t(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(i){if(i.ep)return;i.ep=!0;const s=t(i);fetch(i.href,s)}})();const it="flightos-db",nt=2,U="videos",I="kv",N="games",F="game_saves";function L(){return new Promise((a,e)=>{if(!("indexedDB"in window)){e(new Error("IndexedDB is not available in this browser."));return}const t=indexedDB.open(it,nt);t.onupgradeneeded=()=>{const n=t.result;if(!n.objectStoreNames.contains(U)){const i=n.createObjectStore(U,{keyPath:"id"});i.createIndex("addedAt","addedAt",{unique:!1}),i.createIndex("lastPlayedAt","lastPlayedAt",{unique:!1})}n.objectStoreNames.contains(I)||n.createObjectStore(I,{keyPath:"key"}),n.objectStoreNames.contains(N)||n.createObjectStore(N,{keyPath:"id"}).createIndex("lastPlayedAt","lastPlayedAt",{unique:!1}),n.objectStoreNames.contains(F)||n.createObjectStore(F,{keyPath:"key"}).createIndex("gameId","gameId",{unique:!1})},t.onsuccess=()=>a(t.result),t.onerror=()=>e(t.error??new Error("Failed to open IndexedDB"))})}async function at(){try{const a=await L(),e="__idb_probe__",t={key:e,ts:Date.now()};await new Promise((i,s)=>{const r=a.transaction(I,"readwrite");r.objectStore(I).put(t),r.oncomplete=()=>i(),r.onerror=()=>s(r.error)});const n=await new Promise((i,s)=>{const o=a.transaction(I,"readonly").objectStore(I).get(e);o.onsuccess=()=>i(o.result),o.onerror=()=>s(o.error)});return await new Promise((i,s)=>{const r=a.transaction(I,"readwrite");r.objectStore(I).delete(e),r.oncomplete=()=>i(),r.onerror=()=>s(r.error)}),a.close(),!n||n.ts!==t.ts?{ok:!1,detail:"Read-back verification mismatch."}:{ok:!0,detail:"Open, write, read, and delete verified."}}catch(a){return{ok:!1,detail:a instanceof Error?a.message:String(a)}}}async function we(a){const e=await L();try{await new Promise((t,n)=>{const i=e.transaction(U,"readwrite");i.objectStore(U).put(a),i.oncomplete=()=>t(),i.onerror=()=>n(i.error)})}finally{e.close()}}async function C(){const a=await L();try{return(await new Promise((t,n)=>{const s=a.transaction(U,"readonly").objectStore(U).getAll();s.onsuccess=()=>t(s.result??[]),s.onerror=()=>n(s.error)})).sort((t,n)=>n.addedAt-t.addedAt)}finally{a.close()}}async function Se(a){const e=await L();try{await new Promise((t,n)=>{const i=e.transaction(U,"readwrite");i.objectStore(U).delete(a),i.oncomplete=()=>t(),i.onerror=()=>n(i.error)})}finally{e.close()}}async function de(a,e){const t=await L();try{await new Promise((n,i)=>{const s=t.transaction(U,"readwrite"),r=s.objectStore(U),o=r.get(a);o.onsuccess=()=>{const l=o.result;l&&r.put({...l,...e})},s.oncomplete=()=>n(),s.onerror=()=>i(s.error)})}finally{t.close()}}async function qe(a,e){const t=await L();try{await new Promise((n,i)=>{const s=t.transaction(I,"readwrite");s.objectStore(I).put({key:a,value:e}),s.oncomplete=()=>n(),s.onerror=()=>i(s.error)})}finally{t.close()}}async function Re(a){const e=await L();try{return await new Promise((t,n)=>{const s=e.transaction(I,"readonly").objectStore(I).get(a);s.onsuccess=()=>{const r=s.result;t(r?r.value:null)},s.onerror=()=>n(s.error)})}finally{e.close()}}async function ie(a){const e=await L();try{await new Promise((t,n)=>{const i=e.transaction(N,"readwrite");i.objectStore(N).put(a),i.oncomplete=()=>t(),i.onerror=()=>n(i.error)})}finally{e.close()}}async function st(a){const e=await L();try{return await new Promise((t,n)=>{const s=e.transaction(N,"readonly").objectStore(N).get(a);s.onsuccess=()=>t(s.result??null),s.onerror=()=>n(s.error)})}finally{e.close()}}async function ee(){const a=await L();try{return(await new Promise((t,n)=>{const s=a.transaction(N,"readonly").objectStore(N).getAll();s.onsuccess=()=>t(s.result??[]),s.onerror=()=>n(s.error)})).sort((t,n)=>(n.lastPlayedAt??n.installedAt)-(t.lastPlayedAt??t.installedAt))}finally{a.close()}}async function rt(a){const e=await L();try{await new Promise((t,n)=>{const i=e.transaction(N,"readwrite");i.objectStore(N).delete(a),i.oncomplete=()=>t(),i.onerror=()=>n(i.error)})}finally{e.close()}}async function ze(a){const e=await L();try{await new Promise((t,n)=>{const i=e.transaction(F,"readwrite");i.objectStore(F).put(a),i.oncomplete=()=>t(),i.onerror=()=>n(i.error)})}finally{e.close()}}async function ot(a,e){const t=await L();try{return await new Promise((n,i)=>{const r=t.transaction(F,"readonly").objectStore(F).get(`${a}::${e}`);r.onsuccess=()=>n(r.result??null),r.onerror=()=>i(r.error)})}finally{t.close()}}async function Be(a){const e=await L();try{return await new Promise((t,n)=>{const r=e.transaction(F,"readonly").objectStore(F).index("gameId").getAll(IDBKeyRange.only(a));r.onsuccess=()=>t(r.result??[]),r.onerror=()=>n(r.error)})}finally{e.close()}}async function lt(a,e){const t=await L();try{await new Promise((n,i)=>{const s=t.transaction(F,"readwrite");s.objectStore(F).delete(`${a}::${e}`),s.oncomplete=()=>n(),s.onerror=()=>i(s.error)})}finally{t.close()}}async function ct(a){const e=await Be(a),t=await L();try{await new Promise((n,i)=>{const s=t.transaction(F,"readwrite"),r=s.objectStore(F);for(const o of e)r.delete(o.key);s.oncomplete=()=>n(),s.onerror=()=>i(s.error)})}finally{t.close()}}const oe="flightos-media",dt=4*1024*1024;let ke=!1;async function je(){if(!navigator.storage||typeof navigator.storage.estimate!="function")return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null};try{const a=await navigator.storage.estimate(),e=typeof a.quota=="number"?a.quota:null,t=typeof a.usage=="number"?a.usage:null,n=e!==null&&t!==null?Math.max(0,e-t):null;return{supported:!0,quotaBytes:e,usageBytes:t,remainingBytes:n}}catch{return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null}}}async function ut(){if(!navigator.storage||typeof navigator.storage.persisted!="function")return{supported:!1,persisted:!1};try{return{supported:!0,persisted:await navigator.storage.persisted()}}catch{return{supported:!1,persisted:!1}}}async function Ge(){if(!navigator.storage||typeof navigator.storage.persist!="function")return{supported:!1,granted:!1};try{return{supported:!0,granted:await navigator.storage.persist()}}catch{return{supported:!1,granted:!1}}}function ht(){return new Promise(a=>{try{const e=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),t=window.setTimeout(()=>{e.terminate(),a({ok:!1,detail:"Worker OPFS probe timed out."})},5e3);e.onmessage=n=>{n.data?.type==="probe-result"&&(window.clearTimeout(t),e.terminate(),a({ok:!!n.data.ok,detail:String(n.data.detail??"")}))},e.onerror=n=>{window.clearTimeout(t),e.terminate(),a({ok:!1,detail:n.message||"Worker error during OPFS probe."})},e.postMessage({type:"probe"})}catch(e){a({ok:!1,detail:e instanceof Error?e.message:String(e)})}})}async function pt(){try{const e=await(await navigator.storage.getDirectory()).getDirectoryHandle(oe,{create:!0}),t=`__probe_w_${Date.now()}.tmp`,n=await e.getFileHandle(t,{create:!0});if(typeof n.createWritable!="function")return await e.removeEntry(t).catch(()=>{}),{ok:!1,detail:"createWritable not available"};const i=await n.createWritable();await i.write(new TextEncoder().encode("FlightOS-Writable-OK")),await i.close();const r=await(await n.getFile()).text();return await e.removeEntry(t).catch(()=>{}),r!=="FlightOS-Writable-OK"?{ok:!1,detail:"createWritable read-back mismatch"}:{ok:!0,detail:"OPFS createWritable verified."}}catch(a){return{ok:!1,detail:a instanceof Error?a.message:String(a)}}}async function mt(){if(!navigator.storage||typeof navigator.storage.getDirectory!="function")return{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:"navigator.storage.getDirectory is not supported in this context."};const[a,e]=await Promise.all([ht(),pt()]);return a.ok?{available:!0,preferredMode:"opfs-sync-worker",syncAccessSupported:!0,writableSupported:e.ok,detail:`${a.detail}${e.ok?" (createWritable also available)":" (iOS WebKit worker mode)"}`}:e.ok?{available:!0,preferredMode:"opfs-writable",syncAccessSupported:!1,writableSupported:!0,detail:e.detail}:{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:`SyncAccess: ${a.detail} | Writable: ${e.detail}`}}function ft(a,e,t,n){return new Promise((i,s)=>{const r=`job_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,o=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{o.postMessage({type:"cancel",jobId:r})};n?.addEventListener("abort",l,{once:!0});const c=()=>{n?.removeEventListener("abort",l),o.terminate()};o.onmessage=d=>{const h=d.data;if(h.jobId===r)if(h.type==="progress"){const u=h.totalBytes>0?Math.min(100,h.writtenBytes/h.totalBytes*100):0;t({writtenBytes:h.writtenBytes,totalBytes:h.totalBytes,percent:u,throughputMBps:h.throughputMBps})}else h.type==="done"?(c(),i({opfsPath:e,sizeBytes:h.sizeBytes,durationMs:h.durationMs,throughputMBps:h.throughputMBps,strategy:"opfs-sync-worker"})):h.type==="cancelled"?(c(),s(new DOMException("Import cancelled","AbortError"))):h.type==="error"&&(c(),s(new Error(h.error||"OPFS worker import failed")))},o.onerror=d=>{c(),s(new Error(d.message||"OPFS worker crashed during import"))},o.postMessage({type:"write",jobId:r,fileName:e,file:a})})}async function gt(a,e,t,n){const i=performance.now(),r=await(await navigator.storage.getDirectory()).getDirectoryHandle(oe,{create:!0}),o=await r.getFileHandle(e,{create:!0}),l=await o.createWritable();let c=0;const d=a.size;try{for(;c<d;){if(n?.aborted)throw new DOMException("Import cancelled","AbortError");const m=Math.min(c+dt,d),y=await a.slice(c,m).arrayBuffer();await l.write(y),c=m;const b=Math.max((performance.now()-i)/1e3,.001);t({writtenBytes:c,totalBytes:d,percent:d>0?Math.min(100,c/d*100):100,throughputMBps:c/(1024*1024)/b})}await l.close()}catch(m){throw await l.abort().catch(()=>{}),await r.removeEntry(e).catch(()=>{}),m}const h=await o.getFile();if(h.size!==d)throw await r.removeEntry(e).catch(()=>{}),new Error(`Size verification failed: expected ${d}, got ${h.size}`);const u=Math.max(1,Math.round(performance.now()-i));return{opfsPath:e,sizeBytes:h.size,durationMs:u,throughputMBps:d/(1024*1024)/(u/1e3),strategy:"opfs-writable"}}async function vt(a,e,t,n,i){if(ke)throw new Error("Another import is already in progress. Wait or cancel it first.");ke=!0;const s=(a.name.split(".").pop()||"mp4").replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||"mp4",r=`${e}.${s}`;try{const o=t==="opfs-sync-worker"?await ft(a,r,n,i):await gt(a,r,n,i),l=await ge(o.opfsPath);if(!l||l.size!==a.size)throw await ne(o.opfsPath),new Error("Stored file failed post-import readability check.");const c=await l.slice(0,Math.min(16,l.size)).arrayBuffer();if(a.size>0&&c.byteLength===0)throw await ne(o.opfsPath),new Error("Stored file header could not be read.");return o}finally{ke=!1}}async function ge(a){try{return await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(oe,{create:!1})).getFileHandle(a,{create:!1})).getFile()}catch{return null}}async function ne(a){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(oe,{create:!1})).removeEntry(a)}catch{}}async function yt(a){let e=0;try{const n=await(await navigator.storage.getDirectory()).getDirectoryHandle(oe,{create:!1});for await(const[i]of n.entries())a.has(i)||(await n.removeEntry(i).catch(()=>{}),e++)}catch{}return e}let re=null;async function bt(){if(!("serviceWorker"in navigator))return null;try{const a=await navigator.serviceWorker.register("./sw.js",{scope:"./"});return re=a,a}catch(a){return console.error("[FlightOS SW] Registration failed:",a),null}}async function wt(){return re?.waiting?(re.waiting.postMessage({type:"FLIGHTOS_SKIP_WAITING"}),!0):!1}async function St(){const a={supported:"serviceWorker"in navigator,registered:!1,controlled:!!("serviceWorker"in navigator&&navigator.serviceWorker.controller),waitingUpdate:!1,scope:null,cacheReady:!1,cachedCount:0,expectedCount:0,cacheName:null,missingAssets:[],error:null};if(!a.supported)return a.error="Service Worker API not supported in this browser.",a;try{const e=re||await navigator.serviceWorker.getRegistration("./");if(e&&(re=e,a.registered=!!(e.active||e.installing||e.waiting),a.waitingUpdate=!!e.waiting,a.scope=e.scope),"caches"in window){const n=(await caches.keys()).filter(s=>s.startsWith("flightos-shell-")).sort(),i=n[n.length-1]??null;if(a.cacheName=i,i){const s=await caches.open(i),r=await s.keys();a.cachedCount=r.length;const o=new URL("./precache-manifest.json",window.location.href),l=await s.match(o);if(l){const c=await l.json();a.expectedCount=c.assets.length;const d=[],h=e?.scope??new URL("./",window.location.href).href;for(const u of c.assets){const m=new URL(u,h);await s.match(m)||d.push(u)}a.missingAssets=d,a.cacheReady=d.length===0&&c.assets.length>0}else a.cacheReady=a.cachedCount>0}}}catch(e){a.error=e instanceof Error?e.message:String(e)}return a}function T(a){if(a==null||!Number.isFinite(a))return"N/A";if(a<1024)return`${Math.round(a)} B`;const e=["KB","MB","GB","TB"];let t=a/1024,n=0;for(;t>=1024&&n<e.length-1;)t/=1024,n++;return`${t.toFixed(t>=100?0:t>=10?1:2)} ${e[n]}`}function q(a){if(a==null||!Number.isFinite(a)||a<0)return"--:--";const e=Math.floor(a),t=Math.floor(e/3600),n=Math.floor(e%3600/60),i=e%60,s=String(n).padStart(2,"0"),r=String(i).padStart(2,"0");return t>0?`${t}:${s}:${r}`:`${n}:${r}`}function kt(a){if(!a)return"Never";try{return new Date(a).toLocaleString()}catch{return String(a)}}function g(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Et(){const a=window.matchMedia?.("(display-mode: standalone)")?.matches??!1,e=!!navigator.standalone;return a||e}function xt(){const a=navigator.userAgent||"";return/iPhone|iPad|iPod/i.test(a)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1}async function z(a){const[e,t,n,i,s]=await Promise.all([St(),mt(),at(),je(),ut()]),r=Et(),o=window.isSecureContext,l=xt(),c=[{id:"browser",label:"Browser Information",value:`${l?"iOS / iPadOS":"Non-iOS"} — ${navigator.userAgent}`,status:l?"PASS":"WARNING",detail:l?"Running on an iOS/iPadOS device.":"Running on desktop/non-iOS. Physical iPhone test still required."},{id:"standalone",label:"Standalone PWA Status",value:r?"Installed Standalone PWA":"Running in Browser Tab",status:r?"PASS":"WARNING",detail:r?"Launched from Home Screen.":"Add to Home Screen in Safari and launch from the icon to test standalone persistence."},{id:"secure",label:"Secure Context (HTTPS)",value:o?"Yes (Secure Context)":"No (Insecure)",status:o?"PASS":"FAIL",detail:window.location.origin},{id:"sw-reg",label:"Service Worker Registration",value:e.registered?`Registered (${e.scope??"./"})`:e.error??"Not Registered",status:e.registered?"PASS":"FAIL"},{id:"sw-ctrl",label:"Service Worker Control",value:e.controlled?"Controlling Page":"Not Controlling Yet (Reload once after install)",status:e.controlled?"PASS":"WARNING"},{id:"cache",label:"Offline App Shell Cache",value:e.cacheReady?`Ready (${e.cachedCount}/${e.expectedCount||e.cachedCount} assets cached)`:`Incomplete (${e.cachedCount}/${e.expectedCount})`,status:e.cacheReady?"PASS":e.cachedCount>0?"WARNING":"FAIL",detail:e.missingAssets.length>0?`Missing: ${e.missingAssets.join(", ")}`:e.cacheName??"No cache yet"},{id:"opfs",label:"OPFS Availability",value:t.available?`Available (${t.preferredMode})`:"Unavailable",status:t.available?"PASS":"FAIL",detail:t.detail},{id:"idb",label:"IndexedDB Availability",value:n.ok?"Available & Verified":"Failed",status:n.ok?"PASS":"FAIL",detail:n.detail},{id:"quota",label:"Estimated Storage Quota",value:i.supported?T(i.quotaBytes):"Unsupported",status:i.supported&&(i.quotaBytes??0)>0?"PASS":"WARNING",detail:"Estimate only — not a hard OS guarantee."},{id:"usage",label:"Estimated Storage Usage",value:i.supported?T(i.usageBytes):"Unsupported",status:i.supported?"PASS":"WARNING"},{id:"remaining",label:"Estimated Remaining Storage",value:i.supported?T(i.remainingBytes):"Unsupported",status:i.supported?(i.remainingBytes??0)<512*1024*1024?"WARNING":"PASS":"WARNING"},{id:"persist",label:"Persistent Storage Status",value:s.supported?s.persisted?"Granted (Persisted)":"Not Granted Yet":"API Unsupported",status:s.persisted?"PASS":"WARNING",detail:"iOS Safari does not guarantee storage can never be evicted under extreme disk pressure."},{id:"sel-size",label:"Selected Video Size",value:a.selectedVideoSizeBytes!==null?T(a.selectedVideoSizeBytes):"None selected",status:a.selectedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-size",label:"Imported Video Size",value:a.importedVideoSizeBytes!==null?T(a.importedVideoSizeBytes):"Not imported",status:a.importedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-dur",label:"Import Duration",value:a.importDurationMs!==null?`${(a.importDurationMs/1e3).toFixed(2)} s`:"Not measured",status:a.importDurationMs!==null?"PASS":"UNTESTED"},{id:"imp-tput",label:"Import Throughput",value:a.importThroughputMBps!==null?`${a.importThroughputMBps.toFixed(1)} MB/s`:"Not measured",status:a.importThroughputMBps!==null?"PASS":"UNTESTED"},{id:"vid-dur",label:"Video Duration",value:a.videoDurationSec!==null?q(a.videoDurationSec):"Not loaded",status:a.videoDurationSec!==null?"PASS":"UNTESTED"},{id:"vid-res",label:"Video Resolution",value:a.videoWidth&&a.videoHeight?`${a.videoWidth} × ${a.videoHeight}`:"Not loaded",status:a.videoWidth&&a.videoHeight?"PASS":"UNTESTED"},{id:"vid-codec",label:"Video Codec Information",value:a.codecInfo??"Not loaded",status:a.codecInfo?"PASS":"UNTESTED"},{id:"ttff",label:"Time to First Frame",value:a.timeToFirstFrameMs!==null?`${a.timeToFirstFrameMs} ms`:"Not measured",status:a.timeToFirstFrameMs!==null?"PASS":"UNTESTED"},{id:"play-err",label:"Playback Errors",value:a.playbackError??"None",status:a.playbackError?"FAIL":"PASS"},{id:"seek-test",label:"Seeking Test Results",value:a.seekTestResult??"Run Seek Test in player",status:a.seekTestStatus},{id:"last-play",label:"Last Successful Playback",value:kt(a.lastSuccessfulPlaybackAt),status:a.lastSuccessfulPlaybackAt?"PASS":"UNTESTED"},{id:"phys-airplane",label:"Airplane Mode Cold Startup",value:"Close app, enable Airplane Mode + Wi-Fi Off, reopen from Home Screen",status:"REQUIRES PHYSICAL DEVICE TEST"},{id:"phys-restart",label:"iPhone Restart Persistence",value:"Reboot iPhone, reopen FlightOS offline, verify imported video plays",status:"REQUIRES PHYSICAL DEVICE TEST"}];return{timestamp:Date.now(),isStandalone:r,isSecureContext:o,isIOS:l,sw:e,opfs:t,idb:n,storage:i,persistent:s,items:c}}const Ae=2e3,Ve=256*1024*1024,Tt=120;function We(a){return!a||a.startsWith("/")||a.startsWith("\\")||a.includes("\0")||a.split("/")[0].includes(":")?!1:a.replace(/\\/g,"/").split("/").every(n=>n!==""&&n!=="."&&n!=="..")}async function Mt(a){const e=Math.min(a.size,65557),t=new Uint8Array(await a.slice(a.size-e,a.size).arrayBuffer()),n=new DataView(t.buffer);let i=-1;for(let p=t.length-22;p>=0;p--)if(n.getUint32(p,!0)===101010256){i=p;break}if(i<0)throw new Error("Tệp không phải gói ZIP/.flightgame hợp lệ (thiếu EOCD).");const s=n.getUint16(i+10,!0),r=n.getUint32(i+12,!0),o=n.getUint32(i+16,!0);if(s>Ae)throw new Error(`Chặn ZIP bomb: quá nhiều tệp (${s} > ${Ae}).`);if(o+r>a.size)throw new Error("Cấu trúc Central Directory của gói nén bị hỏng.");const l=new Uint8Array(await a.slice(o,o+r).arrayBuffer()),c=new DataView(l.buffer),d=new TextDecoder("utf-8"),h=[];let u=0;for(let p=0;p<s;p++){if(u+46>l.length||c.getUint32(u,!0)!==33639248)throw new Error("Header Central Directory không hợp lệ.");const S=c.getUint16(u+10,!0),H=c.getUint32(u+20,!0),Qe=c.getUint32(u+24,!0),Le=c.getUint16(u+28,!0),Ze=c.getUint16(u+30,!0),et=c.getUint16(u+32,!0),tt=c.getUint32(u+42,!0),be=d.decode(l.subarray(u+46,u+46+Le)).replace(/\\/g,"/");u+=46+Le+Ze+et,!be.endsWith("/")&&h.push({name:be,rawName:be,compressionMethod:S,compressedSize:H,uncompressedSize:Qe,localHeaderOffset:tt})}let m="";const y=h.map(p=>p.rawName);if(y.length>0&&y.every(p=>p.includes("/"))&&!y.includes("game.json")){const p=new Set(y.map(S=>S.split("/")[0]));p.size===1&&(m=`${Array.from(p)[0]}/`)}const b=new Set;let $=0;const M=[];for(const p of h){const S=m&&p.rawName.startsWith(m)?p.rawName.slice(m.length):p.rawName;if(!We(S))throw new Error(`Chặn đường dẫn không an toàn trong gói nén: "${p.rawName}"`);if(b.has(S))throw new Error(`Trùng lặp đường dẫn trong gói nén: "${S}"`);if(p.compressionMethod!==0&&p.compressionMethod!==8)throw new Error(`Phương thức nén không được hỗ trợ (${p.compressionMethod}) ở tệp "${S}"`);if(p.compressedSize>0&&p.uncompressedSize>1024*1024&&p.uncompressedSize/p.compressedSize>Tt)throw new Error(`Chặn ZIP bomb: tỷ lệ nén bất thường ở tệp "${S}"`);if($+=p.uncompressedSize,$>Ve)throw new Error("Chặn ZIP bomb: tổng dung lượng giải nén vượt quá 256 MB.");b.add(S),M.push({...p,name:S})}return{entries:M,totalUncompressedBytes:$}}async function Ie(a,e){const t=new Uint8Array(await a.slice(e.localHeaderOffset,e.localHeaderOffset+30).arrayBuffer()),n=new DataView(t.buffer);if(n.getUint32(0,!0)!==67324752)throw new Error(`Local file header không hợp lệ cho "${e.name}"`);const i=n.getUint16(26,!0),s=n.getUint16(28,!0),r=e.localHeaderOffset+30+i+s,o=a.slice(r,r+e.compressedSize);if(e.compressionMethod===0)return new Uint8Array(await o.arrayBuffer());if(typeof DecompressionStream>"u")throw new Error("Trình duyệt không hỗ trợ DecompressionStream để giải nén .flightgame.");const c=o.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),d=[];let h=0;for(;;){const{done:y,value:b}=await c.read();if(y)break;if(h+=b.byteLength,h>Ve||e.uncompressedSize>0&&h>e.uncompressedSize+65536)throw await c.cancel(),new Error(`Chặn ZIP bomb khi giải nén tệp "${e.name}".`);d.push(b)}const u=new Uint8Array(h);let m=0;for(const y of d)u.set(y,m),m+=y.byteLength;return u}const le="flightos-games",$t=/^[a-z0-9][a-z0-9-]{1,47}$/,Bt=/^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$/,Pt=new Set(["portrait","landscape","any"]);function Lt(a,e){if(!a||typeof a!="object")throw new Error("game.json phải là đối tượng JSON hợp lệ.");const t=a;if(t.schemaVersion!==1)throw new Error(`schemaVersion không được hỗ trợ: ${String(t.schemaVersion)} (cần 1).`);if(typeof t.id!="string"||!$t.test(t.id))throw new Error(`Game id không hợp lệ: "${String(t.id)}".`);if(typeof t.name!="string"||!t.name.trim())throw new Error("Thiếu tên game (name) trong game.json.");if(typeof t.version!="string"||!Bt.test(t.version))throw new Error(`Phiên bản game không hợp lệ: "${String(t.version)}".`);if(typeof t.entry!="string"||!We(t.entry)||!e.has(t.entry))throw new Error(`Tệp khởi chạy entry "${String(t.entry)}" không tồn tại trong gói.`);if(typeof t.orientation!="string"||!Pt.has(t.orientation))throw new Error(`orientation không hợp lệ: "${String(t.orientation)}".`);if(t.offline!==!0)throw new Error('game.json phải khai báo "offline": true.');if(t.sdkVersion!==1)throw new Error(`sdkVersion không được hỗ trợ: ${String(t.sdkVersion)}.`);if(typeof t.saveVersion!="number"||t.saveVersion<1)throw new Error("saveVersion phải là số nguyên >= 1.");return t}function Ce(a){const e=a.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");return(e.length>=2?e:`game-${Date.now().toString(36)}`).slice(0,48)}async function Rt(a,e,t,n){const o=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(le,{create:!0})).getDirectoryHandle(a,{create:!0})).getDirectoryHandle(e,{create:!0}),l=t.split("/");let c=o;for(let h=0;h<l.length-1;h++)c=await c.getDirectoryHandle(l[h],{create:!0});const d=await c.getFileHandle(l[l.length-1],{create:!0});if(typeof d.createWritable=="function"){const h=await d.createWritable();await h.write(n),await h.close();return}await new Promise((h,u)=>{const m=new Worker(new URL(""+new URL("game-opfs-worker-BJnKfehC.js",import.meta.url).href,import.meta.url),{type:"module"});m.onmessage=y=>{m.terminate(),y.data?.ok?h():u(new Error(y.data?.error||"Game OPFS worker write failed"))},m.onerror=y=>{m.terminate(),u(new Error(y.message||"Game OPFS worker crashed"))},m.postMessage({gameId:a,installDir:e,relPath:t,bytes:n},[n.buffer])})}function Fe(a,e){let t="";for(let n=0;n<a.length;n+=8192)t+=String.fromCharCode(...a.subarray(n,n+8192));return`data:${e};base64,${btoa(t)}`}function Oe(a){const e=a.toLowerCase();return e.endsWith(".webp")?"image/webp":e.endsWith(".jpg")||e.endsWith(".jpeg")?"image/jpeg":e.endsWith(".svg")?"image/svg+xml":"image/png"}async function At(a,e,t,n){const i=a.name.toLowerCase(),s=i.endsWith(".html")||i.endsWith(".htm"),r=i.endsWith(".flightgame")||i.endsWith(".zip");if(!s&&!r)throw new Error("Chỉ hỗ trợ cài đặt tệp .flightgame, .zip, hoặc .html.");e({phase:"validating",currentFile:a.name,extractedFiles:0,totalFiles:1,percent:5});let o,l=1,c=a.size,d=[];if(s){const b=a.name.replace(/\.(html|htm)$/i,"");o={schemaVersion:1,id:Ce(b),name:b,version:"1.0.0",description:"Standalone HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30};const $=new TextEncoder().encode(JSON.stringify(o,null,2));d=[{name:"game.json",load:async()=>$},{name:"index.html",load:async()=>new Uint8Array(await a.arrayBuffer())}],l=2}else{const b=await Mt(a),$=new Set(b.entries.map(p=>p.name)),M=b.entries.find(p=>p.name==="game.json");if(M){const p=await Ie(a,M),S=JSON.parse(new TextDecoder("utf-8").decode(p));o=Lt(S,$)}else if($.has("index.html")){const p=a.name.replace(/\.(flightgame|zip)$/i,"");o={schemaVersion:1,id:Ce(p),name:p,version:"1.0.0",description:"Offline HTML5 game.",entry:"index.html",orientation:"any",engine:"html",offline:!0,sdkVersion:1,saveVersion:1,recommendedFPS:30}}else throw new Error("Gói game thiếu game.json và không có index.html ở thư mục gốc.");l=b.entries.length,c=b.totalUncompressedBytes,d=b.entries.map(p=>({name:p.name,load:()=>Ie(a,p)}))}const h=await st(o.id);if(h&&!await t(h,o))throw new DOMException("User cancelled update","AbortError");const u=`v_${Date.now().toString(36)}`;let m=h?.iconDataUrl,y=h?.coverDataUrl;try{for(let p=0;p<d.length;p++){if(n?.aborted)throw new DOMException("Install cancelled","AbortError");const S=d[p];e({phase:"extracting",currentFile:S.name,extractedFiles:p,totalFiles:l,percent:Math.round((p+1)/l*90)});const H=await S.load();o.icon&&S.name===o.icon&&H.byteLength<512*1024&&(m=Fe(H,Oe(S.name))),o.cover&&S.name===o.cover&&H.byteLength<1024*1024&&(y=Fe(H,Oe(S.name))),await Rt(o.id,u,S.name,H)}if(e({phase:"verifying",currentFile:o.entry,extractedFiles:l,totalFiles:l,percent:95}),!await _e(o.id,u,o.entry))throw new Error(`Xác minh thất bại: không thể đọc tệp ${o.entry} sau khi giải nén.`);const $=Date.now(),M={id:o.id,manifest:o,installDir:u,installState:"Ready",totalBytes:c,fileCount:l,iconDataUrl:m,coverDataUrl:y,installedAt:h?.installedAt??$,updatedAt:$,lastPlayedAt:h?.lastPlayedAt??null,playtimeSec:h?.playtimeSec??0,favorite:h?.favorite??!1,achievements:h?.achievements??[],runtimeVerifiedAt:null};return await ie(M),h&&h.installDir!==u&&await De(o.id,h.installDir).catch(()=>{}),e({phase:"verifying",currentFile:o.entry,extractedFiles:l,totalFiles:l,percent:100}),M}catch(b){throw await De(o.id,u).catch(()=>{}),b}}async function _e(a,e,t){try{let r=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(le,{create:!1})).getDirectoryHandle(a,{create:!1})).getDirectoryHandle(e,{create:!1});const o=t.split("/");for(let d=0;d<o.length-1;d++)r=await r.getDirectoryHandle(o[d],{create:!1});return(await(await r.getFileHandle(o[o.length-1],{create:!1})).getFile()).size>=0}catch{return!1}}async function It(a,e){const s=await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(le,{create:!1})).getDirectoryHandle(a,{create:!1})).getDirectoryHandle(e,{create:!1}),r=[];async function o(l,c){for await(const[d,h]of l.entries())h.kind==="directory"?await o(h,`${c}${d}/`):r.push({path:`${c}${d}`,blob:await h.getFile()})}return await o(s,""),r}async function De(a,e){await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(le,{create:!1})).getDirectoryHandle(a,{create:!1})).removeEntry(e,{recursive:!0})}async function Ct(a,e){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(le,{create:!1})).removeEntry(a,{recursive:!0})}catch{}await rt(a),e||await ct(a)}async function te(){const a=await ee();let e=0,t=0,n=0,i=0;for(const s of a){if(s.installState!=="Ready"){n++;continue}i+=s.totalBytes||0,await _e(s.id,s.installDir,s.manifest.entry)&&e++,s.runtimeVerifiedAt&&t++}return{total:a.length,verifiedFiles:e,runtimeVerified:t,incomplete:n,totalBytes:i}}const Ft=`/*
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
`,Q="flightos-sdk-v1",Ot=2*1024*1024,Ue="flightos_fab_pos",O=44,Dt=8;function Ne(a,e,t,n,i={top:8,right:8,bottom:8,left:8}){const s=i.left,r=Math.max(s,t-O-i.right),o=i.top,l=Math.max(o,n-O-i.bottom);return{x:Math.round(Math.min(r,Math.max(s,a))),y:Math.round(Math.min(l,Math.max(o,e)))}}function He(){return`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#0B0D12;}</style></head><body><script>${Ft.replace(/<\/script/gi,"<\\/script")}<\/script></body></html>`}function Ut(a,e){if(!a||typeof a!="object")return null;const t=a;if(t.protocol!==Q||typeof t.token!="string"||t.token!==e||typeof t.requestId!="string"||!t.requestId||typeof t.action!="string"||!t.action)return null;const n=t.payload&&typeof t.payload=="object"?t.payload:{};return{requestId:t.requestId,action:t.action,payload:n}}class Nt{root;callbacks;activeGame=null;iframe=null;sessionToken="";paused=!1;menuOpen=!1;startedWallMs=0;fabPos={xRatio:.96,yRatio:.1};onMessageBound;onVisibilityBound;onResizeBound;constructor(e,t){this.root=e,this.callbacks=t,this.fabPos=this.loadFabPosition(),this.onMessageBound=n=>void this.handleMessage(n),this.onVisibilityBound=()=>{document.hidden&&this.activeGame&&!this.paused&&this.setPaused(!0)},this.onResizeBound=()=>{this.updateOrientationBanner(),this.applyFabPosition()}}isRunning(){return this.activeGame!==null}launch(e){this.activeGame&&this.exit(),this.activeGame={...e,lastPlayedAt:Date.now()},this.paused=!1,this.startedWallMs=Date.now(),this.sessionToken=`${Date.now().toString(36)}_${Math.random().toString(36).slice(2,12)}`,this.root.innerHTML=`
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
    `,this.iframe=this.root.querySelector(".gr-iframe"),this.iframe.srcdoc=He(),document.body.classList.add("player-expanded-lock"),window.addEventListener("message",this.onMessageBound),document.addEventListener("visibilitychange",this.onVisibilityBound),window.addEventListener("resize",this.onResizeBound),this.menuOpen=!1,this.bindFloatingControls(),this.applyFabPosition(),this.updateOrientationBanner()}setPaused(e){this.paused=e;const t=this.root.querySelector("#gr-btn-pause");t&&(t.disabled=e),this.postEvent(e?"pause":"resume")}setMenuOpen(e){this.menuOpen=e;const t=this.root.querySelector("#gr-fab-btn"),n=this.root.querySelector("#gr-fab-menu"),i=this.root.querySelector("#gr-menu-backdrop");t&&(t.setAttribute("aria-expanded",String(e)),t.classList.toggle("is-open",e)),n&&n.classList.toggle("hidden",!e),i&&i.classList.toggle("hidden",!e),e&&this.positionMenuNearFab()}loadFabPosition(){try{const e=window.localStorage.getItem(Ue);if(e){const t=JSON.parse(e);if(typeof t.xRatio=="number"&&typeof t.yRatio=="number")return{xRatio:Math.min(1,Math.max(0,t.xRatio)),yRatio:Math.min(1,Math.max(0,t.yRatio))}}}catch{}return{xRatio:.96,yRatio:.1}}saveFabPosition(){try{window.localStorage.setItem(Ue,JSON.stringify(this.fabPos))}catch{}}getSafeInsets(){const e=getComputedStyle(document.documentElement),t=n=>Math.max(8,parseFloat(e.getPropertyValue(n))||0);return{top:t("--safe-top")+4,right:t("--safe-right")+4,bottom:t("--safe-bottom")+4,left:t("--safe-left")+4}}applyFabPosition(){const e=this.root.querySelector("#gr-fab-btn");if(!e)return;const t=window.innerWidth,n=window.innerHeight,i=this.getSafeInsets(),s=Math.max(1,t-O-i.left-i.right),r=Math.max(1,n-O-i.top-i.bottom),o=Ne(i.left+this.fabPos.xRatio*s,i.top+this.fabPos.yRatio*r,t,n,i);e.style.left=`${o.x}px`,e.style.top=`${o.y}px`,this.menuOpen&&this.positionMenuNearFab()}positionMenuNearFab(){const e=this.root.querySelector("#gr-fab-btn"),t=this.root.querySelector("#gr-fab-menu");if(!e||!t)return;const n=window.innerWidth,i=window.innerHeight,s=this.getSafeInsets(),r=parseFloat(e.style.left)||0,o=parseFloat(e.style.top)||0,l=164,c=186,d=r+O/2>n/2,h=o+O+8+c>i-s.bottom,u=d?Math.max(s.left,r+O-l):Math.min(n-l-s.right,r),m=h?Math.max(s.top,o-c-8):Math.min(i-c-s.bottom,o+O+8);t.style.left=`${Math.round(u)}px`,t.style.top=`${Math.round(m)}px`}bindFloatingControls(){const e=this.root.querySelector("#gr-fab-btn"),t=this.root.querySelector("#gr-menu-backdrop");if(!e)return;let n=null,i=0,s=0,r=0,o=0,l=!1;e.addEventListener("pointerdown",d=>{d.button!==0&&d.pointerType==="mouse"||(n=d.pointerId,i=d.clientX,s=d.clientY,r=parseFloat(e.style.left)||0,o=parseFloat(e.style.top)||0,l=!1,e.setPointerCapture(d.pointerId))}),e.addEventListener("pointermove",d=>{if(n!==d.pointerId)return;const h=d.clientX-i,u=d.clientY-s;if(!l&&Math.hypot(h,u)>Dt&&(l=!0,e.classList.add("is-dragging"),this.menuOpen&&this.setMenuOpen(!1)),!l)return;const m=this.getSafeInsets(),y=Ne(r+h,o+u,window.innerWidth,window.innerHeight,m);e.style.left=`${y.x}px`,e.style.top=`${y.y}px`});const c=(d,h)=>{if(n===d.pointerId)if(n=null,e.classList.remove("is-dragging"),e.hasPointerCapture(d.pointerId)&&e.releasePointerCapture(d.pointerId),l){const u=this.getSafeInsets(),m=parseFloat(e.style.left)||0,y=parseFloat(e.style.top)||0,b=Math.max(1,window.innerWidth-O-u.left-u.right),$=Math.max(1,window.innerHeight-O-u.top-u.bottom);this.fabPos={xRatio:Math.min(1,Math.max(0,(m-u.left)/b)),yRatio:Math.min(1,Math.max(0,(y-u.top)/$))},this.saveFabPosition()}else h||this.setMenuOpen(!this.menuOpen)};e.addEventListener("pointerup",d=>c(d,!1)),e.addEventListener("pointercancel",d=>c(d,!0)),t?.addEventListener("click",()=>this.setMenuOpen(!1)),this.root.querySelector("#gr-btn-resume")?.addEventListener("click",()=>{this.paused&&this.setPaused(!1),this.setMenuOpen(!1)}),this.root.querySelector("#gr-btn-pause")?.addEventListener("click",()=>{this.setPaused(!0)}),this.root.querySelector("#gr-btn-restart")?.addEventListener("click",()=>{if(this.iframe){this.iframe.srcdoc=He(),this.paused=!1;const d=this.root.querySelector("#gr-btn-pause");d&&(d.disabled=!1)}this.setMenuOpen(!1)}),this.root.querySelector("#gr-btn-exit")?.addEventListener("click",()=>{this.setMenuOpen(!1),this.exit()})}async exit(){if(!this.activeGame)return;this.postEvent("pause"),await new Promise(n=>setTimeout(n,120));const e=Math.max(0,Math.round((Date.now()-this.startedWallMs)/1e3)),t={...this.activeGame,playtimeSec:(this.activeGame.playtimeSec||0)+e,lastPlayedAt:Date.now()};window.removeEventListener("message",this.onMessageBound),document.removeEventListener("visibilitychange",this.onVisibilityBound),window.removeEventListener("resize",this.onResizeBound),this.iframe&&(this.iframe.removeAttribute("srcdoc"),this.iframe.remove(),this.iframe=null),this.root.innerHTML="",this.activeGame=null,this.sessionToken="",document.body.classList.remove("player-expanded-lock"),await ie(t),this.callbacks.onExit(t)}updateOrientationBanner(){const e=this.root.querySelector("#gr-rotate-banner");if(!e||!this.activeGame)return;const t=this.activeGame.manifest.orientation==="landscape",n=window.innerHeight>window.innerWidth;e.classList.toggle("hidden",!(t&&n))}async sendGameFiles(){const e=this.activeGame,t=this.iframe;if(!(!e||!t?.contentWindow))try{const n=await It(e.id,e.installDir);if(this.activeGame!==e||this.iframe!==t||!t.contentWindow)return;t.contentWindow.postMessage({protocol:Q,type:"load",token:this.sessionToken,entry:e.manifest.entry,files:n},"*")}catch(n){console.error("[FlightOS] Could not read game files from storage:",n),alert("Không đọc được tệp game trong bộ nhớ. Hãy cài lại game này."),this.exit()}}postEvent(e){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:Q,token:this.sessionToken,type:"event",event:e},"*")}postResponse(e,t,n,i){this.iframe?.contentWindow&&this.iframe.contentWindow.postMessage({protocol:Q,token:this.sessionToken,type:"response",requestId:e,ok:t,result:n,error:i},"*")}async handleMessage(e){if(!this.activeGame||!this.iframe||e.source!==this.iframe.contentWindow)return;const t=e.data;if(t&&typeof t=="object"&&t.protocol===Q&&t.type==="loader-ready"){await this.sendGameFiles();return}if(t&&typeof t=="object"&&t.protocol===Q&&t.type==="loader-error"){console.error("[FlightOS] Game loader error:",t.error);return}const n=Ut(e.data,this.sessionToken);if(!n)return;const i=this.activeGame.id,s=this.activeGame.manifest.saveVersion||1;try{if(n.action==="ready"){this.activeGame.runtimeVerifiedAt=Date.now(),await ie(this.activeGame),this.postResponse(n.requestId,!0,{hosted:!0,sdkVersion:1,settings:{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1},capabilities:{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)}});return}if(n.action==="save"){const r=String(n.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=JSON.stringify(n.payload.data??null);if(o.length>Ot){this.postResponse(n.requestId,!1,void 0,"Save payload exceeds 2 MB limit.");return}const l=Date.now();await ze({key:`${i}::${r}`,gameId:i,slot:r,saveVersion:s,savedAt:l,sizeBytes:o.length,data:n.payload.data??null}),this.postResponse(n.requestId,!0,{ok:!0,slot:r,savedAt:l});return}if(n.action==="load"){const r=String(n.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto",o=await ot(i,r);this.postResponse(n.requestId,!0,o?o.data:null);return}if(n.action==="listSaves"){const r=await Be(i);this.postResponse(n.requestId,!0,r.map(o=>({slot:o.slot,savedAt:o.savedAt,saveVersion:o.saveVersion,sizeBytes:o.sizeBytes})));return}if(n.action==="deleteSave"){const r=String(n.payload.slot||"auto").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48)||"auto";await lt(i,r),this.postResponse(n.requestId,!0,{ok:!0});return}if(n.action==="getSettings"){this.postResponse(n.requestId,!0,{reducedEffects:!1,targetFPS:this.activeGame.manifest.recommendedFPS||30,muted:!1});return}if(n.action==="getCapabilities"){this.postResponse(n.requestId,!0,{offline:!0,touch:navigator.maxTouchPoints>0,dpr:Math.min(window.devicePixelRatio||1,2)});return}if(n.action==="reportAchievement"){const r=String(n.payload.id||"").slice(0,64);if(r){const o=new Set(this.activeGame.achievements||[]);o.add(r),this.activeGame.achievements=Array.from(o),await ie(this.activeGame)}this.postResponse(n.requestId,!0,{ok:!0,id:r});return}if(n.action==="exit"){this.postResponse(n.requestId,!0,{ok:!0}),this.exit();return}this.postResponse(n.requestId,!1,void 0,`Unknown SDK action: ${n.action}`)}catch(r){this.postResponse(n.requestId,!1,void 0,r instanceof Error?r.message:String(r))}}}class Ht{state="IDLE";activePointerId=null;downX=0;downY=0;downSide="center";movedTooFar=!1;holdTimer=null;singleTapTimer=null;seekBurstTimer=null;lastTapTime=0;lastTapSide=null;seekBurstSide=null;seekAccumulatedSec=0;savedPlaybackRate=1;seekStepSec;doubleTapWindowMs;seekBurstWindowMs;holdDelayMs;holdMoveTolerancePx;holdSpeedRate;callbacks;constructor(e,t={}){this.callbacks=e,this.seekStepSec=t.seekStepSec??10,this.doubleTapWindowMs=t.doubleTapWindowMs??250,this.seekBurstWindowMs=t.seekBurstWindowMs??750,this.holdDelayMs=t.holdDelayMs??260,this.holdMoveTolerancePx=t.holdMoveTolerancePx??16,this.holdSpeedRate=t.holdSpeedRate??2}getState(){return this.state}classifySide(e,t,n){if(n<=0)return"center";const i=(e-t)/n;return i<.36?"left":i>.64?"right":"center"}handlePointerDown(e,t,n,i,s,r=Date.now()){this.activePointerId!==null&&this.activePointerId!==e||(this.activePointerId=e,this.downX=t,this.downY=n,this.movedTooFar=!1,this.downSide=this.classifySide(t,i,s),!(this.state==="SEEK_BURST"&&this.downSide===this.seekBurstSide)&&(this.state="POINTER_DOWN",this.clearHoldTimer(),this.holdTimer=setTimeout(()=>{this.state==="POINTER_DOWN"&&!this.movedTooFar&&(this.clearSingleTapTimer(),this.clearSeekBurst(),this.savedPlaybackRate=this.callbacks.getCurrentPlaybackRate(),this.state="HOLD_2X",this.callbacks.onHoldSpeedStart(this.holdSpeedRate))},this.holdDelayMs)))}handlePointerMove(e,t,n){if(this.activePointerId!==e)return;Math.hypot(t-this.downX,n-this.downY)>this.holdMoveTolerancePx&&(this.movedTooFar=!0,this.state==="POINTER_DOWN"&&this.clearHoldTimer())}handlePointerUp(e,t=Date.now()){if(this.activePointerId!==e)return;if(this.activePointerId=null,this.clearHoldTimer(),this.state==="HOLD_2X"){this.endHoldSpeed();return}if(this.movedTooFar){this.state="IDLE";return}const n=this.downSide;if(this.state==="SEEK_BURST"&&this.seekBurstSide&&n===this.seekBurstSide){const i=n==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec+=i,this.callbacks.onDoubleTapSeek(n,this.seekAccumulatedSec,i),this.armSeekBurstTimer(),this.lastTapTime=t,this.lastTapSide=n;return}if((n==="left"||n==="right")&&this.lastTapSide===n&&t-this.lastTapTime<=this.doubleTapWindowMs){this.clearSingleTapTimer(),this.state="SEEK_BURST",this.seekBurstSide=n;const i=n==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec=i,this.callbacks.onDoubleTapSeek(n,this.seekAccumulatedSec,i),this.armSeekBurstTimer(),this.lastTapTime=t,this.lastTapSide=n;return}this.lastTapTime=t,this.lastTapSide=n,this.state="IDLE",n==="center"?(this.clearSingleTapTimer(),this.callbacks.onSingleTap()):(this.clearSingleTapTimer(),this.singleTapTimer=setTimeout(()=>{this.singleTapTimer=null,this.state==="IDLE"&&this.callbacks.onSingleTap()},this.doubleTapWindowMs))}handleCancel(){this.activePointerId=null,this.clearHoldTimer(),this.clearSingleTapTimer(),this.state==="HOLD_2X"?this.endHoldSpeed():(this.clearSeekBurst(),this.state="IDLE")}dispose(){this.handleCancel()}endHoldSpeed(){const e=this.savedPlaybackRate;this.state="IDLE",this.lastTapTime=0,this.lastTapSide=null,this.callbacks.onHoldSpeedEnd(e)}armSeekBurstTimer(){this.seekBurstTimer!==null&&clearTimeout(this.seekBurstTimer),this.seekBurstTimer=setTimeout(()=>{this.clearSeekBurst(),this.state="IDLE"},this.seekBurstWindowMs)}clearSeekBurst(){this.seekBurstTimer!==null&&(clearTimeout(this.seekBurstTimer),this.seekBurstTimer=null),this.seekBurstSide!==null&&(this.seekBurstSide=null,this.seekAccumulatedSec=0,this.callbacks.onSeekBurstEnd?.())}clearHoldTimer(){this.holdTimer!==null&&(clearTimeout(this.holdTimer),this.holdTimer=null)}clearSingleTapTimer(){this.singleTapTimer!==null&&(clearTimeout(this.singleTapTimer),this.singleTapTimer=null)}}const v={gamepad:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',video:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',videoTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',importTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',importBig:'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',check:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',settings:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',home:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',gamepadTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',plane:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>',user:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',back:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',lock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',unlock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-1.9"/></svg>',play:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l13 7-13 7z"/></svg>',pause:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg>',star:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',starFilled:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#FFB347" stroke="#FFB347" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',search:'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',warn:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18.2A2 2 0 003.5 21h17a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'};function qt(a){const e=a.replace(/^\uFEFF/,"").replace(/\r\n/g,`
`);return e.trimStart().startsWith("WEBVTT")?e:`WEBVTT

${e.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2").trimStart()}`}const zt=[.25,.5,.75,1,1.25,1.5,1.75,2,2.5,3],jt=[{label:"Tắt",minutes:0},{label:"15 phút",minutes:15},{label:"30 phút",minutes:30},{label:"45 phút",minutes:45},{label:"60 phút",minutes:60},{label:"Hết video này",minutes:-1}];class Gt{root;callbacks;settings;overlayRoot;videoEl;gestureLayer;controlsOverlay;seekInput;timeCurrentEl;timeRemSpeedEl;playBtn;seekBackBtn;seekFwdBtn;speedBtn;subBtn;fitBtn;sleepBtn;lockBtn;titleEl;holdPill;seekPillLeft;seekPillRight;errorBanner;quickMenu;subFileInput;gestures;currentRecord=null;currentObjectUrl=null;currentSubUrl=null;controlsVisible=!0;controlsLocked=!1;isFillMode=!1;isScrubbing=!1;hideControlsTimer=null;sleepTimer=null;sleepModeMinutes=0;lastSavedTime=-1;lastSaveWallMs=0;loadStartMs=0;firstFrameRecorded=!1;pendingResumeSec=0;constructor(e,t,n){this.root=e,this.settings=t,this.callbacks=n,this.root.innerHTML=`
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
              <button type="button" class="vp-circle-btn" data-role="back" aria-label="Quay lại">${v.back}</button>
              <div class="vp-title">Chưa chọn video</div>
              <button type="button" class="vp-circle-btn" data-role="more" title="Tùy chọn nâng cao" aria-label="Tùy chọn">⋯</button>
              <button type="button" class="vp-circle-btn" data-role="lock" aria-label="Khóa điều khiển">${v.unlock}</button>
            </div>

            <div class="vp-center">
              <button type="button" class="vp-seek-circle" data-role="seek-back" aria-label="Lùi">−${t.seekStepSec}</button>
              <button type="button" class="vp-play-circle" data-role="play" aria-label="Phát hoặc tạm dừng">${v.play}</button>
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
    `,this.overlayRoot=this.root.querySelector(".vp-overlay"),this.videoEl=this.root.querySelector(".vp-video"),this.gestureLayer=this.root.querySelector(".vp-gesture-layer"),this.controlsOverlay=this.root.querySelector(".vp-controls"),this.seekInput=this.root.querySelector('[data-role="seek"]'),this.timeCurrentEl=this.root.querySelector('[data-role="time-current"]'),this.timeRemSpeedEl=this.root.querySelector('[data-role="time-rem-speed"]'),this.playBtn=this.root.querySelector('[data-role="play"]'),this.seekBackBtn=this.root.querySelector('[data-role="seek-back"]'),this.seekFwdBtn=this.root.querySelector('[data-role="seek-fwd"]'),this.speedBtn=this.root.querySelector('[data-role="speed"]'),this.subBtn=this.root.querySelector('[data-role="sub"]'),this.fitBtn=this.root.querySelector('[data-role="fit"]'),this.sleepBtn=this.root.querySelector('[data-role="sleep"]'),this.lockBtn=this.root.querySelector('[data-role="lock"]'),this.titleEl=this.root.querySelector(".vp-title"),this.holdPill=this.root.querySelector(".vp-hold-pill"),this.seekPillLeft=this.root.querySelector(".vp-seek-left"),this.seekPillRight=this.root.querySelector(".vp-seek-right"),this.errorBanner=this.root.querySelector(".vp-error-banner"),this.quickMenu=this.root.querySelector('[data-role="quick-menu"]'),this.subFileInput=this.root.querySelector('[data-role="sub-file"]');const i=this.videoEl;"preservesPitch"in i&&(i.preservesPitch=!0),"webkitPreservesPitch"in i&&(i.webkitPreservesPitch=!0),this.initGestureController(),this.bindEvents()}updateSettings(e){this.settings=e,this.seekBackBtn.textContent=`−${e.seekStepSec}`,this.seekFwdBtn.textContent=`+${e.seekStepSec}`,this.holdPill.textContent=`${e.holdSpeedRate}x khi giữ tay`,this.gestures.dispose(),this.initGestureController()}isOpen(){return!this.overlayRoot.classList.contains("hidden")}loadFile(e,t){this.releaseCurrentMedia(),this.currentRecord=t,this.pendingResumeSec=t.currentTimeSec>1?t.currentTimeSec:0,this.lastSavedTime=t.currentTimeSec,this.firstFrameRecorded=!1,this.loadStartMs=performance.now(),this.errorBanner.classList.add("hidden"),this.errorBanner.textContent="",this.titleEl.textContent=t.title,this.overlayRoot.classList.remove("hidden"),document.body.classList.add("player-expanded-lock");const n=URL.createObjectURL(e);this.currentObjectUrl=n,this.videoEl.src=n;const i=this.settings.rememberPlaybackRate&&(t.playbackRate||this.settings.defaultPlaybackRate)||1;this.videoEl.playbackRate=i,this.speedBtn.textContent=`Tốc độ ${i}x`,t.subtitleVtt&&this.attachSubtitleTrack(t.subtitleVtt,t.subtitleLabel||"Phụ đề"),this.videoEl.load(),this.setControlsVisible(!0),this.callbacks.onMetricsUpdate({playbackError:null,timeToFirstFrameMs:null}),this.videoEl.play().catch(()=>{this.setControlsVisible(!0)})}close(){this.releaseCurrentMedia(),this.clearSleepTimer(),this.closeQuickMenu(),this.overlayRoot.classList.add("hidden"),document.body.classList.remove("player-expanded-lock"),this.callbacks.onClose?.()}releaseCurrentMedia(){this.flushProgress(!0),this.gestures.handleCancel(),this.videoEl.pause(),this.videoEl.removeAttribute("src"),this.clearSubtitleTrack(),this.videoEl.load(),this.currentObjectUrl&&(URL.revokeObjectURL(this.currentObjectUrl),this.currentObjectUrl=null),this.currentRecord=null}async runSeekTest(){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration)||this.videoEl.duration<2)return{ok:!1,detail:"Cần mở video dài >= 2 giây trước khi thử tua."};const e=this.videoEl.duration,t=Math.max(0,Math.min(e-1.5,e*.85)),n=this.videoEl.currentTime,i=s=>new Promise((r,o)=>{const l=performance.now(),c=window.setTimeout(()=>{u(),o(new Error(`Tua tới ${q(s)} quá thời gian (>8s)`))},8e3),d=()=>{u(),r(Math.round(performance.now()-l))},h=()=>{u(),o(new Error("Lỗi video khi thử tua"))},u=()=>{window.clearTimeout(c),this.videoEl.removeEventListener("seeked",d),this.videoEl.removeEventListener("error",h)};this.videoEl.addEventListener("seeked",d,{once:!0}),this.videoEl.addEventListener("error",h,{once:!0}),this.videoEl.currentTime=s});try{const s=await i(t),r=await i(n),o=`Tua 85%: ${s} ms | Quay lại: ${r} ms`;return this.callbacks.onMetricsUpdate({seekTestResult:o,seekTestStatus:"PASS"}),{ok:!0,detail:o}}catch(s){const r=s instanceof Error?s.message:String(s);return this.callbacks.onMetricsUpdate({seekTestResult:r,seekTestStatus:"FAIL"}),{ok:!1,detail:r}}}initGestureController(){this.gestures=new Ht({onSingleTap:()=>{if(!this.quickMenu.classList.contains("hidden")){this.closeQuickMenu();return}if(this.controlsLocked){this.setControlsVisible(!0),this.scheduleControlsHide();return}this.setControlsVisible(!this.controlsVisible)},onDoubleTapSeek:(e,t,n)=>{this.controlsLocked||(this.seekBy(n),this.showSeekFeedback(e,t))},onSeekBurstEnd:()=>{this.seekPillLeft.classList.add("hidden"),this.seekPillRight.classList.add("hidden")},onHoldSpeedStart:e=>{this.controlsLocked||!this.videoEl.src||(this.videoEl.playbackRate=e,this.holdPill.textContent=`${e}x khi giữ tay`,this.holdPill.classList.remove("hidden"))},onHoldSpeedEnd:e=>{this.videoEl.playbackRate=e,this.speedBtn.textContent=`Tốc độ ${e}x`,this.holdPill.classList.add("hidden"),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)},getCurrentPlaybackRate:()=>this.videoEl.playbackRate||1},{seekStepSec:this.settings.seekStepSec,holdSpeedRate:this.settings.holdSpeedRate})}bindEvents(){this.gestureLayer.addEventListener("contextmenu",t=>t.preventDefault()),this.gestureLayer.addEventListener("pointerdown",t=>{if(t.button!==0&&t.pointerType==="mouse")return;const n=this.gestureLayer.getBoundingClientRect();this.gestures.handlePointerDown(t.pointerId,t.clientX,t.clientY,n.left,n.width)}),this.gestureLayer.addEventListener("pointermove",t=>{this.gestures.handlePointerMove(t.pointerId,t.clientX,t.clientY)}),this.gestureLayer.addEventListener("pointerup",t=>{this.gestures.handlePointerUp(t.pointerId)}),this.gestureLayer.addEventListener("pointercancel",()=>this.gestures.handleCancel()),this.gestureLayer.addEventListener("touchcancel",()=>this.gestures.handleCancel()),window.addEventListener("blur",()=>this.gestures.handleCancel()),document.addEventListener("visibilitychange",()=>{document.hidden&&(this.gestures.handleCancel(),this.flushProgress(!0))}),window.addEventListener("pagehide",()=>{this.gestures.handleCancel(),this.flushProgress(!0)}),this.root.querySelector('[data-role="back"]')?.addEventListener("click",t=>{t.stopPropagation(),this.close()}),this.playBtn.addEventListener("click",t=>{t.stopPropagation(),!(this.controlsLocked||!this.videoEl.src)&&(this.videoEl.paused?this.videoEl.play().catch(()=>{}):this.videoEl.pause())}),this.seekBackBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked||this.seekBy(-this.settings.seekStepSec)}),this.seekFwdBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked||this.seekBy(this.settings.seekStepSec)}),this.lockBtn.addEventListener("click",t=>{t.stopPropagation(),this.controlsLocked=!this.controlsLocked,this.lockBtn.innerHTML=this.controlsLocked?v.lock:v.unlock,this.controlsOverlay.classList.toggle("vp-locked",this.controlsLocked),this.closeQuickMenu()}),this.fitBtn.addEventListener("click",t=>{t.stopPropagation(),this.isFillMode=!this.isFillMode,this.videoEl.style.objectFit=this.isFillMode?"cover":"contain",this.fitBtn.textContent=this.isFillMode?"Lấp đầy":"Vừa khung"}),this.speedBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSpeedMenu()}),this.sleepBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSleepMenu()}),this.subBtn.addEventListener("click",t=>{t.stopPropagation(),this.openSubtitleMenu()}),this.root.querySelector('[data-role="more"]')?.addEventListener("click",t=>{t.stopPropagation(),this.openMoreMenu()}),this.subFileInput.addEventListener("change",async()=>{const t=this.subFileInput.files?.[0];if(!t)return;const n=await t.text(),i=qt(n);this.attachSubtitleTrack(i,t.name),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{subtitleVtt:i,subtitleLabel:t.name}),this.closeQuickMenu()}),this.seekInput.addEventListener("input",()=>{this.isScrubbing=!0,this.updateTimeLabels(Number(this.seekInput.value),this.videoEl.duration||0)}),this.seekInput.addEventListener("change",()=>{const t=Number(this.seekInput.value);Number.isFinite(t)&&(this.videoEl.currentTime=t),this.isScrubbing=!1,this.flushProgress(!0)}),this.videoEl.addEventListener("loadedmetadata",()=>{const t=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:0;this.seekInput.max=String(t||100),this.pendingResumeSec>1&&t>0&&this.pendingResumeSec<t-2&&(this.videoEl.currentTime=this.pendingResumeSec),this.pendingResumeSec=0;const n=this.detectCodecInfo();this.callbacks.onMetricsUpdate({videoDurationSec:t,videoWidth:this.videoEl.videoWidth||null,videoHeight:this.videoEl.videoHeight||null,codecInfo:n}),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{durationSec:t,width:this.videoEl.videoWidth||null,height:this.videoEl.videoHeight||null,codecInfo:n,offlineVerifiedAt:Date.now()}),this.updateTimeLabels(this.videoEl.currentTime,t)});const e=()=>{if(this.firstFrameRecorded||this.loadStartMs<=0)return;this.firstFrameRecorded=!0;const t=Math.max(1,Math.round(performance.now()-this.loadStartMs));this.callbacks.onMetricsUpdate({timeToFirstFrameMs:t,lastSuccessfulPlaybackAt:Date.now()})};this.videoEl.addEventListener("loadeddata",e),this.videoEl.addEventListener("playing",()=>{e(),this.playBtn.innerHTML=v.pause,this.scheduleControlsHide()}),this.videoEl.addEventListener("pause",()=>{this.playBtn.innerHTML=v.play,this.flushProgress(!0),this.setControlsVisible(!0)}),this.videoEl.addEventListener("timeupdate",()=>{this.isScrubbing||(this.seekInput.value=String(this.videoEl.currentTime||0),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)),this.flushProgress(!1)}),this.videoEl.addEventListener("ended",()=>{this.playBtn.innerHTML=v.play;const t=this.currentRecord?.id;if(this.flushProgress(!0,!0),this.sleepModeMinutes===-1){this.clearSleepTimer(),this.setControlsVisible(!0);return}this.settings.autoplayNext&&t&&this.callbacks.onRequestNext?this.callbacks.onRequestNext(t):this.setControlsVisible(!0)}),this.videoEl.addEventListener("error",()=>{const t=this.videoEl.error,n=t?`MediaError mã ${t.code}${t.message?`: ${t.message}`:""}`:"Không thể giải mã hoặc phát video này.";this.errorBanner.textContent=`Lỗi phát video: ${n}`,this.errorBanner.classList.remove("hidden"),this.callbacks.onMetricsUpdate({playbackError:n})})}openSpeedMenu(){const e=this.videoEl.playbackRate||1;this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tốc độ phát</div>
      <div class="vp-menu-grid">
        ${zt.map(t=>`<button type="button" class="vp-menu-chip ${t===e?"active":""}" data-rate="${t}">${t}x</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-rate]").forEach(t=>{t.addEventListener("click",n=>{n.stopPropagation();const i=Number(t.dataset.rate)||1;this.videoEl.playbackRate=i,this.speedBtn.textContent=`Tốc độ ${i}x`,this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0),this.flushProgress(!0),this.closeQuickMenu()})})}openSleepMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Hẹn giờ ngủ</div>
      <div class="vp-menu-list">
        ${jt.map(e=>`<button type="button" class="vp-menu-item ${this.sleepModeMinutes===e.minutes?"active":""}" data-mins="${e.minutes}">${e.label}</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-mins]").forEach(e=>{e.addEventListener("click",t=>{t.stopPropagation();const n=Number(e.dataset.mins);this.setSleepTimer(n),this.closeQuickMenu()})})}openSubtitleMenu(){const e=Array.from(this.videoEl.textTracks),t=e.some(n=>n.mode==="showing");this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Phụ đề (.vtt / .srt)</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item ${t?"":"active"}" data-sub-act="off">Tắt phụ đề</button>
        ${e.map((n,i)=>`<button type="button" class="vp-menu-item ${n.mode==="showing"?"active":""}" data-sub-idx="${i}">${n.label||`Phụ đề #${i+1}`}</button>`).join("")}
        <button type="button" class="vp-menu-item" data-sub-act="load">+ Chọn tệp .vtt / .srt từ Tệp</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelector('[data-sub-act="off"]')?.addEventListener("click",n=>{n.stopPropagation();for(const i of Array.from(this.videoEl.textTracks))i.mode="disabled";this.subBtn.textContent="Phụ đề",this.closeQuickMenu()}),this.quickMenu.querySelector('[data-sub-act="load"]')?.addEventListener("click",n=>{n.stopPropagation(),this.subFileInput.value="",this.subFileInput.click()}),this.quickMenu.querySelectorAll("[data-sub-idx]").forEach(n=>{n.addEventListener("click",i=>{i.stopPropagation();const s=Number(n.dataset.subIdx);Array.from(this.videoEl.textTracks).forEach((r,o)=>{r.mode=o===s?"showing":"disabled"}),this.subBtn.textContent="Phụ đề: Bật",this.closeQuickMenu()})})}openMoreMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tùy chọn nâng cao</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item" data-more="prev">Video trước</button>
        <button type="button" class="vp-menu-item" data-more="next">Video tiếp theo</button>
        <button type="button" class="vp-menu-item" data-more="restart">Phát lại từ đầu</button>
        <button type="button" class="vp-menu-item" data-more="native-fs">Toàn màn hình gốc (iOS)</button>
        <button type="button" class="vp-menu-item" data-more="seek-test">Chạy kiểm tra tua 85% (Probe)</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-more]").forEach(e=>{e.addEventListener("click",async t=>{t.stopPropagation();const n=e.dataset.more;if(this.closeQuickMenu(),n==="prev"&&this.currentRecord)this.callbacks.onRequestPrev?.(this.currentRecord.id);else if(n==="next"&&this.currentRecord)this.callbacks.onRequestNext?.(this.currentRecord.id);else if(n==="restart")this.videoEl.currentTime=0,this.videoEl.play().catch(()=>{});else if(n==="native-fs"){const i=this.videoEl;typeof i.webkitEnterFullscreen=="function"?i.webkitEnterFullscreen():typeof this.videoEl.requestFullscreen=="function"&&this.videoEl.requestFullscreen().catch(()=>{})}else if(n==="seek-test"){const i=await this.runSeekTest();alert(i.ok?`Kiểm tra tua thành công:
${i.detail}`:`Kiểm tra tua lỗi:
${i.detail}`)}})})}closeQuickMenu(){this.quickMenu.classList.add("hidden")}setSleepTimer(e){if(this.clearSleepTimer(),this.sleepModeMinutes=e,e===0){this.sleepBtn.textContent="Hẹn giờ ngủ";return}if(e===-1){this.sleepBtn.textContent="Ngủ: Hết video";return}this.sleepBtn.textContent=`Ngủ: ${e}p`,this.sleepTimer=setTimeout(()=>{this.videoEl.pause(),this.clearSleepTimer()},e*6e4)}clearSleepTimer(){this.sleepTimer&&(clearTimeout(this.sleepTimer),this.sleepTimer=null),this.sleepModeMinutes=0,this.sleepBtn.textContent="Hẹn giờ ngủ"}attachSubtitleTrack(e,t){this.clearSubtitleTrack();const n=new Blob([e],{type:"text/vtt;charset=utf-8"});this.currentSubUrl=URL.createObjectURL(n);const i=document.createElement("track");i.kind="subtitles",i.label=t,i.srclang="vi",i.src=this.currentSubUrl,i.default=!0,this.videoEl.appendChild(i),i.track.mode="showing",this.subBtn.textContent="Phụ đề: Bật"}clearSubtitleTrack(){this.videoEl.querySelectorAll("track").forEach(e=>e.remove()),this.currentSubUrl&&(URL.revokeObjectURL(this.currentSubUrl),this.currentSubUrl=null),this.subBtn.textContent="Phụ đề"}detectCodecInfo(){const e=this.currentRecord?.mimeType||"video/mp4",t=this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),n=this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"'),i=this.videoEl.videoWidth&&this.videoEl.videoHeight?`${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`:"không rõ";return`${e} (${i}) | H.264:${t||"no"} HEVC:${n||"no"}`}seekBy(e){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration))return;const t=Math.max(0,Math.min(this.videoEl.duration,this.videoEl.currentTime+e));this.videoEl.currentTime=t,this.seekInput.value=String(t),this.updateTimeLabels(t,this.videoEl.duration),this.flushProgress(!0)}showSeekFeedback(e,t){const n=e==="left"?this.seekPillLeft:this.seekPillRight;(e==="left"?this.seekPillRight:this.seekPillLeft).classList.add("hidden"),n.textContent=`${t>0?"+":"−"}${Math.abs(t)}s`,n.classList.remove("hidden")}updateTimeLabels(e,t){this.timeCurrentEl.textContent=`${q(e)} / ${q(t)}`;const n=this.videoEl.playbackRate||1,i=Math.max(0,(Number.isFinite(t)?t:0)-e),s=i/n;this.timeRemSpeedEl.textContent=i>0?n!==1?`Còn ${q(s)} (${n}x)`:`Còn ${q(i)}`:""}setControlsVisible(e){this.controlsVisible=e,this.controlsOverlay.dataset.visible=String(e),e&&!this.videoEl.paused?this.scheduleControlsHide():this.hideControlsTimer&&(clearTimeout(this.hideControlsTimer),this.hideControlsTimer=null)}scheduleControlsHide(){this.hideControlsTimer&&clearTimeout(this.hideControlsTimer),this.hideControlsTimer=setTimeout(()=>{!this.videoEl.paused&&!this.isScrubbing&&this.quickMenu.classList.contains("hidden")&&(this.controlsVisible=!1,this.controlsOverlay.dataset.visible="false")},3200)}flushProgress(e,t=!1){if(!this.currentRecord||this.currentRecord.storageMode==="direct-files")return;const n=Date.now(),i=this.videoEl.currentTime||0;if(!e&&(n-this.lastSaveWallMs<3e3||Math.abs(i-this.lastSavedTime)<1))return;this.lastSaveWallMs=n,this.lastSavedTime=i;const s=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:this.currentRecord.durationSec??0,r=t||s>0&&i/s>=.92;this.callbacks.onProgressSave(this.currentRecord.id,{currentTimeSec:t?0:i,playbackRate:this.videoEl.playbackRate||1,watched:r,lastPlayedAt:n})}}const Ke={seekStepSec:10,holdSpeedRate:2,autoplayNext:!0,rememberPlaybackRate:!0,defaultPlaybackRate:1,pureBlackBg:!1,lockUpdatesDuringFlight:!0,airplaneModeConfirmedAt:null,physicalDeviceConfirmedAt:null};function Vt(){const a=new Date;a.setMinutes(0,0,0);const e=n=>String(n).padStart(2,"0");return{fromAirport:"SGN",toAirport:"JFK",departureIso:`${a.getFullYear()}-${e(a.getMonth()+1)}-${e(a.getDate())}T${e(a.getHours())}:${e(a.getMinutes())}`,durationMinutes:1320,destUtcOffsetHours:-5}}function Ye(a,e=Date.now()){const t=Date.parse(a.departureIso);if(!Number.isFinite(t)||a.durationMinutes<=0)return{configured:!1,status:"unconfigured",elapsedMinutes:0,remainingMinutes:0,progressPercent:0,estimatedArrivalLocal:"--:--",estimatedArrivalDest:"--:--"};const n=a.durationMinutes*6e4,i=t+n;let s,r=0,o=n;e<t?(s="not_started",r=0,o=n):e>=i?(s="arrived",r=n,o=0):(s="in_flight",r=e-t,o=i-e);const l=Math.max(0,Math.min(100,r/n*100)),c=new Date(i),d=b=>String(b).padStart(2,"0"),h=`${d(c.getHours())}:${d(c.getMinutes())}`,u=i+a.destUtcOffsetHours*36e5,m=new Date(u),y=`${d(m.getUTCHours())}:${d(m.getUTCMinutes())} (UTC${a.destUtcOffsetHours>=0?"+":""}${a.destUtcOffsetHours})`;return{configured:!0,status:s,elapsedMinutes:Math.floor(r/6e4),remainingMinutes:Math.ceil(o/6e4),progressPercent:l,estimatedArrivalLocal:h,estimatedArrivalDest:y}}function ae(a){const e=Math.max(0,Math.round(a)),t=Math.floor(e/60),n=e%60;return`${t}:${String(n).padStart(2,"0")}`}function V(a){const e=Math.max(0,Math.round(a)),t=Math.floor(e/3600),n=Math.floor(e%3600/60);return t>0?`${t} giờ ${n} phút`:n>0?`${n} phút`:`${e} giây`}const B={selectedVideoSizeBytes:null,importedVideoSizeBytes:null,importDurationMs:null,importThroughputMBps:null,videoDurationSec:null,videoWidth:null,videoHeight:null,codecInfo:null,timeToFirstFrameMs:null,playbackError:null,seekTestResult:null,seekTestStatus:"UNTESTED",lastSuccessfulPlaybackAt:null};let _="video",G="library",D="flight",Z="recent",W="date",Pe="",K=!1;const A=new Set;let pe=!1,xe=1,P={...Ke},R=Vt(),E=[],j=[],Te="",me=!1,k={total:0,verifiedFiles:0,runtimeVerified:0,incomplete:0,totalBytes:0},Y={active:!1,text:"",percent:0},ue=null,x=null,fe=0,he=null,Xe,w={active:!1,fileName:"",percent:0,writtenBytes:0,totalBytes:0,throughputMBps:0,warning:""},X,Ee=null;function Wt(a){return a==="REQUIRES PHYSICAL DEVICE TEST"?"badge-PHYSICAL":`badge-${a}`}function Je(){document.documentElement.dataset.oled=String(P.pureBlackBg)}async function ce(a){P={...P,...a},Je(),X?.updateSettings(P),await qe("flightos_settings",P)}async function _t(a){R={...R,...a},await qe("flightos_flight_config",R)}function J(){return E.filter(a=>a.importState==="Ready")}function Me(){const a=J(),e=Pe.trim().toLowerCase();return a.filter(n=>e&&!`${n.title} ${n.fileName} ${n.playlist||""} ${n.channel||""} ${n.category||""}`.toLowerCase().includes(e)?!1:Z==="unwatched"?!n.watched:Z==="favorites"?!!n.favorite:Z==="playlists"?!!n.playlist:Z==="channels"?!!n.channel:!0).sort((n,i)=>W==="title"?n.title.localeCompare(i.title,"vi"):W==="duration"?(i.durationSec??0)-(n.durationSec??0):W==="size"?(i.importedSizeBytes||i.sizeBytes)-(n.importedSizeBytes||n.sizeBytes):i.addedAt-n.addedAt)}function ve(){const a=J();let e=0,t=0,n=0;for(const i of a){const s=i.durationSec??0;e+=s,i.watched||(t+=Math.max(0,s-(i.currentTimeSec||0))),n+=i.importedSizeBytes||i.sizeBytes||0}return{count:a.length,totalDur:e,unwatchedDur:t,totalBytes:n}}async function se(){const a=J();let e=0;for(const t of a){if(!t.opfsPath)continue;const n=await ge(t.opfsPath);n&&n.size===(t.importedSizeBytes||t.sizeBytes)&&e++}return fe=e,e}async function $e(a){if(!a.opfsPath)return;const e=await ge(a.opfsPath);if(!e){alert("Không thể đọc tệp video từ OPFS. Hệ điều hành có thể đã dọn bộ nhớ tạm.");return}B.selectedVideoSizeBytes=a.sizeBytes,B.importedVideoSizeBytes=e.size,B.importDurationMs=a.importDurationMs,B.importThroughputMBps=a.importThroughputMbps,X.loadFile(e,a)}async function Kt(a){return new Promise(e=>{const t=URL.createObjectURL(a),n=document.createElement("video");n.muted=!0,n.playsInline=!0,n.preload="metadata";const i=r=>{URL.revokeObjectURL(t),n.removeAttribute("src"),n.load(),e(r)},s=window.setTimeout(()=>i(void 0),3500);n.onloadeddata=()=>{try{n.currentTime=Math.min(2,(n.duration||0)*.1)}catch{clearTimeout(s),i(void 0)}},n.onseeked=()=>{clearTimeout(s);try{const o=Math.round(n.videoHeight/Math.max(1,n.videoWidth)*320)||180,l=document.createElement("canvas");l.width=320,l.height=o;const c=l.getContext("2d");if(!c)return i(void 0);c.drawImage(n,0,0,320,o),i(l.toDataURL("image/jpeg",.65))}catch{i(void 0)}},n.onerror=()=>{clearTimeout(s),i(void 0)},n.src=t})}async function Yt(a){if(B.selectedVideoSizeBytes=a.size,x||(x=await z(B)),!x.opfs.available||!x.opfs.preferredMode){w.warning='Trình duyệt hiện tại không hỗ trợ OPFS. Hãy dùng "Phát trực tiếp từ Tệp (không sao chép)".',f();return}await Ge();const e=await je(),t=256*1024*1024;e.remainingBytes!==null&&a.size+t>e.remainingBytes?w.warning=`Cảnh báo: Video (${T(a.size)}) gần vượt dung lượng trống ước tính (${T(e.remainingBytes)}). Đang thử nhập an toàn...`:w.warning="Lưu ý: Tệp gốc trong ứng dụng Tệp của bạn không bao giờ bị tự động xóa.";const n=`vid_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,i={id:n,title:a.name.replace(/\.[^.]+$/,""),fileName:a.name,mimeType:a.type||"video/mp4",sizeBytes:a.size,importedSizeBytes:0,storageMode:x.opfs.preferredMode,opfsPath:null,importState:"Importing",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:P.defaultPlaybackRate||1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};await we(i),E=await C(),he=new AbortController,w.active=!0,w.fileName=a.name,w.percent=0,w.writtenBytes=0,w.totalBytes=a.size,w.throughputMBps=0,f();try{const s=await vt(a,n,x.opfs.preferredMode,l=>{w.percent=l.percent,w.writtenBytes=l.writtenBytes,w.totalBytes=l.totalBytes,w.throughputMBps=l.throughputMBps;const c=document.getElementById("live-import-bar"),d=document.getElementById("live-import-pct"),h=document.getElementById("live-import-meta");c&&(c.style.width=`${l.percent.toFixed(1)}%`),d&&(d.textContent=`${l.percent.toFixed(0)}%`),h&&(h.textContent=`${T(l.writtenBytes)} / ${T(l.totalBytes)} · ${l.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong`)},he.signal),r=await ge(s.opfsPath),o=r?await Kt(r):void 0;i.importState="Ready",i.opfsPath=s.opfsPath,i.importedSizeBytes=s.sizeBytes,i.importDurationMs=s.durationMs,i.importThroughputMbps=s.throughputMBps,i.thumbnailDataUrl=o,i.offlineVerifiedAt=Date.now(),await we(i),B.importedVideoSizeBytes=s.sizeBytes,B.importDurationMs=s.durationMs,B.importThroughputMBps=s.throughputMBps,w.active=!1,E=await C(),await se(),x=await z(B),G="library",f(),r&&X.loadFile(r,i)}catch(s){const r=s instanceof DOMException&&s.name==="AbortError";i.importState=r?"Cancelled":"Failed",await we(i),w.active=!1,w.warning=r?"Đã hủy nhập video. Dữ liệu tạm chưa hoàn tất đã được dọn sạch.":`Nhập thất bại: ${s instanceof Error?s.message:String(s)}`,E=await C(),x=await z(B),f()}finally{he=null}}function Xt(a){B.selectedVideoSizeBytes=a.size;const e={id:`direct_${Date.now()}`,title:`${a.name} (Phát trực tiếp)`,fileName:a.name,mimeType:a.type||"video/mp4",sizeBytes:a.size,importedSizeBytes:0,storageMode:"direct-files",opfsPath:null,importState:"Ready",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};X.loadFile(a,e)}function ye(){return`
    <div class="mode-switch" role="tablist" aria-label="Chế độ FlightOS">
      <button type="button" class="mode-btn ${_==="games"?"active-games":""}" data-mode="games">
        ${v.gamepad} Games
      </button>
      <button type="button" class="mode-btn ${_==="video"?"active-video":""}" data-mode="video">
        ${v.video} Video
      </button>
    </div>
  `}function Jt(){const a=J(),e=ve(),t=[...a].filter(o=>!o.watched&&o.currentTimeSec>2).sort((o,l)=>(l.lastPlayedAt??0)-(o.lastPlayedAt??0))[0],n=Me(),i=x?.storage.supported?T(x.storage.remainingBytes):"Chưa rõ",s=t?(()=>{const o=t.durationSec||0,l=o>0?Math.min(100,t.currentTimeSec/o*100):0,c=Math.max(0,o-t.currentTimeSec);return`
          <div class="eyebrow-muted">XEM TIẾP</div>
          <div class="hero-card" data-play-id="${g(t.id)}">
            <div class="hero-thumb">
              ${t.thumbnailDataUrl?`<img src="${t.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${v.videoTab}<span class="muted">${g(t.fileName)}</span></div>`}
              <span class="thumb-badge">${q(t.currentTimeSec)} / ${q(o)}</span>
            </div>
            <div class="progress-track"><div class="progress-fill-video" style="width:${l.toFixed(1)}%"></div></div>
            <div style="font-size:16px;font-weight:700;">${g(t.title)}</div>
            <div class="muted">
              Còn ${V(c)}
              ${t.height?` · ${t.height}p`:""}
              · ${T(t.importedSizeBytes||t.sizeBytes)}
            </div>
          </div>
        `})():"",r=n.length===0?`<div class="card" style="text-align:center;padding:24px 16px;">
           <div style="font-weight:700;font-size:15px;">${a.length===0?"Chưa có video nào trong máy":"Không tìm thấy video phù hợp"}</div>
           <div class="muted">${a.length===0?"Chuyển sang tab Nhập để thêm video MP4 từ Tệp vào bộ nhớ offline.":"Thử đổi bộ lọc hoặc từ khóa tìm kiếm."}</div>
           ${a.length===0?'<button type="button" class="btn btn-video" id="btn-go-import">Nhập video ngay</button>':""}
         </div>`:n.map(o=>{const l=o.durationSec||0,c=l>0?Math.min(100,o.currentTimeSec/l*100):0,d=A.has(o.id);return`
              <div class="video-row">
                ${K?`<input type="checkbox" class="multi-chk" data-id="${g(o.id)}" ${d?"checked":""} style="width:20px;height:20px;accent-color:var(--video);" />`:""}
                <div class="video-thumb" data-play-id="${g(o.id)}">
                  ${o.thumbnailDataUrl?`<img src="${o.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${v.video}</div>`}
                  ${l>0?`<span class="thumb-badge">${q(l)}</span>`:""}
                </div>
                <div class="video-info" data-play-id="${g(o.id)}">
                  <div class="video-title">${g(o.title)}</div>
                  <div class="muted">
                    ${o.height?`${o.height}p · `:""}${T(o.importedSizeBytes||o.sizeBytes)}
                    ${o.watched?" · Đã xem":""}
                    ${o.playlist?` · ${g(o.playlist)}`:""}
                    ${o.channel?` · ${g(o.channel)}`:""}
                  </div>
                  ${c>1&&!o.watched?`<div class="progress-track"><div class="progress-fill-video" style="width:${c.toFixed(1)}%"></div></div>`:""}
                </div>
                <div class="video-actions">
                  <button type="button" class="icon-ghost" data-fav-id="${g(o.id)}" aria-label="Yêu thích">
                    ${o.favorite?v.starFilled:v.star}
                  </button>
                  <button type="button" class="icon-ghost" data-edit-id="${g(o.id)}" aria-label="Sửa thông tin" style="font-size:12px;">⋯</button>
                </div>
              </div>
            `}).join("");return`
    ${ye()}
    <div class="row">
      <div>
        <div class="eyebrow">LƯU TRÊN MÁY</div>
        <h1 class="page-title">Video của bạn</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-toggle-multi">${K?"Xong":"Chọn nhiều"}</button>
    </div>

    <div class="card" style="padding:12px 14px;gap:6px;">
      <div class="row">
        <span class="muted">Tổng offline: <strong style="color:var(--text)">${e.count} video</strong> (${V(e.totalDur)})</span>
        <span class="mono muted">${T(e.totalBytes)}</span>
      </div>
      <div class="row">
        <span class="muted">Chưa xem: <strong style="color:var(--video)">${V(e.unwatchedDur)}</strong></span>
        <span class="muted">Trống ước tính: ${i}</span>
      </div>
    </div>

    ${s}

    <div class="search-bar">
      <div class="search-wrap">
        ${v.search}
        <input type="search" id="lib-search" class="input-box" placeholder="Tìm video, danh sách, kênh..." value="${g(Pe)}" />
      </div>
      <select id="lib-sort" class="select-box" style="width:auto;min-width:118px;" aria-label="Sắp xếp">
        <option value="date" ${W==="date"?"selected":""}>Mới thêm</option>
        <option value="title" ${W==="title"?"selected":""}>Tên A–Z</option>
        <option value="duration" ${W==="duration"?"selected":""}>Thời lượng</option>
        <option value="size" ${W==="size"?"selected":""}>Dung lượng</option>
      </select>
    </div>

    <div class="chips-row">
      ${[["recent","Mới thêm"],["unwatched","Chưa xem"],["favorites","Yêu thích"],["playlists","Danh sách"],["channels","Kênh / Nguồn"]].map(([o,l])=>`<button type="button" class="chip ${Z===o?"active-video":""}" data-filter="${o}">${l}</button>`).join("")}
    </div>

    ${K?`<div class="row card" style="padding:10px 12px;">
             <span class="muted">Đã chọn ${A.size} video</span>
             <div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-sm" id="btn-bulk-playlist">Gán danh sách</button>
               <button type="button" class="btn btn-sm btn-danger" id="btn-bulk-delete">Xóa đã chọn</button>
             </div>
           </div>`:""}

    <div style="display:flex;flex-direction:column;gap:4px;">${r}</div>
  `}function Qt(){const a=E.filter(e=>e.importState!=="Ready");return`
    <div>
      <div class="eyebrow">THÊM VÀO MÁY</div>
      <h1 class="page-title">Nhập video</h1>
    </div>

    <div class="card card-dashed">
      <div style="color:var(--video)">${v.importBig}</div>
      <div style="font-size:16px;font-weight:700;">Chọn video trong Tệp</div>
      <div class="muted">MP4 H.264 + AAC chạy mượt nhất · Sao chép từng phần 4 MB vào OPFS</div>
      <button type="button" class="btn btn-video btn-full" id="btn-import-opfs">Chọn tệp để lưu offline</button>
      <button type="button" class="btn btn-full" id="btn-play-direct">Phát trực tiếp từ Tệp (không sao chép)</button>
    </div>

    ${w.active?`
          <div class="eyebrow-muted">ĐANG NHẬP</div>
          <div class="card">
            <div class="row">
              <div style="font-weight:700;font-size:14px;flex:1;word-break:break-word;">${g(w.fileName)}</div>
              <div class="mono" id="live-import-pct" style="color:var(--video);font-weight:700;">${w.percent.toFixed(0)}%</div>
            </div>
            <div class="progress-track"><div class="progress-fill-video" id="live-import-bar" style="width:${w.percent.toFixed(1)}%"></div></div>
            <div class="row">
              <div class="muted" id="live-import-meta">${T(w.writtenBytes)} / ${T(w.totalBytes)} · ${w.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong</div>
              <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-import">Hủy</button>
            </div>
          </div>
        `:""}

    ${w.warning?`<div class="card" style="border-color:rgba(255,179,71,0.45);color:var(--games);font-size:13px;">${g(w.warning)}</div>`:""}

    ${a.length>0?`<div class="card">
             <div class="eyebrow-muted">LẦN NHẬP CHƯA HOÀN TẤT (${a.length})</div>
             ${a.map(e=>`<div class="row"><span class="muted">${g(e.title)} (${e.importState})</span><button type="button" class="btn btn-sm btn-danger" data-del-rec="${g(e.id)}">Dọn</button></div>`).join("")}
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
  `}function Zt(){const a=J(),e=E.filter(M=>M.importState!=="Ready").length,t=ve(),n=x,i=!!n?.isStandalone,s=!!(n?.sw.cacheReady&&n?.sw.controlled),r=!!(n?.opfs.available&&n?.idb.ok),o=a.length>0&&fe===a.length,l=!!P.airplaneModeConfirmedAt,c=i&&s&&r&&o&&e===0;let d="CHƯA SẴN SÀNG",h="var(--fail)",u="Hoàn tất các mục kiểm tra tự động bên dưới trước khi bay.";c&&l?(d="SẴN SÀNG BAY",h="var(--ok)",u="Đã kiểm tra tự động và xác nhận chế độ máy bay trên thiết bị."):c?(d="CÒN 1 BƯỚC",h="var(--games)",u="Hãy bật Chế độ máy bay, đóng app rồi mở lại để xác nhận thực tế."):s&&r&&(d="ĐANG CHUẨN BỊ",h="var(--games)",u=i?a.length===0?"Hãy nhập ít nhất 1 video và kiểm tra phát thử.":"Một số video chưa xác minh đọc được từ OPFS.":"Thêm FlightOS vào Màn hình chính trong Safari rồi mở từ biểu tượng.");const m=n?.storage.quotaBytes??0,y=n?.storage.usageBytes??t.totalBytes,b=m>0?Math.min(100,y/m*100):0,$=(M,p,S,H)=>`
    <div class="list-row">
      <div style="color:${M?"var(--ok)":p?"var(--games)":"var(--fail)"}">
        ${M?v.check:v.warn}
      </div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:600;">${S}</div>
        <div class="muted">${H}</div>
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
      ${$(i,!i,i?"Đã thêm vào Màn hình chính":"Chưa mở từ Màn hình chính","Tự động kiểm tra (Standalone PWA)")}
      ${$(s,!!n?.sw.registered,s?`App đã lưu trong máy (${n?.sw.cachedCount}/${n?.sw.expectedCount||n?.sw.cachedCount})`:"Bộ đệm ứng dụng chưa đầy đủ","Tự động kiểm tra (Service Worker + Cache Storage)")}
      ${$(r,!1,r?`OPFS & IndexedDB sẵn sàng (${n?.opfs.preferredMode})`:"Lỗi bộ nhớ cục bộ","Tự động kiểm tra")}
      ${$(o,a.length===0,`Video đọc được: ${fe}/${a.length}`,e>0?`Cảnh báo: ${e} lần nhập chưa hoàn tất`:"Tự động kiểm tra OPFS")}
      ${$(k.total===0||k.verifiedFiles===k.total,k.total>0&&k.runtimeVerified<k.total,k.total===0?"Games đã cài: 0 (chưa cài game)":`Games: ${k.verifiedFiles}/${k.total} tệp OPFS · ${k.runtimeVerified}/${k.total} đã chạy thử`,k.total>0?`Tổng dung lượng game: ${T(k.totalBytes)}${k.incomplete>0?` · ${k.incomplete} cài dở`:""}`:"Nhập .flightgame ở chế độ Games")}
      <div class="list-row">
        <div style="color:${l?"var(--ok)":"var(--games)"}">${v.plane}</div>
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
        <span class="mono muted">${T(y)}${m>0?` / ${T(m)}`:""}</span>
      </div>
      <div class="progress-track"><div class="progress-fill-video" style="width:${b.toFixed(1)}%"></div></div>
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
          <button type="button" class="btn btn-sm" id="btn-toggle-adv">${pe?"Thu gọn":"Mở chi tiết"}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-diag">Sao chép báo cáo</button>
        </div>
      </div>
      ${pe&&n?`<div style="display:flex;flex-direction:column;gap:8px;">
              ${n.items.map(M=>`
                  <div class="row" style="padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:10px;align-items:flex-start;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;">${g(M.label)}</div>
                      <div class="muted" style="word-break:break-word;">${g(M.value)}</div>
                      ${M.detail?`<div class="muted" style="font-size:11px;">${g(M.detail)}</div>`:""}
                    </div>
                    <span class="badge ${Wt(M.status)}">${g(M.status)}</span>
                  </div>
                `).join("")}
            </div>`:'<div class="muted">Gồm 25 chỉ số kỹ thuật: OPFS, Worker, IndexedDB, thời gian khung hình đầu, kiểm tra tua 85%, và Service Worker.</div>'}
    </div>
  `}function ei(){const a=(e,t,n)=>`
    <button type="button" class="toggle-btn" data-toggle="${e}" data-on="${t}" aria-label="${n}: ${t?"bật":"tắt"}">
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
        ${a("autoplayNext",P.autoplayNext,"Tự phát video tiếp theo")}
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nhớ tốc độ phát</div>
        ${a("rememberPlaybackRate",P.rememberPlaybackRate,"Nhớ tốc độ phát")}
      </div>
    </div>

    <div class="eyebrow-muted">TIẾT KIỆM PIN &amp; HIỂN THỊ</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nền đen hoàn toàn (OLED)</div>
        ${a("pureBlackBg",P.pureBlackBg,"Nền đen hoàn toàn")}
      </div>
    </div>

    <div class="eyebrow-muted">AN TOÀN DỮ LIỆU &amp; CHUYẾN BAY</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Khóa cập nhật khi đang bay</div>
        ${a("lockUpdatesDuringFlight",P.lockUpdatesDuringFlight,"Khóa cập nhật khi đang bay")}
      </div>
      ${x?.sw.waitingUpdate?`<div class="list-row">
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
  `}function ti(){const a=Ye(R),e=ve(),t=e.unwatchedDur/Math.max(.25,xe),n=2*Math.PI*84,i=a.progressPercent/100*n;return`
    ${ye()}
    <div>
      <div class="eyebrow">ĐỒNG HỒ HÀNH TRÌNH (ƯỚC TÍNH)</div>
      <h1 class="page-title">Chuyến bay</h1>
    </div>

    <div class="ring-wrap">
      <svg role="img" aria-label="Còn ${ae(a.remainingMinutes)}" width="196" height="196" viewBox="0 0 190 190">
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--border)" stroke-width="12" />
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--games)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${i.toFixed(1)} ${n.toFixed(1)}" transform="rotate(-90 95 95)" />
      </svg>
      <div class="ring-center">
        <div class="eyebrow-muted">${a.status==="arrived"?"ĐÃ ĐẾN":"CÒN LẠI"}</div>
        <div class="mono" style="font-size:38px;font-weight:700;line-height:1.15;">${ae(a.remainingMinutes)}</div>
        <div class="muted">trên ${(R.durationMinutes/60).toFixed(1)} giờ · ${a.progressPercent.toFixed(0)}%</div>
      </div>
    </div>

    <div class="card" style="gap:6px;">
      <div class="row">
        <span class="muted">Đã bay</span>
        <span class="mono" style="font-weight:700;">${ae(a.elapsedMinutes)}</span>
      </div>
      <div class="row">
        <span class="muted">Dự kiến hạ cánh (giờ nơi đến)</span>
        <span class="mono" style="font-weight:700;color:var(--games);">${g(a.estimatedArrivalDest)}</span>
      </div>
      <div class="row">
        <span class="muted">Video chưa xem trong máy</span>
        <span class="mono" style="font-weight:700;color:var(--video);">${V(e.unwatchedDur)}</span>
      </div>
      <div class="row">
        <span class="muted">Thời lượng xem ở tốc độ
          <select id="flight-speed" class="select-box" style="width:auto;height:28px;padding:0 6px;display:inline-block;font-size:12px;">
            ${[1,1.25,1.5,1.75,2].map(s=>`<option value="${s}" ${xe===s?"selected":""}>${s}x</option>`).join("")}
          </select>
        </span>
        <span class="mono" style="font-weight:700;color:var(--ok);">${V(t)}</span>
      </div>
    </div>

    <div class="grid-2">
      <label class="field-label">
        <span>TỪ (SÂN BAY)</span>
        <input id="fc-from" class="input-box" value="${g(R.fromAirport)}" maxlength="6" />
      </label>
      <label class="field-label">
        <span>ĐẾN (SÂN BAY)</span>
        <input id="fc-to" class="input-box" value="${g(R.toAirport)}" maxlength="6" />
      </label>
      <label class="field-label" style="grid-column: span 2;">
        <span>NGÀY &amp; GIỜ CẤT CÁNH</span>
        <input id="fc-dep" type="datetime-local" class="input-box" value="${g(R.departureIso)}" />
      </label>
      <label class="field-label">
        <span>THỜI LƯỢNG (GIỜ)</span>
        <input id="fc-dur" type="number" step="0.5" min="0.5" max="48" class="input-box" value="${(R.durationMinutes/60).toFixed(1)}" />
      </label>
      <label class="field-label">
        <span>MÚI GIỜ ĐẾN (UTC±)</span>
        <input id="fc-tz" type="number" step="0.5" min="-12" max="14" class="input-box" value="${R.destUtcOffsetHours}" />
      </label>
    </div>

    <div class="muted">Nhập tay, tính hoàn toàn bằng đồng hồ thiết bị. Không dùng GPS, không cần mạng — đây là ước tính, không phải dữ liệu radar trực tiếp.</div>
  `}function ii(){const a=Ye(R),e=j.filter(u=>u.installState==="Ready"),t=e.reduce((u,m)=>u+(m.totalBytes||0),0),n=e.reduce((u,m)=>u+(m.playtimeSec||0),0),i=e.find(u=>u.lastPlayedAt),s=Te.trim().toLowerCase(),r=e.filter(u=>!(me&&!u.favorite||s&&!`${u.manifest.name} ${u.manifest.id} ${u.manifest.genre||""} ${u.manifest.description||""}`.toLowerCase().includes(s))),o=u=>u==="landscape"?"Ngang":u==="portrait"?"Dọc":"Tự do",l=D==="home"?`
        <div class="card">
          <div class="row">
            <div>
              <div class="eyebrow-muted">KHỞI HÀNH</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${g(R.fromAirport||"---")}</div>
            </div>
            <div style="text-align:center;color:var(--games);">
              ${v.plane}
              <div class="muted" style="font-size:11px;">ước tính offline</div>
            </div>
            <div style="text-align:right;">
              <div class="eyebrow-muted">ĐẾN</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${g(R.toAirport||"---")}</div>
            </div>
          </div>
          <div style="border-top:2px dashed var(--border);"></div>
          <div class="row" style="align-items:flex-end;">
            <div>
              <div class="eyebrow-muted">CÒN LẠI</div>
              <div class="mono" style="font-size:32px;font-weight:700;color:var(--games);">${ae(a.remainingMinutes)}</div>
            </div>
            <div class="muted">Đã bay ${ae(a.elapsedMinutes)}</div>
          </div>
          <div class="progress-track"><div class="progress-fill-games" style="width:${a.progressPercent.toFixed(1)}%"></div></div>
        </div>
      `:"",c=D==="home"&&i?`
        <div class="eyebrow-muted">CHƠI GẦN ĐÂY</div>
        <div class="card" style="padding:12px;">
          <div class="row">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:15px;">${g(i.manifest.name)}</div>
              <div class="muted">v${g(i.manifest.version)} · ${o(i.manifest.orientation)} · Đã chơi ${V(i.playtimeSec)}</div>
            </div>
            <button type="button" class="btn btn-games btn-sm" data-launch-game="${g(i.id)}">Play</button>
          </div>
        </div>
      `:"",d=Y.active?`
      <div class="card">
        <div class="row">
          <strong style="font-size:13px;">${g(Y.text)}</strong>
          <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-game-install">Hủy</button>
        </div>
        <div class="progress-track"><div class="progress-fill-games" style="width:${Y.percent}%"></div></div>
      </div>
    `:"",h=r.length===0?`
        <div class="card" style="align-items:center;text-align:center;padding:24px 16px;">
          <div style="color:var(--games);">${v.gamepadTab}</div>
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
                  ${u.coverDataUrl||u.iconDataUrl?`<img src="${u.coverDataUrl||u.iconDataUrl}" alt="" loading="lazy" />`:v.gamepadTab}
                  <span class="game-ori-badge">${o(u.manifest.orientation)}</span>
                </div>
                <div style="flex:1;">
                  <div style="font-size:14px;font-weight:700;line-height:1.3;">${g(u.manifest.name)}</div>
                  <div class="muted" style="font-size:11px;">
                    v${g(u.manifest.version)} · ${T(u.totalBytes)}
                    ${u.manifest.genre?` · ${g(u.manifest.genre)}`:""}
                  </div>
                </div>
                <button type="button" class="btn btn-games btn-sm btn-full" data-launch-game="${g(u.id)}">Play</button>
                <div class="row" style="gap:4px;">
                  <button type="button" class="icon-ghost" data-fav-game="${g(u.id)}" aria-label="Yêu thích">${u.favorite?v.starFilled:v.star}</button>
                  <button type="button" class="icon-ghost" data-export-save="${g(u.id)}" title="Xuất save" style="font-size:11px;">Save↓</button>
                  <button type="button" class="icon-ghost" data-import-save="${g(u.id)}" title="Nhập save" style="font-size:11px;">Save↑</button>
                  <button type="button" class="icon-ghost" data-uninstall-game="${g(u.id)}" title="Gỡ cài đặt" style="font-size:11px;color:var(--fail);">Gỡ</button>
                </div>
              </div>
            `).join("")}
        </div>
      `;return`
    ${ye()}
    ${l}
    ${c}

    <div class="row">
      <div>
        <div class="eyebrow">THƯ VIỆN OFFLINE</div>
        <h1 class="page-title">${D==="home"?"Game của bạn":"Thư viện Games"}</h1>
      </div>
      <button type="button" class="btn btn-games btn-sm" id="btn-import-game">+ Nhập game</button>
    </div>

    ${e.length>0?`<div class="card" style="padding:10px 14px;gap:4px;">
             <div class="row">
               <span class="muted">Đã cài: <strong style="color:var(--text)">${e.length} game</strong> · Tổng chơi: ${V(n)}</span>
               <span class="mono muted">${T(t)}</span>
             </div>
           </div>
           <div class="search-bar">
             <div class="search-wrap">
               ${v.search}
               <input type="search" id="game-search" class="input-box" placeholder="Tìm game..." value="${g(Te)}" />
             </div>
             <button type="button" class="chip ${me?"active-video":""}" id="btn-game-fav-filter">Yêu thích</button>
           </div>`:""}

    ${d}
    ${h}
  `}function ni(){const a=ve();return`
    ${ye()}
    <div>
      <div class="eyebrow">HỒ SƠ CÁ NHÂN</div>
      <h1 class="page-title">Tổng quan offline</h1>
    </div>
    <div class="card">
      <div class="row"><span class="muted">Video sẵn sàng offline</span><strong class="mono">${a.count}</strong></div>
      <div class="row"><span class="muted">Tổng thời lượng video</span><strong class="mono">${V(a.totalDur)}</strong></div>
      <div class="row"><span class="muted">Thời lượng chưa xem</span><strong class="mono" style="color:var(--video);">${V(a.unwatchedDur)}</strong></div>
      <div class="row"><span class="muted">Dung lượng video đã nhập</span><strong class="mono">${T(a.totalBytes)}</strong></div>
    </div>
    <button type="button" class="btn btn-video btn-full" id="btn-go-offline-check">Mở trung tâm Sẵn sàng offline</button>
  `}function ai(){return _==="video"?`
      <nav class="bottom-nav" aria-label="Điều hướng Video">
        <div class="bottom-nav-inner">
          ${[["library",v.videoTab,"Video"],["import",v.importTab,"Nhập"],["offline",v.check,"Offline"],["settings",v.settings,"Cài đặt"]].map(([t,n,i])=>`<button type="button" class="nav-tab ${G===t?"active-video":""}" data-vtab="${t}">${n}<span>${i}</span></button>`).join("")}
        </div>
      </nav>
    `:`
    <nav class="bottom-nav" aria-label="Điều hướng Games">
      <div class="bottom-nav-inner">
        ${[["home",v.home,"Trang chủ"],["games",v.gamepadTab,"Games"],["flight",v.plane,"Chuyến bay"],["profile",v.user,"Hồ sơ"]].map(([e,t,n])=>`<button type="button" class="nav-tab ${D===e?"active-games":""}" data-gtab="${e}">${t}<span>${n}</span></button>`).join("")}
      </div>
    </nav>
  `}function f(){const a=document.getElementById("main-content"),e=document.getElementById("nav-mount");!a||!e||(_==="video"?G==="library"?a.innerHTML=Jt():G==="import"?a.innerHTML=Qt():G==="offline"?a.innerHTML=Zt():a.innerHTML=ei():D==="flight"?a.innerHTML=ti():D==="profile"?a.innerHTML=ni():a.innerHTML=ii(),e.innerHTML=ai(),si())}function si(){document.querySelectorAll("[data-mode]").forEach(i=>{i.addEventListener("click",()=>{_=i.dataset.mode,f()})}),document.querySelectorAll("[data-vtab]").forEach(i=>{i.addEventListener("click",async()=>{G=i.dataset.vtab,G==="offline"&&(await se(),x=await z(B)),f()})}),document.querySelectorAll("[data-gtab]").forEach(i=>{i.addEventListener("click",()=>{D=i.dataset.gtab,f()})}),document.getElementById("btn-go-import")?.addEventListener("click",()=>{G="import",f()}),document.getElementById("btn-toggle-multi")?.addEventListener("click",()=>{K=!K,A.clear(),f()}),document.getElementById("lib-search")?.addEventListener("input",i=>{Pe=i.target.value,f()}),document.getElementById("lib-sort")?.addEventListener("change",i=>{W=i.target.value,f()}),document.querySelectorAll("[data-filter]").forEach(i=>{i.addEventListener("click",()=>{Z=i.dataset.filter,f()})}),document.querySelectorAll("[data-play-id]").forEach(i=>{i.addEventListener("click",()=>{const s=E.find(r=>r.id===i.dataset.playId);s&&$e(s)})}),document.querySelectorAll("[data-fav-id]").forEach(i=>{i.addEventListener("click",async s=>{s.stopPropagation();const r=E.find(o=>o.id===i.dataset.favId);r&&(await de(r.id,{favorite:!r.favorite}),E=await C(),f())})}),document.querySelectorAll("[data-edit-id]").forEach(i=>{i.addEventListener("click",async s=>{s.stopPropagation();const r=E.find(d=>d.id===i.dataset.editId);if(!r)return;const o=prompt("Tên hiển thị của video:",r.title);if(o===null)return;const l=prompt("Danh sách phát (để trống nếu không):",r.playlist||"")??"",c=prompt("Kênh / Nguồn (để trống nếu không):",r.channel||"")??"";await de(r.id,{title:o.trim()||r.title,playlist:l.trim()||void 0,channel:c.trim()||void 0}),E=await C(),f()})}),document.querySelectorAll(".multi-chk").forEach(i=>{i.addEventListener("change",()=>{const s=i.dataset.id;i.checked?A.add(s):A.delete(s),f()})}),document.getElementById("btn-bulk-playlist")?.addEventListener("click",async()=>{if(A.size===0)return;const i=prompt("Nhập tên danh sách phát cho các video đã chọn:");if(i!==null){for(const s of A)await de(s,{playlist:i.trim()||void 0});E=await C(),K=!1,A.clear(),f()}}),document.getElementById("btn-bulk-delete")?.addEventListener("click",async()=>{if(A.size!==0&&confirm(`Xóa ${A.size} video khỏi bộ nhớ FlightOS? (Tệp gốc trong Tệp không bị ảnh hưởng.)`)){for(const i of A){const s=E.find(r=>r.id===i);s?.opfsPath&&await ne(s.opfsPath),await Se(i)}E=await C(),K=!1,A.clear(),f()}});const a=document.getElementById("file-input-opfs"),e=document.getElementById("file-input-direct");document.getElementById("btn-import-opfs")?.addEventListener("click",()=>{a.value="",a.click()}),document.getElementById("btn-play-direct")?.addEventListener("click",()=>{e.value="",e.click()}),document.getElementById("btn-cancel-import")?.addEventListener("click",()=>{he?.abort()}),document.querySelectorAll("[data-del-rec]").forEach(i=>{i.addEventListener("click",async()=>{const s=i.dataset.delRec,r=E.find(o=>o.id===s);r?.opfsPath&&await ne(r.opfsPath),await Se(s),E=await C(),f()})}),document.getElementById("btn-verify-all")?.addEventListener("click",async()=>{await se(),k=await te(),x=await z(B),f()}),document.getElementById("btn-req-persist")?.addEventListener("click",async()=>{const i=await Ge();alert(i.supported?i.granted?"Trình duyệt ĐÃ CẤP quyền lưu trữ bền vững.":"Trình duyệt CHƯA CẤP quyền lưu trữ bền vững.":"Trình duyệt không hỗ trợ API lưu trữ bền vững."),x=await z(B),f()}),document.getElementById("btn-confirm-airplane")?.addEventListener("click",async()=>{const i=P.airplaneModeConfirmedAt?null:Date.now();await ce({airplaneModeConfirmedAt:i}),f()}),document.getElementById("btn-toggle-adv")?.addEventListener("click",()=>{pe=!pe,f()}),document.getElementById("btn-copy-diag")?.addEventListener("click",async()=>{x||(x=await z(B));const i=JSON.stringify({version:"0.2.0",checkedAt:new Date().toISOString(),standalone:x.isStandalone,verifiedVideos:`${fe}/${J().length}`,items:x.items.map(s=>({id:s.id,status:s.status,value:s.value}))},null,2);try{await navigator.clipboard.writeText(i),alert("Đã sao chép báo cáo chẩn đoán vào bộ nhớ tạm.")}catch{prompt("Sao chép báo cáo:",i)}}),document.getElementById("set-seek-step")?.addEventListener("change",async i=>{await ce({seekStepSec:Number(i.target.value)||10})}),document.getElementById("set-hold-speed")?.addEventListener("change",async i=>{await ce({holdSpeedRate:Number(i.target.value)||2})}),document.querySelectorAll("[data-toggle]").forEach(i=>{i.addEventListener("click",async()=>{const s=i.dataset.toggle,r=!!P[s];await ce({[s]:!r}),f()})}),document.getElementById("btn-apply-sw-update")?.addEventListener("click",async()=>{P.lockUpdatesDuringFlight&&!confirm('Đang bật "Khóa cập nhật khi đang bay". Bạn vẫn muốn áp dụng bản cập nhật mới?')||await wt()&&window.location.reload()}),document.getElementById("btn-open-flight")?.addEventListener("click",()=>{_="games",D="flight",f()}),document.getElementById("btn-delete-watched")?.addEventListener("click",async()=>{const i=J().filter(s=>s.watched);if(i.length===0){alert("Không có video nào đã xem xong.");return}if(confirm(`Xóa ${i.length} video đã xem khỏi bộ nhớ FlightOS?`)){for(const s of i)s.opfsPath&&await ne(s.opfsPath),await Se(s.id);E=await C(),f()}});const t=(i,s)=>{document.getElementById(i)?.addEventListener("change",async r=>{await _t(s(r.target.value)),f()})};t("fc-from",i=>({fromAirport:i.trim().toUpperCase()||"SGN"})),t("fc-to",i=>({toAirport:i.trim().toUpperCase()||"JFK"})),t("fc-dep",i=>({departureIso:i})),t("fc-dur",i=>({durationMinutes:Math.max(30,Math.round(Number(i)*60))})),t("fc-tz",i=>({destUtcOffsetHours:Number(i)||0})),document.getElementById("flight-speed")?.addEventListener("change",i=>{xe=Number(i.target.value)||1,f()});const n=()=>{const i=document.getElementById("file-input-game");i.value="",i.click()};document.getElementById("btn-import-game")?.addEventListener("click",n),document.getElementById("btn-import-game-empty")?.addEventListener("click",n),document.getElementById("btn-cancel-game-install")?.addEventListener("click",()=>{ue?.abort()}),document.getElementById("game-search")?.addEventListener("input",i=>{Te=i.target.value,f()}),document.getElementById("btn-game-fav-filter")?.addEventListener("click",()=>{me=!me,f()}),document.querySelectorAll("[data-launch-game]").forEach(i=>{i.addEventListener("click",()=>{const s=j.find(r=>r.id===i.dataset.launchGame);s&&Xe.launch(s)})}),document.querySelectorAll("[data-fav-game]").forEach(i=>{i.addEventListener("click",async()=>{const s=j.find(r=>r.id===i.dataset.favGame);s&&(await ie({...s,favorite:!s.favorite}),j=await ee(),f())})}),document.querySelectorAll("[data-export-save]").forEach(i=>{i.addEventListener("click",async()=>{const s=i.dataset.exportSave,r=await Be(s);if(r.length===0){alert("Game này chưa có dữ liệu save nào.");return}const o=new Blob([JSON.stringify({gameId:s,exportedAt:Date.now(),saves:r},null,2)],{type:"application/json"}),l=URL.createObjectURL(o),c=document.createElement("a");c.href=l,c.download=`${s}-saves.json`,c.click(),setTimeout(()=>URL.revokeObjectURL(l),2e3)})}),document.querySelectorAll("[data-import-save]").forEach(i=>{i.addEventListener("click",()=>{const s=i.dataset.importSave,r=document.getElementById("file-input-save");r.dataset.targetGameId=s,r.value="",r.click()})}),document.querySelectorAll("[data-uninstall-game]").forEach(i=>{i.addEventListener("click",async()=>{const s=j.find(o=>o.id===i.dataset.uninstallGame);if(!s||!confirm(`Gỡ cài đặt "${s.manifest.name}" khỏi FlightOS?`))return;const r=confirm(`Bạn có muốn GIỮ LẠI dữ liệu save của game này không?
(OK = Giữ save, Cancel = Xóa luôn save)`);await Ct(s.id,r),j=await ee(),k=await te(),f()})}),document.getElementById("btn-go-offline-check")?.addEventListener("click",async()=>{_="video",G="offline",await se(),k=await te(),x=await z(B),f()})}async function ri(){const a=document.getElementById("app");a.innerHTML=`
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
  `;const e=await Re("flightos_settings");e&&(P={...Ke,...e}),Je();const t=await Re("flightos_flight_config");t&&(R=t),X=new Gt(document.getElementById("player-mount"),P,{onProgressSave:(l,c)=>{de(l,c).then(async()=>{E=await C(),X.isOpen()||f()})},onMetricsUpdate:l=>{Object.assign(B,l)},onClose:()=>{C().then(l=>{E=l,f()})},onRequestNext:l=>{const c=Me(),d=c.findIndex(h=>h.id===l);d>=0&&d+1<c.length&&$e(c[d+1])},onRequestPrev:l=>{const c=Me(),d=c.findIndex(h=>h.id===l);d>0&&$e(c[d-1])}}),Xe=new Nt(document.getElementById("game-runtime-mount"),{onExit:async()=>{j=await ee(),k=await te(),f()}});const n=document.getElementById("file-input-opfs"),i=document.getElementById("file-input-direct"),s=document.getElementById("file-input-game"),r=document.getElementById("file-input-save");n.addEventListener("change",()=>{const l=n.files?.[0];l&&Yt(l)}),i.addEventListener("change",()=>{const l=i.files?.[0];l&&Xt(l)}),s.addEventListener("change",async()=>{const l=s.files?.[0];if(l){ue=new AbortController,Y={active:!0,text:`Đang cài ${l.name}...`,percent:5},f();try{await At(l,c=>{Y={active:!0,text:`${c.phase==="extracting"?"Giải nén":c.phase==="verifying"?"Xác minh":"Kiểm tra"}: ${c.currentFile}`,percent:c.percent},f()},async(c,d)=>confirm(`Game "${c.manifest.name}" (v${c.manifest.version}) đã được cài.
Cập nhật sang "${d.name}" (v${d.version})?
(Dữ liệu save của bạn sẽ được giữ nguyên.)`),ue.signal),Y.active=!1,j=await ee(),k=await te(),f()}catch(c){Y.active=!1,c instanceof DOMException&&c.name==="AbortError"||alert(`Cài đặt game thất bại:
${c instanceof Error?c.message:String(c)}`),f()}finally{ue=null}}}),r.addEventListener("change",async()=>{const l=r.files?.[0],c=r.dataset.targetGameId;if(!(!l||!c))try{const d=JSON.parse(await l.text());if(d.gameId&&d.gameId!==c&&!confirm(`Tệp save này thuộc game "${d.gameId}", khác với "${c}". Vẫn nhập?`))return;for(const h of d.saves||[]){const u=JSON.stringify(h.data??null);await ze({key:`${c}::${h.slot}`,gameId:c,slot:h.slot,saveVersion:h.saveVersion||1,savedAt:h.savedAt||Date.now(),sizeBytes:u.length,data:h.data??null})}alert(`Đã nhập ${(d.saves||[]).length} ô save thành công.`)}catch(d){alert(`Lỗi nhập tệp save: ${d instanceof Error?d.message:String(d)}`)}}),await bt(),E=await C(),j=await ee();const o=new Set(E.filter(l=>l.importState==="Ready"&&l.opfsPath).map(l=>l.opfsPath));await yt(o),await se(),k=await te(),x=await z(B),f(),Ee&&clearInterval(Ee),Ee=setInterval(()=>{_==="games"&&(D==="flight"||D==="home")&&!X.isOpen()&&f()},3e4)}ri();
