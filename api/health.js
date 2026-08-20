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
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const db = getPool();
    const result = await db.query("SELECT NOW()");
    return res.status(200).json({
      online: true,
      connected: true,
      database: "postgresql",
      time: result.rows[0].now,
      message: "Connected to Supabase PostgreSQL Database."
    });
  } catch (err) {
    return res.status(200).json({
      online: true,
      connected: false,
      database: "local",
      message: "PostgreSQL not reachable: " + err.message
    });
  }
}
