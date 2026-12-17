from __future__ import annotations

import html
import json
from .config import DesktopConfig
from .sync_client_js import DESKTOP_SYNC_JS


def render_dashboard_html(cfg: DesktopConfig, api_token: str = "") -> str:
    media_root_esc = html.escape(str(cfg.media_root))
    # Token is [A-Za-z0-9_-] only (secrets.token_urlsafe), safe inside a JS string.
    api_token_js = json.dumps(api_token)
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
    <button class="nav-btn active" id="nav-paste" data-view="paste">🔗 Tải video</button>
    <button class="nav-btn" id="nav-lib" data-view="library">🎬 Thư viện</button>
    <button class="nav-btn" id="nav-games" data-view="games">🎮 Games</button>
    <button class="nav-btn" id="nav-devices" data-view="devices">📱 Thiết bị <span id="nav-dev-dot" style="margin-left:auto;width:8px;height:8px;border-radius:50%;background:var(--muted);"></span></button>
    <button class="nav-btn" id="nav-transfers" data-view="transfers">⚡ Hàng truyền <span id="nav-tr-count" class="pill hidden" style="margin-left:auto;">0</span></button>
    <button class="nav-btn" id="nav-flight" data-view="flight">✈ Chuẩn bị bay</button>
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
          <button class="btn btn-amber" id="btn-send-selected-videos">⚡ Gửi đã chọn sang iPhone</button>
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
          <button class="btn btn-amber" id="btn-install-selected-games">⚡ Cài đã chọn lên iPhone</button>
          <button class="btn btn-outline" id="btn-export-games-usb">Xuất game sang USB</button>
        </div>
      </div>

      <div class="card">
        <div class="eyebrow">NHẬP GAME MỚI HOẶC CẬP NHẬT</div>
        <div class="row">
          <input id="game-folder-path" placeholder="Dán đường dẫn thư mục game trên Windows (vd: C:\\...\\example-game)" style="flex:1;min-width:260px;height:44px;border-radius:12px;border:1px solid var(--border);background:#0B0D12;color:var(--text);padding:0 12px;" />
          <button class="btn btn-amber" id="btn-import-game-folder">Nhập thư mục</button>
          <button class="btn" id="btn-import-game-file">Chọn tệp .flightgame / .zip / .html</button>
          <input type="file" id="game-file-input" class="hidden" accept=".flightgame,.zip,.html,.htm" />
        </div>
        <div id="game-msg" class="muted"></div>
      </div>

      <div class="eyebrow">GAMES ĐÃ ĐÓNG GÓI</div>
      <div id="games-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    </section>

    <!-- VIEW 4: THIẾT BỊ (DEVICES & PAIRING) -->
    <section id="view-devices" class="hidden" style="display:flex;flex-direction:column;gap:18px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h1>Thiết bị &amp; Ghép đôi (Direct Sync)</h1>
          <div class="muted" id="sync-net-summary">WebRTC LAN trực tiếp · STUN nội bộ · Không tải video lên đám mây</div>
        </div>
        <div class="row">
          <button class="btn btn-amber" id="btn-pair-new">+ Ghép đôi iPhone mới</button>
        </div>
      </div>

      <div id="pair-session-box" class="card hidden" style="border-color:rgba(255,179,71,0.5);"></div>

      <div class="eyebrow">THIẾT BỊ ĐÃ GHÉP ĐÔI</div>
      <div id="devices-list" style="display:flex;flex-direction:column;gap:12px;"></div>

      <div id="device-inventory-box" class="hidden" style="display:flex;flex-direction:column;gap:12px;"></div>
    </section>

    <!-- VIEW 5: HÀNG TRUYỀN (UNIFIED TRANSFER QUEUE) -->
    <section id="view-transfers" class="hidden" style="display:flex;flex-direction:column;gap:18px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h1>Hàng truyền trực tiếp</h1>
          <div class="muted">Quản lý đồng bộ Video &amp; Game sang iPhone (tự kiểm tra trùng lặp, hỗ trợ tiếp tục khi gián đoạn).</div>
        </div>
        <button class="btn btn-sm" id="btn-clear-done-transfers">Dọn mục đã xong</button>
      </div>
      <div id="transfers-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    </section>

    <!-- VIEW 6: CHUẨN BỊ BAY (PREPARE FLIGHT) -->
    <section id="view-flight" class="hidden" style="display:flex;flex-direction:column;gap:18px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h1>Chuẩn bị chuyến bay (Prepare Flight)</h1>
          <div class="muted">Chọn toàn bộ video và game cho chuyến bay rồi đồng bộ một chạm sang iPhone.</div>
        </div>
        <button class="btn btn-amber" id="btn-start-flight-sync">✈ Bắt đầu đồng bộ chuyến bay</button>
      </div>
      <div id="flight-summary-card" class="card"></div>
      <div class="grid-lib" style="grid-template-columns:1fr 1fr;">
        <div class="card">
          <div class="eyebrow">CHỌN VIDEO</div>
          <div id="flight-videos-list" style="display:flex;flex-direction:column;gap:8px;"></div>
        </div>
        <div class="card">
          <div class="eyebrow">CHỌN GAMES</div>
          <div id="flight-games-list" style="display:flex;flex-direction:column;gap:8px;"></div>
        </div>
      </div>
    </section>
  </main>
</div>

