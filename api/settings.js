import pg from "pg";
const { Pool } = pg;

let pool;
function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    pool = new Pool({
      connectionString,
      ssl: connectionString ? { rejectUnauthorized: false } : false
    });
  }
  return pool;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const db = getPool();

  try {
    if (req.method === "GET") {
      const { rows } = await db.query("SELECT * FROM settings");
      const settingsMap = {};
      rows.forEach(r => { settingsMap[r.key] = r.value; });
      return res.status(200).json({ status: "success", data: settingsMap });
    }

    if (req.method === "POST") {
      const { key, value } = req.body;
      await db.query(
        "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2",
        [key, value]
      );
      return res.status(200).json({ status: "success", message: "Saved" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
}
