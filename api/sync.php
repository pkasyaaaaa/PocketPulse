<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    exit();
}

$data = getJsonInput();
$expenses = $data['expenses'] ?? [];
$goals = $data['goals'] ?? [];
$settings = $data['settings'] ?? [];

$pdo->beginTransaction();

try {
    // Clear and re-populate or upsert
    if (!empty($expenses)) {
        $pdo->exec("TRUNCATE TABLE expenses");
        $stmt = $pdo->prepare("INSERT INTO expenses (id, amount, category, note, mood, date, time) VALUES (?, ?, ?, ?, ?, ?, ?)");
        foreach ($expenses as $e) {
            $stmt->execute([
                $e['id'] ?? null,
                $e['amount'],
                $e['category'] ?? 'other',
                $e['note'] ?? '',
                $e['mood'] ?? 'worth',
                $e['date'] ?? date('Y-m-d'),
                $e['time'] ?? date('h:i A')
            ]);
        }
    }

    if (!empty($goals)) {
        $pdo->exec("TRUNCATE TABLE goals");
        $stmt = $pdo->prepare("INSERT INTO goals (id, title, target_amount, current_amount, category, deadline, color) VALUES (?, ?, ?, ?, ?, ?, ?)");
        foreach ($goals as $g) {
            $stmt->execute([
                $g['id'] ?? null,
                $g['title'],
                $g['target_amount'],
                $g['current_amount'] ?? 0,
                $g['category'] ?? 'general',
                $g['deadline'] ?? null,
                $g['color'] ?? '#2563eb'
            ]);
        }
    }

    if (!empty($settings)) {
        $stmt = $pdo->prepare("INSERT INTO settings (setting_key, setting_value) VALUES (:key, :val) ON DUPLICATE KEY UPDATE setting_value = :val");
        foreach ($settings as $k => $v) {
            $stmt->execute([':key' => $k, ':val' => (string)$v]);
        }
    }

    $pdo->commit();
    echo json_encode(['status' => 'success', 'message' => 'All data synced successfully to phpMyAdmin/MySQL!']);
} catch (Exception $e) {
    $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Sync failed: ' . $e->getMessage()]);
}
