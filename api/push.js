// Mendaftarkan HP yang mau menerima notifikasi
import webpush from "web-push";
import { redis, kunciPush } from "./_redis.js";

// Hanya terima alamat layanan notifikasi resmi browser
const RESMI = /(^|\.)(googleapis\.com|mozilla\.com|push\.apple\.com|windows\.com)$/;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") {
      return res.status(200).json({ publicKey: (await kunciPush(webpush)).publicKey });
    }
    const sub = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const url = new URL(sub.endpoint);
    if (url.protocol !== "https:" || !RESMI.test(url.hostname) || !sub.keys) {
      return res.status(400).json({ error: "Data langganan tidak valid" });
    }
    await redis("HSET", "pelanggan", sub.endpoint, JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys }));
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

