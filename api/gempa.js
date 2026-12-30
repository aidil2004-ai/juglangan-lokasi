// Perantara data BMKG: server Vercel yang mengambil, browser tidak diblokir
export default async function handler(req, res) {
  const dirasakan = req.query.jenis === "dirasakan";
  const sumber = dirasakan
    ? ["https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json", "https://www.bmkg.go.id/publik/gempa/dirasakan"]
    : ["https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json", "https://www.bmkg.go.id/publik/gempa"];
  const catatan = [];

  for (const url of sumber) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!r.ok) throw new Error("status " + r.status);
      const data = await r.json();
      if (!data?.Infogempa?.gempa) throw new Error("format data berbeda");
      // Disimpan 15 detik agar tidak melewati batas akses BMKG
      res.setHeader("Cache-Control", "s-maxage=15");
      return res.status(200).json(data);
    } catch (e) {
      catatan.push(url + " : " + e.message);
    }
  }
  res.setHeader("Cache-Control", "no-store");
  return res.status(502).json({ error: "BMKG tidak bisa diambil", catatan });
}
