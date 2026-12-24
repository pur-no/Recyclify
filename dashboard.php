<?php
require_once 'includes/session.php';

// Send each role to its own dashboard
header('Location: ' . dashboard_url());
exit;
