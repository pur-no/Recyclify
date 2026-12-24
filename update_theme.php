<?php
require_once 'includes/session.php';

if (in_array($_GET['theme'] ?? '', ['light', 'dark'], true)) {
    $_SESSION['theme'] = $_GET['theme'];
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false]);
}