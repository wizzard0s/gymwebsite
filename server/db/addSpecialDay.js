import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function addSpecialDay(trainerId, eventDate, isWorking = false, startTime = null, endTime = null, notes = null) {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('📅 Adding Special Day...\n');
    console.log(`   Trainer ID: ${trainerId}`);
    console.log(`   Date: ${eventDate}`);
    console.log(`   Working: ${isWorking ? 'Yes' : 'No'}`);
    if (startTime) console.log(`   Start Time: ${startTime}`);
    if (endTime) console.log(`   End Time: ${endTime}`);
    if (notes) console.log(`   Notes: ${notes}`);
    console.log();

    // Validate trainer exists
    const [trainer] = await connection.query(
      'SELECT id, username FROM users WHERE id = ? AND type = ?',
      [trainerId, 'trainer']
    );

    if (trainer.length === 0) {
      console.error(`❌ Trainer with ID ${trainerId} not found or is not a trainer.\n`);
      await connection.end();
      return false;
    }

    // Check if special day already exists
    const [existing] = await connection.query(
      'SELECT id FROM special_days WHERE trainer_id = ? AND event_date = ?',
      [trainerId, eventDate]
    );

    if (existing.length > 0) {
      console.error(`❌ Special day for ${eventDate} already exists for trainer ${trainer[0].username}.\n`);
      await connection.end();
      return false;
    }

    // Insert special day
    await connection.query(
      `INSERT INTO special_days (trainer_id, event_date, is_working, start_time, end_time, notes) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [trainerId, eventDate, isWorking, startTime, endTime, notes]
    );

    const status = isWorking ? 'Working (Modified Schedule)' : 'Day Off';
    console.log(`✅ Special day added for ${trainer[0].username}\n`);
    console.log(`   Date: ${eventDate}`);
    console.log(`   Status: ${status}`);
    if (startTime && endTime) {
      console.log(`   Time: ${startTime} - ${endTime}`);
    }
    if (notes) {
      console.log(`   Notes: ${notes}`);
    }
    console.log();

    // Display upcoming special days for this trainer
    const [specialDays] = await connection.query(
      `SELECT event_date, is_working, start_time, end_time, notes 
       FROM special_days 
       WHERE trainer_id = ? AND event_date >= CURDATE()
       ORDER BY event_date
       LIMIT 10`,
      [trainerId]
    );

    if (specialDays.length > 0) {
      console.log(`📋 Upcoming Special Days for ${trainer[0].username}:\n`);
      specialDays.forEach(day => {
        const status = day.is_working ? '✓ Working' : '✗ Day Off';
        const timeStr = day.start_time && day.end_time 
          ? ` | ${day.start_time.toString().substring(0, 5)} - ${day.end_time.toString().substring(0, 5)}`
          : '';
        const noteStr = day.notes ? ` | ${day.notes}` : '';
        console.log(`   ${day.event_date} | ${status}${timeStr}${noteStr}`);
      });
    }

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error adding special day:', error.message);
    await connection.end();
    return false;
  }
}

// Get arguments from command line
const args = process.argv.slice(2);
const trainerId = args[0];
const eventDate = args[1];
const isWorking = args[2]?.toLowerCase() === 'yes' || args[2]?.toLowerCase() === '1' || false;
const startTime = args[3] || null;
const endTime = args[4] || null;
const notes = args[5] || null;

if (!trainerId || !eventDate) {
  console.log('Usage: npm run db:special-day <trainerId> <eventDate> [working] [startTime] [endTime] [notes]\n');
  console.log('Examples:\n');
  console.log('  Day off (holiday):');
  console.log('  npm run db:special-day 1 2026-02-20\n');
  console.log('  Working with modified hours:');
  console.log('  npm run db:special-day 1 2026-02-20 yes 10:00 14:00 "Saturday special session"\n');
  console.log('  Return from vacation:');
  console.log('  npm run db:special-day 1 2026-02-25 yes 08:00 17:00 "Back from vacation"\n');
  process.exit(1);
}

addSpecialDay(parseInt(trainerId), eventDate, isWorking, startTime, endTime, notes);
