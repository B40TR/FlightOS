from __future__ import annotations

import html
from .config import DesktopConfig


def render_dashboard_html(cfg: DesktopConfig) -> str:
    media_root_esc = html.escape(str(cfg.media_root))
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>FlightOS Desktop — Downloader &amp; Transfer</title>
<style>
  :root {{
    --bg: #05070b; --surface: #0d1117; --surface2: #161b22; --border: #262c36;
    --text: #f0f6fc; --muted: #8b949e; --accent: #38bdf8; --ok: #22c55e; --warn: #f59e0b; --err: #ef4444;
  }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }}
  .wrap {{ max-width: 1080px; margin: 0 auto; padding: 20px; display: flex; flex-direction: column; gap: 16px; }}
  h1 {{ margin: 0; font-size: 1.35rem; }}
  h2 {{ margin: 0; font-size: 1rem; }}
  .muted {{ color: var(--muted); font-size: 0.85rem; }}
  .card {{ background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }}
  .row {{ display: flex; gap: 10px; flex-wrap: wrap; align-items: center; justify-content: space-between; }}
  .controls {{ display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }}
  textarea {{ width: 100%; min-height: 90px; background: var(--surface2); color: var(--text); border: 1px solid var(--border); border-radius: 9px; padding: 10px; font-family: inherit; font-size: 0.9rem; resize: vertical; }}
  select, button {{ background: var(--surface2); color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; font-size: 0.86rem; cursor: pointer; }}
  button.primary {{ background: var(--accent); color: #020617; border-color: var(--accent); font-weight: 700; }}
  button.danger {{ background: rgba(239,68,68,.15); color: #fca5a5; border-color: rgba(239,68,68,.4); }}
  .pill {{ font-size: 0.75rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border); }}
  .ok {{ color: #4ade80; border-color: rgba(34,197,94,.4); background: rgba(34,197,94,.12); }}
  .bad {{ color: #f87171; border-color: rgba(239,68,68,.4); background: rgba(239,68,68,.15); }}
  .item {{ background: var(--surface2); border: 1px solid var(--border); border-radius: 10px; padding: 11px 12px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }}
  .meta {{ flex: 1; min-width: 220px; }}
  .title {{ font-weight: 600; font-size: 0.92rem; word-break: break-word; }}
  .bar {{ height: 6px; background: #090d14; border-radius: 999px; overflow: hidden; margin-top: 6px; }}
  .bar > div {{ height: 100%; background: var(--accent); }}
  .qr-box {{ display: flex; gap: 16px; align-items: center; flex-wrap: wrap; background: var(--surface2); padding: 14px; border-radius: 10px; border: 1px solid var(--border); }}
  code {{ background: #090d14; padding: 2px 6px; border-radius: 6px; font-size: 0.84rem; }}
</style>
</head>
<body>
<div class="wrap">
  <div class="row">
    <div>
      <h1>FlightOS Desktop</h1>
      <div class="muted">Authorized Offline Downloader, Smart iPhone Preparation &amp; Local Transfer · Media Folder: <code>{media_root_esc}</code></div>
    </div>
    <div id="deps-row" class="controls"></div>
  </div>

  <section class="card">
    <h2>1. Download Authorized Videos</h2>
    <textarea id="urls" placeholder="Paste one or more authorized video URLs (one per line)..."></textarea>
    <div class="row">
      <div class="controls">
        <label class="muted">Quality
          <select id="quality">
            <option value="best">Best Available</option>
            <option value="2160p">2160p (4K)</option>
            <option value="1440p">1440p</option>
            <option value="1080p" selected>1080p (Recommended)</option>
            <option value="720p">720p</option>
            <option value="480p">480p</option>
            <option value="audio">Audio Only (M4A)</option>
          </select>
        </label>
        <label class="muted">Preparation Mode
          <select id="mode">
            <option value="max_compatibility" selected>Maximum iPhone Compatibility (Prefer H.264 MP4)</option>
            <option value="preserve_original">Preserve Original Quality</option>
          </select>
        </label>
      </div>
      <button class="primary" id="btn-start">Add to Download Queue</button>
    </div>
    <div id="dl-msg" class="muted"></div>
  </section>

  <section class="card">
    <div class="row">
      <h2>2. Download &amp; Preparation Queue</h2>
      <span class="muted" id="queue-count">0 jobs</span>
    </div>
    <div id="jobs-list" style="display:flex;flex-direction:column;gap:8px;"></div>
  </section>

  <section class="card">
    <div class="row">
      <h2>3. Local Wi-Fi Transfer Server (iPhone Safari → Files)</h2>
      <button class="primary" id="btn-transfer">Start Transfer Server</button>
    </div>
    <div id="transfer-panel" class="muted">Stopped. Start the transfer server when your iPhone is on the same Wi-Fi network.</div>
  </section>

  <section class="card">
    <div class="row">
      <h2>4. Local Media Library &amp; USB Export</h2>
      <div class="controls">
        <button id="btn-export-usb">Export Selected to USB Folder</button>
        <button id="btn-open-videos">Open Videos Folder</button>
        <button id="btn-open-exports">Open Exports Folder</button>
      </div>
    </div>
    <div id="lib-list" style="display:flex;flex-direction:column;gap:8px;"></div>
  </section>
</div>

<script>
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}}[m]));
const fmtBytes = (b) => {{
  if (!b) return '0 B';
  const u = ['B','KB','MB','GB','TB']; let i = 0; let v = b;
  while (v >= 1024 && i < u.length - 1) {{ v /= 1024; i++; }}
  return v.toFixed(v >= 100 ? 0 : 1) + ' ' + u[i];
}};

async function postJson(url, body) {{
  const res = await fetch(url, {{
    method: 'POST',
    headers: {{ 'Content-Type': 'application/json' }},
    body: JSON.stringify(body || {{}})
  }});
  return res.json();
}}

document.getElementById('btn-start').addEventListener('click', async () => {{
  const urls = document.getElementById('urls').value;
  const quality = document.getElementById('quality').value;
  const mode = document.getElementById('mode').value;
  const msg = document.getElementById('dl-msg');
  const out = await postJson('/api/download', {{ urls, quality, mode }});
  if (out.error) {{
    msg.textContent = 'Error: ' + out.error;
    msg.style.color = '#f87171';
  }} else {{
    msg.textContent = `Queued ${{out.queued.length}} item(s).`;
    msg.style.color = '#4ade80';
    document.getElementById('urls').value = '';
    refresh();
  }}
}});

document.getElementById('btn-transfer').addEventListener('click', async () => {{
  await postJson('/api/transfer/toggle', {{}});
  refresh();
}});

document.getElementById('btn-open-videos').addEventListener('click', () => postJson('/api/library/open-folder', {{ folder: 'videos' }}));
document.getElementById('btn-open-exports').addEventListener('click', () => postJson('/api/library/open-folder', {{ folder: 'exports' }}));
document.getElementById('btn-export-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Select at least one video first.'); return; }}
  const res = await postJson('/api/library/export-usb', {{ files: checked }});
  alert(`Exported ${{res.exported.length}} file(s) to:\\n${{res.exportsDir}}`);
}});

async function cancelJob(id) {{ await postJson('/api/job/cancel', {{ id }}); refresh(); }}
async function retryJob(id) {{ await postJson('/api/job/retry', {{ id }}); refresh(); }}
async function prepareFile(name) {{
  const res = await postJson('/api/library/prepare', {{ fileName: name, mode: document.getElementById('mode').value }});
  alert(res.error ? ('Error: ' + res.error) : (`${{res.action}}: ${{res.reason}}\\nOutput: ${{res.outputFile}}`));
  refresh();
}}
async function deleteFile(name) {{
  if (!confirm(`Permanently delete "${{name}}" from FlightOS Media/Videos?`)) return;
  await postJson('/api/library/delete', {{ fileName: name }});
  refresh();
}}

async function refresh() {{
  try {{
    const state = await (await fetch('/api/state')).json();
    // Dependencies
    document.getElementById('deps-row').innerHTML = Object.values(state.deps).map(d =>
      `<span class="pill ${{d.available ? 'ok' : 'bad'}}" title="${{esc(d.path || d.install_hint)}}">${{esc(d.name)}}: ${{d.available ? 'OK' : 'MISSING'}}</span>`
    ).join('');

    // Jobs
    document.getElementById('queue-count').textContent = `${{state.jobs.length}} job(s)`;
    document.getElementById('jobs-list').innerHTML = state.jobs.length ? state.jobs.map(j => `
      <div class="item">
        <div class="meta">
          <div class="title">${{esc(j.title || j.url)}}</div>
          <div class="muted">
            ${{esc(j.status.toUpperCase())}} · ${{esc(j.quality)}} · ${{j.percent.toFixed(1)}}%
            ${{j.speed_text ? ' · ' + esc(j.speed_text) : ''}}
            ${{j.eta_text ? ' · ETA ' + esc(j.eta_text) : ''}}
            ${{j.prep_result ? ' · Prep: ' + esc(j.prep_result) : ''}}
          </div>
          ${{j.error ? `<div style="color:#f87171;font-size:0.8rem;margin-top:4px;">${{esc(j.error)}}</div>` : ''}}
          <div class="bar"><div style="width:${{Math.min(100, j.percent)}}%"></div></div>
        </div>
        <div class="controls">
          ${{(j.status === 'downloading' || j.status === 'queued') ? `<button class="danger" onclick="cancelJob('${{esc(j.id)}}')">Cancel</button>` : ''}}
          ${{(j.status === 'failed' || j.status === 'cancelled') ? `<button onclick="retryJob('${{esc(j.id)}}')">Retry</button>` : ''}}
        </div>
      </div>
    `).join('') : '<div class="muted">Queue is empty.</div>';

    // Transfer server
    const tBtn = document.getElementById('btn-transfer');
    const tPanel = document.getElementById('transfer-panel');
    tBtn.textContent = state.transfer.running ? 'Stop Transfer Server' : 'Start Transfer Server';
    if (state.transfer.running) {{
      tPanel.innerHTML = `
        <div class="qr-box">
          <div>${{state.transfer.qrSvg}}</div>
          <div>
            <div style="font-weight:700;margin-bottom:6px;">Scan on iPhone Camera or open in Safari:</div>
            <code>${{esc(state.transfer.url)}}</code>
            <div class="muted" style="margin-top:8px;">Protected by a random pairing token and restricted to your local Wi-Fi network.</div>
          </div>
        </div>`;
    }} else {{
      tPanel.textContent = 'Stopped. Start the transfer server when your iPhone is on the same Wi-Fi network.';
    }}

    // Library
    const prevChecked = new Set(Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value));
    document.getElementById('lib-list').innerHTML = state.library.length ? state.library.map(v => `
      <div class="item">
        <input type="checkbox" class="lib-chk" value="${{esc(v.fileName)}}" ${{prevChecked.has(v.fileName) ? 'checked' : ''}} />
        <div class="meta">
          <div class="title">${{esc(v.title)}}</div>
          <div class="muted">${{esc(v.fileName)}} · ${{fmtBytes(v.sizeBytes)}} · ${{esc(v.prepResult)}}</div>
        </div>
        <div class="controls">
          <button onclick="prepareFile('${{esc(v.fileName).replace(/'/g, "\\\\'")}}')">Check / Prepare</button>
          <button class="danger" onclick="deleteFile('${{esc(v.fileName).replace(/'/g, "\\\\'")}}')">Delete</button>
        </div>
      </div>
    `).join('') : '<div class="muted">No videos in FlightOS Media/Videos yet.</div>';
  }} catch (e) {{
    console.error(e);
  }}
}}

refresh();
setInterval(refresh, 2500);
</script>
</body>
</html>"""
