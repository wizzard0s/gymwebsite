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

async function setupTrainerSchedule() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('\n👨‍🏫 Trainer Schedule Setup\n');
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

    console.log(`\nSetting up schedule for: ${selectedTrainer.username}\n`);

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    console.log('Days of the week:');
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
      'SELECT id FROM trainer_availability WHERE trainer_id = ? AND day_of_week = ?',
      [trainerId, selectedDay]
    );

    if (existing.length > 0) {
      const update = await question(`\n⚠️  Schedule for ${selectedDay} already exists. Update? (y/n): `);
      if (update.toLowerCase() === 'y') {
        await connection.query(
          'UPDATE trainer_availability SET start_time = ?, end_time = ? WHERE trainer_id = ? AND day_of_week = ?',
          [startTime, endTime, trainerId, selectedDay]
        );
        console.log(`\n✅ Schedule updated for ${selectedDay}\n`);
      }
    } else {
      await connection.query(
        'INSERT INTO trainer_availability (trainer_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)',
        [trainerId, selectedDay, startTime, endTime]
      );
      console.log(`\n✅ Schedule added for ${selectedDay}\n`);
    }

    // Display trainer schedule
    const [schedule] = await connection.query(
      'SELECT day_of_week, start_time, end_time FROM trainer_availability WHERE trainer_id = ? ORDER BY FIELD(day_of_week, "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")',
      [trainerId]
    );

    if (schedule.length > 0) {
      console.log(`\n📅 ${selectedTrainer.username}'s Schedule:\n`);
      schedule.forEach(slot => {
        const start = slot.start_time.toString().substring(0, 5);
        const end = slot.end_time.toString().substring(0, 5);
        console.log(`   ${slot.day_of_week}: ${start} - ${end}`);
      });
    }

    await connection.end();
    rl.close();
    return true;

  } catch (error) {
    console.error('❌ Error setting up trainer schedule:', error.message);
    await connection.end();
    rl.close();
    return false;
  }
}

setupTrainerSchedule();
