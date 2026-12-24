<?php
require_once 'includes/session.php';
require 'includes/db_connect.php';

// Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php?redirect=" . urlencode($_SERVER['REQUEST_URI']));
    exit();
}

// Validate cart
if (empty($_SESSION['cart']) || !is_array($_SESSION['cart'])) {
    header("Location: cart.php");
    exit();
}

// Fetch products in cart
$product_ids = array_keys($_SESSION['cart']);
$placeholders = implode(',', array_fill(0, count($product_ids), '?'));
$stmt = $pdo->prepare("SELECT ProductID, ProductName, Price, Image FROM products WHERE status = 'available' AND ProductID IN ($placeholders)");
$stmt->execute($product_ids);
$products = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Drop items that were sold or removed since they were added to the cart
$_SESSION['cart'] = array_intersect_key($_SESSION['cart'], array_column($products, null, 'ProductID'));
if (!$products) {
    header("Location: cart.php");
    exit();
}

// Calculate total
$total_price = 0;
$cart_items = [];
foreach ($products as $product) {
    $quantity = $_SESSION['cart'][$product['ProductID']];
    $subtotal = $product['Price'] * $quantity;
    $total_price += $subtotal;
    $cart_items[] = [
        'product' => $product,
        'quantity' => $quantity,
        'subtotal' => $subtotal
    ];
}

$error_message = '';
$payment_methods = ['Cash on Delivery', 'Credit Card', 'Debit Card', 'PayPal', 'Bank Transfer'];

// Handle checkout
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Validate CSRF token
    if (!csrf_valid()) {
        $error_message = "Invalid request";
    } else {
        // Validate inputs
        $name = trim($_POST['name'] ?? '');
        $phone = trim($_POST['phone'] ?? '');
        $email = filter_input(INPUT_POST, 'email', FILTER_VALIDATE_EMAIL);
        $delivery_address = trim($_POST['delivery_address'] ?? '');
        $payment_method = in_array($_POST['payment_method'] ?? '', $payment_methods, true)
            ? $_POST['payment_method']
            : 'Cash on Delivery';

        if (empty($name) || empty($phone) || !$email || empty($delivery_address)) {
            $error_message = "Please fill all required fields";
        } else {
            try {
                $pdo->beginTransaction();

                // Create payment record
                $stmt = $pdo->prepare("INSERT INTO payments 
                    (PaymentMethod, PaymentStatus, PaymentDate) 
                    VALUES (?, 'Pending', NOW())");
                $stmt->execute([$payment_method]);
                $payment_id = $pdo->lastInsertId();

                // Create order
                $stmt = $pdo->prepare("INSERT INTO orders 
                    (UserID, Name, Phone, Email, TotalAmount, DeliveryAddress, Status, OrderDate, PaymentID) 
                    VALUES (?, ?, ?, ?, ?, ?, 'Pending', NOW(), ?)");
                $stmt->execute([
                    $_SESSION['user_id'],
                    $name,
                    $phone,
                    $email,
                    $total_price,
                    $delivery_address,
                    $payment_id
                ]);
                $order_id = $pdo->lastInsertId();

                // Add order items
                foreach ($cart_items as $item) {
                    $stmt = $pdo->prepare("INSERT INTO order_details 
                        (OrderID, ProductID, Quantity, Price) 
                        VALUES (?, ?, ?, ?)");
                    $stmt->execute([
                        $order_id,
                        $item['product']['ProductID'],
                        $item['quantity'],
                        $item['product']['Price']
                    ]);

                    // Update product status to sold
                    $stmt = $pdo->prepare("UPDATE products SET status = 'sold' WHERE ProductID = ? AND status = 'available'");
                    $stmt->execute([$item['product']['ProductID']]);
                    if ($stmt->rowCount() === 0) {
                        throw new RuntimeException('Product ' . $item['product']['ProductID'] . ' was sold to someone else');
                    }
                }

                $pdo->commit();
                
                // Clear cart and redirect
                unset($_SESSION['cart']);
                header("Location: order_success.php?order_id=" . $order_id);
                exit();
            } catch (Exception $e) {
                $pdo->rollBack();
                error_log("Checkout error: " . $e->getMessage());
                $error_message = "An error occurred during checkout. Please try again.";
            }
        }
    }
}

$page_title = 'Checkout - Recyclify';
require 'includes/header.php';
?>

<link rel="stylesheet" href="css/checkout.css">

<main class="container">
    <h1>Checkout</h1>

    <?php if ($error_message): ?>
        <p class="error-message" role="alert"><?= htmlspecialchars($error_message) ?></p>
    <?php endif; ?>

    <section class="order-summary">
        <h2>Order Summary</h2>
        <ul>
            <?php foreach ($cart_items as $item): ?>
                <li>
                    <img src="uploads/product_images/<?= htmlspecialchars($item['product']['Image'] ?? '') ?>" alt="">
                    <div>
                        <p class="product-name"><?= htmlspecialchars($item['product']['ProductName']) ?></p>
                        <p class="product-details">
                            <?= $item['quantity'] ?> × $<?= number_format($item['product']['Price'], 2) ?>
                            = $<?= number_format($item['subtotal'], 2) ?>
                        </p>
                    </div>
                </li>
            <?php endforeach; ?>
        </ul>
        <div class="cart-total"><p>Total: $<?= number_format($total_price, 2) ?></p></div>
    </section>

    <section class="billing-info">
        <h2>Delivery Details</h2>
        <form action="checkout.php" method="POST">
            <?= csrf_field() ?>

            <label for="name">Full Name</label>
            <input type="text" id="name" name="name" autocomplete="name" required
                   value="<?= htmlspecialchars($_POST['name'] ?? $_SESSION['username'] ?? '') ?>">

            <label for="phone">Phone</label>
            <input type="tel" id="phone" name="phone" autocomplete="tel" required
                   value="<?= htmlspecialchars($_POST['phone'] ?? $_SESSION['phone'] ?? '') ?>">

            <label for="email">Email</label>
            <input type="email" id="email" name="email" autocomplete="email" required
                   value="<?= htmlspecialchars($_POST['email'] ?? $_SESSION['email'] ?? '') ?>">

            <label for="delivery_address">Delivery Address</label>
            <textarea id="delivery_address" name="delivery_address" autocomplete="street-address" required><?= htmlspecialchars($_POST['delivery_address'] ?? $_SESSION['address'] ?? '') ?></textarea>

            <label for="payment_method">Payment Method</label>
            <select id="payment_method" name="payment_method" required>
                <?php foreach ($payment_methods as $method): ?>
                    <option <?= ($_POST['payment_method'] ?? '') === $method ? 'selected' : '' ?>><?= $method ?></option>
                <?php endforeach; ?>
            </select>

            <button type="submit">Place Order</button>
        </form>
    </section>
</main>

<?php require 'includes/footer.php'; ?>