<!-- Sandboxed Game Preview Modal -->
<div id="game-preview-modal" class="hidden" style="position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:100;display:flex;align-items:center;justify-content:center;padding:24px;">
  <div class="card" style="max-width:920px;width:100%;height:82vh;">
    <div class="row" style="justify-content:space-between;">
      <strong id="game-preview-title">Xem thử game (Sandbox)</strong>
      <button class="btn btn-sm" id="btn-close-game-preview">Đóng</button>
    </div>
    <iframe id="game-preview-frame" sandbox="allow-scripts allow-pointer-lock" style="flex:1;width:100%;border:1px solid var(--border);border-radius:12px;background:#000;"></iframe>
  </div>
</div>

<!-- Local Preview Modal -->
<div id="preview-modal" class="hidden" style="position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:99;display:flex;align-items:center;justify-content:center;padding:24px;">
  <div class="card" style="max-width:860px;width:100%;">
    <div class="row" style="justify-content:space-between;">
      <strong id="preview-title">Xem trước</strong>
      <button class="btn btn-sm" id="btn-close-video-preview">Đóng</button>
    </div>
    <video id="preview-video" controls style="width:100%;max-height:70vh;background:#000;border-radius:12px;"></video>
  </div>
</div>

<script>
const API_TOKEN = {api_token_js};
let selectedQuality = '1080p';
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
    headers: {{ 'Content-Type': 'application/json', 'X-FlightOS-Token': API_TOKEN }},
    body: JSON.stringify(body || {{}})
  }});
  return res.json();
}}

function switchView(name) {{
  for (const v of ['paste', 'library', 'games', 'devices', 'transfers', 'flight']) {{
    const el = document.getElementById('view-' + v);
    if (el) el.classList.toggle('hidden', name !== v);
  }}
  const navMap = {{ paste:'nav-paste', library:'nav-lib', games:'nav-games', devices:'nav-devices', transfers:'nav-transfers', flight:'nav-flight' }};
  for (const [k, id] of Object.entries(navMap)) {{
    const b = document.getElementById(id);
    if (b) b.classList.toggle('active', name === k);
  }}
  if (name === 'devices' || name === 'transfers' || name === 'flight') renderDirectSyncViews();
}}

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

function openGamePreview(id, entry, name) {{
  document.getElementById('game-preview-title').textContent = 'Xem thử (Sandbox): ' + name;
  document.getElementById('game-preview-frame').src = `/api/game-preview/${{encodeURIComponent(id)}}/${{entry}}`;
  document.getElementById('game-preview-modal').classList.remove('hidden');
}}

function closeGamePreview() {{
  document.getElementById('game-preview-frame').src = 'about:blank';
  document.getElementById('game-preview-modal').classList.add('hidden');
}}

async function cancelJob(id) {{
  await postJson('/api/job/cancel', {{ id }});
  refresh();
}}

async function retryJob(id) {{
  await postJson('/api/job/retry', {{ id }});
  refresh();
}}

async function prepareFile(name) {{
  const res = await postJson('/api/library/prepare', {{ fileName: name, mode: document.getElementById('mode').value }});
  alert(res.error ? ('Lỗi: ' + res.error) : (`${{res.action}}: ${{res.reason}}\\nTệp: ${{res.outputFile}}`));
  refresh();
}}

