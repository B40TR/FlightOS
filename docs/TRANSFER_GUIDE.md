# FlightOS — Laptop-to-iPhone Transfer Guide

FlightOS supports **Direct Sync** (primary workflow) plus three offline fallback methods so you never have to upload personal media to cloud storage.

---

## Method 0 — Direct Sync (Primary Workflow — No Files App Needed)

Transfers videos and installs `.flightgame` packages **directly from FlightOS Desktop into FlightOS Mobile OPFS storage** over your local Wi-Fi (WebRTC DataChannel + local LAN STUN + AES-256-GCM encrypted signaling). Zero media ever leaves your local network.

1. Double-click `START_FLIGHTOS.bat` to open **FlightOS Desktop** (`http://127.0.0.1:8765/`).
2. Open **Thiết bị (Devices)** → click **+ Ghép đôi iPhone mới**.
3. Scan the QR code with your iPhone Camera (or enter the 8-character pairing code in **FlightOS Mobile → Nhập → Kết nối Desktop**). Confirm pairing once.
4. From **Thư viện**, **Games**, or **Chuẩn bị bay (Prepare Flight)**, select videos/games and click **Gửi sang iPhone** / **Cài lên iPhone**.
5. Keep FlightOS Mobile open in the foreground during large transfers (toggle **Giữ sáng màn hình** if supported). If interrupted or backgrounded, FlightOS saves a checkpoint and automatically resumes when reconnected.

> **USB Networking Note**: Safari PWAs do not support Apple Devices File Sharing directly into OPFS. However, if you connect your iPhone to Windows via USB with **USB Tethering / Personal Hotspot**, Windows and iPhone establish a direct local IP link (`172.20.10.x`) that works automatically with the exact same Direct Sync protocol over the USB cable.

---

## Method 1 — Local Wi-Fi HTTP Transfer (Fallback)

Both your Windows laptop and iPhone must be on the same Wi-Fi network.

1. Double-click `START_FLIGHTOS.bat` to open **FlightOS Desktop** (`http://127.0.0.1:8765/`).
2. Click **Start Transfer Server** in Section 3.
3. Scan the QR code with your iPhone Camera (or type the shown `http://<LAN-IP>:8766/?token=...` URL into Safari).
4. Tap **Download** next to any video. Safari downloads it into **Files → Downloads** (supports HTTP Range Requests and large multi-GB files).
5. Open **FlightOS** from your iPhone Home Screen, tap **Import Video to Persistent Storage**, and pick the downloaded video from **Files → Downloads**.
6. Once imported and verified in FlightOS, you may optionally delete the duplicate copy from **Files → Downloads** to reclaim space.

> **Security**: The transfer server only accepts connections from private LAN/loopback IP addresses, requires a random pairing token per session, and blocks directory traversal.

---

## Method 2 — Windows SMB Folder Sharing (Direct iPhone Files Access)

1. In Windows Explorer, right-click `FlightOS Media\Videos` → **Properties → Sharing → Advanced Sharing**.
2. Check **Share this folder** (keep authenticated user permissions — do **not** enable insecure guest access).
3. Ensure Windows Firewall allows **File and Printer Sharing** on your **Private** network profile.
4. Find your laptop's local IP address (shown in FlightOS Desktop's Transfer Server URL or via `ipconfig`).
5. On iPhone, open the **Files** app → tap **⋯** (top right) → **Connect to Server**.
6. Enter `smb://<your-laptop-ip>` and sign in with your Windows account (Registered User).
7. Copy videos into **On My iPhone** (or test importing directly from the SMB share in FlightOS's file picker).

---

## Method 3 — USB File Transfer (Apple Devices + VLC Fallback)

Useful for transferring tens of gigabytes at wired USB speeds, and provides an independent playback fallback via **VLC for iOS** (free on the App Store).

1. In **FlightOS Desktop**, select the videos you want and click **Export Selected to USB Folder**.
   - This copies standard iPhone-compatible `.mp4` files and `.vtt` subtitles into `FlightOS Media\Exports\`.
2. Connect your iPhone to your Windows laptop via USB cable and tap **Trust** on the iPhone if prompted.
3. Open **Apple Devices** on Windows → select your iPhone → **Files**.
4. Expand **VLC** (or another file-sharing app installed on your iPhone) and drag-and-drop the exported `.mp4` files from `FlightOS Media\Exports\`.
5. Wait for the sync to finish.
   - You can watch them directly in **VLC** completely offline as an independent fallback.
   - You can also import them from **Files → On My iPhone → VLC** into **FlightOS** for the YouTube-style gesture player.

> **Note**: Windows Apple Devices cannot write directly into Safari PWA storage; it transfers into an iOS File Sharing app folder first.
