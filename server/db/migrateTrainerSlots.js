import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function setupTrainerSlotsV2() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('📋 Migrating to trainer-specific slots system...\n');

    // Drop old special_days table if it exists
    console.log('Removing old special_days table...');
    await connection.query('DROP TABLE IF EXISTS special_days');
    console.log('✅ Cleaned up\n');

    // Create trainer_slots table (trainer-specific slot configuration)
    console.log('Creating trainer_slots table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trainer_slots (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        slot_id INT NOT NULL,
        is_available BOOLEAN DEFAULT TRUE,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
        UNIQUE KEY unique_trainer_slot (trainer_id, slot_id),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_slot_id (slot_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ trainer_slots table created successfully\n');

    // Update trainer_availability table to include type field
    console.log('Updating trainer_availability table...');
    
    // Check if table exists and has the old structure
    const [tableInfo] = await connection.query(
      "SHOW COLUMNS FROM trainer_availability WHERE Field = 'day_of_week'"
    );

    if (tableInfo.length > 0) {
      // Drop old table and recreate with new structure
      await connection.query('DROP TABLE trainer_availability');
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS trainer_availability (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        day VARCHAR(50) NOT NULL,
        type ENUM('regular', 'special') DEFAULT 'regular',
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        notes VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_trainer_day_type (trainer_id, day, type),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_day (day),
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ trainer_availability table updated successfully\n');

    // Get all trainers
    const [trainers] = await connection.query(
      'SELECT id, username FROM users WHERE type = ? AND is_active = ?',
      ['trainer', true]
    );

    if (trainers.length > 0) {
      // Get all slots
      const [slots] = await connection.query(
        'SELECT id, name FROM slots ORDER BY duration_minutes'
      );

      console.log('📝 Setting up trainer-specific slots...\n');
      
      // Assign all slots to all trainers by default
      for (const trainer of trainers) {
        for (const slot of slots) {
          try {
            await connection.query(
              'INSERT INTO trainer_slots (trainer_id, slot_id, is_available) VALUES (?, ?, ?)',
              [trainer.id, slot.id, true]
            );
          } catch (error) {
            if (error.code !== 'ER_DUP_ENTRY') {
              throw error;
            }
          }
        }
        console.log(`   ✅ Assigned all slots to ${trainer.username}`);
      }
    }

    // Display configuration
    console.log('\n📊 System Configuration:\n');
    console.log('trainers_slots Table:');
    console.log('  - Maps trainers to their available slot durations');
    console.log('  - Each trainer can have different slot configurations\n');

    console.log('trainer_availability Table:');
    console.log('  - "day" field: Day of week (Monday-Sunday) for regular, or date (YYYY-MM-DD) for special');
    console.log('  - "type" field: "regular" (recurring weekly) or "special" (one-time date)');
    console.log('  - Consolidates regular schedules and special days in one table\n');

    const [slotsList] = await connection.query('SELECT * FROM slots ORDER BY duration_minutes');
    if (slotsList.length > 0) {
      console.log('📋 Available Slots:\n');
      slotsList.forEach(slot => {
        console.log(`   ID: ${slot.id} | ${slot.name}`);
      });
    }

    if (trainers.length > 0) {
      console.log('\n👨‍🏫 Trainers with Slots Configured:\n');
      for (const trainer of trainers) {
        const [trainerSlots] = await connection.query(
          `SELECT s.name 
           FROM trainer_slots ts 
           JOIN slots s ON ts.slot_id = s.id 
           WHERE ts.trainer_id = ? AND ts.is_available = 1
           ORDER BY s.duration_minutes`,
          [trainer.id]
        );
        const slotNames = trainerSlots.map(ts => ts.name).join(', ');
        console.log(`   ${trainer.username}: ${slotNames}`);
      }
    }

    console.log('\n✅ Migration completed successfully!\n');
    console.log('📌 Next Steps:');
    console.log('   1. Use "npm run setup:trainer-availability" to set weekly schedules');
    console.log('   2. Use "npm run db:special-availability" to add special day availability\n');

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error migrating trainer slots:', error.message);
    await connection.end();
    return false;
  }
}

setupTrainerSlotsV2();
