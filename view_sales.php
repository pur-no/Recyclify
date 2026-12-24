<?php
require_once 'includes/session.php';
include 'includes/header.php';
include 'includes/db_connect.php';

// Ensure user is logged in and has the role of 'company'
if (!isset($_SESSION['user_id']) || $_SESSION['role'] != 'company') {
    header("Location: login.php");
    exit;
}
?>

<link rel="stylesheet" href="CSS/style.css">

<main class="sales-history-container">
    <h1>Sales History</h1>

    <table>
        <thead>
            <tr>
                <th>Order ID</th>
                <th>Customer Name</th>
                <th>Total Amount</th>
                <th>Order Date</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            <?php
            // Orders containing this company's products; the amount covers only those products
            $stmt = $pdo->prepare("
                SELECT o.OrderID, o.Name, SUM(od.Price * od.Quantity) AS TotalAmount, o.OrderDate, o.Status
                FROM orders o
                JOIN order_details od ON o.OrderID = od.OrderID
                JOIN products p ON od.ProductID = p.ProductID
                WHERE p.UserID = ?
                GROUP BY o.OrderID, o.Name, o.OrderDate, o.Status
                ORDER BY o.OrderDate DESC
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

            if ($orders) {
                foreach ($orders as $order) {
                    echo "<tr>
                            <td>" . htmlspecialchars($order['OrderID']) . "</td>
                            <td>" . htmlspecialchars($order['Name'] ?? '') . "</td>
                            <td>$" . number_format($order['TotalAmount'], 2) . "</td>
                            <td>" . htmlspecialchars($order['OrderDate']) . "</td>
                            <td>" . htmlspecialchars($order['Status']) . "</td>
                          </tr>";
                }
            } else {
                echo "<tr><td colspan='5'>No sales records found.</td></tr>";
            }
            ?>
        </tbody>
    </table>
</main>

<?php include 'includes/footer.php'; ?>
