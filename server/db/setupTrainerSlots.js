import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function setupTrainerSlots() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('📋 Setting up trainer slots and availability system...\n');

    // Create slots table
    console.log('Creating slots table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS slots (
        id INT AUTO_INCREMENT PRIMARY KEY,
        duration_minutes INT NOT NULL UNIQUE,
        name VARCHAR(50) NOT NULL UNIQUE,
        description VARCHAR(255),
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_duration (duration_minutes)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ slots table created successfully\n');

    // Create trainer_availability table
    console.log('Creating trainer_availability table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS trainer_availability (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_trainer_day (trainer_id, day_of_week),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_day (day_of_week)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ trainer_availability table created successfully\n');

    // Create special_days table
    console.log('Creating special_days table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS special_days (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trainer_id INT NOT NULL,
        event_date DATE NOT NULL,
        is_working BOOLEAN NOT NULL DEFAULT FALSE,
        start_time TIME,
        end_time TIME,
        notes VARCHAR(255),
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (trainer_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_trainer_date (trainer_id, event_date),
        INDEX idx_trainer_id (trainer_id),
        INDEX idx_event_date (event_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ special_days table created successfully\n');

    // Insert default slots
    const slots = [
      { duration: 15, name: '15 minutes', description: 'Quick consultation or warm-up session' },
      { duration: 30, name: '30 minutes', description: 'Short training session' },
      { duration: 45, name: '45 minutes', description: 'Medium training session' },
      { duration: 60, name: '1 hour', description: 'Full training session' }
    ];

    console.log('📝 Inserting slot durations...\n');
    
    for (const slot of slots) {
      try {
        await connection.query(
          'INSERT INTO slots (duration_minutes, name, description) VALUES (?, ?, ?)',
          [slot.duration, slot.name, slot.description]
        );
        console.log(`   ✅ Slot "${slot.name}" (${slot.duration}min) added`);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`   ℹ️  Slot "${slot.name}" already exists`);
        } else {
          throw error;
        }
      }
    }

    // Display all slots
    console.log('\n📊 All Available Slots:\n');
    const [slots_list] = await connection.query(
      'SELECT id, duration_minutes, name, description FROM slots ORDER BY duration_minutes'
    );
    
    slots_list.forEach(slot => {
      console.log(`   ID: ${slot.id} | ${slot.name} | ${slot.description}`);
    });

    // Get trainers
    console.log('\n👨‍🏫 Current Trainers:\n');
    const [trainers] = await connection.query(
      'SELECT id, username FROM users WHERE type = ? AND is_active = ?',
      ['trainer', true]
    );
    
    if (trainers.length > 0) {
      trainers.forEach(trainer => {
        console.log(`   ID: ${trainer.id} | ${trainer.username}`);
      });
      console.log('\n💡 Tip: Use "npm run setup:trainer-schedule" to add trainer availability');
    } else {
      console.log('   No trainers found.');
      console.log('\n💡 Tip: Create trainers first with: npm run db:add-user <username> <password> trainer');
    }

    console.log('\n✅ Setup completed successfully!\n');
    console.log('📌 System Overview:');
    console.log('   - Slots: Define available training durations');
    console.log('   - Trainer Availability: Weekly schedule for each trainer');
    console.log('   - Special Days: Exceptions to the weekly schedule (holidays, days off)');

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error setting up trainer slots:', error.message);
    await connection.end();
    return false;
  }
}

setupTrainerSlots();