async function deleteFile(name) {{
  if (!confirm(`Xóa vĩnh viễn "${{name}}" khỏi FlightOS Media/Videos?`)) return;
  await postJson('/api/library/delete', {{ fileName: name }});
  refresh();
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

const STATUS_VI = {{
  queued: ['Chờ tải', '#A3A8B5'],
  downloading: ['Đang tải', '#FFB347'],
  preparing: ['Đang kiểm tra & chuẩn bị', '#6FC3FF'],
  completed: ['Sẵn sàng cho iPhone', '#6EE7A8'],
  failed: ['Lỗi', '#F87171'],
  cancelled: ['Đã hủy', '#A3A8B5'],
}};

let lastDesktopState = null;

async function refresh() {{
  try {{
    const state = await (await fetch('/api/state', {{ headers: {{ 'X-FlightOS-Token': API_TOKEN }} }})).json();
    lastDesktopState = state;
    syncManager.updateFromState(state);

    const connectedDev = syncManager.getConnectedDevice();
    const invVideoNames = new Set(((connectedDev && connectedDev.inventory && connectedDev.inventory.videos) || []).map(v => v.fileName));
    const invGameMap = new Map(((connectedDev && connectedDev.inventory && connectedDev.inventory.games) || []).map(g => [g.id, g]));

    document.getElementById('deps-box').innerHTML = Object.values(state.deps).map(d =>
      `<span class="pill ${{d.available ? 'pill-ok' : 'pill-bad'}}">${{esc(d.name)}}</span>`
    ).join('');

    const activeJobs = state.jobs.filter(j => j.status === 'downloading' || j.status === 'preparing' || j.status === 'queued');
    const avgPct = activeJobs.length ? activeJobs.reduce((a, b) => a + b.percent, 0) / activeJobs.length : 0;
    document.getElementById('side-queue-text').textContent = activeJobs.length ? `${{activeJobs.length}} video đang xử lý` : 'Hàng tải trống';
    document.getElementById('side-queue-bar').style.width = `${{avgPct.toFixed(0)}}%`;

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
              ${{(j.status === 'downloading' || j.status === 'queued') ? `<button class="btn btn-sm btn-danger" data-action="cancel-job" data-id="${{esc(j.id)}}">Hủy</button>` : ''}}
              ${{(j.status === 'failed' || j.status === 'cancelled') ? `<button class="btn btn-sm" data-action="retry-job" data-id="${{esc(j.id)}}">Thử lại</button>` : ''}}
            </div>
          </div>
          ${{j.error ? `<div style="color:#F87171;font-size:12px;">${{esc(j.error)}}</div>` : ''}}
        </div>`;
    }}).join('') : '<div class="muted">Chưa có video nào trong hàng tải.</div>';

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
        <span class="pill ${{invVideoNames.has(v.fileName) ? 'pill-ok' : ''}}">${{invVideoNames.has(v.fileName) ? '✓ Đã xác minh offline trên iPhone' : esc(v.transferState)}}</span>
        <div class="row">
          <button class="btn btn-sm btn-amber" data-action="send-video-direct" data-file="${{esc(v.fileName)}}" data-title="${{esc(v.title)}}" data-size="${{v.sizeBytes || 0}}">Gửi iPhone</button>
          <button class="btn btn-sm" data-action="preview-video" data-file="${{esc(v.fileName)}}">Xem thử</button>
          <button class="btn btn-sm" data-action="prepare-video" data-file="${{esc(v.fileName)}}">Kiểm tra</button>
          <button class="btn btn-sm btn-danger" data-action="delete-video" data-file="${{esc(v.fileName)}}">Xóa</button>
        </div>
      </div>
    `).join('') : '<div class="card"><div class="muted">Chưa có video nào trong FlightOS Media/Videos.</div></div>';

    const prevG = new Set(Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value));
    const games = state.games || [];
    document.getElementById('games-list').innerHTML = games.length ? games.map(g => `
      <div class="card" style="padding:12px 14px;flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap;">
        <input type="checkbox" class="game-chk" value="${{esc(g.packageFile)}}" ${{prevG.has(g.packageFile) ? 'checked' : ''}} style="width:20px;height:20px;accent-color:var(--amber);" />
        <div style="flex:1;min-width:200px;">
          <div style="font-weight:700;font-size:14px;">${{esc(g.name)}} <span class="muted">v${{esc(g.version)}}</span></div>
          <div class="muted">${{esc(g.id)}} · ${{esc(g.orientation)}} · ${{esc(g.engine)}} · ${{fmtBytes(g.packageSizeBytes)}}</div>
        </div>
        <span class="pill ${{invGameMap.has(g.id) ? 'pill-ok' : ''}}">${{invGameMap.has(g.id) ? ('✓ Đã cài trên iPhone v' + esc(invGameMap.get(g.id).version)) : esc(g.transferState)}}</span>
        <div class="row">
          <button class="btn btn-sm btn-amber" data-action="install-game-direct" data-file="${{esc(g.packageFile)}}" data-title="${{esc(g.name)}}" data-size="${{g.packageSizeBytes || 0}}">${{invGameMap.has(g.id) ? 'Cập nhật iPhone' : 'Cài lên iPhone'}}</button>
          <button class="btn btn-sm" data-action="preview-game" data-id="${{esc(g.id)}}" data-entry="${{esc(g.entry)}}" data-name="${{esc(g.name)}}">Xem thử</button>
          <button class="btn btn-sm" data-action="edit-game" data-id="${{esc(g.id)}}" data-name="${{esc(g.name)}}" data-desc="${{esc(g.description)}}" data-ori="${{esc(g.orientation)}}">Sửa</button>
          <button class="btn btn-sm btn-danger" data-action="delete-game" data-id="${{esc(g.id)}}" data-name="${{esc(g.name)}}">Xóa</button>
        </div>
      </div>
    `).join('') : '<div class="card"><div class="muted">Chưa có game nào được nhập. Dùng ô bên trên để nhập Demo A / Demo B hoặc game do AI tạo.</div></div>';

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
    renderDirectSyncViews();
  }} catch (e) {{ console.error(e); }}
}}

function fmtEta(sec) {{
  if (sec === null || sec === undefined || !Number.isFinite(sec) || sec <= 0) return '—';
  if (sec < 60) return Math.ceil(sec) + 's';
  return Math.floor(sec / 60) + 'p ' + Math.ceil(sec % 60) + 's';
}}

