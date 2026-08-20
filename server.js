import express from "express";
import cors from "cors";
import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pkg;
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// PostgreSQL Pool Connection Configuration
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432", 10),
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "pocketpulse",
  connectionTimeoutMillis: 3000,
});

// Auto-initialize tables if not created
async function initDb() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        amount NUMERIC(10, 2) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'other',
        note VARCHAR(255) NOT NULL DEFAULT '',
        mood VARCHAR(20) NOT NULL DEFAULT 'worth',
        date VARCHAR(20) NOT NULL,
        time VARCHAR(20) NOT NULL DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS goals (
        id SERIAL PRIMARY KEY,
        title VARCHAR(100) NOT NULL,
        target_amount NUMERIC(10, 2) NOT NULL,
        current_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
        category VARCHAR(50) NOT NULL DEFAULT 'general',
        deadline VARCHAR(20),
        color VARCHAR(20) NOT NULL DEFAULT '#2563eb',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS settings (
        setting_key VARCHAR(50) PRIMARY KEY,
        setting_value TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("✅ PostgreSQL schema verified successfully.");
  } catch (err) {
    console.warn("⚠️ Database init check failed:", err.message);
  }
}

// ---------------- API ENDPOINTS ----------------

// 1. Health Check
app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      status: "success",
      database: "postgresql",
      docker_active: true,
      connected: true,
      timestamp: result.rows[0].now,
      message: "Connected to PostgreSQL Database running on Docker."
    });
  } catch (err) {
    res.json({
      status: "offline",
      database: "postgresql",
      connected: false,
      message: "Cannot connect to PostgreSQL container. Run 'docker compose up -d' to start.",
      error: err.message
    });
  }
});

// 2. Expenses CRUD
app.get("/api/expenses", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, amount::float, category, note, mood, date, time FROM expenses ORDER BY date DESC, id DESC");
    res.json({ status: "success", data: rows });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.post("/api/expenses", async (req, res) => {
  try {
    const { amount, category, note, mood, date, time } = req.body;
    const now = new Date();
    const formattedDate = date || now.toISOString().split("T")[0];
    const formattedTime = time || now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    const { rows } = await pool.query(
      "INSERT INTO expenses (amount, category, note, mood, date, time) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, amount::float, category, note, mood, date, time",
      [Number(amount), category || "other", note || "Expense", mood || "worth", formattedDate, formattedTime]
    );

    res.json({ status: "success", message: "Expense added", data: rows[0] });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.put("/api/expenses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { amount, category, note, mood, date } = req.body;

    await pool.query(
      "UPDATE expenses SET amount = $1, category = $2, note = $3, mood = $4, date = $5 WHERE id = $6",
      [Number(amount), category, note, mood, date, id]
    );

    res.json({ status: "success", message: "Expense updated" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.delete("/api/expenses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query("DELETE FROM expenses WHERE id = $1", [id]);
    res.json({ status: "success", message: "Expense deleted" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// 3. Goals CRUD
app.get("/api/goals", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, title, target_amount::float, current_amount::float, category, deadline, color FROM goals ORDER BY id DESC");
    res.json({ status: "success", data: rows });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.post("/api/goals", async (req, res) => {
  try {
    const { action, id, amount, title, target_amount, current_amount, category, deadline, color } = req.body;

    if (action === "contribute") {
      const { rows } = await pool.query(
        "UPDATE goals SET current_amount = current_amount + $1 WHERE id = $2 RETURNING *",
        [Number(amount), parseInt(id, 10)]
      );
      return res.json({ status: "success", message: "Deposit added", data: rows[0] });
    }

    if (action === "withdraw") {
      const { rows } = await pool.query(
        "UPDATE goals SET current_amount = GREATEST(0, current_amount - $1) WHERE id = $2 RETURNING *",
        [Number(amount), parseInt(id, 10)]
      );
      return res.json({ status: "success", message: "Withdrawal completed", data: rows[0] });
    }

    const { rows } = await pool.query(
      "INSERT INTO goals (title, target_amount, current_amount, category, deadline, color) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, title, target_amount::float, current_amount::float, category, deadline, color",
      [title, Number(target_amount), Number(current_amount || 0), category || "general", deadline || null, color || "#2563eb"]
    );

    res.json({ status: "success", message: "Goal created", data: rows[0] });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.delete("/api/goals/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query("DELETE FROM goals WHERE id = $1", [id]);
    res.json({ status: "success", message: "Goal deleted" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// 4. Settings
app.get("/api/settings", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT setting_key, setting_value FROM settings");
    const settings = {};
    rows.forEach(r => settings[r.setting_key] = r.setting_value);
    res.json({ status: "success", data: settings });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.post("/api/settings", async (req, res) => {
  try {
    const settings = req.body;
    for (const [key, value] of Object.entries(settings)) {
      await pool.query(
        "INSERT INTO settings (setting_key, setting_value) VALUES ($1, $2) ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP",
        [key, String(value)]
      );
    }
    res.json({ status: "success", message: "Settings saved" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// 5. Bulk Sync
app.post("/api/sync", async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { expenses = [], goals = [], settings = {} } = req.body;

    if (expenses.length > 0) {
      await client.query("TRUNCATE TABLE expenses RESTART IDENTITY");
      for (const e of expenses) {
        await client.query(
          "INSERT INTO expenses (amount, category, note, mood, date, time) VALUES ($1, $2, $3, $4, $5, $6)",
          [Number(e.amount), e.category || "other", e.note || "", e.mood || "worth", e.date || "", e.time || ""]
        );
      }
    }

    if (goals.length > 0) {
      await client.query("TRUNCATE TABLE goals RESTART IDENTITY");
      for (const g of goals) {
        await client.query(
          "INSERT INTO goals (title, target_amount, current_amount, category, deadline, color) VALUES ($1, $2, $3, $4, $5, $6)",
          [g.title, Number(g.target_amount), Number(g.current_amount || 0), g.category || "general", g.deadline || null, g.color || "#2563eb"]
        );
      }
    }

    for (const [key, value] of Object.entries(settings)) {
      await client.query(
        "INSERT INTO settings (setting_key, setting_value) VALUES ($1, $2) ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value",
        [key, String(value)]
      );
    }

    await client.query("COMMIT");
    res.json({ status: "success", message: "All data synced to PostgreSQL container successfully!" });
  } catch (err) {
    await client.query("ROLLBACK");
    res.status(500).json({ status: "error", message: err.message });
  } finally {
    client.release();
  }
});

app.listen(PORT, async () => {
  console.log(`🚀 PocketPulse PostgreSQL REST API running on http://localhost:${PORT}`);
  await initDb();
});
