// HP → Kamera Laptop  (WebRTC + PeerJS)
// Laptop = penerima video. HP = pengirim kamera.
// Signaling memakai server publik gratis dari PeerJS (tidak perlu backend).

const $ = (id) => document.getElementById(id);
const screens = { home: $("home"), laptop: $("laptop"), phone: $("phone") };

// Server STUN + TURN agar video bisa menembus router/NAT yang ketat.
// TURN gratis dari Open Relay (metered.ca) — kalau sering gagal, ganti dgn TURN sendiri.
const PEER_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ],
};

function show(name) {
  Object.values(screens).forEach((s) => s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

// Kode laptop bisa dititip lewat URL: ...?call=<id>
const callId = new URLSearchParams(location.search).get("call");

// ---------- Layar awal ----------
$("btnLaptop").addEventListener("click", startLaptop);
$("btnPhone").addEventListener("click", () => {
  const id = callId || prompt("Masukkan kode dari laptop:");
  if (id) startPhone(id.trim());
});

// ================= LAPTOP (penerima) =================
function startLaptop() {
  show("laptop");
  const peer = new Peer({ config: PEER_CONFIG });

  peer.on("open", (id) => {
    $("laptopStatus").textContent = "Menunggu HP terhubung…";

    const link = `${location.origin}${location.pathname}?call=${id}`;
    const a = $("shareLink");
    a.href = link;
    a.textContent = link;

    try {
      const box = $("qr");
      box.innerHTML = "";
      new QRCode(box, { text: link, width: 220, height: 220 });
    } catch (e) {
      $("qr").textContent = "(QR gagal dimuat — pakai link di bawah)";
    }
  });

  peer.on("call", (call) => {
    call.answer(); // laptop tidak mengirim stream, hanya menerima
    call.on("stream", (remoteStream) => {
      $("remoteVideo").srcObject = remoteStream;
      $("laptopWaiting").classList.add("hidden");
      $("laptopLive").classList.remove("hidden");
    });
    call.on("close", () => location.reload());
  });

  peer.on("error", (e) => {
    $("laptopStatus").textContent = "Error koneksi: " + e.type;
  });
}

$("btnFullscreen").addEventListener("click", () => {
  const v = $("remoteVideo");
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    (v.requestFullscreen || v.webkitRequestFullscreen)?.call(v);
  }
});

// ================= HP (pengirim kamera) =================
let localStream = null;
let currentCall = null;
let facingMode = "environment"; // mulai dari kamera belakang
let wakeLock = null;

let phoneRetries = 0;

async function startPhone(remoteId) {
  show("phone");
  try {
    localStream = await getCamera(facingMode);
    $("localVideo").srcObject = localStream;
    connectPhone(remoteId);
  } catch (err) {
    $("phoneStatus").textContent = "Gagal akses kamera: " + err.message;
  }
}

function connectPhone(remoteId) {
  $("phoneStatus").textContent = "Menghubungkan ke laptop…";
  const peer = new Peer({ config: PEER_CONFIG });

  peer.on("open", () => {
    phoneRetries = 0;
    currentCall = peer.call(remoteId, localStream);
    $("phoneStatus").textContent = "✅ Terhubung — kamera tampil di laptop";
    requestWakeLock();
    currentCall.on("close", () => {
      $("phoneStatus").textContent = "Koneksi terputus.";
    });
  });

  // Server signaling gratis kadang sibuk → coba ulang otomatis
  peer.on("error", (e) => {
    if ((e.type === "network" || e.type === "server-error") && phoneRetries < 6) {
      phoneRetries++;
      $("phoneStatus").textContent = `Server sibuk, mencoba ulang (${phoneRetries}/6)…`;
      try { peer.destroy(); } catch (_) {}
      setTimeout(() => connectPhone(remoteId), 2500);
    } else {
      $("phoneStatus").textContent = "Error koneksi: " + e.type;
    }
  });
}

async function getCamera(mode) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: mode } },
      audio: false,
    });
  } catch (e) {
    // Fallback kalau facingMode tidak didukung
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
}

$("btnFlip").addEventListener("click", async () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  try {
    const newStream = await getCamera(facingMode);
    const newTrack = newStream.getVideoTracks()[0];
    if (currentCall) {
      const sender = currentCall.peerConnection
        .getSenders()
        .find((s) => s.track && s.track.kind === "video");
      if (sender) await sender.replaceTrack(newTrack);
    }
    localStream.getTracks().forEach((t) => t.stop());
    localStream = newStream;
    $("localVideo").srcObject = localStream;
  } catch (e) {
    /* abaikan jika gagal */
  }
});

// Jaga layar HP tetap menyala selama streaming
async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => {
  if (wakeLock && document.visibilityState === "visible") requestWakeLock();
});

// Jika link dibuka dengan kode (hasil scan QR), langsung ke mode kamera.
// Diletakkan paling bawah agar semua variabel di atas sudah siap.
if (callId) startPhone(callId.trim());