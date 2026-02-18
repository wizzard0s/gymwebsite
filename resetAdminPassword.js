import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function resetPassword() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
  });

  try {
    console.log('🔐 Resetting admin password...\n');
    
    // Plain text password (development only)
    const newPassword = 'admin123';

    // Update admin user password
    const [result] = await connection.query(
      'UPDATE users SET password = ? WHERE username = ? AND type = ?',
      [newPassword, 'admin', 'admin']
    );

    if (result.affectedRows > 0) {
      console.log('✅ Admin password reset successfully!');
      console.log(`   Username: admin`);
      console.log(`   Password: ${newPassword}\n`);
    } else {
      console.error('❌ Admin user not found!');
    }

    // Show all users
    const [users] = await connection.query(
      'SELECT id, username, type, email FROM users LIMIT 10'
    );
    console.log('📋 Current users in database:');
    console.table(users);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

resetPassword();
