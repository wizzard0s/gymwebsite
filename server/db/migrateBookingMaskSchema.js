import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  port: process.env.MYSQL_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function migrateBookingMaskSchema() {
  const connection = await pool.getConnection();
  try {
    console.log('Migrating trainer_booking_mask table to new slot sequence format...');

    // Get current schema
    const [columns] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'trainer_booking_mask' AND TABLE_SCHEMA = ?`,
      [process.env.MYSQL_DATABASE]
    );

    const columnNames = columns.map(c => c.COLUMN_NAME);

    // Check if we need to rename the old table
    const hasOldStructure = columnNames.includes('slot_id') && columnNames.includes('slots_count');
    
    if (hasOldStructure) {
      console.log('✓ Found old structure with slot_id and slots_count columns');
      
      // Rename old table
      console.log('Backing up old table...');
      await connection.query(`DROP TABLE IF EXISTS trainer_booking_mask_old`);
      await connection.query(`RENAME TABLE trainer_booking_mask TO trainer_booking_mask_old`);
      
      console.log('✓ Old table backed up as trainer_booking_mask_old');
    }

    // Create new table with slots array
    console.log('Creating new trainer_booking_mask table with slots sequence...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trainer_booking_mask (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        day VARCHAR(50) NOT NULL,
        hour INT NOT NULL,
        slots JSON NOT NULL COMMENT 'Array of {duration: minutes, ...}',
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_mask (trainer_id, day, hour),
        INDEX idx_trainer_day (trainer_id, day),
        INDEX idx_hour (hour)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✓ New trainer_booking_mask table created successfully');
    console.log('');
    console.log('Migration notes:');
    console.log('- Old data backed up in trainer_booking_mask_old');
    console.log('- New format stores slots as JSON array: [{duration: 15}, {duration: 30}, ...]');
    console.log('- To recover old data, run: npm run migrate:recover-booking-mask');
    
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

migrateBookingMaskSchema().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});
