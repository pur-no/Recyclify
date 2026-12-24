# Recyclify

A marketplace for second-hand and recycled products, written in PHP and MySQL. Payments are simulated.

**Demo:** https://pur-no.github.io/recyclify/

The demo in `demo/` is a separate static version for GitHub Pages, which can't run PHP or MySQL. It uses sample products and keeps everything in the visitor's browser. GitHub Pages republishes it whenever `main` changes.

## Run it locally

You need PHP 8 with the `pdo_mysql` and `fileinfo` extensions, and MySQL or MariaDB. XAMPP includes all of these.

1. Create the database:

   ```
   mysql -u root -p < database/schema.sql
   ```

2. If your database isn't `recyclify` on `localhost` with user `root` and no password, set `DB_HOST`, `DB_NAME`, `DB_USER` and `DB_PASS`.

3. Start the site with `php -S localhost:8000` and open http://localhost:8000. With XAMPP, put the project in `htdocs` instead.

## Create an admin

Register a normal account, then run:

```sql
UPDATE users SET Role = 'admin' WHERE Email = 'you@example.com';
```

Log out and back in for the change to apply.

## Using an existing database

`database/schema.sql` was rebuilt from the code and doesn't change tables that already exist. Checkout saves the buyer's contact details on the order, so an older `orders` table may need new columns. Leave out any it already has:

```sql
ALTER TABLE orders ADD Name VARCHAR(255), ADD Phone VARCHAR(50), ADD Email VARCHAR(255);
```
