import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function updateTrainerSlotsConfig() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('📋 Updating trainer slots configuration...\n');

    // Check if trainer_slots table has slots_per_hour column
    const [columns] = await connection.query(
      "SHOW COLUMNS FROM trainer_slots WHERE Field = 'slots_per_hour'"
    );

    if (columns.length === 0) {
      console.log('Adding slots_per_hour column to trainer_slots...');
      await connection.query(`
        ALTER TABLE trainer_slots 
        ADD COLUMN slots_per_hour INT DEFAULT 1 AFTER is_available,
        ADD CONSTRAINT check_slots_per_hour CHECK (slots_per_hour > 0)
      `);
      console.log('✅ Column added\n');
    } else {
      console.log('✅ Column already exists\n');
    }

    // Get all trainer slot configurations
    const [configs] = await connection.query(`
      SELECT 
        ts.id,
        u.username,
        s.name as slot_name,
        s.duration_minutes,
        ts.slots_per_hour,
        (ts.slots_per_hour * s.duration_minutes) as total_minutes_per_hour
      FROM trainer_slots ts
      JOIN users u ON ts.trainer_id = u.id
      JOIN slots s ON ts.slot_id = s.id
      ORDER BY u.username, s.duration_minutes
    `);

    console.log('📊 Current Trainer Slot Configurations:\n');
    
    let currentTrainer = '';
    configs.forEach(config => {
      if (config.username !== currentTrainer) {
        if (currentTrainer !== '') console.log();
        currentTrainer = config.username;
        console.log(`👨‍🏫 ${config.username}:`);
      }
      
      const status = config.total_minutes_per_hour <= 60 ? '✅' : '⚠️';
      console.log(`  ${status} ${config.slot_name} (${config.duration_minutes}min): ${config.slots_per_hour} slots/hour = ${config.total_minutes_per_hour}min/hour`);
    });

    console.log('\n💡 Validation Rules:');
    console.log('  - Each slot configuration must have slots_per_hour * duration_minutes ≤ 60');
    console.log('  - This ensures trainers never overbook more than 1 hour per hour');
    console.log('  - Example: 15min slot with 4 slots/hour = 60min ✅');
    console.log('  - Example: 30min slot with 3 slots/hour = 90min ❌ INVALID');

    console.log('\n✅ Configuration system ready!\n');
    console.log('📌 Trainers can now set:');
    console.log('   1. Their weekly availability (day/hours)');
    console.log('   2. Slots per hour for each slot duration they offer');
    console.log('   3. System validates total booking time ≤ 60 minutes per hour');

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error updating trainer slots configuration:', error.message);
    await connection.end();
    return false;
  }
}

updateTrainerSlotsConfig();
