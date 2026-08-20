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
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const db = getPool();

  try {
    if (req.method === "GET") {
      const { rows } = await db.query("SELECT * FROM goals ORDER BY id DESC");
      return res.status(200).json({ status: "success", count: rows.length, data: rows });
    }

    if (req.method === "POST") {
      const { action, id, amount, title, target_amount, current_amount, deadline, color, category } = req.body;

      if (action === "deposit") {
        const { rows } = await db.query(
          "UPDATE goals SET current_amount = current_amount + $1 WHERE id = $2 RETURNING *",
          [amount, id]
        );
        return res.status(200).json({ status: "success", data: rows[0] });
      }

      if (action === "withdraw") {
        const { rows } = await db.query(
          "UPDATE goals SET current_amount = GREATEST(0, current_amount - $1) WHERE id = $2 RETURNING *",
          [amount, id]
        );
        return res.status(200).json({ status: "success", data: rows[0] });
      }

      const { rows } = await db.query(
        "INSERT INTO goals (title, target_amount, current_amount, deadline, color, category) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        [title, target_amount, current_amount || 0, deadline || "", color || "#2563eb", category || "Target"]
      );
      return res.status(201).json({ status: "success", data: rows[0] });
    }

    if (req.method === "DELETE") {
      const id = req.query.id || req.body.id;
      await db.query("DELETE FROM goals WHERE id = $1", [id]);
      return res.status(200).json({ status: "success", message: "Deleted" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
}
