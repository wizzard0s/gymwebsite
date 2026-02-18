import pool from '../config/database.js';

/**
 * Add sample trainer availability for testing the booking system
 */
async function addSampleAvailability() {
  const connection = await pool.getConnection();
  
  try {
    console.log('Adding sample trainer availability for testing...\n');

    // Get first trainer (or create one if none exists)
    const [trainers] = await connection.query(
      'SELECT id, username FROM users WHERE type = "trainer" LIMIT 1'
    );

    if (trainers.length === 0) {
      console.log('No trainers found. Creating a test trainer...');
      const [result] = await connection.query(
        `INSERT INTO users (username, password, email, type, auth_type, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        ['trainer_test', 'Trainer123!', 'trainer@gymfit.test', 'trainer', 'local']
      );
      console.log(`✓ Test trainer created with ID: ${result.insertId}\n`);
      trainers.push({ id: result.insertId, username: 'trainer_test' });
    }

    const trainerId = trainers[0].id;
    const trainerName = trainers[0].username;

    // Add availability for weekdays: Monday to Friday, 09:00-17:00
    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    for (const day of weekdays) {
      try {
        // Check if already exists
        const [existing] = await connection.query(
          'SELECT id FROM trainer_availability WHERE trainer_id = ? AND day = ?',
          [trainerId, day]
        );

        if (existing.length === 0) {
          const timeBlocks = JSON.stringify([
            { start: '09:00', end: '17:00' }
          ]);

          await connection.query(
            `INSERT INTO trainer_availability (trainer_id, day, time_blocks, is_active)
             VALUES (?, ?, ?, 1)`,
            [trainerId, day, timeBlocks]
          );
          console.log(`✓ Added ${day} availability: 09:00-17:00`);
        }
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') {
          throw error;
        }
      }
    }

    // Add booking mask for each hour (9:00-17:00)
    console.log('\nAdding booking masks...');
    for (const day of weekdays) {
      for (let hour = 9; hour < 17; hour++) {
        try {
          // Check if already exists
          const [existing] = await connection.query(
            'SELECT id FROM trainer_booking_mask WHERE trainer_id = ? AND day = ? AND hour = ?',
            [trainerId, day, hour]
          );

          if (existing.length === 0) {
            // Default: three 20-minute slots per hour
            const slots = JSON.stringify([
              { duration: 20 },
              { duration: 20 },
              { duration: 20 }
            ]);

            await connection.query(
              `INSERT INTO trainer_booking_mask (trainer_id, day, hour, slots)
               VALUES (?, ?, ?, ?)`,
              [trainerId, day, hour, slots]
            );
          }
        } catch (error) {
          if (error.code !== 'ER_DUP_ENTRY') {
            throw error;
          }
        }
      }
      console.log(`✓ Booking masks added for ${day}`);
    }

    connection.release();
    console.log(`\n✅ Sample setup completed for trainer: ${trainerName} (ID: ${trainerId})`);
    console.log('\nNow you can:');
    console.log('1. Login as a manager/affiliate');
    console.log('2. Select this trainer');
    console.log('3. See availability on the calendar');
    console.log('4. Select a date and book a time slot');
    
  } catch (error) {
    connection.release();
    console.error('❌ Error setting up sample data:', error);
    throw error;
  }
}

// Run
try {
  await addSampleAvailability();
  process.exit(0);
} catch (error) {
  process.exit(1);
}
