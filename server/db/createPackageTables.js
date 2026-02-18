import pool from '../config/database.js';

/**
 * Migration: Create tables for package-based booking system
 * Affiliates sell packages (bundles of hours) on behalf of trainers
 * Managers track affiliate commissions
 */
async function createPackageTables() {
  const connection = await pool.getConnection();

  try {
    console.log('Creating package-based booking tables...\n');

    // 1. Packages table - base package definitions
    console.log('Creating packages table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS packages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        total_hours DECIMAL(5,2) NOT NULL COMMENT 'Total hours in package (e.g., 10, 20.5)',
        price DECIMAL(10,2) NOT NULL COMMENT 'Price customer pays',
        default_affiliate_commission DECIMAL(10,2) NOT NULL COMMENT 'Commission affiliate earns when sold',
        is_active BOOLEAN DEFAULT TRUE,
        created_by_id INT NOT NULL,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT,
        INDEX idx_is_active (is_active),
        INDEX idx_created_date (created_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✓ packages table created');

    // 2. Trainer Packages - which packages are available for which trainers
    console.log('Creating trainer_packages table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trainer_packages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        package_id INT NOT NULL,
        commission_override DECIMAL(10,2) COMMENT 'Override default commission for this trainer',
        is_available BOOLEAN DEFAULT TRUE,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE,
        UNIQUE KEY unique_trainer_package (trainer_id, package_id),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_package_id (package_id),
        INDEX idx_is_available (is_available)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✓ trainer_packages table created');

    // 3. Affiliate Sales - sales records
    console.log('Creating affiliate_sales table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS affiliate_sales (
        id INT AUTO_INCREMENT PRIMARY KEY,
        package_id INT NOT NULL,
        trainer_id INT NOT NULL,
        affiliate_id INT NOT NULL,
        customer_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255),
        customer_phone VARCHAR(20),
        sale_price DECIMAL(10,2) NOT NULL COMMENT 'Price customer is paying',
        commission_amount DECIMAL(10,2) NOT NULL COMMENT 'Commission affiliate earns',
        status ENUM('pending', 'sold', 'paid', 'used', 'expired') DEFAULT 'pending' COMMENT 'pending=awaiting payment, sold=paid by customer, paid=trainer received payment, used=package consumed',
        payment_received_date TIMESTAMP NULL COMMENT 'When customer paid',
        payment_confirmed_by_id INT COMMENT 'Trainer/manager who confirmed payment',
        commission_paid_date TIMESTAMP NULL COMMENT 'When affiliate commission was paid',
        commission_paid_by_id INT COMMENT 'Manager who processed commission payout',
        notes TEXT,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE RESTRICT,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE RESTRICT,
        FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE RESTRICT,
        FOREIGN KEY (payment_confirmed_by_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (commission_paid_by_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_affiliate_id (affiliate_id),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_package_id (package_id),
        INDEX idx_status (status),
        INDEX idx_created_date (created_date),
        INDEX idx_affiliate_status (affiliate_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✓ affiliate_sales table created');

    // 4. Affiliate Commission Payouts - track manager payouts
    console.log('Creating affiliate_commission_payouts table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS affiliate_commission_payouts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        affiliate_id INT NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        status ENUM('pending', 'processed') DEFAULT 'pending' COMMENT 'pending=awaiting payout, processed=manager paid affiliate',
        sales_included JSON NOT NULL COMMENT 'Array of affiliate_sales.id that this payout covers',
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        processed_date TIMESTAMP NULL,
        processed_by_id INT COMMENT 'Manager who processed payout',
        notes TEXT,
        
        FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (processed_by_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_affiliate_id (affiliate_id),
        INDEX idx_status (status),
        INDEX idx_created_date (created_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✓ affiliate_commission_payouts table created');

    console.log('\n✅ All package tables created successfully');

  } catch (error) {
    if (error.code === 'ER_TABLE_EXISTS_ERROR') {
      console.log('✓ Tables already exist');
    } else {
      throw error;
    }
  } finally {
    connection.release();
  }
}

// Run migration
try {
  await createPackageTables();
  process.exit(0);
} catch (error) {
  console.error('❌ Migration failed:', error);
  process.exit(1);
}