function renderDirectSyncViews() {{
  const connected = syncManager.getConnectedDevice();
  const dot = document.getElementById('nav-dev-dot');
  if (dot) dot.style.background = connected ? 'var(--ok)' : 'var(--muted)';

  const activeQ = syncManager.queue.filter(q => ['waiting','connecting','preparing','transferring','verifying','installing'].includes(q.status));
  const trBadge = document.getElementById('nav-tr-count');
  if (trBadge) {{
    trBadge.textContent = String(activeQ.length);
    trBadge.classList.toggle('hidden', activeQ.length === 0);
  }}

  const netSum = document.getElementById('sync-net-summary');
  if (netSum && syncManager.syncInfo) {{
    netSum.textContent = `LAN IP: ${{syncManager.syncInfo.lanIp}} · STUN cục bộ: ${{syncManager.syncInfo.stunRunning ? ('UDP ' + syncManager.syncInfo.stunPort) : 'Tắt'}} · Media chỉ truyền nội bộ Wi-Fi`;
  }}

  // Pairing box
  const pairBox = document.getElementById('pair-session-box');
  if (pairBox) {{
    const ps = syncManager.activePairSession;
    if (ps) {{
      pairBox.classList.remove('hidden');
      pairBox.innerHTML = `
        <div class="row" style="justify-content:space-between;">
          <div class="eyebrow" style="color:var(--amber);">PHIÊN GHÉP ĐÔI MỚI (HẾT HẠN SAU 5 PHÚT)</div>
          <button class="btn btn-sm" data-action="close-pair-box">Đóng</button>
        </div>
        <div class="row" style="align-items:flex-start;gap:20px;">
          <div class="qr-wrap">${{ps.qrSvg}}</div>
          <div style="flex:1;min-width:240px;display:flex;flex-direction:column;gap:10px;">
            <div><strong>Cách 1 (Khuyên dùng):</strong> Mở Camera trên iPhone và quét mã QR bên cạnh → xác nhận ghép đôi trong FlightOS Mobile.</div>
            <div><strong>Cách 2 (Mã nhập tay):</strong> Mở FlightOS Mobile → tab <em>Nhập</em> → nhập mã 8 ký tự:</div>
            <div style="font-size:26px;font-weight:800;letter-spacing:0.12em;color:var(--amber);font-family:ui-monospace,Consolas,monospace;">${{esc(ps.shortCode)}}</div>
            <details style="font-size:12px;">
              <summary class="muted" style="cursor:pointer;">Cách 3 (Chuỗi dự phòng khi không có QR / segno)</summary>
              <code style="display:block;margin-top:6px;">${{esc(ps.manualPayload)}}</code>
            </details>
            <div class="muted">Đang chờ iPhone xác nhận ghép đôi...</div>
          </div>
        </div>
      `;
    }} else {{
      pairBox.classList.add('hidden');
    }}
  }}

  // Devices list
  const devList = document.getElementById('devices-list');
  if (devList) {{
    const devs = syncManager.devices || [];
    devList.innerHTML = devs.length ? devs.map(d => {{
      const st = d.revoked ? 'revoked' : syncManager.getConnectionState(d.deviceId);
      const inv = d.inventory || null;
      const stPill = st === 'connected' ? 'pill-ok' : (st === 'revoked' ? 'pill-bad' : '');
      const stText = st === 'connected' ? 'Đã kết nối trực tiếp' : st === 'connecting' || st === 'authenticating' ? 'Đang kết nối...' : st === 'revoked' ? 'Đã thu hồi quyền' : 'Ngoại tuyến';
      const storageTxt = inv && inv.storage ? `${{fmtBytes(inv.storage.flightosBytes || 0)}} FlightOS${{inv.storage.remainingBytes != null ? (' · Còn trống ~' + fmtBytes(inv.storage.remainingBytes)) : ''}}` : 'Chưa có dữ liệu dung lượng';
      return `
        <div class="card" style="gap:10px;${{syncManager.selectedDeviceId === d.deviceId ? 'border-color:rgba(111,195,255,0.6);' : ''}}">
          <div class="row" style="justify-content:space-between;">
            <div>
              <strong style="font-size:16px;">${{esc(d.name)}}</strong>
              <span class="pill ${{stPill}}" style="margin-left:8px;">${{stText}}</span>
            </div>
            <div class="muted" style="font-size:12px;">FlightOS v${{esc(d.flightosVersion || '?')}} · Kết nối cuối: ${{d.lastConnectedAt ? new Date(d.lastConnectedAt).toLocaleString() : 'Chưa kết nối'}}</div>
          </div>
          <div class="muted">
            🎬 ${{inv ? inv.videoCount : '—'}} video · 🎮 ${{inv ? inv.gameCount : '—'}} game · 💾 ${{storageTxt}}
          </div>
          <div class="row">
            ${{!d.revoked ? `<button class="btn btn-sm btn-amber" data-action="select-device" data-id="${{esc(d.deviceId)}}">${{syncManager.selectedDeviceId === d.deviceId ? '✓ Thiết bị đích' : 'Chọn làm đích'}}</button>` : ''}}
            ${{st === 'connected' ? `<button class="btn btn-sm" data-action="refresh-inv" data-id="${{esc(d.deviceId)}}">Làm mới kho nội dung</button>` : ''}}
            ${{!d.revoked ? `<button class="btn btn-sm" data-action="rename-device" data-id="${{esc(d.deviceId)}}" data-name="${{esc(d.name)}}">Đổi tên</button>` : ''}}
            ${{!d.revoked ? `<button class="btn btn-sm" data-action="offline-sdp-device" data-id="${{esc(d.deviceId)}}">Offline SDP</button>` : ''}}
            ${{!d.revoked ? `<button class="btn btn-sm btn-danger" data-action="revoke-device" data-id="${{esc(d.deviceId)}}">Thu hồi quyền</button>` : ''}}
            <button class="btn btn-sm btn-danger" data-action="forget-device" data-id="${{esc(d.deviceId)}}">Quên thiết bị</button>
          </div>
          ${{syncManager.offlineTargetDeviceId === d.deviceId && syncManager.offlineOfferCode ? `
            <div style="padding:10px;border-radius:10px;background:#0B0D12;border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;font-size:12px;">
              <div><strong>Offline Offer (sao chép dán sang iPhone):</strong></div>
              <textarea readonly style="height:64px;">${{esc(syncManager.offlineOfferCode)}}</textarea>
              <div class="row">
                <input id="input-offline-ans-${{esc(d.deviceId)}}" placeholder="Dán mã Offline Answer từ iPhone..." style="flex:1;height:36px;border-radius:8px;border:1px solid var(--border);background:var(--card);color:var(--text);padding:0 10px;" />
                <button class="btn btn-sm btn-amber" data-action="apply-offline-answer" data-id="${{esc(d.deviceId)}}">Kết nối Offline</button>
              </div>
            </div>
          ` : ''}}
        </div>
      `;
    }}).join('') : '<div class="card"><div class="muted">Chưa có thiết bị nào được ghép đôi. Nhấn <strong>+ Ghép đôi iPhone mới</strong> ở góc trên để bắt đầu.</div></div>';
  }}

  // Device inventory inspector
  const invBox = document.getElementById('device-inventory-box');
  if (invBox) {{
    const targetDev = syncManager.devices.find(d => d.deviceId === syncManager.selectedDeviceId && !d.revoked);
    if (targetDev && targetDev.inventory) {{
      invBox.classList.remove('hidden');
      const inv = targetDev.inventory;
      const isConn = syncManager.getConnectionState(targetDev.deviceId) === 'connected';
      invBox.innerHTML = `
        <div class="eyebrow">NỘI DUNG TRÊN ${{esc(targetDev.name.toUpperCase())}}</div>
        <div class="grid-lib" style="grid-template-columns:1fr 1fr;">
          <div class="card">
            <div class="eyebrow">VIDEO TRÊN THIẾT BỊ (${{(inv.videos || []).length}})</div>
            ${{(inv.videos || []).length ? inv.videos.map(v => `
              <div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:600;font-size:13px;word-break:break-word;">${{esc(v.title)}}</div>
                  <div class="muted" style="font-size:11.5px;">${{fmtBytes(v.sizeBytes)}} · ✓ Offline</div>
                </div>
                ${{isConn ? `<button class="btn btn-sm btn-danger" data-action="remote-del-video" data-dev="${{esc(targetDev.deviceId)}}" data-vid="${{esc(v.id)}}" data-title="${{esc(v.title)}}">Xóa trên iPhone</button>` : ''}}
              </div>
            `).join('') : '<div class="muted">Chưa có video nào trên iPhone.</div>'}}
          </div>
          <div class="card">
            <div class="eyebrow">GAMES TRÊN THIẾT BỊ (${{(inv.games || []).length}})</div>
            ${{(inv.games || []).length ? inv.games.map(g => `
              <div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:600;font-size:13px;">${{esc(g.name)}} <span class="muted">v${{esc(g.version)}}</span></div>
                  <div class="muted" style="font-size:11.5px;">${{fmtBytes(g.totalBytes)}} · ${{g.fileCount}} tệp</div>
                </div>
                ${{isConn ? `<div class="row">
                  <button class="btn btn-sm" data-action="backup-saves" data-dev="${{esc(targetDev.deviceId)}}" data-gid="${{esc(g.id)}}">Sao lưu Save</button>
                  <button class="btn btn-sm" data-action="restore-saves" data-dev="${{esc(targetDev.deviceId)}}" data-gid="${{esc(g.id)}}">Khôi phục Save</button>
                  <button class="btn btn-sm btn-danger" data-action="remote-del-game" data-dev="${{esc(targetDev.deviceId)}}" data-gid="${{esc(g.id)}}" data-name="${{esc(g.name)}}">Gỡ</button>
                </div>` : ''}}
              </div>
            `).join('') : '<div class="muted">Chưa có game nào cài trên iPhone.</div>'}}
          </div>
        </div>
      `;
    }} else {{
      invBox.classList.add('hidden');
    }}
  }}

  // Unified transfer queue view
  const trList = document.getElementById('transfers-list');
  if (trList) {{
    trList.innerHTML = syncManager.queue.length ? syncManager.queue.map(q => {{
      const pct = q.sizeBytes > 0 ? Math.min(100, (q.sentBytes / q.sizeBytes) * 100) : (q.status === 'completed' ? 100 : 0);
      const devName = (syncManager.devices.find(d => d.deviceId === q.deviceId) || {{ name: q.deviceId }}).name;
      const color = q.status === 'completed' ? 'var(--ok)' : q.status === 'failed' ? 'var(--err)' : q.status === 'interrupted' ? 'var(--amber)' : 'var(--blue)';
      return `
        <div class="card" style="padding:14px;gap:8px;">
          <div class="row" style="justify-content:space-between;">
            <strong>${{q.kind === 'game' ? '🎮' : '🎬'}} ${{esc(q.title)}}</strong>
            <span class="pill" style="color:${{color}};border-color:${{color}};">${{esc(q.status.toUpperCase())}}</span>
          </div>
          <div class="bar"><div style="width:${{pct.toFixed(1)}}%;background:${{color}};"></div></div>
          <div class="row" style="justify-content:space-between;font-size:12px;">
            <span class="muted">
              Đích: ${{esc(devName)}} · ${{fmtBytes(q.sentBytes)}} / ${{fmtBytes(q.sizeBytes)}}
              ${{q.speedBytesPerSec ? (' · ' + (q.speedBytesPerSec / (1024*1024)).toFixed(2) + ' MB/s') : ''}}
              ${{q.etaSec ? (' · còn ' + fmtEta(q.etaSec)) : ''}}
              · ${{esc(q.stageText)}}
            </span>
            ${{['waiting','preparing','transferring','interrupted'].includes(q.status) ? `<button class="btn btn-sm btn-danger" data-action="cancel-transfer" data-id="${{esc(q.id)}}">Hủy</button>` : ''}}
          </div>
        </div>
      `;
    }}).join('') : '<div class="card"><div class="muted">Hàng truyền đang trống. Chọn video ở Thư viện hoặc game ở mục Games để gửi thẳng sang iPhone.</div></div>';
  }}

  // Prepare Flight view
  const flSummary = document.getElementById('flight-summary-card');
  const flVids = document.getElementById('flight-videos-list');
  const flGames = document.getElementById('flight-games-list');
  if (flSummary && flVids && flGames && lastDesktopState) {{
    const prevFV = new Set(Array.from(document.querySelectorAll('.flight-vid-chk:checked')).map(e => e.value));
    const prevFG = new Set(Array.from(document.querySelectorAll('.flight-game-chk:checked')).map(e => e.value));
    const invVidNames = new Set(((connected && connected.inventory && connected.inventory.videos) || []).map(v => v.fileName));
    const invGameIds = new Set(((connected && connected.inventory && connected.inventory.games) || []).map(g => g.id));

    flVids.innerHTML = lastDesktopState.library.length ? lastDesktopState.library.map(v => `
      <label class="row" style="padding:6px 0;border-bottom:1px solid var(--border);cursor:pointer;">
        <input type="checkbox" class="flight-vid-chk" value="${{esc(v.fileName)}}" data-title="${{esc(v.title)}}" data-size="${{v.sizeBytes || 0}}" data-dur="${{v.durationSec || 0}}" ${{prevFV.has(v.fileName) ? 'checked' : ''}} />
        <span style="flex:1;font-size:13px;">${{esc(v.title)}} <span class="muted">(${{fmtBytes(v.sizeBytes)}})</span></span>
        <span class="pill ${{invVidNames.has(v.fileName) ? 'pill-ok' : ''}}">${{invVidNames.has(v.fileName) ? '✓ Offline trên iPhone' : 'Trên Desktop'}}</span>
      </label>
    `).join('') : '<div class="muted">Chưa có video nào trên Desktop.</div>';

    flGames.innerHTML = (lastDesktopState.games || []).length ? lastDesktopState.games.map(g => `
      <label class="row" style="padding:6px 0;border-bottom:1px solid var(--border);cursor:pointer;">
        <input type="checkbox" class="flight-game-chk" value="${{esc(g.packageFile)}}" data-title="${{esc(g.name)}}" data-size="${{g.packageSizeBytes || 0}}" ${{prevFG.has(g.packageFile) ? 'checked' : ''}} />
        <span style="flex:1;font-size:13px;">${{esc(g.name)}} v${{esc(g.version)}} <span class="muted">(${{fmtBytes(g.packageSizeBytes)}})</span></span>
        <span class="pill ${{invGameIds.has(g.id) ? 'pill-ok' : ''}}">${{invGameIds.has(g.id) ? '✓ Đã cài trên iPhone' : 'Trên Desktop'}}</span>
      </label>
    `).join('') : '<div class="muted">Chưa có game nào trên Desktop.</div>';

    updateFlightSummary();
  }}
}}

