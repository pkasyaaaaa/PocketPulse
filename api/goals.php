<?php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("SELECT id, title, target_amount, current_amount, category, deadline, color, created_at FROM goals ORDER BY id DESC");
        $goals = $stmt->fetchAll();

        foreach ($goals as &$g) {
            $g['id'] = (int)$g['id'];
            $g['target_amount'] = (float)$g['target_amount'];
            $g['current_amount'] = (float)$g['current_amount'];
        }

        echo json_encode(['status' => 'success', 'data' => $goals]);
        break;

    case 'POST':
        $data = getJsonInput();
        $action = $data['action'] ?? 'create';

        if ($action === 'contribute') {
            $id = (int)($data['id'] ?? 0);
            $amount = (float)($data['amount'] ?? 0);
            if (!$id || $amount <= 0) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Valid goal ID and amount required']);
                exit();
            }

            $stmt = $pdo->prepare("UPDATE goals SET current_amount = current_amount + ? WHERE id = ?");
            $stmt->execute([$amount, $id]);

            echo json_encode(['status' => 'success', 'message' => "Successfully added deposit!"]);
            exit();
        }

        if ($action === 'withdraw') {
            $id = (int)($data['id'] ?? 0);
            $amount = (float)($data['amount'] ?? 0);
            if (!$id || $amount <= 0) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'message' => 'Valid goal ID and amount required']);
                exit();
            }

            $stmt = $pdo->prepare("UPDATE goals SET current_amount = GREATEST(0, current_amount - ?) WHERE id = ?");
            $stmt->execute([$amount, $id]);

            echo json_encode(['status' => 'success', 'message' => "Successfully withdrawn from goal!"]);
            exit();
        }

        // Create new Goal
        $title = trim($data['title'] ?? '');
        $target = (float)($data['target_amount'] ?? 0);
        $current = (float)($data['current_amount'] ?? 0);
        $category = $data['category'] ?? 'general';
        $deadline = !empty($data['deadline']) ? $data['deadline'] : null;
        $color = $data['color'] ?? '#2563eb';

        if (empty($title) || $target <= 0) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Title and positive target amount are required']);
            exit();
        }

        $stmt = $pdo->prepare("INSERT INTO goals (title, target_amount, current_amount, category, deadline, color) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$title, $target, $current, $category, $deadline, $color]);
        $newId = (int)$pdo->lastInsertId();

        echo json_encode([
            'status' => 'success',
            'message' => 'Goal created successfully',
            'data' => [
                'id' => $newId,
                'title' => $title,
                'target_amount' => $target,
                'current_amount' => $current,
                'category' => $category,
                'deadline' => $deadline,
                'color' => $color
            ]
        ]);
        break;

    case 'DELETE':
        $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if (!$id) {
            $data = getJsonInput();
            $id = (int)($data['id'] ?? 0);
        }

        if (!$id) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Goal ID is required']);
            exit();
        }

        $stmt = $pdo->prepare("DELETE FROM goals WHERE id = ?");
        $stmt->execute([$id]);

        echo json_encode(['status' => 'success', 'message' => 'Goal removed']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
        break;
}
