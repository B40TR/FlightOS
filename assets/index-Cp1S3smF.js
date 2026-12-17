(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))e(n);new MutationObserver(n=>{for(const a of n)if(a.type==="childList")for(const o of a.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&e(o)}).observe(document,{childList:!0,subtree:!0});function s(n){const a={};return n.integrity&&(a.integrity=n.integrity),n.referrerPolicy&&(a.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?a.credentials="include":n.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function e(n){if(n.ep)return;n.ep=!0;const a=s(n);fetch(n.href,a)}})();const ke="flightos-db",Se=1,P="videos",x="kv";function z(){return new Promise((i,t)=>{if(!("indexedDB"in window)){t(new Error("IndexedDB is not available in this browser."));return}const s=indexedDB.open(ke,Se);s.onupgradeneeded=()=>{const e=s.result;if(!e.objectStoreNames.contains(P)){const n=e.createObjectStore(P,{keyPath:"id"});n.createIndex("addedAt","addedAt",{unique:!1}),n.createIndex("lastPlayedAt","lastPlayedAt",{unique:!1})}e.objectStoreNames.contains(x)||e.createObjectStore(x,{keyPath:"key"})},s.onsuccess=()=>i(s.result),s.onerror=()=>t(s.error??new Error("Failed to open IndexedDB"))})}async function Te(){try{const i=await z(),t="__idb_probe__",s={key:t,ts:Date.now()};await new Promise((n,a)=>{const o=i.transaction(x,"readwrite");o.objectStore(x).put(s),o.oncomplete=()=>n(),o.onerror=()=>a(o.error)});const e=await new Promise((n,a)=>{const r=i.transaction(x,"readonly").objectStore(x).get(t);r.onsuccess=()=>n(r.result),r.onerror=()=>a(r.error)});return await new Promise((n,a)=>{const o=i.transaction(x,"readwrite");o.objectStore(x).delete(t),o.oncomplete=()=>n(),o.onerror=()=>a(o.error)}),i.close(),!e||e.ts!==s.ts?{ok:!1,detail:"Read-back verification mismatch."}:{ok:!0,detail:"Open, write, read, and delete verified."}}catch(i){return{ok:!1,detail:i instanceof Error?i.message:String(i)}}}async function se(i){const t=await z();try{await new Promise((s,e)=>{const n=t.transaction(P,"readwrite");n.objectStore(P).put(i),n.oncomplete=()=>s(),n.onerror=()=>e(n.error)})}finally{t.close()}}async function M(){const i=await z();try{return(await new Promise((s,e)=>{const a=i.transaction(P,"readonly").objectStore(P).getAll();a.onsuccess=()=>s(a.result??[]),a.onerror=()=>e(a.error)})).sort((s,e)=>e.addedAt-s.addedAt)}finally{i.close()}}async function ne(i){const t=await z();try{await new Promise((s,e)=>{const n=t.transaction(P,"readwrite");n.objectStore(P).delete(i),n.oncomplete=()=>s(),n.onerror=()=>e(n.error)})}finally{t.close()}}async function Q(i,t){const s=await z();try{await new Promise((e,n)=>{const a=s.transaction(P,"readwrite"),o=a.objectStore(P),r=o.get(i);r.onsuccess=()=>{const l=r.result;l&&o.put({...l,...t})},a.oncomplete=()=>e(),a.onerror=()=>n(a.error)})}finally{s.close()}}async function he(i,t){const s=await z();try{await new Promise((e,n)=>{const a=s.transaction(x,"readwrite");a.objectStore(x).put({key:i,value:t}),a.oncomplete=()=>e(),a.onerror=()=>n(a.error)})}finally{s.close()}}async function ue(i){const t=await z();try{return await new Promise((s,e)=>{const a=t.transaction(x,"readonly").objectStore(x).get(i);a.onsuccess=()=>{const o=a.result;s(o?o.value:null)},a.onerror=()=>e(a.error)})}finally{t.close()}}const _="flightos-media",Ee=4*1024*1024;let ae=!1;async function pe(){if(!navigator.storage||typeof navigator.storage.estimate!="function")return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null};try{const i=await navigator.storage.estimate(),t=typeof i.quota=="number"?i.quota:null,s=typeof i.usage=="number"?i.usage:null,e=t!==null&&s!==null?Math.max(0,t-s):null;return{supported:!0,quotaBytes:t,usageBytes:s,remainingBytes:e}}catch{return{supported:!1,quotaBytes:null,usageBytes:null,remainingBytes:null}}}async function xe(){if(!navigator.storage||typeof navigator.storage.persisted!="function")return{supported:!1,persisted:!1};try{return{supported:!0,persisted:await navigator.storage.persisted()}}catch{return{supported:!1,persisted:!1}}}async function ve(){if(!navigator.storage||typeof navigator.storage.persist!="function")return{supported:!1,granted:!1};try{return{supported:!0,granted:await navigator.storage.persist()}}catch{return{supported:!1,granted:!1}}}function Me(){return new Promise(i=>{try{const t=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),s=window.setTimeout(()=>{t.terminate(),i({ok:!1,detail:"Worker OPFS probe timed out."})},5e3);t.onmessage=e=>{e.data?.type==="probe-result"&&(window.clearTimeout(s),t.terminate(),i({ok:!!e.data.ok,detail:String(e.data.detail??"")}))},t.onerror=e=>{window.clearTimeout(s),t.terminate(),i({ok:!1,detail:e.message||"Worker error during OPFS probe."})},t.postMessage({type:"probe"})}catch(t){i({ok:!1,detail:t instanceof Error?t.message:String(t)})}})}async function Be(){try{const t=await(await navigator.storage.getDirectory()).getDirectoryHandle(_,{create:!0}),s=`__probe_w_${Date.now()}.tmp`,e=await t.getFileHandle(s,{create:!0});if(typeof e.createWritable!="function")return await t.removeEntry(s).catch(()=>{}),{ok:!1,detail:"createWritable not available"};const n=await e.createWritable();await n.write(new TextEncoder().encode("FlightOS-Writable-OK")),await n.close();const o=await(await e.getFile()).text();return await t.removeEntry(s).catch(()=>{}),o!=="FlightOS-Writable-OK"?{ok:!1,detail:"createWritable read-back mismatch"}:{ok:!0,detail:"OPFS createWritable verified."}}catch(i){return{ok:!1,detail:i instanceof Error?i.message:String(i)}}}async function $e(){if(!navigator.storage||typeof navigator.storage.getDirectory!="function")return{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:"navigator.storage.getDirectory is not supported in this context."};const[i,t]=await Promise.all([Me(),Be()]);return i.ok?{available:!0,preferredMode:"opfs-sync-worker",syncAccessSupported:!0,writableSupported:t.ok,detail:`${i.detail}${t.ok?" (createWritable also available)":" (iOS WebKit worker mode)"}`}:t.ok?{available:!0,preferredMode:"opfs-writable",syncAccessSupported:!1,writableSupported:!0,detail:t.detail}:{available:!1,preferredMode:null,syncAccessSupported:!1,writableSupported:!1,detail:`SyncAccess: ${i.detail} | Writable: ${t.detail}`}}function Pe(i,t,s,e){return new Promise((n,a)=>{const o=`job_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,r=new Worker(new URL(""+new URL("opfs-worker-DxGTv2Af.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{r.postMessage({type:"cancel",jobId:o})};e?.addEventListener("abort",l,{once:!0});const d=()=>{e?.removeEventListener("abort",l),r.terminate()};r.onmessage=c=>{const u=c.data;if(u.jobId===o)if(u.type==="progress"){const w=u.totalBytes>0?Math.min(100,u.writtenBytes/u.totalBytes*100):0;s({writtenBytes:u.writtenBytes,totalBytes:u.totalBytes,percent:w,throughputMBps:u.throughputMBps})}else u.type==="done"?(d(),n({opfsPath:t,sizeBytes:u.sizeBytes,durationMs:u.durationMs,throughputMBps:u.throughputMBps,strategy:"opfs-sync-worker"})):u.type==="cancelled"?(d(),a(new DOMException("Import cancelled","AbortError"))):u.type==="error"&&(d(),a(new Error(u.error||"OPFS worker import failed")))},r.onerror=c=>{d(),a(new Error(c.message||"OPFS worker crashed during import"))},r.postMessage({type:"write",jobId:o,fileName:t,file:i})})}async function Le(i,t,s,e){const n=performance.now(),o=await(await navigator.storage.getDirectory()).getDirectoryHandle(_,{create:!0}),r=await o.getFileHandle(t,{create:!0}),l=await r.createWritable();let d=0;const c=i.size;try{for(;d<c;){if(e?.aborted)throw new DOMException("Import cancelled","AbortError");const S=Math.min(d+Ee,c),A=await i.slice(d,S).arrayBuffer();await l.write(A),d=S;const U=Math.max((performance.now()-n)/1e3,.001);s({writtenBytes:d,totalBytes:c,percent:c>0?Math.min(100,d/c*100):100,throughputMBps:d/(1024*1024)/U})}await l.close()}catch(S){throw await l.abort().catch(()=>{}),await o.removeEntry(t).catch(()=>{}),S}const u=await r.getFile();if(u.size!==c)throw await o.removeEntry(t).catch(()=>{}),new Error(`Size verification failed: expected ${c}, got ${u.size}`);const w=Math.max(1,Math.round(performance.now()-n));return{opfsPath:t,sizeBytes:u.size,durationMs:w,throughputMBps:c/(1024*1024)/(w/1e3),strategy:"opfs-writable"}}async function Ce(i,t,s,e,n){if(ae)throw new Error("Another import is already in progress. Wait or cancel it first.");ae=!0;const a=(i.name.split(".").pop()||"mp4").replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||"mp4",o=`${t}.${a}`;try{const r=s==="opfs-sync-worker"?await Pe(i,o,e,n):await Le(i,o,e,n),l=await ee(r.opfsPath);if(!l||l.size!==i.size)throw await V(r.opfsPath),new Error("Stored file failed post-import readability check.");const d=await l.slice(0,Math.min(16,l.size)).arrayBuffer();if(i.size>0&&d.byteLength===0)throw await V(r.opfsPath),new Error("Stored file header could not be read.");return r}finally{ae=!1}}async function ee(i){try{return await(await(await(await navigator.storage.getDirectory()).getDirectoryHandle(_,{create:!1})).getFileHandle(i,{create:!1})).getFile()}catch{return null}}async function V(i){try{await(await(await navigator.storage.getDirectory()).getDirectoryHandle(_,{create:!1})).removeEntry(i)}catch{}}async function Ie(i){let t=0;try{const e=await(await navigator.storage.getDirectory()).getDirectoryHandle(_,{create:!1});for await(const[n]of e.entries())i.has(n)||(await e.removeEntry(n).catch(()=>{}),t++)}catch{}return t}let G=null;async function Re(){if(!("serviceWorker"in navigator))return null;try{const i=await navigator.serviceWorker.register("./sw.js",{scope:"./"});return G=i,i}catch(i){return console.error("[FlightOS SW] Registration failed:",i),null}}async function Ae(){return G?.waiting?(G.waiting.postMessage({type:"FLIGHTOS_SKIP_WAITING"}),!0):!1}async function Ne(){const i={supported:"serviceWorker"in navigator,registered:!1,controlled:!!("serviceWorker"in navigator&&navigator.serviceWorker.controller),waitingUpdate:!1,scope:null,cacheReady:!1,cachedCount:0,expectedCount:0,cacheName:null,missingAssets:[],error:null};if(!i.supported)return i.error="Service Worker API not supported in this browser.",i;try{const t=G||await navigator.serviceWorker.getRegistration("./");if(t&&(G=t,i.registered=!!(t.active||t.installing||t.waiting),i.waitingUpdate=!!t.waiting,i.scope=t.scope),"caches"in window){const e=(await caches.keys()).filter(a=>a.startsWith("flightos-shell-")).sort(),n=e[e.length-1]??null;if(i.cacheName=n,n){const a=await caches.open(n),o=await a.keys();i.cachedCount=o.length;const r=new URL("./precache-manifest.json",window.location.href),l=await a.match(r);if(l){const d=await l.json();i.expectedCount=d.assets.length;const c=[],u=t?.scope??new URL("./",window.location.href).href;for(const w of d.assets){const S=new URL(w,u);await a.match(S)||c.push(w)}i.missingAssets=c,i.cacheReady=c.length===0&&d.assets.length>0}else i.cacheReady=i.cachedCount>0}}}catch(t){i.error=t instanceof Error?t.message:String(t)}return i}function k(i){if(i==null||!Number.isFinite(i))return"N/A";if(i<1024)return`${Math.round(i)} B`;const t=["KB","MB","GB","TB"];let s=i/1024,e=0;for(;s>=1024&&e<t.length-1;)s/=1024,e++;return`${s.toFixed(s>=100?0:s>=10?1:2)} ${t[e]}`}function L(i){if(i==null||!Number.isFinite(i)||i<0)return"--:--";const t=Math.floor(i),s=Math.floor(t/3600),e=Math.floor(t%3600/60),n=t%60,a=String(e).padStart(2,"0"),o=String(n).padStart(2,"0");return s>0?`${s}:${a}:${o}`:`${e}:${o}`}function Fe(i){if(!i)return"Never";try{return new Date(i).toLocaleString()}catch{return String(i)}}function v(i){return i.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function De(){const i=window.matchMedia?.("(display-mode: standalone)")?.matches??!1,t=!!navigator.standalone;return i||t}function He(){const i=navigator.userAgent||"";return/iPhone|iPad|iPod/i.test(i)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1}async function C(i){const[t,s,e,n,a]=await Promise.all([Ne(),$e(),Te(),pe(),xe()]),o=De(),r=window.isSecureContext,l=He(),d=[{id:"browser",label:"Browser Information",value:`${l?"iOS / iPadOS":"Non-iOS"} — ${navigator.userAgent}`,status:l?"PASS":"WARNING",detail:l?"Running on an iOS/iPadOS device.":"Running on desktop/non-iOS. Physical iPhone test still required."},{id:"standalone",label:"Standalone PWA Status",value:o?"Installed Standalone PWA":"Running in Browser Tab",status:o?"PASS":"WARNING",detail:o?"Launched from Home Screen.":"Add to Home Screen in Safari and launch from the icon to test standalone persistence."},{id:"secure",label:"Secure Context (HTTPS)",value:r?"Yes (Secure Context)":"No (Insecure)",status:r?"PASS":"FAIL",detail:window.location.origin},{id:"sw-reg",label:"Service Worker Registration",value:t.registered?`Registered (${t.scope??"./"})`:t.error??"Not Registered",status:t.registered?"PASS":"FAIL"},{id:"sw-ctrl",label:"Service Worker Control",value:t.controlled?"Controlling Page":"Not Controlling Yet (Reload once after install)",status:t.controlled?"PASS":"WARNING"},{id:"cache",label:"Offline App Shell Cache",value:t.cacheReady?`Ready (${t.cachedCount}/${t.expectedCount||t.cachedCount} assets cached)`:`Incomplete (${t.cachedCount}/${t.expectedCount})`,status:t.cacheReady?"PASS":t.cachedCount>0?"WARNING":"FAIL",detail:t.missingAssets.length>0?`Missing: ${t.missingAssets.join(", ")}`:t.cacheName??"No cache yet"},{id:"opfs",label:"OPFS Availability",value:s.available?`Available (${s.preferredMode})`:"Unavailable",status:s.available?"PASS":"FAIL",detail:s.detail},{id:"idb",label:"IndexedDB Availability",value:e.ok?"Available & Verified":"Failed",status:e.ok?"PASS":"FAIL",detail:e.detail},{id:"quota",label:"Estimated Storage Quota",value:n.supported?k(n.quotaBytes):"Unsupported",status:n.supported&&(n.quotaBytes??0)>0?"PASS":"WARNING",detail:"Estimate only — not a hard OS guarantee."},{id:"usage",label:"Estimated Storage Usage",value:n.supported?k(n.usageBytes):"Unsupported",status:n.supported?"PASS":"WARNING"},{id:"remaining",label:"Estimated Remaining Storage",value:n.supported?k(n.remainingBytes):"Unsupported",status:n.supported?(n.remainingBytes??0)<512*1024*1024?"WARNING":"PASS":"WARNING"},{id:"persist",label:"Persistent Storage Status",value:a.supported?a.persisted?"Granted (Persisted)":"Not Granted Yet":"API Unsupported",status:a.persisted?"PASS":"WARNING",detail:"iOS Safari does not guarantee storage can never be evicted under extreme disk pressure."},{id:"sel-size",label:"Selected Video Size",value:i.selectedVideoSizeBytes!==null?k(i.selectedVideoSizeBytes):"None selected",status:i.selectedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-size",label:"Imported Video Size",value:i.importedVideoSizeBytes!==null?k(i.importedVideoSizeBytes):"Not imported",status:i.importedVideoSizeBytes!==null?"PASS":"UNTESTED"},{id:"imp-dur",label:"Import Duration",value:i.importDurationMs!==null?`${(i.importDurationMs/1e3).toFixed(2)} s`:"Not measured",status:i.importDurationMs!==null?"PASS":"UNTESTED"},{id:"imp-tput",label:"Import Throughput",value:i.importThroughputMBps!==null?`${i.importThroughputMBps.toFixed(1)} MB/s`:"Not measured",status:i.importThroughputMBps!==null?"PASS":"UNTESTED"},{id:"vid-dur",label:"Video Duration",value:i.videoDurationSec!==null?L(i.videoDurationSec):"Not loaded",status:i.videoDurationSec!==null?"PASS":"UNTESTED"},{id:"vid-res",label:"Video Resolution",value:i.videoWidth&&i.videoHeight?`${i.videoWidth} × ${i.videoHeight}`:"Not loaded",status:i.videoWidth&&i.videoHeight?"PASS":"UNTESTED"},{id:"vid-codec",label:"Video Codec Information",value:i.codecInfo??"Not loaded",status:i.codecInfo?"PASS":"UNTESTED"},{id:"ttff",label:"Time to First Frame",value:i.timeToFirstFrameMs!==null?`${i.timeToFirstFrameMs} ms`:"Not measured",status:i.timeToFirstFrameMs!==null?"PASS":"UNTESTED"},{id:"play-err",label:"Playback Errors",value:i.playbackError??"None",status:i.playbackError?"FAIL":"PASS"},{id:"seek-test",label:"Seeking Test Results",value:i.seekTestResult??"Run Seek Test in player",status:i.seekTestStatus},{id:"last-play",label:"Last Successful Playback",value:Fe(i.lastSuccessfulPlaybackAt),status:i.lastSuccessfulPlaybackAt?"PASS":"UNTESTED"},{id:"phys-airplane",label:"Airplane Mode Cold Startup",value:"Close app, enable Airplane Mode + Wi-Fi Off, reopen from Home Screen",status:"REQUIRES PHYSICAL DEVICE TEST"},{id:"phys-restart",label:"iPhone Restart Persistence",value:"Reboot iPhone, reopen FlightOS offline, verify imported video plays",status:"REQUIRES PHYSICAL DEVICE TEST"}];return{timestamp:Date.now(),isStandalone:o,isSecureContext:r,isIOS:l,sw:t,opfs:s,idb:e,storage:n,persistent:a,items:d}}class Oe{state="IDLE";activePointerId=null;downX=0;downY=0;downSide="center";movedTooFar=!1;holdTimer=null;singleTapTimer=null;seekBurstTimer=null;lastTapTime=0;lastTapSide=null;seekBurstSide=null;seekAccumulatedSec=0;savedPlaybackRate=1;seekStepSec;doubleTapWindowMs;seekBurstWindowMs;holdDelayMs;holdMoveTolerancePx;holdSpeedRate;callbacks;constructor(t,s={}){this.callbacks=t,this.seekStepSec=s.seekStepSec??10,this.doubleTapWindowMs=s.doubleTapWindowMs??250,this.seekBurstWindowMs=s.seekBurstWindowMs??750,this.holdDelayMs=s.holdDelayMs??260,this.holdMoveTolerancePx=s.holdMoveTolerancePx??16,this.holdSpeedRate=s.holdSpeedRate??2}getState(){return this.state}classifySide(t,s,e){if(e<=0)return"center";const n=(t-s)/e;return n<.36?"left":n>.64?"right":"center"}handlePointerDown(t,s,e,n,a,o=Date.now()){this.activePointerId!==null&&this.activePointerId!==t||(this.activePointerId=t,this.downX=s,this.downY=e,this.movedTooFar=!1,this.downSide=this.classifySide(s,n,a),!(this.state==="SEEK_BURST"&&this.downSide===this.seekBurstSide)&&(this.state="POINTER_DOWN",this.clearHoldTimer(),this.holdTimer=setTimeout(()=>{this.state==="POINTER_DOWN"&&!this.movedTooFar&&(this.clearSingleTapTimer(),this.clearSeekBurst(),this.savedPlaybackRate=this.callbacks.getCurrentPlaybackRate(),this.state="HOLD_2X",this.callbacks.onHoldSpeedStart(this.holdSpeedRate))},this.holdDelayMs)))}handlePointerMove(t,s,e){if(this.activePointerId!==t)return;Math.hypot(s-this.downX,e-this.downY)>this.holdMoveTolerancePx&&(this.movedTooFar=!0,this.state==="POINTER_DOWN"&&this.clearHoldTimer())}handlePointerUp(t,s=Date.now()){if(this.activePointerId!==t)return;if(this.activePointerId=null,this.clearHoldTimer(),this.state==="HOLD_2X"){this.endHoldSpeed();return}if(this.movedTooFar){this.state="IDLE";return}const e=this.downSide;if(this.state==="SEEK_BURST"&&this.seekBurstSide&&e===this.seekBurstSide){const n=e==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec+=n,this.callbacks.onDoubleTapSeek(e,this.seekAccumulatedSec,n),this.armSeekBurstTimer(),this.lastTapTime=s,this.lastTapSide=e;return}if((e==="left"||e==="right")&&this.lastTapSide===e&&s-this.lastTapTime<=this.doubleTapWindowMs){this.clearSingleTapTimer(),this.state="SEEK_BURST",this.seekBurstSide=e;const n=e==="left"?-this.seekStepSec:this.seekStepSec;this.seekAccumulatedSec=n,this.callbacks.onDoubleTapSeek(e,this.seekAccumulatedSec,n),this.armSeekBurstTimer(),this.lastTapTime=s,this.lastTapSide=e;return}this.lastTapTime=s,this.lastTapSide=e,this.state="IDLE",e==="center"?(this.clearSingleTapTimer(),this.callbacks.onSingleTap()):(this.clearSingleTapTimer(),this.singleTapTimer=setTimeout(()=>{this.singleTapTimer=null,this.state==="IDLE"&&this.callbacks.onSingleTap()},this.doubleTapWindowMs))}handleCancel(){this.activePointerId=null,this.clearHoldTimer(),this.clearSingleTapTimer(),this.state==="HOLD_2X"?this.endHoldSpeed():(this.clearSeekBurst(),this.state="IDLE")}dispose(){this.handleCancel()}endHoldSpeed(){const t=this.savedPlaybackRate;this.state="IDLE",this.lastTapTime=0,this.lastTapSide=null,this.callbacks.onHoldSpeedEnd(t)}armSeekBurstTimer(){this.seekBurstTimer!==null&&clearTimeout(this.seekBurstTimer),this.seekBurstTimer=setTimeout(()=>{this.clearSeekBurst(),this.state="IDLE"},this.seekBurstWindowMs)}clearSeekBurst(){this.seekBurstTimer!==null&&(clearTimeout(this.seekBurstTimer),this.seekBurstTimer=null),this.seekBurstSide!==null&&(this.seekBurstSide=null,this.seekAccumulatedSec=0,this.callbacks.onSeekBurstEnd?.())}clearHoldTimer(){this.holdTimer!==null&&(clearTimeout(this.holdTimer),this.holdTimer=null)}clearSingleTapTimer(){this.singleTapTimer!==null&&(clearTimeout(this.singleTapTimer),this.singleTapTimer=null)}}const p={gamepad:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',video:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',videoTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>',importTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',importBig:'<svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',check:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',settings:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',home:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',gamepadTab:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11.5h.01M18.5 14h.01"/></svg>',plane:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>',user:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',back:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',lock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',unlock:'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-1.9"/></svg>',play:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l13 7-13 7z"/></svg>',pause:'<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg>',star:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',starFilled:'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#FFB347" stroke="#FFB347" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',search:'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',warn:'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18.2A2 2 0 003.5 21h17a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'};function ze(i){const t=i.replace(/^\uFEFF/,"").replace(/\r\n/g,`
`);return t.trimStart().startsWith("WEBVTT")?t:`WEBVTT

${t.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2").trimStart()}`}const qe=[.25,.5,.75,1,1.25,1.5,1.75,2,2.5,3],Ue=[{label:"Tắt",minutes:0},{label:"15 phút",minutes:15},{label:"30 phút",minutes:30},{label:"45 phút",minutes:45},{label:"60 phút",minutes:60},{label:"Hết video này",minutes:-1}];class Ve{root;callbacks;settings;overlayRoot;videoEl;gestureLayer;controlsOverlay;seekInput;timeCurrentEl;timeRemSpeedEl;playBtn;seekBackBtn;seekFwdBtn;speedBtn;subBtn;fitBtn;sleepBtn;lockBtn;titleEl;holdPill;seekPillLeft;seekPillRight;errorBanner;quickMenu;subFileInput;gestures;currentRecord=null;currentObjectUrl=null;currentSubUrl=null;controlsVisible=!0;controlsLocked=!1;isFillMode=!1;isScrubbing=!1;hideControlsTimer=null;sleepTimer=null;sleepModeMinutes=0;lastSavedTime=-1;lastSaveWallMs=0;loadStartMs=0;firstFrameRecorded=!1;pendingResumeSec=0;constructor(t,s,e){this.root=t,this.settings=s,this.callbacks=e,this.root.innerHTML=`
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
              <button type="button" class="vp-circle-btn" data-role="back" aria-label="Quay lại">${p.back}</button>
              <div class="vp-title">Chưa chọn video</div>
              <button type="button" class="vp-circle-btn" data-role="more" title="Tùy chọn nâng cao" aria-label="Tùy chọn">⋯</button>
              <button type="button" class="vp-circle-btn" data-role="lock" aria-label="Khóa điều khiển">${p.unlock}</button>
            </div>

            <div class="vp-center">
              <button type="button" class="vp-seek-circle" data-role="seek-back" aria-label="Lùi">−${s.seekStepSec}</button>
              <button type="button" class="vp-play-circle" data-role="play" aria-label="Phát hoặc tạm dừng">${p.play}</button>
              <button type="button" class="vp-seek-circle" data-role="seek-fwd" aria-label="Tới">+${s.seekStepSec}</button>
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
    `,this.overlayRoot=this.root.querySelector(".vp-overlay"),this.videoEl=this.root.querySelector(".vp-video"),this.gestureLayer=this.root.querySelector(".vp-gesture-layer"),this.controlsOverlay=this.root.querySelector(".vp-controls"),this.seekInput=this.root.querySelector('[data-role="seek"]'),this.timeCurrentEl=this.root.querySelector('[data-role="time-current"]'),this.timeRemSpeedEl=this.root.querySelector('[data-role="time-rem-speed"]'),this.playBtn=this.root.querySelector('[data-role="play"]'),this.seekBackBtn=this.root.querySelector('[data-role="seek-back"]'),this.seekFwdBtn=this.root.querySelector('[data-role="seek-fwd"]'),this.speedBtn=this.root.querySelector('[data-role="speed"]'),this.subBtn=this.root.querySelector('[data-role="sub"]'),this.fitBtn=this.root.querySelector('[data-role="fit"]'),this.sleepBtn=this.root.querySelector('[data-role="sleep"]'),this.lockBtn=this.root.querySelector('[data-role="lock"]'),this.titleEl=this.root.querySelector(".vp-title"),this.holdPill=this.root.querySelector(".vp-hold-pill"),this.seekPillLeft=this.root.querySelector(".vp-seek-left"),this.seekPillRight=this.root.querySelector(".vp-seek-right"),this.errorBanner=this.root.querySelector(".vp-error-banner"),this.quickMenu=this.root.querySelector('[data-role="quick-menu"]'),this.subFileInput=this.root.querySelector('[data-role="sub-file"]');const n=this.videoEl;"preservesPitch"in n&&(n.preservesPitch=!0),"webkitPreservesPitch"in n&&(n.webkitPreservesPitch=!0),this.initGestureController(),this.bindEvents()}updateSettings(t){this.settings=t,this.seekBackBtn.textContent=`−${t.seekStepSec}`,this.seekFwdBtn.textContent=`+${t.seekStepSec}`,this.holdPill.textContent=`${t.holdSpeedRate}x khi giữ tay`,this.gestures.dispose(),this.initGestureController()}isOpen(){return!this.overlayRoot.classList.contains("hidden")}loadFile(t,s){this.releaseCurrentMedia(),this.currentRecord=s,this.pendingResumeSec=s.currentTimeSec>1?s.currentTimeSec:0,this.lastSavedTime=s.currentTimeSec,this.firstFrameRecorded=!1,this.loadStartMs=performance.now(),this.errorBanner.classList.add("hidden"),this.errorBanner.textContent="",this.titleEl.textContent=s.title,this.overlayRoot.classList.remove("hidden"),document.body.classList.add("player-expanded-lock");const e=URL.createObjectURL(t);this.currentObjectUrl=e,this.videoEl.src=e;const n=this.settings.rememberPlaybackRate&&(s.playbackRate||this.settings.defaultPlaybackRate)||1;this.videoEl.playbackRate=n,this.speedBtn.textContent=`Tốc độ ${n}x`,s.subtitleVtt&&this.attachSubtitleTrack(s.subtitleVtt,s.subtitleLabel||"Phụ đề"),this.videoEl.load(),this.setControlsVisible(!0),this.callbacks.onMetricsUpdate({playbackError:null,timeToFirstFrameMs:null}),this.videoEl.play().catch(()=>{this.setControlsVisible(!0)})}close(){this.releaseCurrentMedia(),this.clearSleepTimer(),this.closeQuickMenu(),this.overlayRoot.classList.add("hidden"),document.body.classList.remove("player-expanded-lock"),this.callbacks.onClose?.()}releaseCurrentMedia(){this.flushProgress(!0),this.gestures.handleCancel(),this.videoEl.pause(),this.videoEl.removeAttribute("src"),this.clearSubtitleTrack(),this.videoEl.load(),this.currentObjectUrl&&(URL.revokeObjectURL(this.currentObjectUrl),this.currentObjectUrl=null),this.currentRecord=null}async runSeekTest(){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration)||this.videoEl.duration<2)return{ok:!1,detail:"Cần mở video dài >= 2 giây trước khi thử tua."};const t=this.videoEl.duration,s=Math.max(0,Math.min(t-1.5,t*.85)),e=this.videoEl.currentTime,n=a=>new Promise((o,r)=>{const l=performance.now(),d=window.setTimeout(()=>{w(),r(new Error(`Tua tới ${L(a)} quá thời gian (>8s)`))},8e3),c=()=>{w(),o(Math.round(performance.now()-l))},u=()=>{w(),r(new Error("Lỗi video khi thử tua"))},w=()=>{window.clearTimeout(d),this.videoEl.removeEventListener("seeked",c),this.videoEl.removeEventListener("error",u)};this.videoEl.addEventListener("seeked",c,{once:!0}),this.videoEl.addEventListener("error",u,{once:!0}),this.videoEl.currentTime=a});try{const a=await n(s),o=await n(e),r=`Tua 85%: ${a} ms | Quay lại: ${o} ms`;return this.callbacks.onMetricsUpdate({seekTestResult:r,seekTestStatus:"PASS"}),{ok:!0,detail:r}}catch(a){const o=a instanceof Error?a.message:String(a);return this.callbacks.onMetricsUpdate({seekTestResult:o,seekTestStatus:"FAIL"}),{ok:!1,detail:o}}}initGestureController(){this.gestures=new Oe({onSingleTap:()=>{if(!this.quickMenu.classList.contains("hidden")){this.closeQuickMenu();return}if(this.controlsLocked){this.setControlsVisible(!0),this.scheduleControlsHide();return}this.setControlsVisible(!this.controlsVisible)},onDoubleTapSeek:(t,s,e)=>{this.controlsLocked||(this.seekBy(e),this.showSeekFeedback(t,s))},onSeekBurstEnd:()=>{this.seekPillLeft.classList.add("hidden"),this.seekPillRight.classList.add("hidden")},onHoldSpeedStart:t=>{this.controlsLocked||!this.videoEl.src||(this.videoEl.playbackRate=t,this.holdPill.textContent=`${t}x khi giữ tay`,this.holdPill.classList.remove("hidden"))},onHoldSpeedEnd:t=>{this.videoEl.playbackRate=t,this.speedBtn.textContent=`Tốc độ ${t}x`,this.holdPill.classList.add("hidden"),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)},getCurrentPlaybackRate:()=>this.videoEl.playbackRate||1},{seekStepSec:this.settings.seekStepSec,holdSpeedRate:this.settings.holdSpeedRate})}bindEvents(){this.gestureLayer.addEventListener("contextmenu",s=>s.preventDefault()),this.gestureLayer.addEventListener("pointerdown",s=>{if(s.button!==0&&s.pointerType==="mouse")return;const e=this.gestureLayer.getBoundingClientRect();this.gestures.handlePointerDown(s.pointerId,s.clientX,s.clientY,e.left,e.width)}),this.gestureLayer.addEventListener("pointermove",s=>{this.gestures.handlePointerMove(s.pointerId,s.clientX,s.clientY)}),this.gestureLayer.addEventListener("pointerup",s=>{this.gestures.handlePointerUp(s.pointerId)}),this.gestureLayer.addEventListener("pointercancel",()=>this.gestures.handleCancel()),this.gestureLayer.addEventListener("touchcancel",()=>this.gestures.handleCancel()),window.addEventListener("blur",()=>this.gestures.handleCancel()),document.addEventListener("visibilitychange",()=>{document.hidden&&(this.gestures.handleCancel(),this.flushProgress(!0))}),window.addEventListener("pagehide",()=>{this.gestures.handleCancel(),this.flushProgress(!0)}),this.root.querySelector('[data-role="back"]')?.addEventListener("click",s=>{s.stopPropagation(),this.close()}),this.playBtn.addEventListener("click",s=>{s.stopPropagation(),!(this.controlsLocked||!this.videoEl.src)&&(this.videoEl.paused?this.videoEl.play().catch(()=>{}):this.videoEl.pause())}),this.seekBackBtn.addEventListener("click",s=>{s.stopPropagation(),this.controlsLocked||this.seekBy(-this.settings.seekStepSec)}),this.seekFwdBtn.addEventListener("click",s=>{s.stopPropagation(),this.controlsLocked||this.seekBy(this.settings.seekStepSec)}),this.lockBtn.addEventListener("click",s=>{s.stopPropagation(),this.controlsLocked=!this.controlsLocked,this.lockBtn.innerHTML=this.controlsLocked?p.lock:p.unlock,this.controlsOverlay.classList.toggle("vp-locked",this.controlsLocked),this.closeQuickMenu()}),this.fitBtn.addEventListener("click",s=>{s.stopPropagation(),this.isFillMode=!this.isFillMode,this.videoEl.style.objectFit=this.isFillMode?"cover":"contain",this.fitBtn.textContent=this.isFillMode?"Lấp đầy":"Vừa khung"}),this.speedBtn.addEventListener("click",s=>{s.stopPropagation(),this.openSpeedMenu()}),this.sleepBtn.addEventListener("click",s=>{s.stopPropagation(),this.openSleepMenu()}),this.subBtn.addEventListener("click",s=>{s.stopPropagation(),this.openSubtitleMenu()}),this.root.querySelector('[data-role="more"]')?.addEventListener("click",s=>{s.stopPropagation(),this.openMoreMenu()}),this.subFileInput.addEventListener("change",async()=>{const s=this.subFileInput.files?.[0];if(!s)return;const e=await s.text(),n=ze(e);this.attachSubtitleTrack(n,s.name),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{subtitleVtt:n,subtitleLabel:s.name}),this.closeQuickMenu()}),this.seekInput.addEventListener("input",()=>{this.isScrubbing=!0,this.updateTimeLabels(Number(this.seekInput.value),this.videoEl.duration||0)}),this.seekInput.addEventListener("change",()=>{const s=Number(this.seekInput.value);Number.isFinite(s)&&(this.videoEl.currentTime=s),this.isScrubbing=!1,this.flushProgress(!0)}),this.videoEl.addEventListener("loadedmetadata",()=>{const s=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:0;this.seekInput.max=String(s||100),this.pendingResumeSec>1&&s>0&&this.pendingResumeSec<s-2&&(this.videoEl.currentTime=this.pendingResumeSec),this.pendingResumeSec=0;const e=this.detectCodecInfo();this.callbacks.onMetricsUpdate({videoDurationSec:s,videoWidth:this.videoEl.videoWidth||null,videoHeight:this.videoEl.videoHeight||null,codecInfo:e}),this.currentRecord&&this.currentRecord.storageMode!=="direct-files"&&this.callbacks.onProgressSave(this.currentRecord.id,{durationSec:s,width:this.videoEl.videoWidth||null,height:this.videoEl.videoHeight||null,codecInfo:e,offlineVerifiedAt:Date.now()}),this.updateTimeLabels(this.videoEl.currentTime,s)});const t=()=>{if(this.firstFrameRecorded||this.loadStartMs<=0)return;this.firstFrameRecorded=!0;const s=Math.max(1,Math.round(performance.now()-this.loadStartMs));this.callbacks.onMetricsUpdate({timeToFirstFrameMs:s,lastSuccessfulPlaybackAt:Date.now()})};this.videoEl.addEventListener("loadeddata",t),this.videoEl.addEventListener("playing",()=>{t(),this.playBtn.innerHTML=p.pause,this.scheduleControlsHide()}),this.videoEl.addEventListener("pause",()=>{this.playBtn.innerHTML=p.play,this.flushProgress(!0),this.setControlsVisible(!0)}),this.videoEl.addEventListener("timeupdate",()=>{this.isScrubbing||(this.seekInput.value=String(this.videoEl.currentTime||0),this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0)),this.flushProgress(!1)}),this.videoEl.addEventListener("ended",()=>{this.playBtn.innerHTML=p.play;const s=this.currentRecord?.id;if(this.flushProgress(!0,!0),this.sleepModeMinutes===-1){this.clearSleepTimer(),this.setControlsVisible(!0);return}this.settings.autoplayNext&&s&&this.callbacks.onRequestNext?this.callbacks.onRequestNext(s):this.setControlsVisible(!0)}),this.videoEl.addEventListener("error",()=>{const s=this.videoEl.error,e=s?`MediaError mã ${s.code}${s.message?`: ${s.message}`:""}`:"Không thể giải mã hoặc phát video này.";this.errorBanner.textContent=`Lỗi phát video: ${e}`,this.errorBanner.classList.remove("hidden"),this.callbacks.onMetricsUpdate({playbackError:e})})}openSpeedMenu(){const t=this.videoEl.playbackRate||1;this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tốc độ phát</div>
      <div class="vp-menu-grid">
        ${qe.map(s=>`<button type="button" class="vp-menu-chip ${s===t?"active":""}" data-rate="${s}">${s}x</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-rate]").forEach(s=>{s.addEventListener("click",e=>{e.stopPropagation();const n=Number(s.dataset.rate)||1;this.videoEl.playbackRate=n,this.speedBtn.textContent=`Tốc độ ${n}x`,this.updateTimeLabels(this.videoEl.currentTime,this.videoEl.duration||0),this.flushProgress(!0),this.closeQuickMenu()})})}openSleepMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Hẹn giờ ngủ</div>
      <div class="vp-menu-list">
        ${Ue.map(t=>`<button type="button" class="vp-menu-item ${this.sleepModeMinutes===t.minutes?"active":""}" data-mins="${t.minutes}">${t.label}</button>`).join("")}
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-mins]").forEach(t=>{t.addEventListener("click",s=>{s.stopPropagation();const e=Number(t.dataset.mins);this.setSleepTimer(e),this.closeQuickMenu()})})}openSubtitleMenu(){const t=Array.from(this.videoEl.textTracks),s=t.some(e=>e.mode==="showing");this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Phụ đề (.vtt / .srt)</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item ${s?"":"active"}" data-sub-act="off">Tắt phụ đề</button>
        ${t.map((e,n)=>`<button type="button" class="vp-menu-item ${e.mode==="showing"?"active":""}" data-sub-idx="${n}">${e.label||`Phụ đề #${n+1}`}</button>`).join("")}
        <button type="button" class="vp-menu-item" data-sub-act="load">+ Chọn tệp .vtt / .srt từ Tệp</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelector('[data-sub-act="off"]')?.addEventListener("click",e=>{e.stopPropagation();for(const n of Array.from(this.videoEl.textTracks))n.mode="disabled";this.subBtn.textContent="Phụ đề",this.closeQuickMenu()}),this.quickMenu.querySelector('[data-sub-act="load"]')?.addEventListener("click",e=>{e.stopPropagation(),this.subFileInput.value="",this.subFileInput.click()}),this.quickMenu.querySelectorAll("[data-sub-idx]").forEach(e=>{e.addEventListener("click",n=>{n.stopPropagation();const a=Number(e.dataset.subIdx);Array.from(this.videoEl.textTracks).forEach((o,r)=>{o.mode=r===a?"showing":"disabled"}),this.subBtn.textContent="Phụ đề: Bật",this.closeQuickMenu()})})}openMoreMenu(){this.quickMenu.innerHTML=`
      <div class="vp-menu-title">Tùy chọn nâng cao</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item" data-more="prev">Video trước</button>
        <button type="button" class="vp-menu-item" data-more="next">Video tiếp theo</button>
        <button type="button" class="vp-menu-item" data-more="restart">Phát lại từ đầu</button>
        <button type="button" class="vp-menu-item" data-more="native-fs">Toàn màn hình gốc (iOS)</button>
        <button type="button" class="vp-menu-item" data-more="seek-test">Chạy kiểm tra tua 85% (Probe)</button>
      </div>
    `,this.quickMenu.classList.remove("hidden"),this.quickMenu.querySelectorAll("[data-more]").forEach(t=>{t.addEventListener("click",async s=>{s.stopPropagation();const e=t.dataset.more;if(this.closeQuickMenu(),e==="prev"&&this.currentRecord)this.callbacks.onRequestPrev?.(this.currentRecord.id);else if(e==="next"&&this.currentRecord)this.callbacks.onRequestNext?.(this.currentRecord.id);else if(e==="restart")this.videoEl.currentTime=0,this.videoEl.play().catch(()=>{});else if(e==="native-fs"){const n=this.videoEl;typeof n.webkitEnterFullscreen=="function"?n.webkitEnterFullscreen():typeof this.videoEl.requestFullscreen=="function"&&this.videoEl.requestFullscreen().catch(()=>{})}else if(e==="seek-test"){const n=await this.runSeekTest();alert(n.ok?`Kiểm tra tua thành công:
${n.detail}`:`Kiểm tra tua lỗi:
${n.detail}`)}})})}closeQuickMenu(){this.quickMenu.classList.add("hidden")}setSleepTimer(t){if(this.clearSleepTimer(),this.sleepModeMinutes=t,t===0){this.sleepBtn.textContent="Hẹn giờ ngủ";return}if(t===-1){this.sleepBtn.textContent="Ngủ: Hết video";return}this.sleepBtn.textContent=`Ngủ: ${t}p`,this.sleepTimer=setTimeout(()=>{this.videoEl.pause(),this.clearSleepTimer()},t*6e4)}clearSleepTimer(){this.sleepTimer&&(clearTimeout(this.sleepTimer),this.sleepTimer=null),this.sleepModeMinutes=0,this.sleepBtn.textContent="Hẹn giờ ngủ"}attachSubtitleTrack(t,s){this.clearSubtitleTrack();const e=new Blob([t],{type:"text/vtt;charset=utf-8"});this.currentSubUrl=URL.createObjectURL(e);const n=document.createElement("track");n.kind="subtitles",n.label=s,n.srclang="vi",n.src=this.currentSubUrl,n.default=!0,this.videoEl.appendChild(n),n.track.mode="showing",this.subBtn.textContent="Phụ đề: Bật"}clearSubtitleTrack(){this.videoEl.querySelectorAll("track").forEach(t=>t.remove()),this.currentSubUrl&&(URL.revokeObjectURL(this.currentSubUrl),this.currentSubUrl=null),this.subBtn.textContent="Phụ đề"}detectCodecInfo(){const t=this.currentRecord?.mimeType||"video/mp4",s=this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),e=this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"'),n=this.videoEl.videoWidth&&this.videoEl.videoHeight?`${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`:"không rõ";return`${t} (${n}) | H.264:${s||"no"} HEVC:${e||"no"}`}seekBy(t){if(!this.videoEl.src||!Number.isFinite(this.videoEl.duration))return;const s=Math.max(0,Math.min(this.videoEl.duration,this.videoEl.currentTime+t));this.videoEl.currentTime=s,this.seekInput.value=String(s),this.updateTimeLabels(s,this.videoEl.duration),this.flushProgress(!0)}showSeekFeedback(t,s){const e=t==="left"?this.seekPillLeft:this.seekPillRight;(t==="left"?this.seekPillRight:this.seekPillLeft).classList.add("hidden"),e.textContent=`${s>0?"+":"−"}${Math.abs(s)}s`,e.classList.remove("hidden")}updateTimeLabels(t,s){this.timeCurrentEl.textContent=`${L(t)} / ${L(s)}`;const e=this.videoEl.playbackRate||1,n=Math.max(0,(Number.isFinite(s)?s:0)-t),a=n/e;this.timeRemSpeedEl.textContent=n>0?e!==1?`Còn ${L(a)} (${e}x)`:`Còn ${L(n)}`:""}setControlsVisible(t){this.controlsVisible=t,this.controlsOverlay.dataset.visible=String(t),t&&!this.videoEl.paused?this.scheduleControlsHide():this.hideControlsTimer&&(clearTimeout(this.hideControlsTimer),this.hideControlsTimer=null)}scheduleControlsHide(){this.hideControlsTimer&&clearTimeout(this.hideControlsTimer),this.hideControlsTimer=setTimeout(()=>{!this.videoEl.paused&&!this.isScrubbing&&this.quickMenu.classList.contains("hidden")&&(this.controlsVisible=!1,this.controlsOverlay.dataset.visible="false")},3200)}flushProgress(t,s=!1){if(!this.currentRecord||this.currentRecord.storageMode==="direct-files")return;const e=Date.now(),n=this.videoEl.currentTime||0;if(!t&&(e-this.lastSaveWallMs<3e3||Math.abs(n-this.lastSavedTime)<1))return;this.lastSaveWallMs=e,this.lastSavedTime=n;const a=Number.isFinite(this.videoEl.duration)?this.videoEl.duration:this.currentRecord.durationSec??0,o=s||a>0&&n/a>=.92;this.callbacks.onProgressSave(this.currentRecord.id,{currentTimeSec:s?0:n,playbackRate:this.videoEl.playbackRate||1,watched:o,lastPlayedAt:e})}}const me={seekStepSec:10,holdSpeedRate:2,autoplayNext:!0,rememberPlaybackRate:!0,defaultPlaybackRate:1,pureBlackBg:!1,lockUpdatesDuringFlight:!0,airplaneModeConfirmedAt:null,physicalDeviceConfirmedAt:null};function We(){const i=new Date;i.setMinutes(0,0,0);const t=e=>String(e).padStart(2,"0");return{fromAirport:"SGN",toAirport:"JFK",departureIso:`${i.getFullYear()}-${t(i.getMonth()+1)}-${t(i.getDate())}T${t(i.getHours())}:${t(i.getMinutes())}`,durationMinutes:1320,destUtcOffsetHours:-5}}function ge(i,t=Date.now()){const s=Date.parse(i.departureIso);if(!Number.isFinite(s)||i.durationMinutes<=0)return{configured:!1,status:"unconfigured",elapsedMinutes:0,remainingMinutes:0,progressPercent:0,estimatedArrivalLocal:"--:--",estimatedArrivalDest:"--:--"};const e=i.durationMinutes*6e4,n=s+e;let a,o=0,r=e;t<s?(a="not_started",o=0,r=e):t>=n?(a="arrived",o=e,r=0):(a="in_flight",o=t-s,r=n-t);const l=Math.max(0,Math.min(100,o/e*100)),d=new Date(n),c=U=>String(U).padStart(2,"0"),u=`${c(d.getHours())}:${c(d.getMinutes())}`,w=n+i.destUtcOffsetHours*36e5,S=new Date(w),A=`${c(S.getUTCHours())}:${c(S.getUTCMinutes())} (UTC${i.destUtcOffsetHours>=0?"+":""}${i.destUtcOffsetHours})`;return{configured:!0,status:a,elapsedMinutes:Math.floor(o/6e4),remainingMinutes:Math.ceil(r/6e4),progressPercent:l,estimatedArrivalLocal:u,estimatedArrivalDest:A}}function W(i){const t=Math.max(0,Math.round(i)),s=Math.floor(t/60),e=t%60;return`${s}:${String(e).padStart(2,"0")}`}function F(i){const t=Math.max(0,Math.round(i)),s=Math.floor(t/3600),e=Math.floor(t%3600/60);return s>0?`${s} giờ ${e} phút`:e>0?`${e} phút`:`${t} giây`}const b={selectedVideoSizeBytes:null,importedVideoSizeBytes:null,importDurationMs:null,importThroughputMBps:null,videoDurationSec:null,videoWidth:null,videoHeight:null,codecInfo:null,timeToFirstFrameMs:null,playbackError:null,seekTestResult:null,seekTestStatus:"UNTESTED",lastSuccessfulPlaybackAt:null};let I="video",$="library",H="flight",q="recent",R="date",ce="",N=!1;const E=new Set;let J=!1,re=1,y={...me},T=We(),g=[],f=null,Z=0,X=null,m={active:!1,fileName:"",percent:0,writtenBytes:0,totalBytes:0,throughputMBps:0,warning:""},D,oe=null;function je(i){return i==="REQUIRES PHYSICAL DEVICE TEST"?"badge-PHYSICAL":`badge-${i}`}function fe(){document.documentElement.dataset.oled=String(y.pureBlackBg)}async function Y(i){y={...y,...i},fe(),D?.updateSettings(y),await he("flightos_settings",y)}async function Ge(i){T={...T,...i},await he("flightos_flight_config",T)}function O(){return g.filter(i=>i.importState==="Ready")}function le(){const i=O(),t=ce.trim().toLowerCase();return i.filter(e=>t&&!`${e.title} ${e.fileName} ${e.playlist||""} ${e.channel||""} ${e.category||""}`.toLowerCase().includes(t)?!1:q==="unwatched"?!e.watched:q==="favorites"?!!e.favorite:q==="playlists"?!!e.playlist:q==="channels"?!!e.channel:!0).sort((e,n)=>R==="title"?e.title.localeCompare(n.title,"vi"):R==="duration"?(n.durationSec??0)-(e.durationSec??0):R==="size"?(n.importedSizeBytes||n.sizeBytes)-(e.importedSizeBytes||e.sizeBytes):n.addedAt-e.addedAt)}function te(){const i=O();let t=0,s=0,e=0;for(const n of i){const a=n.durationSec??0;t+=a,n.watched||(s+=Math.max(0,a-(n.currentTimeSec||0))),e+=n.importedSizeBytes||n.sizeBytes||0}return{count:i.length,totalDur:t,unwatchedDur:s,totalBytes:e}}async function j(){const i=O();let t=0;for(const s of i){if(!s.opfsPath)continue;const e=await ee(s.opfsPath);e&&e.size===(s.importedSizeBytes||s.sizeBytes)&&t++}return Z=t,t}async function de(i){if(!i.opfsPath)return;const t=await ee(i.opfsPath);if(!t){alert("Không thể đọc tệp video từ OPFS. Hệ điều hành có thể đã dọn bộ nhớ tạm.");return}b.selectedVideoSizeBytes=i.sizeBytes,b.importedVideoSizeBytes=t.size,b.importDurationMs=i.importDurationMs,b.importThroughputMBps=i.importThroughputMbps,D.loadFile(t,i)}async function _e(i){return new Promise(t=>{const s=URL.createObjectURL(i),e=document.createElement("video");e.muted=!0,e.playsInline=!0,e.preload="metadata";const n=o=>{URL.revokeObjectURL(s),e.removeAttribute("src"),e.load(),t(o)},a=window.setTimeout(()=>n(void 0),3500);e.onloadeddata=()=>{try{e.currentTime=Math.min(2,(e.duration||0)*.1)}catch{clearTimeout(a),n(void 0)}},e.onseeked=()=>{clearTimeout(a);try{const r=Math.round(e.videoHeight/Math.max(1,e.videoWidth)*320)||180,l=document.createElement("canvas");l.width=320,l.height=r;const d=l.getContext("2d");if(!d)return n(void 0);d.drawImage(e,0,0,320,r),n(l.toDataURL("image/jpeg",.65))}catch{n(void 0)}},e.onerror=()=>{clearTimeout(a),n(void 0)},e.src=s})}async function Ke(i){if(b.selectedVideoSizeBytes=i.size,f||(f=await C(b)),!f.opfs.available||!f.opfs.preferredMode){m.warning='Trình duyệt hiện tại không hỗ trợ OPFS. Hãy dùng "Phát trực tiếp từ Tệp (không sao chép)".',h();return}await ve();const t=await pe(),s=256*1024*1024;t.remainingBytes!==null&&i.size+s>t.remainingBytes?m.warning=`Cảnh báo: Video (${k(i.size)}) gần vượt dung lượng trống ước tính (${k(t.remainingBytes)}). Đang thử nhập an toàn...`:m.warning="Lưu ý: Tệp gốc trong ứng dụng Tệp của bạn không bao giờ bị tự động xóa.";const e=`vid_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,n={id:e,title:i.name.replace(/\.[^.]+$/,""),fileName:i.name,mimeType:i.type||"video/mp4",sizeBytes:i.size,importedSizeBytes:0,storageMode:f.opfs.preferredMode,opfsPath:null,importState:"Importing",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:y.defaultPlaybackRate||1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};await se(n),g=await M(),X=new AbortController,m.active=!0,m.fileName=i.name,m.percent=0,m.writtenBytes=0,m.totalBytes=i.size,m.throughputMBps=0,h();try{const a=await Ce(i,e,f.opfs.preferredMode,l=>{m.percent=l.percent,m.writtenBytes=l.writtenBytes,m.totalBytes=l.totalBytes,m.throughputMBps=l.throughputMBps;const d=document.getElementById("live-import-bar"),c=document.getElementById("live-import-pct"),u=document.getElementById("live-import-meta");d&&(d.style.width=`${l.percent.toFixed(1)}%`),c&&(c.textContent=`${l.percent.toFixed(0)}%`),u&&(u.textContent=`${k(l.writtenBytes)} / ${k(l.totalBytes)} · ${l.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong`)},X.signal),o=await ee(a.opfsPath),r=o?await _e(o):void 0;n.importState="Ready",n.opfsPath=a.opfsPath,n.importedSizeBytes=a.sizeBytes,n.importDurationMs=a.durationMs,n.importThroughputMbps=a.throughputMBps,n.thumbnailDataUrl=r,n.offlineVerifiedAt=Date.now(),await se(n),b.importedVideoSizeBytes=a.sizeBytes,b.importDurationMs=a.durationMs,b.importThroughputMBps=a.throughputMBps,m.active=!1,g=await M(),await j(),f=await C(b),$="library",h(),o&&D.loadFile(o,n)}catch(a){const o=a instanceof DOMException&&a.name==="AbortError";n.importState=o?"Cancelled":"Failed",await se(n),m.active=!1,m.warning=o?"Đã hủy nhập video. Dữ liệu tạm chưa hoàn tất đã được dọn sạch.":`Nhập thất bại: ${a instanceof Error?a.message:String(a)}`,g=await M(),f=await C(b),h()}finally{X=null}}function Ye(i){b.selectedVideoSizeBytes=i.size;const t={id:`direct_${Date.now()}`,title:`${i.name} (Phát trực tiếp)`,fileName:i.name,mimeType:i.type||"video/mp4",sizeBytes:i.size,importedSizeBytes:0,storageMode:"direct-files",opfsPath:null,importState:"Ready",importDurationMs:null,importThroughputMbps:null,durationSec:null,width:null,height:null,codecInfo:null,currentTimeSec:0,playbackRate:1,watched:!1,addedAt:Date.now(),lastPlayedAt:null};D.loadFile(i,t)}function ie(){return`
    <div class="mode-switch" role="tablist" aria-label="Chế độ FlightOS">
      <button type="button" class="mode-btn ${I==="games"?"active-games":""}" data-mode="games">
        ${p.gamepad} Games
      </button>
      <button type="button" class="mode-btn ${I==="video"?"active-video":""}" data-mode="video">
        ${p.video} Video
      </button>
    </div>
  `}function Qe(){const i=O(),t=te(),s=[...i].filter(r=>!r.watched&&r.currentTimeSec>2).sort((r,l)=>(l.lastPlayedAt??0)-(r.lastPlayedAt??0))[0],e=le(),n=f?.storage.supported?k(f.storage.remainingBytes):"Chưa rõ",a=s?(()=>{const r=s.durationSec||0,l=r>0?Math.min(100,s.currentTimeSec/r*100):0,d=Math.max(0,r-s.currentTimeSec);return`
          <div class="eyebrow-muted">XEM TIẾP</div>
          <div class="hero-card" data-play-id="${v(s.id)}">
            <div class="hero-thumb">
              ${s.thumbnailDataUrl?`<img src="${s.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${p.videoTab}<span class="muted">${v(s.fileName)}</span></div>`}
              <span class="thumb-badge">${L(s.currentTimeSec)} / ${L(r)}</span>
            </div>
            <div class="progress-track"><div class="progress-fill-video" style="width:${l.toFixed(1)}%"></div></div>
            <div style="font-size:16px;font-weight:700;">${v(s.title)}</div>
            <div class="muted">
              Còn ${F(d)}
              ${s.height?` · ${s.height}p`:""}
              · ${k(s.importedSizeBytes||s.sizeBytes)}
            </div>
          </div>
        `})():"",o=e.length===0?`<div class="card" style="text-align:center;padding:24px 16px;">
           <div style="font-weight:700;font-size:15px;">${i.length===0?"Chưa có video nào trong máy":"Không tìm thấy video phù hợp"}</div>
           <div class="muted">${i.length===0?"Chuyển sang tab Nhập để thêm video MP4 từ Tệp vào bộ nhớ offline.":"Thử đổi bộ lọc hoặc từ khóa tìm kiếm."}</div>
           ${i.length===0?'<button type="button" class="btn btn-video" id="btn-go-import">Nhập video ngay</button>':""}
         </div>`:e.map(r=>{const l=r.durationSec||0,d=l>0?Math.min(100,r.currentTimeSec/l*100):0,c=E.has(r.id);return`
              <div class="video-row">
                ${N?`<input type="checkbox" class="multi-chk" data-id="${v(r.id)}" ${c?"checked":""} style="width:20px;height:20px;accent-color:var(--video);" />`:""}
                <div class="video-thumb" data-play-id="${v(r.id)}">
                  ${r.thumbnailDataUrl?`<img src="${r.thumbnailDataUrl}" alt="" loading="lazy" />`:`<div class="thumb-placeholder">${p.video}</div>`}
                  ${l>0?`<span class="thumb-badge">${L(l)}</span>`:""}
                </div>
                <div class="video-info" data-play-id="${v(r.id)}">
                  <div class="video-title">${v(r.title)}</div>
                  <div class="muted">
                    ${r.height?`${r.height}p · `:""}${k(r.importedSizeBytes||r.sizeBytes)}
                    ${r.watched?" · Đã xem":""}
                    ${r.playlist?` · ${v(r.playlist)}`:""}
                    ${r.channel?` · ${v(r.channel)}`:""}
                  </div>
                  ${d>1&&!r.watched?`<div class="progress-track"><div class="progress-fill-video" style="width:${d.toFixed(1)}%"></div></div>`:""}
                </div>
                <div class="video-actions">
                  <button type="button" class="icon-ghost" data-fav-id="${v(r.id)}" aria-label="Yêu thích">
                    ${r.favorite?p.starFilled:p.star}
                  </button>
                  <button type="button" class="icon-ghost" data-edit-id="${v(r.id)}" aria-label="Sửa thông tin" style="font-size:12px;">⋯</button>
                </div>
              </div>
            `}).join("");return`
    ${ie()}
    <div class="row">
      <div>
        <div class="eyebrow">LƯU TRÊN MÁY</div>
        <h1 class="page-title">Video của bạn</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-toggle-multi">${N?"Xong":"Chọn nhiều"}</button>
    </div>

    <div class="card" style="padding:12px 14px;gap:6px;">
      <div class="row">
        <span class="muted">Tổng offline: <strong style="color:var(--text)">${t.count} video</strong> (${F(t.totalDur)})</span>
        <span class="mono muted">${k(t.totalBytes)}</span>
      </div>
      <div class="row">
        <span class="muted">Chưa xem: <strong style="color:var(--video)">${F(t.unwatchedDur)}</strong></span>
        <span class="muted">Trống ước tính: ${n}</span>
      </div>
    </div>

    ${a}

    <div class="search-bar">
      <div class="search-wrap">
        ${p.search}
        <input type="search" id="lib-search" class="input-box" placeholder="Tìm video, danh sách, kênh..." value="${v(ce)}" />
      </div>
      <select id="lib-sort" class="select-box" style="width:auto;min-width:118px;" aria-label="Sắp xếp">
        <option value="date" ${R==="date"?"selected":""}>Mới thêm</option>
        <option value="title" ${R==="title"?"selected":""}>Tên A–Z</option>
        <option value="duration" ${R==="duration"?"selected":""}>Thời lượng</option>
        <option value="size" ${R==="size"?"selected":""}>Dung lượng</option>
      </select>
    </div>

    <div class="chips-row">
      ${[["recent","Mới thêm"],["unwatched","Chưa xem"],["favorites","Yêu thích"],["playlists","Danh sách"],["channels","Kênh / Nguồn"]].map(([r,l])=>`<button type="button" class="chip ${q===r?"active-video":""}" data-filter="${r}">${l}</button>`).join("")}
    </div>

    ${N?`<div class="row card" style="padding:10px 12px;">
             <span class="muted">Đã chọn ${E.size} video</span>
             <div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-sm" id="btn-bulk-playlist">Gán danh sách</button>
               <button type="button" class="btn btn-sm btn-danger" id="btn-bulk-delete">Xóa đã chọn</button>
             </div>
           </div>`:""}

    <div style="display:flex;flex-direction:column;gap:4px;">${o}</div>
  `}function Xe(){const i=g.filter(t=>t.importState!=="Ready");return`
    <div>
      <div class="eyebrow">THÊM VÀO MÁY</div>
      <h1 class="page-title">Nhập video</h1>
    </div>

    <div class="card card-dashed">
      <div style="color:var(--video)">${p.importBig}</div>
      <div style="font-size:16px;font-weight:700;">Chọn video trong Tệp</div>
      <div class="muted">MP4 H.264 + AAC chạy mượt nhất · Sao chép từng phần 4 MB vào OPFS</div>
      <button type="button" class="btn btn-video btn-full" id="btn-import-opfs">Chọn tệp để lưu offline</button>
      <button type="button" class="btn btn-full" id="btn-play-direct">Phát trực tiếp từ Tệp (không sao chép)</button>
    </div>

    ${m.active?`
          <div class="eyebrow-muted">ĐANG NHẬP</div>
          <div class="card">
            <div class="row">
              <div style="font-weight:700;font-size:14px;flex:1;word-break:break-word;">${v(m.fileName)}</div>
              <div class="mono" id="live-import-pct" style="color:var(--video);font-weight:700;">${m.percent.toFixed(0)}%</div>
            </div>
            <div class="progress-track"><div class="progress-fill-video" id="live-import-bar" style="width:${m.percent.toFixed(1)}%"></div></div>
            <div class="row">
              <div class="muted" id="live-import-meta">${k(m.writtenBytes)} / ${k(m.totalBytes)} · ${m.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong</div>
              <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-import">Hủy</button>
            </div>
          </div>
        `:""}

    ${m.warning?`<div class="card" style="border-color:rgba(255,179,71,0.45);color:var(--games);font-size:13px;">${v(m.warning)}</div>`:""}

    ${i.length>0?`<div class="card">
             <div class="eyebrow-muted">LẦN NHẬP CHƯA HOÀN TẤT (${i.length})</div>
             ${i.map(t=>`<div class="row"><span class="muted">${v(t.title)} (${t.importState})</span><button type="button" class="btn btn-sm btn-danger" data-del-rec="${v(t.id)}">Dọn</button></div>`).join("")}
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
  `}function Je(){const i=O(),t=g.filter(B=>B.importState!=="Ready").length,s=te(),e=f,n=!!e?.isStandalone,a=!!(e?.sw.cacheReady&&e?.sw.controlled),o=!!(e?.opfs.available&&e?.idb.ok),r=i.length>0&&Z===i.length,l=!!y.airplaneModeConfirmedAt,d=n&&a&&o&&r&&t===0;let c="CHƯA SẴN SÀNG",u="var(--fail)",w="Hoàn tất các mục kiểm tra tự động bên dưới trước khi bay.";d&&l?(c="SẴN SÀNG BAY",u="var(--ok)",w="Đã kiểm tra tự động và xác nhận chế độ máy bay trên thiết bị."):d?(c="CÒN 1 BƯỚC",u="var(--games)",w="Hãy bật Chế độ máy bay, đóng app rồi mở lại để xác nhận thực tế."):a&&o&&(c="ĐANG CHUẨN BỊ",u="var(--games)",w=n?i.length===0?"Hãy nhập ít nhất 1 video và kiểm tra phát thử.":"Một số video chưa xác minh đọc được từ OPFS.":"Thêm FlightOS vào Màn hình chính trong Safari rồi mở từ biểu tượng.");const S=e?.storage.quotaBytes??0,A=e?.storage.usageBytes??s.totalBytes,U=S>0?Math.min(100,A/S*100):0,K=(B,be,ye,we)=>`
    <div class="list-row">
      <div style="color:${B?"var(--ok)":be?"var(--games)":"var(--fail)"}">
        ${B?p.check:p.warn}
      </div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:600;">${ye}</div>
        <div class="muted">${we}</div>
      </div>
    </div>
  `;return`
    <div>
      <div class="eyebrow">KIỂM TRA TRƯỚC KHI BAY</div>
      <h1 class="page-title">Sẵn sàng offline</h1>
    </div>

    <div class="card" style="align-items:center;text-align:center;padding:20px;">
      <div class="eyebrow-muted">TRẠNG THÁI</div>
      <div class="mono" style="font-size:28px;font-weight:800;color:${u};">${c}</div>
      <div class="muted">${w}</div>
    </div>

    <div class="card" style="gap:0;padding:4px 16px;">
      ${K(n,!n,n?"Đã thêm vào Màn hình chính":"Chưa mở từ Màn hình chính","Tự động kiểm tra (Standalone PWA)")}
      ${K(a,!!e?.sw.registered,a?`App đã lưu trong máy (${e?.sw.cachedCount}/${e?.sw.expectedCount||e?.sw.cachedCount})`:"Bộ đệm ứng dụng chưa đầy đủ","Tự động kiểm tra (Service Worker + Cache Storage)")}
      ${K(o,!1,o?`OPFS & IndexedDB sẵn sàng (${e?.opfs.preferredMode})`:"Lỗi bộ nhớ cục bộ","Tự động kiểm tra")}
      ${K(r,i.length===0,`Video đọc được: ${Z}/${i.length}`,t>0?`Cảnh báo: ${t} lần nhập chưa hoàn tất`:"Tự động kiểm tra OPFS")}
      <div class="list-row">
        <div style="color:${l?"var(--ok)":"var(--games)"}">${p.plane}</div>
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:600;">Thử chế độ máy bay trên iPhone</div>
          <div class="muted">${l?`Đã xác nhận lúc ${new Date(y.airplaneModeConfirmedAt).toLocaleTimeString()}`:"Bắt buộc bạn tự xác nhận trên iPhone thật"}</div>
        </div>
        <button type="button" class="btn btn-sm ${l?"":"btn-games"}" id="btn-confirm-airplane">
          ${l?"Đã xác nhận":"Xác nhận"}
        </button>
      </div>
    </div>

    <div class="card" style="gap:8px;">
      <div class="row">
        <span style="font-size:13px;font-weight:600;">Bộ nhớ app đang dùng</span>
        <span class="mono muted">${k(A)}${S>0?` / ${k(S)}`:""}</span>
      </div>
      <div class="progress-track"><div class="progress-fill-video" style="width:${U.toFixed(1)}%"></div></div>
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
          <button type="button" class="btn btn-sm" id="btn-toggle-adv">${J?"Thu gọn":"Mở chi tiết"}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-diag">Sao chép báo cáo</button>
        </div>
      </div>
      ${J&&e?`<div style="display:flex;flex-direction:column;gap:8px;">
              ${e.items.map(B=>`
                  <div class="row" style="padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:10px;align-items:flex-start;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;">${v(B.label)}</div>
                      <div class="muted" style="word-break:break-word;">${v(B.value)}</div>
                      ${B.detail?`<div class="muted" style="font-size:11px;">${v(B.detail)}</div>`:""}
                    </div>
                    <span class="badge ${je(B.status)}">${v(B.status)}</span>
                  </div>
                `).join("")}
            </div>`:'<div class="muted">Gồm 25 chỉ số kỹ thuật: OPFS, Worker, IndexedDB, thời gian khung hình đầu, kiểm tra tua 85%, và Service Worker.</div>'}
    </div>
  `}function Ze(){const i=(t,s,e)=>`
    <button type="button" class="toggle-btn" data-toggle="${t}" data-on="${s}" aria-label="${e}: ${s?"bật":"tắt"}">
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
          ${[5,10,15,30].map(t=>`<option value="${t}" ${y.seekStepSec===t?"selected":""}>${t} giây</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tốc độ khi nhấn giữ</div>
        <select id="set-hold-speed" class="select-box" style="width:auto;height:36px;">
          ${[1.5,2,2.5,3].map(t=>`<option value="${t}" ${y.holdSpeedRate===t?"selected":""}>${t}x</option>`).join("")}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tự phát video tiếp theo</div>
        ${i("autoplayNext",y.autoplayNext,"Tự phát video tiếp theo")}
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nhớ tốc độ phát</div>
        ${i("rememberPlaybackRate",y.rememberPlaybackRate,"Nhớ tốc độ phát")}
      </div>
    </div>

    <div class="eyebrow-muted">TIẾT KIỆM PIN &amp; HIỂN THỊ</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nền đen hoàn toàn (OLED)</div>
        ${i("pureBlackBg",y.pureBlackBg,"Nền đen hoàn toàn")}
      </div>
    </div>

    <div class="eyebrow-muted">AN TOÀN DỮ LIỆU &amp; CHUYẾN BAY</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Khóa cập nhật khi đang bay</div>
        ${i("lockUpdatesDuringFlight",y.lockUpdatesDuringFlight,"Khóa cập nhật khi đang bay")}
      </div>
      ${f?.sw.waitingUpdate?`<div class="list-row">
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
  `}function et(){const i=ge(T),t=te(),s=t.unwatchedDur/Math.max(.25,re),e=2*Math.PI*84,n=i.progressPercent/100*e;return`
    ${ie()}
    <div>
      <div class="eyebrow">ĐỒNG HỒ HÀNH TRÌNH (ƯỚC TÍNH)</div>
      <h1 class="page-title">Chuyến bay</h1>
    </div>

    <div class="ring-wrap">
      <svg role="img" aria-label="Còn ${W(i.remainingMinutes)}" width="196" height="196" viewBox="0 0 190 190">
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--border)" stroke-width="12" />
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--games)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${n.toFixed(1)} ${e.toFixed(1)}" transform="rotate(-90 95 95)" />
      </svg>
      <div class="ring-center">
        <div class="eyebrow-muted">${i.status==="arrived"?"ĐÃ ĐẾN":"CÒN LẠI"}</div>
        <div class="mono" style="font-size:38px;font-weight:700;line-height:1.15;">${W(i.remainingMinutes)}</div>
        <div class="muted">trên ${(T.durationMinutes/60).toFixed(1)} giờ · ${i.progressPercent.toFixed(0)}%</div>
      </div>
    </div>

    <div class="card" style="gap:6px;">
      <div class="row">
        <span class="muted">Đã bay</span>
        <span class="mono" style="font-weight:700;">${W(i.elapsedMinutes)}</span>
      </div>
      <div class="row">
        <span class="muted">Dự kiến hạ cánh (giờ nơi đến)</span>
        <span class="mono" style="font-weight:700;color:var(--games);">${v(i.estimatedArrivalDest)}</span>
      </div>
      <div class="row">
        <span class="muted">Video chưa xem trong máy</span>
        <span class="mono" style="font-weight:700;color:var(--video);">${F(t.unwatchedDur)}</span>
      </div>
      <div class="row">
        <span class="muted">Thời lượng xem ở tốc độ
          <select id="flight-speed" class="select-box" style="width:auto;height:28px;padding:0 6px;display:inline-block;font-size:12px;">
            ${[1,1.25,1.5,1.75,2].map(a=>`<option value="${a}" ${re===a?"selected":""}>${a}x</option>`).join("")}
          </select>
        </span>
        <span class="mono" style="font-weight:700;color:var(--ok);">${F(s)}</span>
      </div>
    </div>

    <div class="grid-2">
      <label class="field-label">
        <span>TỪ (SÂN BAY)</span>
        <input id="fc-from" class="input-box" value="${v(T.fromAirport)}" maxlength="6" />
      </label>
      <label class="field-label">
        <span>ĐẾN (SÂN BAY)</span>
        <input id="fc-to" class="input-box" value="${v(T.toAirport)}" maxlength="6" />
      </label>
      <label class="field-label" style="grid-column: span 2;">
        <span>NGÀY &amp; GIỜ CẤT CÁNH</span>
        <input id="fc-dep" type="datetime-local" class="input-box" value="${v(T.departureIso)}" />
      </label>
      <label class="field-label">
        <span>THỜI LƯỢNG (GIỜ)</span>
        <input id="fc-dur" type="number" step="0.5" min="0.5" max="48" class="input-box" value="${(T.durationMinutes/60).toFixed(1)}" />
      </label>
      <label class="field-label">
        <span>MÚI GIỜ ĐẾN (UTC±)</span>
        <input id="fc-tz" type="number" step="0.5" min="-12" max="14" class="input-box" value="${T.destUtcOffsetHours}" />
      </label>
    </div>

    <div class="muted">Nhập tay, tính hoàn toàn bằng đồng hồ thiết bị. Không dùng GPS, không cần mạng — đây là ước tính, không phải dữ liệu radar trực tiếp.</div>
  `}function tt(){const i=ge(T);return`
    ${ie()}
    <div class="card">
      <div class="row">
        <div>
          <div class="eyebrow-muted">KHỞI HÀNH</div>
          <div class="mono" style="font-size:28px;font-weight:800;">${v(T.fromAirport||"---")}</div>
        </div>
        <div style="text-align:center;color:var(--games);">
          ${p.plane}
          <div class="muted" style="font-size:11px;">ước tính offline</div>
        </div>
        <div style="text-align:right;">
          <div class="eyebrow-muted">ĐẾN</div>
          <div class="mono" style="font-size:28px;font-weight:800;">${v(T.toAirport||"---")}</div>
        </div>
      </div>
      <div style="border-top:2px dashed var(--border);"></div>
      <div class="row" style="align-items:flex-end;">
        <div>
          <div class="eyebrow-muted">CÒN LẠI</div>
          <div class="mono" style="font-size:32px;font-weight:700;color:var(--games);">${W(i.remainingMinutes)}</div>
        </div>
        <div class="muted">Đã bay ${W(i.elapsedMinutes)}</div>
      </div>
      <div class="progress-track"><div class="progress-fill-games" style="width:${i.progressPercent.toFixed(1)}%"></div></div>
    </div>

    <div class="card" style="align-items:center;text-align:center;padding:24px 16px;">
      <div style="color:var(--games);">${p.gamepadTab}</div>
      <div style="font-size:16px;font-weight:700;">Chưa có game offline nào được cài đặt</div>
      <div class="muted">
        Phiên bản hiện tại ưu tiên hoàn thiện trải nghiệm <strong>Video offline</strong> trước giờ bay.
        Kiến trúc mô-đun Games (hỗ trợ cả màn hình dọc và ngang) đã sẵn sàng cho giai đoạn tiếp theo.
      </div>
      <button type="button" class="btn btn-video" id="btn-back-to-video">Chuyển sang Video</button>
    </div>
  `}function it(){const i=te();return`
    ${ie()}
    <div>
      <div class="eyebrow">HỒ SƠ CÁ NHÂN</div>
      <h1 class="page-title">Tổng quan offline</h1>
    </div>
    <div class="card">
      <div class="row"><span class="muted">Video sẵn sàng offline</span><strong class="mono">${i.count}</strong></div>
      <div class="row"><span class="muted">Tổng thời lượng video</span><strong class="mono">${F(i.totalDur)}</strong></div>
      <div class="row"><span class="muted">Thời lượng chưa xem</span><strong class="mono" style="color:var(--video);">${F(i.unwatchedDur)}</strong></div>
      <div class="row"><span class="muted">Dung lượng video đã nhập</span><strong class="mono">${k(i.totalBytes)}</strong></div>
    </div>
    <button type="button" class="btn btn-video btn-full" id="btn-go-offline-check">Mở trung tâm Sẵn sàng offline</button>
  `}function st(){return I==="video"?`
      <nav class="bottom-nav" aria-label="Điều hướng Video">
        <div class="bottom-nav-inner">
          ${[["library",p.videoTab,"Video"],["import",p.importTab,"Nhập"],["offline",p.check,"Offline"],["settings",p.settings,"Cài đặt"]].map(([s,e,n])=>`<button type="button" class="nav-tab ${$===s?"active-video":""}" data-vtab="${s}">${e}<span>${n}</span></button>`).join("")}
        </div>
      </nav>
    `:`
    <nav class="bottom-nav" aria-label="Điều hướng Games">
      <div class="bottom-nav-inner">
        ${[["home",p.home,"Trang chủ"],["games",p.gamepadTab,"Games"],["flight",p.plane,"Chuyến bay"],["profile",p.user,"Hồ sơ"]].map(([t,s,e])=>`<button type="button" class="nav-tab ${H===t?"active-games":""}" data-gtab="${t}">${s}<span>${e}</span></button>`).join("")}
      </div>
    </nav>
  `}function h(){const i=document.getElementById("main-content"),t=document.getElementById("nav-mount");!i||!t||(I==="video"?$==="library"?i.innerHTML=Qe():$==="import"?i.innerHTML=Xe():$==="offline"?i.innerHTML=Je():i.innerHTML=Ze():H==="flight"?i.innerHTML=et():H==="profile"?i.innerHTML=it():i.innerHTML=tt(),t.innerHTML=st(),nt())}function nt(){document.querySelectorAll("[data-mode]").forEach(e=>{e.addEventListener("click",()=>{I=e.dataset.mode,h()})}),document.querySelectorAll("[data-vtab]").forEach(e=>{e.addEventListener("click",async()=>{$=e.dataset.vtab,$==="offline"&&(await j(),f=await C(b)),h()})}),document.querySelectorAll("[data-gtab]").forEach(e=>{e.addEventListener("click",()=>{H=e.dataset.gtab,h()})}),document.getElementById("btn-go-import")?.addEventListener("click",()=>{$="import",h()}),document.getElementById("btn-toggle-multi")?.addEventListener("click",()=>{N=!N,E.clear(),h()}),document.getElementById("lib-search")?.addEventListener("input",e=>{ce=e.target.value,h()}),document.getElementById("lib-sort")?.addEventListener("change",e=>{R=e.target.value,h()}),document.querySelectorAll("[data-filter]").forEach(e=>{e.addEventListener("click",()=>{q=e.dataset.filter,h()})}),document.querySelectorAll("[data-play-id]").forEach(e=>{e.addEventListener("click",()=>{const n=g.find(a=>a.id===e.dataset.playId);n&&de(n)})}),document.querySelectorAll("[data-fav-id]").forEach(e=>{e.addEventListener("click",async n=>{n.stopPropagation();const a=g.find(o=>o.id===e.dataset.favId);a&&(await Q(a.id,{favorite:!a.favorite}),g=await M(),h())})}),document.querySelectorAll("[data-edit-id]").forEach(e=>{e.addEventListener("click",async n=>{n.stopPropagation();const a=g.find(d=>d.id===e.dataset.editId);if(!a)return;const o=prompt("Tên hiển thị của video:",a.title);if(o===null)return;const r=prompt("Danh sách phát (để trống nếu không):",a.playlist||"")??"",l=prompt("Kênh / Nguồn (để trống nếu không):",a.channel||"")??"";await Q(a.id,{title:o.trim()||a.title,playlist:r.trim()||void 0,channel:l.trim()||void 0}),g=await M(),h()})}),document.querySelectorAll(".multi-chk").forEach(e=>{e.addEventListener("change",()=>{const n=e.dataset.id;e.checked?E.add(n):E.delete(n),h()})}),document.getElementById("btn-bulk-playlist")?.addEventListener("click",async()=>{if(E.size===0)return;const e=prompt("Nhập tên danh sách phát cho các video đã chọn:");if(e!==null){for(const n of E)await Q(n,{playlist:e.trim()||void 0});g=await M(),N=!1,E.clear(),h()}}),document.getElementById("btn-bulk-delete")?.addEventListener("click",async()=>{if(E.size!==0&&confirm(`Xóa ${E.size} video khỏi bộ nhớ FlightOS? (Tệp gốc trong Tệp không bị ảnh hưởng.)`)){for(const e of E){const n=g.find(a=>a.id===e);n?.opfsPath&&await V(n.opfsPath),await ne(e)}g=await M(),N=!1,E.clear(),h()}});const i=document.getElementById("file-input-opfs"),t=document.getElementById("file-input-direct");document.getElementById("btn-import-opfs")?.addEventListener("click",()=>{i.value="",i.click()}),document.getElementById("btn-play-direct")?.addEventListener("click",()=>{t.value="",t.click()}),document.getElementById("btn-cancel-import")?.addEventListener("click",()=>{X?.abort()}),document.querySelectorAll("[data-del-rec]").forEach(e=>{e.addEventListener("click",async()=>{const n=e.dataset.delRec,a=g.find(o=>o.id===n);a?.opfsPath&&await V(a.opfsPath),await ne(n),g=await M(),h()})}),document.getElementById("btn-verify-all")?.addEventListener("click",async()=>{await j(),f=await C(b),h()}),document.getElementById("btn-req-persist")?.addEventListener("click",async()=>{const e=await ve();alert(e.supported?e.granted?"Trình duyệt ĐÃ CẤP quyền lưu trữ bền vững.":"Trình duyệt CHƯA CẤP quyền lưu trữ bền vững.":"Trình duyệt không hỗ trợ API lưu trữ bền vững."),f=await C(b),h()}),document.getElementById("btn-confirm-airplane")?.addEventListener("click",async()=>{const e=y.airplaneModeConfirmedAt?null:Date.now();await Y({airplaneModeConfirmedAt:e}),h()}),document.getElementById("btn-toggle-adv")?.addEventListener("click",()=>{J=!J,h()}),document.getElementById("btn-copy-diag")?.addEventListener("click",async()=>{f||(f=await C(b));const e=JSON.stringify({version:"0.2.0",checkedAt:new Date().toISOString(),standalone:f.isStandalone,verifiedVideos:`${Z}/${O().length}`,items:f.items.map(n=>({id:n.id,status:n.status,value:n.value}))},null,2);try{await navigator.clipboard.writeText(e),alert("Đã sao chép báo cáo chẩn đoán vào bộ nhớ tạm.")}catch{prompt("Sao chép báo cáo:",e)}}),document.getElementById("set-seek-step")?.addEventListener("change",async e=>{await Y({seekStepSec:Number(e.target.value)||10})}),document.getElementById("set-hold-speed")?.addEventListener("change",async e=>{await Y({holdSpeedRate:Number(e.target.value)||2})}),document.querySelectorAll("[data-toggle]").forEach(e=>{e.addEventListener("click",async()=>{const n=e.dataset.toggle,a=!!y[n];await Y({[n]:!a}),h()})}),document.getElementById("btn-apply-sw-update")?.addEventListener("click",async()=>{y.lockUpdatesDuringFlight&&!confirm('Đang bật "Khóa cập nhật khi đang bay". Bạn vẫn muốn áp dụng bản cập nhật mới?')||await Ae()&&window.location.reload()}),document.getElementById("btn-open-flight")?.addEventListener("click",()=>{I="games",H="flight",h()}),document.getElementById("btn-delete-watched")?.addEventListener("click",async()=>{const e=O().filter(n=>n.watched);if(e.length===0){alert("Không có video nào đã xem xong.");return}if(confirm(`Xóa ${e.length} video đã xem khỏi bộ nhớ FlightOS?`)){for(const n of e)n.opfsPath&&await V(n.opfsPath),await ne(n.id);g=await M(),h()}});const s=(e,n)=>{document.getElementById(e)?.addEventListener("change",async a=>{await Ge(n(a.target.value)),h()})};s("fc-from",e=>({fromAirport:e.trim().toUpperCase()||"SGN"})),s("fc-to",e=>({toAirport:e.trim().toUpperCase()||"JFK"})),s("fc-dep",e=>({departureIso:e})),s("fc-dur",e=>({durationMinutes:Math.max(30,Math.round(Number(e)*60))})),s("fc-tz",e=>({destUtcOffsetHours:Number(e)||0})),document.getElementById("flight-speed")?.addEventListener("change",e=>{re=Number(e.target.value)||1,h()}),document.getElementById("btn-back-to-video")?.addEventListener("click",()=>{I="video",$="library",h()}),document.getElementById("btn-go-offline-check")?.addEventListener("click",async()=>{I="video",$="offline",await j(),f=await C(b),h()})}async function at(){const i=document.getElementById("app");i.innerHTML=`
    <div class="app-frame">
      <main id="main-content" class="app-content"></main>
      <div id="nav-mount"></div>
    </div>
    <div id="player-mount"></div>
    <input type="file" id="file-input-opfs" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
    <input type="file" id="file-input-direct" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
  `;const t=await ue("flightos_settings");t&&(y={...me,...t}),fe();const s=await ue("flightos_flight_config");s&&(T=s),D=new Ve(document.getElementById("player-mount"),y,{onProgressSave:(o,r)=>{Q(o,r).then(async()=>{g=await M(),D.isOpen()||h()})},onMetricsUpdate:o=>{Object.assign(b,o)},onClose:()=>{M().then(o=>{g=o,h()})},onRequestNext:o=>{const r=le(),l=r.findIndex(d=>d.id===o);l>=0&&l+1<r.length&&de(r[l+1])},onRequestPrev:o=>{const r=le(),l=r.findIndex(d=>d.id===o);l>0&&de(r[l-1])}});const e=document.getElementById("file-input-opfs"),n=document.getElementById("file-input-direct");e.addEventListener("change",()=>{const o=e.files?.[0];o&&Ke(o)}),n.addEventListener("change",()=>{const o=n.files?.[0];o&&Ye(o)}),await Re(),g=await M();const a=new Set(g.filter(o=>o.importState==="Ready"&&o.opfsPath).map(o=>o.opfsPath));await Ie(a),await j(),f=await C(b),h(),oe&&clearInterval(oe),oe=setInterval(()=>{I==="games"&&(H==="flight"||H==="home")&&!D.isOpen()&&h()},3e4)}at();
