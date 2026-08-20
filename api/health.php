<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$host = '127.0.0.1';
$dbname = 'pocketpulse';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]);
    
    // Check if database exists
    $stmt = $pdo->query("SHOW DATABASES LIKE '$dbname'");
    $dbExists = $stmt->rowCount() > 0;
    
    echo json_encode([
        'status' => 'success',
        'mysql_connected' => true,
        'database_exists' => $dbExists,
        'database_name' => $dbname,
        'message' => $dbExists ? 'Connected to PocketPulse database in phpMyAdmin/MySQL!' : 'MySQL is running, but database `pocketpulse` has not been imported yet.'
    ]);
} catch (Exception $e) {
    http_response_code(200);
    echo json_encode([
        'status' => 'offline',
        'mysql_connected' => false,
        'database_exists' => false,
        'message' => 'Cannot connect to MySQL server. Ensure Apache & MySQL are started in XAMPP.',
        'error' => $e->getMessage()
    ]);
}
