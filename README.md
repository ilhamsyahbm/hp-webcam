# HP → Kamera Laptop

Streaming kamera HP ke layar laptop lewat **WebRTC**. Situs statis, tanpa backend — signaling memakai server publik gratis dari PeerJS.

## Cara pakai

1. Deploy ke Vercel (lihat di bawah) supaya dapat URL **HTTPS** (wajib untuk akses kamera).
2. Buka URL-nya di **laptop** → klik **"Ini Laptop"** → muncul QR code.
3. **Scan QR** pakai HP (kamera bawaan / app QR) → buka link-nya.
4. Di HP, izinkan akses kamera → feed langsung muncul di laptop. 🎉

Tombol:
- **Balik Kamera** (HP): ganti depan/belakang.
- **Layar Penuh** (laptop): tampilkan video full screen buat pamer.

## Jalankan lokal (opsional, untuk ngoding)

`getUserMedia` butuh HTTPS atau `localhost`. Di VS Code paling gampang pakai ekstensi **Live Server**, atau:

```bash
npx serve .
```

Catatan: kalau diakses dari HP lewat alamat IP lokal (mis. `http://192.168.x.x:3000`), kamera HP bisa diblokir karena bukan HTTPS. Untuk tes lintas-perangkat, deploy ke Vercel saja.

## Deploy ke Vercel

**Cara cepat (CLI):**

```bash
npm i -g vercel
cd hp-webcam
vercel
```

Ikuti promptnya, lalu `vercel --prod` untuk versi final.

**Lewat GitHub:**

1. Push folder ini ke sebuah repo GitHub.
2. Di dashboard Vercel → **Add New → Project** → import repo.
3. Framework Preset: **Other** (ini situs statis, tidak ada build step). Deploy.

## Struktur

```
hp-webcam/
├── index.html   # tampilan & pilihan peran
├── style.css    # gaya
├── app.js       # logika WebRTC + QR
└── README.md
```

## Troubleshooting

- **Kamera tidak muncul / "Permission denied":** pastikan URL-nya `https://` dan kamu menekan "Izinkan" saat diminta.
- **Tidak terhubung / error "peer-unavailable":** QR mengandung kode laptop; kode baru dibuat tiap kali laptop membuka halaman. Pastikan scan QR yang sedang tampil, jangan yang lama.
- **Koneksi gagal di jaringan ketat (kampus/kantor):** WebRTC kadang butuh server TURN. Server publik PeerJS tidak menyediakan TURN; untuk kasus ini kamu perlu konfigurasi ICE/TURN sendiri.
