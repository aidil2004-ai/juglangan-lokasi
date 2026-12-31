// Dipanggil tiap 1 menit oleh cron-job.org: kalau ada gempa baru, kirim notifikasi
import webpush from "web-push";
import { redis, kunciPush } from "./_redis.js";
import ambilGempa from "./gempa.js";

async function gempaTerbaru() {
  let kode, data;
  await ambilGempa({ query: {} }, {
    setHeader() {},
    status(c) { kode = c; return this; },
    json(d) { data = d; },
  });
  if (kode !== 200) throw new Error("BMKG tidak bisa diambil");
  return data.Infogempa.gempa;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.CEK_KUNCI || req.query.kunci !== process.env.CEK_KUNCI) {
    return res.status(401).json({ error: "Kunci salah" });
  }
  try {
    const g = await gempaTerbaru();
    const tes = req.query.tes === "1";
    if (!tes) {
      const waktu = Date.parse(g.DateTime);
      const lama = Number(await redis("GET", "gempa_terakhir"));
      if (lama && waktu <= lama) return res.status(200).json({ baru: false });
      await redis("SET", "gempa_terakhir", waktu);
      if (!lama) return res.status(200).json({ baru: false, catatan: "Pemantauan dimulai" });
    }

    const kunci = await kunciPush(webpush);
    webpush.setVapidDetails("https://" + req.headers.host, kunci.publicKey, kunci.privateKey);
    const pesan = JSON.stringify({
      judul: (tes ? "TES - " : "") + `Gempa M ${g.Magnitude}`,
      isi: `${g.Wilayah} (${g.Tanggal} ${g.Jam})`,
    });

    const daftar = (await redis("HVALS", "pelanggan")) || [];
    let terkirim = 0;
    await Promise.all(daftar.map(async (teks) => {
      const sub = JSON.parse(teks);
      try {
        await webpush.sendNotification(sub, pesan, { TTL: 3600, urgency: "high", timeout: 5000 });
        terkirim++;
      } catch (e) {
        // HP yang sudah mencabut izin dihapus dari daftar
        if (e.statusCode === 404 || e.statusCode === 410) await redis("HDEL", "pelanggan", sub.endpoint);
      }
    }));
    return res.status(200).json({ baru: !tes, terdaftar: daftar.length, terkirim });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
