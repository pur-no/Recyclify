<?php
require_once 'includes/session.php';
require 'includes/db_connect.php';

// Rate limiting - max 5 attempts per 15 minutes
$max_attempts = 5;
$lockout_time = 900; // 15 minutes in seconds

if (!csrf_valid()) {
    header("Location: login.php?error=invalid_request");
    exit;
}

$email = filter_input(INPUT_POST, 'email', FILTER_SANITIZE_EMAIL);
$password = $_POST['password'] ?? '';

// Check if IP is blocked
$ip = $_SERVER['REMOTE_ADDR'];
$stmt = $pdo->prepare("SELECT attempts, last_attempt FROM login_attempts WHERE ip = ?");
$stmt->execute([$ip]);
$attempt = $stmt->fetch();

if ($attempt && $attempt['attempts'] >= $max_attempts && 
    (time() - strtotime($attempt['last_attempt'])) < $lockout_time) {
    header("Location: login.php?error=too_many_attempts");
    exit;
}

// Validate credentials
$stmt = $pdo->prepare("SELECT * FROM users WHERE email = ? LIMIT 1");
$stmt->execute([$email]);
$user = $stmt->fetch();

if ($user && password_verify($password, $user['Password'])) {
    // Successful login - reset attempts
    $pdo->prepare("DELETE FROM login_attempts WHERE ip = ?")->execute([$ip]);
    
    session_regenerate_id(true);
    $cart = $_SESSION['cart'] ?? [];
    $_SESSION = [
        'user_id' => $user['UserID'],
        'username' => $user['Name'],
        'email' => $user['Email'],
        'role' => $user['Role'],
        'phone' => $user['phone'],
        'address' => $user['address'],
        'profile_image' => $user['profile_image'],
        'cart' => $cart,
        'last_login' => time()
    ];
    
    // Return to the page that asked for the login, or go to the dashboard for this role
    header("Location: " . (safe_redirect($_POST['redirect'] ?? null) ?? dashboard_url()));
    exit;
} else {
    // Failed login - record attempt
    if ($attempt) {
        $pdo->prepare("UPDATE login_attempts SET attempts = attempts + 1, last_attempt = NOW() WHERE ip = ?")
            ->execute([$ip]);
    } else {
        $pdo->prepare("INSERT INTO login_attempts (ip, attempts, last_attempt) VALUES (?, 1, NOW())")
            ->execute([$ip]);
    }
    
    header("Location: login.php?error=invalid_credentials");
    exit;
}