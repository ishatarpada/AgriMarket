-- Run as a privileged MySQL user (e.g., root) to provision the least-privilege DB & user:
-- mysql -u root -p < backend/scripts/init_mysql.sql

CREATE DATABASE IF NOT EXISTS agrimarket_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'agrimarket_user'@'localhost' IDENTIFIED BY 'agrimarket_pass';
CREATE USER IF NOT EXISTS 'agrimarket_user'@'127.0.0.1' IDENTIFIED BY 'agrimarket_pass';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP
  ON agrimarket_db.* TO 'agrimarket_user'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP
  ON agrimarket_db.* TO 'agrimarket_user'@'127.0.0.1';

FLUSH PRIVILEGES;
