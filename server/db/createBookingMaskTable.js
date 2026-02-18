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

async function createBookingMaskTable() {
  const connection = await pool.getConnection();
  try {
    console.log('Checking if trainer_booking_mask table exists...');
    const [tables] = await connection.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'trainer_booking_mask' AND TABLE_SCHEMA = ?`,
      [process.env.MYSQL_DATABASE]
    );

    if (tables.length > 0) {
      console.log('✓ trainer_booking_mask table already exists');
      return;
    }

    console.log('Creating trainer_booking_mask table...');
    await connection.query(`
      CREATE TABLE trainer_booking_mask (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        day VARCHAR(50) NOT NULL,
        hour INT NOT NULL,
        slot_id INT NOT NULL,
        slots_count INT NOT NULL DEFAULT 1,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
        UNIQUE KEY unique_mask (trainer_id, day, hour, slot_id),
        INDEX idx_trainer_day (trainer_id, day),
        INDEX idx_hour (hour)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✓ trainer_booking_mask table created successfully');
  } catch (error) {
    console.error('Error creating trainer_booking_mask table:', error);
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

createBookingMaskTable().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});