function updateFlightSummary() {{
  const flSummary = document.getElementById('flight-summary-card');
  if (!flSummary) return;
  const selV = Array.from(document.querySelectorAll('.flight-vid-chk:checked'));
  const selG = Array.from(document.querySelectorAll('.flight-game-chk:checked'));
  const totalBytes = selV.reduce((s, e) => s + Number(e.dataset.size || 0), 0) + selG.reduce((s, e) => s + Number(e.dataset.size || 0), 0);
  const totalDurSec = selV.reduce((s, e) => s + Number(e.dataset.dur || 0), 0);
  const durTxt = totalDurSec > 0 ? `${{Math.floor(totalDurSec / 3600)}}g ${{Math.floor((totalDurSec % 3600) / 60)}}p` : 'Chưa rõ thời lượng';
  const connected = syncManager.getConnectedDevice();
  const availBytes = connected && connected.inventory && connected.inventory.storage ? connected.inventory.storage.remainingBytes : null;
  const enough = availBytes == null || availBytes >= totalBytes;
  flSummary.innerHTML = `
    <div class="row" style="justify-content:space-between;">
      <div>
        <div class="eyebrow">TỔNG QUAN CHUYẾN BAY</div>
        <div style="font-size:18px;font-weight:800;margin-top:4px;">${{selV.length}} video · ${{selG.length}} game · ${{fmtBytes(totalBytes)}}</div>
        <div class="muted">Tổng thời lượng xem: ${{durTxt}} · Dung lượng cần: ${{fmtBytes(totalBytes)}}${{availBytes != null ? (' / Trống trên iPhone: ~' + fmtBytes(availBytes)) : ''}}</div>
      </div>
      <span class="pill ${{connected ? (enough ? 'pill-ok' : 'pill-bad') : ''}}">${{connected ? (enough ? ('Đích: ' + esc(connected.name)) : 'Cảnh báo: Không đủ dung lượng!') : 'Chưa kết nối iPhone'}}</span>
    </div>
  `;
}}

