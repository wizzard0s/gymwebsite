import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkTrainerData() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    // Check trainer_availability for zandredb (ID: 3)
    const [availability] = await connection.query(
      'SELECT id, day, type, start_time, end_time FROM trainer_availability WHERE trainer_id = 3'
    );

    // Check trainer_slots for zandredb (ID: 3)
    const [slots] = await connection.query(
      `SELECT ts.id, ts.slot_id, s.duration_minutes, ts.slots_per_hour, ts.is_available
       FROM trainer_slots ts
       JOIN slots s ON ts.slot_id = s.id
       WHERE ts.trainer_id = 3`
    );

    console.log('\n👨‍🏫 Trainer Data for zandredb (ID: 3)\n');
    
    console.log('📅 Availability Records:');
    if (availability.length === 0) {
      console.log('   ❌ NO AVAILABILITY RECORDS FOUND!');
      console.log('   Trainer has no schedule configured.\n');
    } else {
      availability.forEach(a => {
        console.log(`   - ${a.day} (${a.type}): ${a.start_time} - ${a.end_time}`);
      });
      console.log();
    }

    console.log('⏱️ Slot Configuration:');
    if (slots.length === 0) {
      console.log('   ❌ NO SLOT RECORDS FOUND!');
      console.log('   Trainer has no slots configured.\n');
    } else {
      slots.forEach(s => {
        const totalMin = s.slots_per_hour * s.duration_minutes;
        const status = s.is_available ? '✓' : '✗';
        console.log(`   ${status} ${s.duration_minutes}min: ${s.slots_per_hour} slots/hour = ${totalMin}min/hour`);
      });
      console.log();
    }

    await connection.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkTrainerData();
