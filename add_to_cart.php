<?php
require_once 'includes/session.php';

// Check if product ID is provided
if (!isset($_GET['id'])) {
    header("Location: products.php");
    exit;
}

$product_id = (int)$_GET['id'];

// Initialize cart if not already set
if (!isset($_SESSION['cart'])) {
    $_SESSION['cart'] = [];
}

// Every listing is a single item, so adding it again must not raise the quantity
$_SESSION['cart'][$product_id] = 1;

// Redirect to cart page after adding to the cart
header("Location: cart.php");
exit;
?>
