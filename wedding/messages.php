<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

$messagesFile = __DIR__ . '/messages.json';

// Initialize file if it doesn't exist or is invalid
if (!file_exists($messagesFile)) {
    file_put_contents($messagesFile, '[]');
} else {
    $content = file_get_contents($messagesFile);
    $decoded = json_decode($content, true);
    if ($decoded === null) {
        file_put_contents($messagesFile, '[]');
    }
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Return all messages
    $content = file_get_contents($messagesFile);
    $messages = json_decode($content, true);
    
    if ($messages === null) {
        $messages = [];
    }
    
    echo json_encode(['success' => true, 'messages' => $messages]);
    
} elseif ($method === 'POST') {
    // Add new message
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if (!isset($data['name']) || !isset($data['message'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Name and message required']);
        exit;
    }
    
    $name = trim($data['name']);
    $message = trim($data['message']);
    
    if (empty($name) || empty($message)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Name and message cannot be empty']);
        exit;
    }
    
    // Load existing messages
    $content = file_get_contents($messagesFile);
    $messages = json_decode($content, true);
    
    if ($messages === null) {
        $messages = [];
    }
    
    // Add new message
    $newMessage = [
        'name' => $name,
        'message' => $message,
        'timestamp' => round(microtime(true) * 1000)
    ];
    
    array_unshift($messages, $newMessage);
    
    // Keep only last 100 messages
    $messages = array_slice($messages, 0, 100);
    
    // Save messages
    if (file_put_contents($messagesFile, json_encode($messages, JSON_PRETTY_PRINT))) {
        echo json_encode(['success' => true, 'message' => $newMessage]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to save message']);
    }
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
}
?>
