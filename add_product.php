<?php
require_once 'includes/session.php';
require 'includes/db_connect.php';

if (!isset($_SESSION['user_id']) || !in_array($_SESSION['role'], ['company', 'user'])) {
    header("Location: login.php");
    exit;
}

$error = '';
$conditions = ['New', 'Used - Like New', 'Refurbished'];
$allowed_mimes = ['image/jpeg' => 'jpg', 'image/png' => 'png'];
$max_file_size = 5 * 1024 * 1024; // 5MB

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Validate CSRF token
    if (!csrf_valid()) {
        $error = 'Invalid request';
    } else {
        $product_name = trim($_POST['product_name'] ?? '');
        $price = filter_input(INPUT_POST, 'price', FILTER_VALIDATE_FLOAT);
        $category_id = filter_input(INPUT_POST, 'category_id', FILTER_VALIDATE_INT);
        $product_condition = in_array($_POST['product_condition'] ?? '', $conditions, true) 
            ? $_POST['product_condition'] 
            : 'New';
        $description = trim($_POST['description'] ?? '');

        // Validate inputs
        if (empty($product_name) || strlen($product_name) < 3) {
            $error = 'Product name must be at least 3 characters';
        } elseif (!$price || $price <= 0) {
            $error = 'Invalid price';
        } elseif (!$category_id || $category_id <= 0) {
            $error = 'Invalid category';
        } elseif (empty($_FILES['product_image']['tmp_name'])) {
            $error = 'Product image is required';
        } elseif ($_FILES['product_image']['size'] > $max_file_size) {
            $error = 'Image size exceeds 5MB limit';
        } else {
            // Validate image
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $mime = finfo_file($finfo, $_FILES['product_image']['tmp_name']);
            finfo_close($finfo);

            if (!array_key_exists($mime, $allowed_mimes)) {
                $error = 'Only JPG and PNG images are allowed';
            } else {
                // Generate unique filename
                $ext = $allowed_mimes[$mime];
                $filename = uniqid('product_', true) . '.' . $ext;
                $upload_path = 'uploads/product_images/' . $filename;

                // Create directory if not exists
                if (!is_dir('uploads/product_images')) {
                    mkdir('uploads/product_images', 0755, true);
                }

                if (move_uploaded_file($_FILES['product_image']['tmp_name'], $upload_path)) {
                    // Insert product
                    $stmt = $pdo->prepare("INSERT INTO products 
                        (ProductName, Price, ProductDescription, ProductCondition, CategoryID, UserID, Image) 
                        VALUES (?, ?, ?, ?, ?, ?, ?)");
                    $stmt->execute([
                        $product_name,
                        $price,
                        $description,
                        $product_condition,
                        $category_id,
                        $_SESSION['user_id'],
                        $filename
                    ]);

                    header("Location: " . ($_SESSION['role'] === 'company' ? 'company_dashboard.php' : 'user_dashboard.php'));
                    exit;
                } else {
                    $error = 'Error uploading image';
                }
            }
        }
    }
}

$categories = $pdo->query("SELECT CategoryID, CategoryName FROM categories ORDER BY CategoryName")->fetchAll();

$page_title = 'Add Product - Recyclify';
require 'includes/header.php';
?>

<link rel="stylesheet" href="css/add_product.css">

<main class="container">
    <form action="add_product.php" method="POST" enctype="multipart/form-data">
        <h1>Add a Product</h1>

        <?php if ($error): ?>
            <p class="error" role="alert"><?= htmlspecialchars($error) ?></p>
        <?php endif; ?>

        <?= csrf_field() ?>

        <label for="product_name">Product Name</label>
        <input type="text" id="product_name" name="product_name" minlength="3" maxlength="255" required
               value="<?= htmlspecialchars($_POST['product_name'] ?? '') ?>">

        <label for="price">Price ($)</label>
        <input type="number" id="price" name="price" min="0.01" step="0.01" required
               value="<?= htmlspecialchars($_POST['price'] ?? '') ?>">

        <label for="category_id">Category</label>
        <select id="category_id" name="category_id" required>
            <option value="">Select a category</option>
            <?php foreach ($categories as $category): ?>
                <option value="<?= $category['CategoryID'] ?>" <?= ($_POST['category_id'] ?? '') == $category['CategoryID'] ? 'selected' : '' ?>>
                    <?= htmlspecialchars($category['CategoryName']) ?>
                </option>
            <?php endforeach; ?>
        </select>

        <label for="product_condition">Condition</label>
        <select id="product_condition" name="product_condition" required>
            <?php foreach ($conditions as $condition): ?>
                <option <?= ($_POST['product_condition'] ?? '') === $condition ? 'selected' : '' ?>><?= $condition ?></option>
            <?php endforeach; ?>
        </select>

        <label for="description">Description</label>
        <textarea id="description" name="description" rows="4"><?= htmlspecialchars($_POST['description'] ?? '') ?></textarea>

        <label for="product_image">Photo (JPG or PNG, up to 5MB)</label>
        <input type="file" id="product_image" name="product_image" accept="image/jpeg,image/png" required>

        <button type="submit">Add Product</button>
    </form>
</main>

<?php require 'includes/footer.php'; ?>
