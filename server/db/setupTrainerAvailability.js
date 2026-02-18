import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import readline from 'readline';

dotenv.config({ path: '.env.local' });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise(resolve => {
    rl.question(prompt, resolve);
  });
}

async function setupTrainerAvailability() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('\n👨‍🏫 Trainer Availability Setup\n');
    console.log('========================================\n');

    // Get trainers
    const [trainers] = await connection.query(
      'SELECT id, username FROM users WHERE type = ? AND is_active = ?',
      ['trainer', true]
    );

    if (trainers.length === 0) {
      console.log('❌ No trainers found. Create trainers first.\n');
      await connection.end();
      rl.close();
      return false;
    }

    console.log('Available Trainers:\n');
    trainers.forEach(trainer => {
      console.log(`  ${trainer.id}. ${trainer.username}`);
    });

    const trainerChoice = await question('\nSelect trainer ID: ');
    const trainerId = parseInt(trainerChoice);

    const selectedTrainer = trainers.find(t => t.id === trainerId);
    if (!selectedTrainer) {
      console.log('❌ Invalid trainer selected.\n');
      await connection.end();
      rl.close();
      return false;
    }

    console.log(`\nSetting up availability for: ${selectedTrainer.username}\n`);

    // Choose between regular or special
    console.log('Select availability type:');
    console.log('  1. Regular (recurring weekly schedule)');
    console.log('  2. Special (one-time date, holiday, day off, modified hours)');

    const typeChoice = await question('\nSelect type (1-2): ');
    const availabilityType = typeChoice === '2' ? 'special' : 'regular';

    if (availabilityType === 'regular') {
      // Regular weekly schedule
      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      
      console.log('\nDays of the week:');
      days.forEach((day, idx) => {
        console.log(`  ${idx + 1}. ${day}`);
      });

      const dayChoice = await question('\nSelect day (1-7): ');
      const dayIndex = parseInt(dayChoice) - 1;

      if (dayIndex < 0 || dayIndex >= days.length) {
        console.log('❌ Invalid day selected.\n');
        await connection.end();
        rl.close();
        return false;
      }

      const selectedDay = days[dayIndex];

      const startTime = await question(`\nStart time (HH:MM, e.g., 08:00): `);
      const endTime = await question(`End time (HH:MM, e.g., 17:00): `);

      // Validate time format
      if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
        console.log('❌ Invalid time format. Use HH:MM\n');
        await connection.end();
        rl.close();
        return false;
      }

      // Check if already exists
      const [existing] = await connection.query(
        'SELECT id FROM trainer_availability WHERE trainer_id = ? AND day = ? AND type = ?',
        [trainerId, selectedDay, 'regular']
      );

      if (existing.length > 0) {
        const update = await question(`\n⚠️  Schedule for ${selectedDay} already exists. Update? (y/n): `);
        if (update.toLowerCase() === 'y') {
          await connection.query(
            'UPDATE trainer_availability SET start_time = ?, end_time = ? WHERE trainer_id = ? AND day = ? AND type = ?',
            [startTime, endTime, trainerId, selectedDay, 'regular']
          );
          console.log(`\n✅ Schedule updated for ${selectedDay}\n`);
        }
      } else {
        await connection.query(
          'INSERT INTO trainer_availability (trainer_id, day, type, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
          [trainerId, selectedDay, 'regular', startTime, endTime]
        );
        console.log(`\n✅ Schedule added for ${selectedDay}\n`);
      }

    } else {
      // Special day availability
      const date = await question('Enter special date (YYYY-MM-DD): ');

      // Validate date format
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        console.log('❌ Invalid date format. Use YYYY-MM-DD\n');
        await connection.end();
        rl.close();
        return false;
      }

      const isWorkingChoice = await question('Is trainer working this day? (y/n): ');
      const isWorking = isWorkingChoice.toLowerCase() === 'y';

      let startTime = null;
      let endTime = null;
      let notes = null;

      if (isWorking) {
        startTime = await question('Start time (HH:MM): ');
        endTime = await question('End time (HH:MM): ');

        if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
          console.log('❌ Invalid time format. Use HH:MM\n');
          await connection.end();
          rl.close();
          return false;
        }
      } else {
        startTime = '00:00';
        endTime = '00:00';
      }

      notes = await question('Add notes (optional, press Enter to skip): ');
      notes = notes.trim() === '' ? null : notes;

      // Check if already exists
      const [existing] = await connection.query(
        'SELECT id FROM trainer_availability WHERE trainer_id = ? AND day = ? AND type = ?',
        [trainerId, date, 'special']
      );

      if (existing.length > 0) {
        const update = await question(`\n⚠️  Special day for ${date} already exists. Update? (y/n): `);
        if (update.toLowerCase() === 'y') {
          await connection.query(
            'UPDATE trainer_availability SET start_time = ?, end_time = ?, notes = ? WHERE trainer_id = ? AND day = ? AND type = ?',
            [startTime, endTime, notes, trainerId, date, 'special']
          );
          console.log(`\n✅ Special day updated for ${date}\n`);
        }
      } else {
        await connection.query(
          'INSERT INTO trainer_availability (trainer_id, day, type, start_time, end_time, notes) VALUES (?, ?, ?, ?, ?, ?)',
          [trainerId, date, 'special', startTime, endTime, notes]
        );
        console.log(`\n✅ Special day added for ${date}\n`);
      }
    }

    // Display all availability
    const [availability] = await connection.query(
      `SELECT day, type, start_time, end_time, notes 
       FROM trainer_availability 
       WHERE trainer_id = ? 
       ORDER BY type, day`,
      [trainerId]
    );

    if (availability.length > 0) {
      console.log(`📅 ${selectedTrainer.username}'s Availability:\n`);
      
      const regular = availability.filter(a => a.type === 'regular');
      const special = availability.filter(a => a.type === 'special');

      if (regular.length > 0) {
        console.log('Regular Schedule:');
        regular.forEach(slot => {
          const start = slot.start_time.toString().substring(0, 5);
          const end = slot.end_time.toString().substring(0, 5);
          console.log(`   ${slot.day}: ${start} - ${end}`);
        });
      }

      if (special.length > 0) {
        console.log('\nSpecial Days:');
        special.forEach(slot => {
          const start = slot.start_time.toString().substring(0, 5);
          const end = slot.end_time.toString().substring(0, 5);
          const status = start === '00:00' ? 'Day Off' : `Working ${start} - ${end}`;
          const noteStr = slot.notes ? ` (${slot.notes})` : '';
          console.log(`   ${slot.day}: ${status}${noteStr}`);
        });
      }
    }

    await connection.end();
    rl.close();
    return true;

  } catch (error) {
    console.error('❌ Error setting up trainer availability:', error.message);
    await connection.end();
    rl.close();
    return false;
  }
}

setupTrainerAvailability();
