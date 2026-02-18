import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkTrainers() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    const [users] = await connection.query(
      'SELECT id, username, type, is_active FROM users'
    );

    console.log('\n📋 All Users in Database:\n');
    users.forEach(user => {
      const status = user.is_active ? '✓ Active' : '✗ Inactive';
      console.log(`   ID: ${user.id} | ${user.username} | Type: ${user.type} | ${status}`);
    });

    console.log('\n👨‍🏫 Trainers:\n');
    const trainers = users.filter(u => u.type === 'trainer');
    if (trainers.length === 0) {
      console.log('   ❌ No trainers found!\n');
      console.log('   To create a trainer, use:');
      console.log('   npm run db:add-user john_trainer trainer123 trainer\n');
    } else {
      trainers.forEach(t => {
        console.log(`   - ${t.username} (ID: ${t.id})`);
      });
      console.log();
    }

    await connection.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkTrainers();
