// Penghubung ke database Upstash Redis (file berawalan _ tidak jadi alamat publik)
const URL_DB = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export async function redis(...perintah) {
  if (!URL_DB || !TOKEN) throw new Error("Database belum disambungkan di Vercel");
  const r = await fetch(URL_DB, {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN },
    body: JSON.stringify(perintah),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

// Kunci notifikasi dibuat otomatis sekali, lalu disimpan di database
export async function kunciPush(webpush) {
  let simpan = await redis("GET", "vapid");
  if (!simpan) {
    await redis("SET", "vapid", JSON.stringify(webpush.generateVAPIDKeys()), "NX");
    simpan = await redis("GET", "vapid");
  }
  return JSON.parse(simpan);
}
