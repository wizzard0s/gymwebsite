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

async function addTimeBlocksColumn() {
  const connection = await pool.getConnection();
  try {
    console.log('Checking if time_blocks column exists...');
    const [columns] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'trainer_availability' AND COLUMN_NAME = 'time_blocks'`
    );

    if (columns.length > 0) {
      console.log('✓ time_blocks column already exists');
      return;
    }

    console.log('Adding time_blocks column to trainer_availability table...');
    await connection.query(
      `ALTER TABLE trainer_availability ADD COLUMN time_blocks JSON DEFAULT NULL COMMENT 'Stores array of time blocks [{start: "HH:MM", end: "HH:MM"}, ...]'`
    );
    console.log('✓ time_blocks column added successfully');
  } catch (error) {
    console.error('Error adding time_blocks column:', error);
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

addTimeBlocksColumn().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});
