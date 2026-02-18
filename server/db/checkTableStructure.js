import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkTableStructures() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    // Check trainer_slots structure
    console.log('\n📋 trainer_slots TABLE STRUCTURE:\n');
    const [trainerSlots] = await connection.query('DESCRIBE trainer_slots');
    trainerSlots.forEach(col => {
      console.log(`   ${col.Field} | ${col.Type} | ${col.Null} | ${col.Key || '-'}`);
    });

    // Check trainer_availability structure
    console.log('\n📋 trainer_availability TABLE STRUCTURE:\n');
    const [trainerAvail] = await connection.query('DESCRIBE trainer_availability');
    trainerAvail.forEach(col => {
      console.log(`   ${col.Field} | ${col.Type} | ${col.Null} | ${col.Key || '-'}`);
    });

    await connection.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkTableStructures();
