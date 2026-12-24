<?php
// Many pages redirect after including the header, which fails unless output is held back.
// XAMPP buffers output by default, but other PHP setups may not.
ob_start();

// Starts the session and provides the CSRF token shared by every form.
if (session_status() === PHP_SESSION_NONE) {
    session_start([
        'cookie_httponly' => true,
        'cookie_samesite' => 'Lax',
        // Browsers drop "secure" cookies on plain http, which would break local development
        'cookie_secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'use_strict_mode' => true,
    ]);
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars($_SESSION['csrf_token']) . '">';
}

function csrf_valid(): bool
{
    return is_string($_POST['csrf_token'] ?? null)
        && hash_equals($_SESSION['csrf_token'], $_POST['csrf_token']);
}

// An order may be opened by the customer who placed it, or by an admin
function can_access_order(array $order): bool
{
    return isset($_SESSION['user_id'])
        && ((int)$order['UserID'] === (int)$_SESSION['user_id'] || ($_SESSION['role'] ?? '') === 'admin');
}

// Only allow redirects to pages of this site
function safe_redirect(?string $target): ?string
{
    return $target !== null && preg_match('~^/?\w[\w/.-]*\.php(\?[^\s\\\\]*)?$~D', $target) ? $target : null;
}

function dashboard_url(): string
{
    return match ($_SESSION['role'] ?? '') {
        'admin'   => 'admin_dashboard.php',
        'company' => 'company_dashboard.php',
        'user'    => 'user_dashboard.php',
        default   => 'login.php',
    };
}
