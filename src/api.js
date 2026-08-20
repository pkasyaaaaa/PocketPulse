// PocketPulse Hybrid API Client (Cloud / Server / Docker + PostgreSQL + LocalStorage Fallback)

const API_BASE = import.meta.env.VITE_API_URL || (typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:5000/api" : "/api");

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { method: "GET" });
    if (!res.ok) throw new Error("HTTP error " + res.status);
    const data = await res.json();
    return {
      online: true,
      postgresConnected: !!data.connected,
      database: "postgresql",
      message: data.message || "Connected to PostgreSQL Database running on Docker."
    };
  } catch (err) {
    return {
      online: false,
      postgresConnected: false,
      database: "local",
      message: "Docker / PostgreSQL not reachable. Running in private LocalStorage mode."
    };
  }
}

export async function fetchExpensesFromBackend() {
  const res = await fetch(`${API_BASE}/expenses`);
  if (!res.ok) throw new Error("Failed to fetch expenses from PostgreSQL");
  const json = await res.json();
  return json.data || [];
}

export async function saveExpenseToBackend(expense) {
  const res = await fetch(`${API_BASE}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense)
  });
  if (!res.ok) throw new Error("Failed to save expense");
  return await res.json();
}

export async function updateExpenseInBackend(id, expense) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense)
  });
  if (!res.ok) throw new Error("Failed to update expense");
  return await res.json();
}

export async function deleteExpenseFromBackend(id) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete expense");
  return await res.json();
}

export async function fetchGoalsFromBackend() {
  const res = await fetch(`${API_BASE}/goals`);
  if (!res.ok) throw new Error("Failed to fetch goals");
  const json = await res.json();
  return json.data || [];
}

export async function saveGoalToBackend(goal) {
  const res = await fetch(`${API_BASE}/goals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(goal)
  });
  if (!res.ok) throw new Error("Failed to save goal");
  return await res.json();
}

export async function goalActionInBackend(action, id, amount) {
  const res = await fetch(`${API_BASE}/goals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, id, amount })
  });
  if (!res.ok) throw new Error("Failed to update goal amount");
  return await res.json();
}

export async function deleteGoalFromBackend(id) {
  const res = await fetch(`${API_BASE}/goals/${id}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete goal");
  return await res.json();
}

export async function syncAllToPostgres(data) {
  const res = await fetch(`${API_BASE}/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to sync to PostgreSQL");
  return await res.json();
}
