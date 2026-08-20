<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Optional search or date filters
        $search = isset($_GET['search']) ? '%' . trim($_GET['search']) . '%' : null;
        $category = isset($_GET['category']) && $_GET['category'] !== 'all' ? $_GET['category'] : null;
        $mood = isset($_GET['mood']) && $_GET['mood'] !== 'all' ? $_GET['mood'] : null;

        $sql = "SELECT id, amount, category, note, mood, date, time, created_at FROM expenses WHERE 1=1";
        $params = [];

        if ($search) {
            $sql .= " AND (note LIKE :search OR category LIKE :search)";
            $params[':search'] = $search;
        }
        if ($category) {
            $sql .= " AND category = :category";
            $params[':category'] = $category;
        }
        if ($mood) {
            $sql .= " AND mood = :mood";
            $params[':mood'] = $mood;
        }

        $sql .= " ORDER BY date DESC, id DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $expenses = $stmt->fetchAll();

        // Convert amounts to float
        foreach ($expenses as &$exp) {
            $exp['id'] = (int)$exp['id'];
            $exp['amount'] = (float)$exp['amount'];
        }

        echo json_encode(['status' => 'success', 'data' => $expenses]);
        break;

    case 'POST':
        $data = getJsonInput();
        if (!isset($data['amount']) || floatval($data['amount']) <= 0) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Valid amount is required']);
            exit();
        }

        $amount = (float)$data['amount'];
        $category = $data['category'] ?? 'other';
        $note = trim($data['note'] ?? 'Expense');
        $mood = in_array($data['mood'] ?? '', ['worth', 'neutral', 'regret']) ? $data['mood'] : 'worth';
        $date = !empty($data['date']) ? $data['date'] : date('Y-m-d');
        $time = !empty($data['time']) ? $data['time'] : date('h:i A');

        $stmt = $pdo->prepare("INSERT INTO expenses (amount, category, note, mood, date, time) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$amount, $category, $note, $mood, $date, $time]);
        $newId = (int)$pdo->lastInsertId();

        echo json_encode([
            'status' => 'success',
            'message' => 'Expense added successfully',
            'data' => [
                'id' => $newId,
                'amount' => $amount,
                'category' => $category,
                'note' => $note,
                'mood' => $mood,
                'date' => $date,
                'time' => $time
            ]
        ]);
        break;

    case 'PUT':
        $data = getJsonInput();
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if (!$id) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Expense ID is required']);
            exit();
        }

        $amount = (float)($data['amount'] ?? 0);
        $category = $data['category'] ?? 'other';
        $note = trim($data['note'] ?? '');
        $mood = in_array($data['mood'] ?? '', ['worth', 'neutral', 'regret']) ? $data['mood'] : 'worth';
        $date = $data['date'] ?? date('Y-m-d');

        $stmt = $pdo->prepare("UPDATE expenses SET amount = ?, category = ?, note = ?, mood = ?, date = ? WHERE id = ?");
        $stmt->execute([$amount, $category, $note, $mood, $date, $id]);

        echo json_encode(['status' => 'success', 'message' => 'Expense updated successfully']);
        break;

    case 'DELETE':
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if (!$id) {
            $data = getJsonInput();
            $id = (int)($data['id'] ?? 0);
        }

        if (!$id) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Expense ID is required']);
            exit();
        }

        $stmt = $pdo->prepare("DELETE FROM expenses WHERE id = ?");
        $stmt->execute([$id]);

        echo json_encode(['status' => 'success', 'message' => 'Expense deleted']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
        break;
}
