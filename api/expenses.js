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
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const db = getPool();

  try {
    if (req.method === "GET") {
      const { rows } = await db.query("SELECT * FROM expenses ORDER BY date DESC, id DESC");
      return res.status(200).json({ status: "success", count: rows.length, data: rows });
    }

    if (req.method === "POST") {
      const { amount, category, note, mood, date, time } = req.body;
      const { rows } = await db.query(
        "INSERT INTO expenses (amount, category, note, mood, date, time) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        [amount, category, note, mood, date, time || ""]
      );
      return res.status(201).json({ status: "success", data: rows[0] });
    }

    if (req.method === "PUT") {
      const id = req.query.id || req.body.id;
      const { amount, category, note, mood, date } = req.body;
      const { rows } = await db.query(
        "UPDATE expenses SET amount = $1, category = $2, note = $3, mood = $4, date = $5 WHERE id = $6 RETURNING *",
        [amount, category, note, mood, date, id]
      );
      return res.status(200).json({ status: "success", data: rows[0] });
    }

    if (req.method === "DELETE") {
      const id = req.query.id || req.body.id;
      await db.query("DELETE FROM expenses WHERE id = $1", [id]);
      return res.status(200).json({ status: "success", message: "Deleted" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
}
