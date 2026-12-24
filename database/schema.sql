-- Recyclify database structure, reconstructed from the queries in the PHP code.
-- Import:  mysql -u root -p < database/schema.sql   (or use phpMyAdmin's Import tab)
CREATE DATABASE IF NOT EXISTS recyclify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE recyclify;

CREATE TABLE IF NOT EXISTS users (
    UserID        INT AUTO_INCREMENT PRIMARY KEY,
    Name          VARCHAR(255) NOT NULL,
    Email         VARCHAR(255) NOT NULL UNIQUE,
    Password      VARCHAR(255) NOT NULL,
    Role          ENUM('user', 'company', 'admin') NOT NULL DEFAULT 'user',
    phone         VARCHAR(50),
    address       TEXT,
    profile_image VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS login_attempts (
    ip           VARCHAR(45) PRIMARY KEY,
    attempts     INT NOT NULL DEFAULT 0,
    last_attempt DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    CategoryID   INT AUTO_INCREMENT PRIMARY KEY,
    CategoryName VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
    ProductID          INT AUTO_INCREMENT PRIMARY KEY,
    ProductName        VARCHAR(255) NOT NULL,
    Price              DECIMAL(10, 2) NOT NULL,
    ProductDescription TEXT,
    ProductCondition   ENUM('New', 'Used - Like New', 'Refurbished') NOT NULL DEFAULT 'New',
    CategoryID         INT,
    UserID             INT NOT NULL,
    Image              VARCHAR(255),
    status             ENUM('available', 'sold') NOT NULL DEFAULT 'available',
    FOREIGN KEY (CategoryID) REFERENCES categories (CategoryID) ON DELETE SET NULL,
    FOREIGN KEY (UserID) REFERENCES users (UserID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
    PaymentID     INT AUTO_INCREMENT PRIMARY KEY,
    PaymentMethod VARCHAR(50) NOT NULL,
    PaymentStatus ENUM('Pending', 'Paid') NOT NULL DEFAULT 'Pending',
    PaymentDate   DATETIME NOT NULL
) ENGINE=InnoDB;

-- Orders outlive deleted accounts and products, so sales records are kept
CREATE TABLE IF NOT EXISTS orders (
    OrderID         INT AUTO_INCREMENT PRIMARY KEY,
    UserID          INT,
    Name            VARCHAR(255),
    Phone           VARCHAR(50),
    Email           VARCHAR(255),
    TotalAmount     DECIMAL(10, 2) NOT NULL,
    DeliveryAddress TEXT NOT NULL,
    Status          VARCHAR(50) NOT NULL DEFAULT 'Pending',
    OrderDate       DATETIME NOT NULL,
    PaymentID       INT,
    -- Used only by update_receipt_status.php and update_delivery_status.php, which no page links to yet
    SellerID        INT,
    ReceiptStatus   VARCHAR(50) NOT NULL DEFAULT 'Pending',
    DeliveryStatus  VARCHAR(50) NOT NULL DEFAULT 'Pending',
    FOREIGN KEY (UserID) REFERENCES users (UserID) ON DELETE SET NULL,
    FOREIGN KEY (SellerID) REFERENCES users (UserID) ON DELETE SET NULL,
    FOREIGN KEY (PaymentID) REFERENCES payments (PaymentID) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_details (
    OrderDetailID INT AUTO_INCREMENT PRIMARY KEY,
    OrderID       INT NOT NULL,
    ProductID     INT,
    Quantity      INT NOT NULL DEFAULT 1,
    Price         DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (OrderID) REFERENCES orders (OrderID) ON DELETE CASCADE,
    FOREIGN KEY (ProductID) REFERENCES products (ProductID) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
    ReviewID   INT AUTO_INCREMENT PRIMARY KEY,
    ProductID  INT NOT NULL,
    UserID     INT NOT NULL,
    Rating     TINYINT NOT NULL,
    ReviewText TEXT NOT NULL,
    CreatedAt  DATETIME NOT NULL,
    UNIQUE (ProductID, UserID),
    FOREIGN KEY (ProductID) REFERENCES products (ProductID) ON DELETE CASCADE,
    FOREIGN KEY (UserID) REFERENCES users (UserID) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Starter categories: a product can't be listed without one
INSERT IGNORE INTO categories (CategoryName) VALUES
    ('Electronics'), ('Clothing & Accessories'), ('Furniture & Home'),
    ('Books & Stationery'), ('Bottles & Kitchenware'), ('Other');
