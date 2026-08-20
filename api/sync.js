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
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const db = getPool();
  const { expenses = [], goals = [], settings = {} } = req.body || {};

  try {
    for (const exp of expenses) {
      await db.query(
        `INSERT INTO expenses (amount, category, note, mood, date, time)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [exp.amount, exp.category, exp.note, exp.mood, exp.date, exp.time || ""]
      );
    }

    for (const g of goals) {
      await db.query(
        `INSERT INTO goals (title, target_amount, current_amount, deadline, color, category)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [g.title, g.target_amount, g.current_amount || 0, g.deadline || "", g.color || "#2563eb", g.category || "Target"]
      );
    }

    if (settings.daily_budget) {
      await db.query("INSERT INTO settings (key, value) VALUES ('daily_budget', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [String(settings.daily_budget)]);
    }
    if (settings.user_name) {
      await db.query("INSERT INTO settings (key, value) VALUES ('user_name', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [String(settings.user_name)]);
    }
    if (settings.currency) {
      await db.query("INSERT INTO settings (key, value) VALUES ('currency', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [String(settings.currency)]);
    }

    return res.status(200).json({ status: "success", message: "Synced successfully with Supabase PostgreSQL!" });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
}
