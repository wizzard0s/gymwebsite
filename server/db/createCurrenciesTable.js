import pool from '../config/database.js';

/**
 * Migration: Create currencies table
 * Stores supported currencies with their codes, symbols, and names
 */
async function createCurrenciesTable() {
  const connection = await pool.getConnection();

  try {
    console.log('Creating currencies table...\n');

    // Create currencies table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS currencies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(3) NOT NULL UNIQUE COMMENT 'ISO 4217 currency code (e.g., USD, ZAR)',
        symbol VARCHAR(10) NOT NULL COMMENT 'Currency symbol (e.g., $, R, €)',
        name VARCHAR(100) NOT NULL COMMENT 'Currency name (e.g., US Dollar)',
        is_active BOOLEAN DEFAULT TRUE,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_code (code),
        INDEX idx_is_active (is_active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✓ currencies table created');

    // Check if any currencies already exist
    const [existing] = await connection.query('SELECT COUNT(*) as count FROM currencies');
    
    if (existing[0].count === 0) {
      console.log('\nPopulating default currencies...');
      
      // Insert default currencies
      const currencies = [
        { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
        { code: 'USD', symbol: '$', name: 'US Dollar' },
        { code: 'EUR', symbol: '€', name: 'Euro' },
        { code: 'GBP', symbol: '£', name: 'British Pound' },
        { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
        { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
        { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi' },
        { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
        { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
        { code: 'MXN', symbol: '$', name: 'Mexican Peso' }
      ];

      for (const currency of currencies) {
        await connection.query(
          'INSERT INTO currencies (code, symbol, name) VALUES (?, ?, ?)',
          [currency.code, currency.symbol, currency.name]
        );
        console.log(`✓ Added ${currency.code} - ${currency.symbol} ${currency.name}`);
      }
    } else {
      console.log('✓ Currencies already exist, skipping population');
    }

    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await connection.release();
  }
}

createCurrenciesTable();
