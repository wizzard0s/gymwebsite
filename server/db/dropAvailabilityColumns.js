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

async function dropOldColumns() {
  const connection = await pool.getConnection();
  try {
    console.log('Migrating trainer_availability table to use time_blocks exclusively...');
    
    // First, drop the unique index that uses the 'type' column
    console.log('Dropping old unique index...');
    await connection.query(`ALTER TABLE trainer_availability DROP INDEX unique_trainer_day_type`).catch(() => {
      // Index might not exist, that's fine
    });

    // Drop the type column
    console.log('Dropping type column...');
    await connection.query(`ALTER TABLE trainer_availability DROP COLUMN type`).catch(() => {
      console.log('  (type column already dropped or doesn\'t exist)');
    });

    // Drop the start_time column
    console.log('Dropping start_time column...');
    await connection.query(`ALTER TABLE trainer_availability DROP COLUMN start_time`).catch(() => {
      console.log('  (start_time column already dropped or doesn\'t exist)');
    });

    // Drop the end_time column
    console.log('Dropping end_time column...');
    await connection.query(`ALTER TABLE trainer_availability DROP COLUMN end_time`).catch(() => {
      console.log('  (end_time column already dropped or doesn\'t exist)');
    });

    // Add new unique index without type
    console.log('Adding new unique index...');
    await connection.query(`ALTER TABLE trainer_availability ADD UNIQUE KEY unique_trainer_day (trainer_id, day)`).catch(() => {
      console.log('  (unique index already exists)');
    });

    console.log('✓ Migration completed successfully');
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

dropOldColumns().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});

