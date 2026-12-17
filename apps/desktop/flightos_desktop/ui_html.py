from __future__ import annotations

import html
from .config import DesktopConfig


def render_dashboard_html(cfg: DesktopConfig) -> str:
    media_root_esc = html.escape(str(cfg.media_root))
    return f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>FlightOS Desktop</title>
<style>
  :root {{
    --bg: #0B0D12; --sidebar: #0E1118; --card: #151922; --border: #262C39;
    --text: #F2EFE8; --muted: #A3A8B5; --amber: #FFB347; --blue: #6FC3FF; --ok: #6EE7A8; --err: #F87171;
  }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--text); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }}
  .layout {{ display:flex; min-height:100vh; }}
  .sidebar {{ width:246px; flex-shrink:0; padding:24px 14px; border-right:1px solid var(--border); background:var(--sidebar); display:flex; flex-direction:column; gap:8px; }}
  .brand {{ display:flex; align-items:center; gap:10px; padding:0 8px 18px; font-size:17px; font-weight:800; }}
  .nav-btn {{ display:flex; align-items:center; gap:12px; height:46px; padding:0 12px; border-radius:12px; border:0; background:transparent; color:var(--muted); font-weight:600; font-size:14px; cursor:pointer; text-align:left; }}
  .nav-btn.active {{ background:var(--amber); color:#0B0D12; }}
  .main {{ flex:1; min-width:0; padding:28px 32px; display:flex; flex-direction:column; gap:20px; max-width:1200px; }}
  h1 {{ margin:0; font-size:26px; font-weight:800; }}
  .eyebrow {{ font-size:11px; font-weight:700; letter-spacing:.12em; color:var(--muted); font-family:ui-monospace,Consolas,monospace; text-transform:uppercase; }}
  .muted {{ color:var(--muted); font-size:13px; }}
  .card {{ background:var(--card); border:1px solid var(--border); border-radius:18px; padding:16px; display:flex; flex-direction:column; gap:12px; }}
  textarea {{ width:100%; height:116px; border-radius:14px; border:1px solid var(--border); background:var(--card); color:var(--text); padding:14px; font-family:ui-monospace,Consolas,monospace; font-size:13.5px; resize:vertical; }}
  .row {{ display:flex; align-items:center; gap:10px; flex-wrap:wrap; }}
  .chip {{ padding:7px 13px; border-radius:99px; font-size:12px; font-weight:600; border:1px solid var(--border); background:transparent; color:var(--muted); cursor:pointer; }}
  .chip.active {{ background:var(--amber); color:#0B0D12; border-color:var(--amber); }}
  .btn {{ display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:46px; padding:0 18px; border-radius:14px; font-weight:700; font-size:14px; cursor:pointer; border:1px solid var(--border); background:var(--card); color:var(--text); }}
  .btn-amber {{ background:var(--amber); color:#0B0D12; border-color:var(--amber); }}
  .btn-outline {{ background:transparent; color:var(--amber); border-color:var(--amber); }}
  .btn-sm {{ min-height:34px; padding:0 12px; font-size:12px; border-radius:10px; }}
  .btn-danger {{ background:rgba(248,113,113,.15); color:#FCA5A5; border-color:rgba(248,113,113,.4); }}
  select {{ height:38px; border-radius:10px; border:1px solid var(--border); background:var(--card); color:var(--text); padding:0 10px; font-size:13px; }}
  .bar {{ height:5px; border-radius:3px; background:var(--border); overflow:hidden; width:100%; }}
  .bar > div {{ height:100%; background:var(--amber); }}
  .grid-lib {{ display:grid; grid-template-columns:minmax(0,1fr) 330px; gap:24px; align-items:start; }}
  .qr-wrap {{ align-self:center; padding:14px; background:#F2EFE8; border-radius:16px; }}
  .pill {{ font-size:11px; font-weight:700; padding:3px 9px; border-radius:99px; border:1px solid var(--border); }}
  .pill-ok {{ color:var(--ok); border-color:rgba(110,231,168,.35); }}
  .pill-bad {{ color:var(--err); border-color:rgba(248,113,113,.4); }}
  .hidden {{ display:none !important; }}
  code {{ background:#0B0D12; padding:3px 7px; border-radius:6px; font-size:12px; word-break:break-all; }}
  @media (max-width: 920px) {{
    .layout {{ flex-direction:column; }}
    .sidebar {{ width:100%; border-right:0; border-bottom:1px solid var(--border); }}
    .grid-lib {{ grid-template-columns:1fr; }}
  }}
</style>
</head>
<body>
<div class="layout">
  <aside class="sidebar">
    <div class="brand">
      <span style="color:var(--amber);">✈</span>
      <span>FlightOS Desktop</span>
    </div>
    <button class="nav-btn active" id="nav-paste" onclick="switchView('paste')">🔗 Dán link tải video</button>
    <button class="nav-btn" id="nav-lib" onclick="switchView('library')">📱 Thư viện và gửi</button>
    <button class="nav-btn" id="nav-games" onclick="switchView('games')">🎮 Quản lý Games</button>
    <div style="flex:1"></div>
    <div class="card" style="padding:12px;gap:8px;">
      <div class="eyebrow">CÔNG CỤ</div>
      <div id="deps-box" class="row" style="gap:6px;"></div>
    </div>
    <div class="card" style="padding:12px;gap:8px;">
      <div class="eyebrow">HÀNG TẢI</div>
      <div id="side-queue-text" style="font-size:13px;font-weight:600;">Trống</div>
      <div class="bar"><div id="side-queue-bar" style="width:0%"></div></div>
    </div>
  </aside>

  <main class="main">
    <!-- VIEW 1: DÁN LINK -->
    <section id="view-paste" style="display:flex;flex-direction:column;gap:18px;">
      <div>
        <h1>Dán link để tải</h1>
        <div class="muted">Mỗi dòng một link (chỉ tải nội dung bạn được phép lưu trữ) · Thư mục lưu: <code>{media_root_esc}</code></div>
      </div>

      <textarea id="urls" placeholder="https://..."></textarea>

      <div class="row">
        <div class="row" id="quality-chips">
          <button class="chip" data-q="best">Gốc / Cao nhất</button>
          <button class="chip" data-q="2160p">4K</button>
          <button class="chip active" data-q="1080p">1080p</button>
          <button class="chip" data-q="720p">720p</button>
          <button class="chip" data-q="480p">480p</button>
          <button class="chip" data-q="audio">Chỉ âm thanh</button>
        </div>
        <select id="mode">
          <option value="max_compatibility" selected>Tương thích iPhone tối đa (ưu tiên H.264 MP4)</option>
          <option value="preserve_original">Giữ chất lượng gốc</option>
        </select>
        <div style="flex:1"></div>
        <button class="btn btn-amber" id="btn-start">+ Thêm vào hàng tải</button>
      </div>
      <div id="dl-msg" class="muted"></div>

      <div class="eyebrow">HÀNG TẢI</div>
      <div id="jobs-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    </section>

    <!-- VIEW 2: THƯ VIỆN VÀ GỬI -->
    <section id="view-library" class="hidden" style="display:flex;flex-direction:column;gap:18px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h1>Thư viện và gửi sang iPhone</h1>
          <div class="muted" id="lib-summary">Đang tải danh sách...</div>
        </div>
        <div class="row">
          <button class="btn btn-outline" id="btn-export-usb">Xuất qua cáp USB</button>
          <button class="btn btn-outline" id="btn-open-videos">Mở thư mục</button>
        </div>
      </div>

      <div class="grid-lib">
        <div id="lib-list" style="display:flex;flex-direction:column;gap:10px;"></div>

        <div class="card" style="padding:20px;gap:14px;">
          <div class="eyebrow" style="color:var(--amber);">GỬI QUA WI-FI</div>
          <div id="qr-container" style="display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;">
            <div class="muted">Bật máy chủ Wi-Fi cục bộ để hiện mã QR ghép đôi cho iPhone.</div>
          </div>
          <button class="btn btn-amber" id="btn-transfer">Bật máy chủ Wi-Fi</button>
          <div class="muted" style="font-size:12px;text-align:center;">Chỉ cho phép mạng LAN nội bộ, có mã ghép đôi ngẫu nhiên và hỗ trợ tải file nhiều GB (HTTP Range).</div>
        </div>
      </div>
    </section>
    <!-- VIEW 3: QUẢN LÝ GAMES -->
    <section id="view-games" class="hidden" style="display:flex;flex-direction:column;gap:18px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h1>Quản lý Games (.flightgame)</h1>
          <div class="muted">Nhập thư mục game, tệp .zip, .flightgame, hoặc .html độc lập do bất kỳ AI nào tạo ra.</div>
        </div>
        <div class="row">
          <button class="btn btn-outline" id="btn-export-games-usb">Xuất game sang USB</button>
        </div>
      </div>

      <div class="card">
        <div class="eyebrow">NHẬP GAME MỚI HOẶC CẬP NHẬT</div>
        <div class="row">
          <input id="game-folder-path" placeholder="Dán đường dẫn thư mục game trên Windows (vd: C:\...\example-game)" style="flex:1;min-width:260px;height:44px;border-radius:12px;border:1px solid var(--border);background:#0B0D12;color:var(--text);padding:0 12px;" />
          <button class="btn btn-amber" id="btn-import-game-folder">Nhập thư mục</button>
          <button class="btn" id="btn-import-game-file">Chọn tệp .flightgame / .zip / .html</button>
          <input type="file" id="game-file-input" class="hidden" accept=".flightgame,.zip,.html,.htm" />
        </div>
        <div id="game-msg" class="muted"></div>
      </div>

      <div class="eyebrow">GAMES ĐÃ ĐÓNG GÓI</div>
      <div id="games-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    </section>
  </main>
</div>

<!-- Sandboxed Game Preview Modal -->
<div id="game-preview-modal" class="hidden" style="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:100;display:flex;align-items:center;justify-content:center;padding:24px;">
  <div class="card" style="max-width:920px;width:100%;height:82vh;">
    <div class="row" style="justify-content:space-between;">
      <strong id="game-preview-title">Xem thử game (Sandbox)</strong>
      <button class="btn btn-sm" onclick="closeGamePreview()">Đóng</button>
    </div>
    <iframe id="game-preview-frame" sandbox="allow-scripts allow-pointer-lock" style="flex:1;width:100%;border:1px solid var(--border);border-radius:12px;background:#000;"></iframe>
  </div>
</div>

<!-- Local Preview Modal -->
<div id="preview-modal" class="hidden" style="position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:99;display:flex;align-items:center;justify-content:center;padding:24px;">
  <div class="card" style="max-width:860px;width:100%;">
    <div class="row" style="justify-content:space-between;">
      <strong id="preview-title">Xem trước</strong>
      <button class="btn btn-sm" onclick="closePreview()">Đóng</button>
    </div>
    <video id="preview-video" controls style="width:100%;max-height:70vh;background:#000;border-radius:12px;"></video>
  </div>
</div>

<script>
let selectedQuality = '1080p';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}}[m]));
const fmtBytes = (b) => {{
  if (!b) return '0 B';
  const u = ['B','KB','MB','GB','TB']; let i = 0; let v = b;
  while (v >= 1024 && i < u.length - 1) {{ v /= 1024; i++; }}
  return v.toFixed(v >= 100 ? 0 : 1) + ' ' + u[i];
}};

function switchView(name) {{
  document.getElementById('view-paste').classList.toggle('hidden', name !== 'paste');
  document.getElementById('view-library').classList.toggle('hidden', name !== 'library');
  document.getElementById('view-games').classList.toggle('hidden', name !== 'games');
  document.getElementById('nav-paste').classList.toggle('active', name === 'paste');
  document.getElementById('nav-lib').classList.toggle('active', name === 'library');
  document.getElementById('nav-games').classList.toggle('active', name === 'games');
}}

document.querySelectorAll('#quality-chips .chip').forEach(btn => {{
  btn.addEventListener('click', () => {{
    selectedQuality = btn.dataset.q;
    document.querySelectorAll('#quality-chips .chip').forEach(b => b.classList.toggle('active', b === btn));
  }});
}});

async function postJson(url, body) {{
  const res = await fetch(url, {{ method:'POST', headers:{{'Content-Type':'application/json'}}, body:JSON.stringify(body || {{}}) }});
  return res.json();
}}

document.getElementById('btn-start').addEventListener('click', async () => {{
  const urls = document.getElementById('urls').value;
  const mode = document.getElementById('mode').value;
  const msg = document.getElementById('dl-msg');
  const out = await postJson('/api/download', {{ urls, quality: selectedQuality, mode }});
  if (out.error) {{
    msg.textContent = 'Lỗi: ' + out.error;
    msg.style.color = '#F87171';
  }} else {{
    msg.textContent = `Đã thêm ${{out.queued.length}} video vào hàng tải.`;
    msg.style.color = '#6EE7A8';
    document.getElementById('urls').value = '';
    document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh();
  }}
}});

document.getElementById('btn-transfer').addEventListener('click', async () => {{
  await postJson('/api/transfer/toggle', {{}});
  document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh();
}});
document.getElementById('btn-open-videos').addEventListener('click', () => postJson('/api/library/open-folder', {{ folder: 'videos' }}));
document.getElementById('btn-export-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 video trước.'); return; }}
  const res = await postJson('/api/library/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} tệp sang thư mục USB:\\n${{res.exportsDir}}`);
}});

function openPreview(fileName) {{
  document.getElementById('preview-title').textContent = fileName;
  const v = document.getElementById('preview-video');
  v.src = '/api/preview/' + encodeURIComponent(fileName);
  document.getElementById('preview-modal').classList.remove('hidden');
  v.play().catch(() => {{}});
}}
function closePreview() {{
  const v = document.getElementById('preview-video');
  v.pause(); v.removeAttribute('src'); v.load();
  document.getElementById('preview-modal').classList.add('hidden');
}}

async function cancelJob(id) {{ await postJson('/api/job/cancel', {{ id }}); document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh(); }}
async function retryJob(id) {{ await postJson('/api/job/retry', {{ id }}); document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh(); }}
async function prepareFile(name) {{
  const res = await postJson('/api/library/prepare', {{ fileName: name, mode: document.getElementById('mode').value }});
  alert(res.error ? ('Lỗi: ' + res.error) : (`${{res.action}}: ${{res.reason}}\\nTệp: ${{res.outputFile}}`));
  document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh();
}}
async function deleteFile(name) {{
  if (!confirm(`Xóa vĩnh viễn "${{name}}" khỏi FlightOS Media/Videos?`)) return;
  await postJson('/api/library/delete', {{ fileName: name }});
  document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh();
}}

const STATUS_VI = {{
  queued: ['Chờ tải', '#A3A8B5'],
  downloading: ['Đang tải', '#FFB347'],
  preparing: ['Đang kiểm tra & chuẩn bị', '#6FC3FF'],
  completed: ['Sẵn sàng cho iPhone', '#6EE7A8'],
  failed: ['Lỗi', '#F87171'],
  cancelled: ['Đã hủy', '#A3A8B5'],
}};

async function refresh() {{
  try {{
    const state = await (await fetch('/api/state')).json();

    // Dependencies
    document.getElementById('deps-box').innerHTML = Object.values(state.deps).map(d =>
      `<span class="pill ${{d.available ? 'pill-ok' : 'pill-bad'}}">${{esc(d.name)}}</span>`
    ).join('');

    // Sidebar queue summary
    const activeJobs = state.jobs.filter(j => j.status === 'downloading' || j.status === 'preparing' || j.status === 'queued');
    const avgPct = activeJobs.length ? activeJobs.reduce((a, b) => a + b.percent, 0) / activeJobs.length : 0;
    document.getElementById('side-queue-text').textContent = activeJobs.length ? `${{activeJobs.length}} video đang xử lý` : 'Hàng tải trống';
    document.getElementById('side-queue-bar').style.width = `${{avgPct.toFixed(0)}}%`;

    // Jobs list
    document.getElementById('jobs-list').innerHTML = state.jobs.length ? state.jobs.map(j => {{
      const [stLabel, stColor] = STATUS_VI[j.status] || [j.status, '#A3A8B5'];
      return `
        <div class="card" style="padding:14px;gap:8px;">
          <div class="row" style="justify-content:space-between;">
            <strong style="font-size:14px;word-break:break-word;">${{esc(j.title || j.url)}}</strong>
            <span style="font-size:12px;font-weight:700;color:${{stColor}};">${{stLabel}}</span>
          </div>
          <div class="bar"><div style="width:${{Math.min(100, j.percent)}}%;background:${{stColor}};"></div></div>
          <div class="row" style="justify-content:space-between;">
            <span class="muted">
              ${{esc(j.quality)}} · ${{j.percent.toFixed(1)}}%
              ${{j.speed_text ? ' · ' + esc(j.speed_text) : ''}}
              ${{j.eta_text ? ' · còn ' + esc(j.eta_text) : ''}}
              ${{j.prep_result ? ' · ' + esc(j.prep_result) : ''}}
            </span>
            <div class="row">
              ${{(j.status === 'downloading' || j.status === 'queued') ? `<button class="btn btn-sm btn-danger" onclick="cancelJob('${{esc(j.id)}}')">Hủy</button>` : ''}}
              ${{(j.status === 'failed' || j.status === 'cancelled') ? `<button class="btn btn-sm" onclick="retryJob('${{esc(j.id)}}')">Thử lại</button>` : ''}}
            </div>
          </div>
          ${{j.error ? `<div style="color:#F87171;font-size:12px;">${{esc(j.error)}}</div>` : ''}}
        </div>`;
    }}).join('') : '<div class="muted">Chưa có video nào trong hàng tải.</div>';

    // Library
    const totalSize = state.library.reduce((s, v) => s + (v.sizeBytes || 0), 0);
    document.getElementById('lib-summary').textContent = `${{state.library.length}} video · Tổng ${{fmtBytes(totalSize)}}`;
    const prevChecked = new Set(Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value));
    document.getElementById('lib-list').innerHTML = state.library.length ? state.library.map(v => `
      <div class="card" style="padding:12px 14px;flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap;">
        <input type="checkbox" class="lib-chk" value="${{esc(v.fileName)}}" ${{prevChecked.has(v.fileName) ? 'checked' : ''}} style="width:20px;height:20px;accent-color:var(--amber);" />
        <div style="flex:1;min-width:180px;">
          <div style="font-weight:700;font-size:14px;word-break:break-word;">${{esc(v.title)}}</div>
          <div class="muted">${{fmtBytes(v.sizeBytes)}} · ${{esc(v.prepResult)}}</div>
        </div>
        <span class="pill">${{esc(v.transferState)}}</span>
        <div class="row">
          <button class="btn btn-sm" onclick="openPreview('${{esc(v.fileName).replace(/'/g, "\\\\'")}}')">Xem thử</button>
          <button class="btn btn-sm" onclick="prepareFile('${{esc(v.fileName).replace(/'/g, "\\\\'")}}')">Kiểm tra</button>
          <button class="btn btn-sm btn-danger" onclick="deleteFile('${{esc(v.fileName).replace(/'/g, "\\\\'")}}')">Xóa</button>
        </div>
      </div>
    `).join('') : '<div class="card"><div class="muted">Chưa có video nào trong FlightOS Media/Videos.</div></div>';

    // Games list
    const prevG = new Set(Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value));
    const games = state.games || [];
    document.getElementById('games-list').innerHTML = games.length ? games.map(g => `
      <div class="card" style="padding:12px 14px;flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap;">
        <input type="checkbox" class="game-chk" value="${{esc(g.packageFile)}}" ${{prevG.has(g.packageFile) ? 'checked' : ''}} style="width:20px;height:20px;accent-color:var(--amber);" />
        <div style="flex:1;min-width:200px;">
          <div style="font-weight:700;font-size:14px;">${{esc(g.name)}} <span class="muted">v${{esc(g.version)}}</span></div>
          <div class="muted">${{esc(g.id)}} · ${{esc(g.orientation)}} · ${{esc(g.engine)}} · ${{fmtBytes(g.packageSizeBytes)}}</div>
        </div>
        <span class="pill">${{esc(g.transferState)}}</span>
        <div class="row">
          <button class="btn btn-sm" onclick="openGamePreview('${{esc(g.id)}}','${{esc(g.entry)}}','${{esc(g.name).replace(/'/g, "\\\\'")}}')">Xem thử</button>
          <button class="btn btn-sm" onclick="editGameMeta('${{esc(g.id)}}','${{esc(g.name).replace(/'/g, "\\\\'")}}','${{esc(g.description).replace(/'/g, "\\\\'")}}','${{esc(g.orientation)}}')">Sửa</button>
          <button class="btn btn-sm btn-danger" onclick="deleteGame('${{esc(g.id)}}','${{esc(g.name).replace(/'/g, "\\\\'")}}')">Xóa</button>
        </div>
      </div>
    `).join('') : '<div class="card"><div class="muted">Chưa có game nào được nhập. Dùng ô bên trên để nhập Demo A / Demo B hoặc game do AI tạo.</div></div>';

    // QR Transfer
    const tBtn = document.getElementById('btn-transfer');
    const qrBox = document.getElementById('qr-container');
    tBtn.textContent = state.transfer.running ? 'Tắt máy chủ Wi-Fi' : 'Bật máy chủ Wi-Fi';
    if (state.transfer.running) {{
      qrBox.innerHTML = `
        <div class="qr-wrap">${{state.transfer.qrSvg}}</div>
        <div style="font-size:16px;font-weight:800;">${{state.library.length}} video · ${{fmtBytes(totalSize)}}</div>
        <code>${{esc(state.transfer.url)}}</code>
        <div class="muted">Quét bằng camera iPhone, tải về Tệp rồi nhập vào FlightOS Mobile.</div>`;
    }} else {{
      qrBox.innerHTML = `<div class="muted">Bật máy chủ Wi-Fi cục bộ để tạo mã QR ghép đôi cho iPhone.</div>`;
    }}
  }} catch (e) {{ console.error(e); }}
}}

document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
  const folderPath = document.getElementById('game-folder-path').value.trim();
  const msg = document.getElementById('game-msg');
  if (!folderPath) return;
  const res = await postJson('/api/games/import-folder', {{ folderPath }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
}});
document.getElementById('btn-import-game-file').addEventListener('click', () => {{
  const inp = document.getElementById('game-file-input'); inp.value = ''; inp.click();
}});
document.getElementById('game-file-input').addEventListener('change', async (e) => {{
  const f = e.target.files[0]; if (!f) return;
  const msg = document.getElementById('game-msg');
  msg.textContent = 'Đang xác thực và đóng gói...';
  const buf = await f.arrayBuffer();
  let binary = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const res = await postJson('/api/games/import-upload', {{ fileName: f.name, contentBase64: btoa(binary) }});
  if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
  else {{ msg.textContent = `Đã nhập ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; refresh(); }}
}});
document.getElementById('btn-export-games-usb').addEventListener('click', async () => {{
  const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
  if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
  const res = await postJson('/api/games/export-usb', {{ files: checked }});
  alert(`Đã xuất ${{res.exported.length}} gói .flightgame sang:\\n${{res.exportsDir}}`);
}});
function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}
function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}
async function editGameMeta(id, curName, curDesc, curOri) {{
  const name = prompt('Tên game:', curName); if (name === null) return;
  const description = prompt('Mô tả ngắn:', curDesc); if (description === null) return;
  const orientation = prompt('Hướng màn hình (portrait / landscape / any):', curOri) || curOri;
  const res = await postJson('/api/games/edit', {{ id, name, description, orientation }});
  if (res.error) alert('Lỗi: ' + res.error); else refresh();
}}
async function deleteGame(id, name) {{
  if (!confirm(`Xóa gói game "${{name}}" khỏi FlightOS Desktop?`)) return;
  await postJson('/api/games/delete', {{ id }});
  refresh();
}}

refresh();
setInterval(refresh, 2500);
</script>
</body>
</html>"""
