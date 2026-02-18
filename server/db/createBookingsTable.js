import pool from '../config/database.js';

/**
 * Migration: Create bookings table with full status tracking
 * This table stores all training session bookings
 */
async function createBookingsTable() {
  const connection = await pool.getConnection();
  
  try {
    console.log('Creating bookings table...');
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        member_name VARCHAR(150) NOT NULL,
        member_phone VARCHAR(20) NOT NULL,
        member_email VARCHAR(255),
        booking_date DATE NOT NULL,
        slot_start_time TIME NOT NULL,
        slot_end_time TIME NOT NULL,
        slot_duration_minutes INT NOT NULL,
        status ENUM('pending', 'approved', 'completed', 'no_show') DEFAULT 'pending',
        notes TEXT,
        created_by_id INT NOT NULL,
        created_by_type ENUM('trainer', 'manager', 'affiliate') NOT NULL,
        approved_by_id INT,
        approved_date TIMESTAMP NULL,
        completed_date TIMESTAMP NULL,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT,
        FOREIGN KEY (approved_by_id) REFERENCES users(id) ON DELETE SET NULL,
        
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_booking_date (booking_date),
        INDEX idx_member_phone (member_phone),
        INDEX idx_status (status),
        INDEX idx_created_date (created_date),
        INDEX idx_trainer_date (trainer_id, booking_date),
        UNIQUE KEY unique_trainer_slot_time (trainer_id, booking_date, slot_start_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log('✓ Bookings table created successfully');
    
  } catch (error) {
    if (error.code === 'ER_TABLE_EXISTS_ERROR') {
      console.log('✓ Bookings table already exists');
    } else {
      throw error;
    }
  } finally {
    connection.release();
  }
}

// Run migration
try {
  await createBookingsTable();
  console.log('\n✅ Migration completed successfully');
  process.exit(0);
} catch (error) {
  console.error('❌ Migration failed:', error);
  process.exit(1);
}