// Register all static & delegated event listeners ONCE
function bindOnce() {{
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {{
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  }});

  document.getElementById('quality-chips').addEventListener('click', (e) => {{
    const btn = e.target.closest('.chip[data-q]');
    if (!btn) return;
    selectedQuality = btn.dataset.q;
    document.querySelectorAll('#quality-chips .chip').forEach(b => b.classList.toggle('active', b === btn));
  }});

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
      refresh();
    }}
  }});

  document.getElementById('btn-transfer').addEventListener('click', async () => {{
    await postJson('/api/transfer/toggle', {{}});
    refresh();
  }});

  document.getElementById('btn-open-videos').addEventListener('click', () => postJson('/api/library/open-folder', {{ folder: 'videos' }}));

  document.getElementById('btn-export-usb').addEventListener('click', async () => {{
    const checked = Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value);
    if (!checked.length) {{ alert('Hãy chọn ít nhất 1 video trước.'); return; }}
    const res = await postJson('/api/library/export-usb', {{ files: checked }});
    alert(`Đã xuất ${{res.exported.length}} tệp sang thư mục USB:\\n${{res.exportsDir}}`);
  }});

  document.getElementById('btn-import-game-folder').addEventListener('click', async () => {{
    const folderPath = document.getElementById('game-folder-path').value.trim();
    const msg = document.getElementById('game-msg');
    if (!folderPath) return;
    const res = await postJson('/api/games/import-folder', {{ folderPath }});
    if (res.error) {{ msg.textContent = 'Lỗi: ' + res.error; msg.style.color = '#F87171'; }}
    else {{ msg.textContent = `Đã đóng gói ${{res.game.name}} (${{res.game.packageFile}})`; msg.style.color = '#6EE7A8'; document.getElementById('game-folder-path').value = ''; refresh(); }}
  }});

  document.getElementById('btn-import-game-file').addEventListener('click', () => {{
    const inp = document.getElementById('game-file-input');
    inp.value = '';
    inp.click();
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

  document.getElementById('btn-close-game-preview').addEventListener('click', closeGamePreview);
  document.getElementById('btn-close-video-preview').addEventListener('click', closePreview);

  document.getElementById('btn-pair-new').addEventListener('click', async () => {{
    try {{
      await syncManager.startPairingSession();
      renderDirectSyncViews();
    }} catch (e) {{ alert('Lỗi tạo phiên ghép đôi: ' + e.message); }}
  }});

  document.getElementById('btn-send-selected-videos').addEventListener('click', () => {{
    const checked = Array.from(document.querySelectorAll('.lib-chk:checked')).map(el => el.value);
    if (!checked.length) {{ alert('Hãy chọn ít nhất 1 video trước.'); return; }}
    for (const fileName of checked) {{
      const v = (lastDesktopState && lastDesktopState.library || []).find(x => x.fileName === fileName);
      syncManager.enqueueTransfer('video', fileName, v ? v.title : fileName, v ? v.sizeBytes : 0);
    }}
    switchView('transfers');
  }});

  document.getElementById('btn-install-selected-games').addEventListener('click', () => {{
    const checked = Array.from(document.querySelectorAll('.game-chk:checked')).map(el => el.value);
    if (!checked.length) {{ alert('Hãy chọn ít nhất 1 game trước.'); return; }}
    for (const pkg of checked) {{
      const g = (lastDesktopState && lastDesktopState.games || []).find(x => x.packageFile === pkg);
      syncManager.enqueueTransfer('game', pkg, g ? g.name : pkg, g ? g.packageSizeBytes : 0);
    }}
    switchView('transfers');
  }});

  document.getElementById('btn-clear-done-transfers').addEventListener('click', () => {{
    syncManager.queue = syncManager.queue.filter(q => !['completed','cancelled','failed'].includes(q.status));
    renderDirectSyncViews();
  }});

  document.getElementById('btn-start-flight-sync').addEventListener('click', () => {{
    const selV = Array.from(document.querySelectorAll('.flight-vid-chk:checked'));
    const selG = Array.from(document.querySelectorAll('.flight-game-chk:checked'));
    if (!selV.length && !selG.length) {{ alert('Hãy chọn ít nhất 1 video hoặc game cho chuyến bay.'); return; }}
    for (const el of selV) {{
      syncManager.enqueueTransfer('video', el.value, el.dataset.title, Number(el.dataset.size || 0));
    }}
    for (const el of selG) {{
      syncManager.enqueueTransfer('game', el.value, el.dataset.title, Number(el.dataset.size || 0));
    }}
    switchView('transfers');
  }});

  document.addEventListener('change', (e) => {{
    if (e.target.classList && (e.target.classList.contains('flight-vid-chk') || e.target.classList.contains('flight-game-chk'))) {{
      updateFlightSummary();
    }}
  }});

  // Event delegation for dynamically rendered list buttons (jobs, library, games, devices, transfers)
  document.addEventListener('click', async (e) => {{
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === 'cancel-job') cancelJob(btn.dataset.id);
    else if (act === 'retry-job') retryJob(btn.dataset.id);
    else if (act === 'preview-video') openPreview(btn.dataset.file);
    else if (act === 'prepare-video') prepareFile(btn.dataset.file);
    else if (act === 'delete-video') deleteFile(btn.dataset.file);
    else if (act === 'preview-game') openGamePreview(btn.dataset.id, btn.dataset.entry, btn.dataset.name);
    else if (act === 'edit-game') editGameMeta(btn.dataset.id, btn.dataset.name, btn.dataset.desc, btn.dataset.ori);
    else if (act === 'delete-game') deleteGame(btn.dataset.id, btn.dataset.name);
    else if (act === 'send-video-direct') {{
      syncManager.enqueueTransfer('video', btn.dataset.file, btn.dataset.title, Number(btn.dataset.size || 0));
      switchView('transfers');
    }} else if (act === 'install-game-direct') {{
      syncManager.enqueueTransfer('game', btn.dataset.file, btn.dataset.title, Number(btn.dataset.size || 0));
      switchView('transfers');
    }} else if (act === 'cancel-transfer') {{
      syncManager.cancelQueueItem(btn.dataset.id);
    }} else if (act === 'close-pair-box') {{
      syncManager.activePairSession = null;
      renderDirectSyncViews();
    }} else if (act === 'select-device') {{
      syncManager.selectedDeviceId = btn.dataset.id;
      renderDirectSyncViews();
    }} else if (act === 'refresh-inv') {{
      syncManager.requestInventory(btn.dataset.id);
    }} else if (act === 'rename-device') {{
      const n = prompt('Tên mới cho thiết bị:', btn.dataset.name);
      if (n && n.trim()) {{ await postJson('/api/devices/rename', {{ deviceId: btn.dataset.id, name: n.trim() }}); refresh(); }}
    }} else if (act === 'revoke-device') {{
      if (!confirm('Thu hồi quyền truy cập của thiết bị này? Thiết bị sẽ bị ngắt kết nối ngay lập tức.')) return;
      await postJson('/api/devices/revoke', {{ deviceId: btn.dataset.id }});
      syncManager.teardownDevice(btn.dataset.id);
      refresh();
    }} else if (act === 'forget-device') {{
      if (!confirm('Xóa thiết bị này khỏi danh sách đã ghép đôi?')) return;
      await postJson('/api/devices/forget', {{ deviceId: btn.dataset.id }});
      syncManager.teardownDevice(btn.dataset.id);
      refresh();
    }} else if (act === 'offline-sdp-device') {{
      try {{ await syncManager.createOfflineOffer(btn.dataset.id); renderDirectSyncViews(); }}
      catch (err) {{ alert(err.message); }}
    }} else if (act === 'apply-offline-answer') {{
      const inp = document.getElementById('input-offline-ans-' + btn.dataset.id);
      if (!inp || !inp.value.trim()) return;
      try {{ await syncManager.applyOfflineAnswer(btn.dataset.id, inp.value.trim()); syncManager.offlineOfferCode = ''; renderDirectSyncViews(); }}
      catch (err) {{ alert('Lỗi Offline Answer: ' + err.message); }}
    }} else if (act === 'remote-del-video') {{
      if (!confirm(`Yêu cầu xóa video "${{btn.dataset.title}}" trên iPhone?`)) return;
      try {{
        const r = await syncManager.sendRpc(btn.dataset.dev, {{ type: 'delete_video_request', videoId: btn.dataset.vid, title: btn.dataset.title }});
        if (!r.ok) alert(r.error || 'Không xóa được');
      }} catch (err) {{ alert(err.message); }}
    }} else if (act === 'remote-del-game') {{
      if (!confirm(`Yêu cầu gỡ game "${{btn.dataset.name}}" trên iPhone? (Bản lưu save vẫn được giữ lại)`)) return;
      try {{
        const r = await syncManager.sendRpc(btn.dataset.dev, {{ type: 'uninstall_game_request', gameId: btn.dataset.gid, name: btn.dataset.name, keepSaves: true }});
        if (!r.ok) alert(r.error || 'Không gỡ được');
      }} catch (err) {{ alert(err.message); }}
    }} else if (act === 'backup-saves') {{
      try {{
        const r = await syncManager.sendRpc(btn.dataset.dev, {{ type: 'backup_saves_request', gameId: btn.dataset.gid }});
        const res = await postJson('/api/devices/saves/backup', {{ deviceId: btn.dataset.dev, gameId: btn.dataset.gid, saves: r.saves || [] }});
        alert(res.ok ? `Đã sao lưu ${{res.backup.slotCount}} ô save lên Desktop.` : (res.error || 'Lỗi sao lưu'));
      }} catch (err) {{ alert(err.message); }}
    }} else if (act === 'restore-saves') {{
      try {{
        const b = await postJson('/api/devices/saves/get', {{ deviceId: btn.dataset.dev, gameId: btn.dataset.gid }});
        if (!b.ok) {{ alert(b.error || 'Chưa có bản sao lưu trên Desktop cho game này.'); return; }}
        const r = await syncManager.sendRpc(btn.dataset.dev, {{ type: 'restore_saves_request', gameId: btn.dataset.gid, saves: b.backup.saves || [] }});
        alert(r.ok ? `Đã khôi phục ${{r.count}} ô save sang iPhone.` : (r.error || 'Người dùng từ chối'));
      }} catch (err) {{ alert(err.message); }}
    }}
  }});
}}

{DESKTOP_SYNC_JS}

bindOnce();
refresh();
setInterval(refresh, 2500);
</script>
</body>
</html>"""
