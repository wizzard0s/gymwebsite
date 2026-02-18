import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function addSlotPerHourColumn() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('🔧 Adding slots_per_hour column to trainer_slots table...\n');

    // Check if column already exists
    const [columns] = await connection.query(
      "SHOW COLUMNS FROM trainer_slots WHERE Field = 'slots_per_hour'"
    );

    if (columns.length > 0) {
      console.log('✅ Column slots_per_hour already exists!\n');
      await connection.end();
      return true;
    }

    // Add the column
    await connection.query(`
      ALTER TABLE trainer_slots 
      ADD COLUMN slots_per_hour INT DEFAULT 1 
      AFTER slot_id
    `);

    console.log('✅ Added slots_per_hour column successfully!\n');

    // Verify the column exists
    const [newColumns] = await connection.query('DESCRIBE trainer_slots');
    console.log('📋 Updated trainer_slots structure:\n');
    newColumns.forEach(col => {
      console.log(`   ${col.Field} | ${col.Type} | ${col.Null} | ${col.Key || '-'}`);
    });

    console.log('\n✅ Migration completed!\n');

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error:', error.message);
    await connection.end();
    return false;
  }
}

addSlotPerHourColumn();
