<?php
require_once 'includes/session.php';
include 'includes/db_connect.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_valid()) {
        header("Location: user_dashboard.php?error=invalid_request");
        exit();
    }

    $order_id = $_POST['order_id'] ?? null;
    $payment_method = $_POST['payment_method'] ?? '';

    // Validate inputs
    if (!$order_id || !is_numeric($order_id) || empty($payment_method)) {
        header("Location: order_history.php");
        exit();
    }

    try {
        // Fetch PaymentID from orders table
        $stmt = $pdo->prepare("SELECT UserID, PaymentID FROM orders WHERE OrderID = ?");
        $stmt->execute([$order_id]);
        $order = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$order || !can_access_order($order)) {
            header("Location: order_history.php");
            exit();
        }

        $payment_id = $order['PaymentID'];

        // Check if a payment record exists
        $stmt = $pdo->prepare("SELECT * FROM payments WHERE PaymentID = ?");
        $stmt->execute([$payment_id]);
        $payment = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($payment) {
            // Update existing payment record
            $update_stmt = $pdo->prepare("
                UPDATE payments 
                SET PaymentMethod = ?, PaymentStatus = ?, PaymentDate = CURDATE() 
                WHERE PaymentID = ?
            ");
            $update_stmt->execute([$payment_method, 'Paid', $payment_id]);
        } else {
            // Insert new payment record (shouldn't happen if checkout created one)
            $insert_stmt = $pdo->prepare("
                INSERT INTO payments (PaymentMethod, PaymentStatus, PaymentDate) 
                VALUES (?, ?, CURDATE())
            ");
            $insert_stmt->execute([$payment_method, 'Paid']);
            $new_payment_id = $pdo->lastInsertId();

            // Update orders with new PaymentID (optional, only if needed)
            $update_order_payment = $pdo->prepare("UPDATE orders SET PaymentID = ? WHERE OrderID = ?");
            $update_order_payment->execute([$new_payment_id, $order_id]);
        }

        // Update order status
        $update_order_stmt = $pdo->prepare("UPDATE orders SET Status = ? WHERE OrderID = ?");
        $update_order_stmt->execute(['Completed', $order_id]);

        // Redirect to success page
        header("Location: payment_success.php");
        exit();
    } catch (Exception $e) {
        error_log("Payment processing error: " . $e->getMessage());
        header("Location: payment.php?order_id=$order_id&error=processing_error");
        exit();
    }
}
?>