import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function addUser(username, password, type = 'user', authType = 'local', email = null) {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('👤 Adding user to database...\n');
    console.log(`   Username: ${username}`);
    console.log(`   Type: ${type}`);
    console.log(`   Auth Type: ${authType}`);
    console.log(`   Status: Active\n`);

    // Validate role exists in user_roles table
    const [roleCheck] = await connection.query(
      'SELECT id FROM user_roles WHERE name = ?',
      [type]
    );

    if (roleCheck.length === 0) {
      console.error(`❌ Role "${type}" does not exist!`);
      console.log('   Available roles:');
      const [roles] = await connection.query('SELECT name FROM user_roles ORDER BY name');
      roles.forEach(role => {
        console.log(`     - ${role.name}`);
      });
      await connection.end();
      return false;
    }

    // Check if user already exists
    const [existing] = await connection.query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (existing.length > 0) {
      console.error(`❌ User "${username}" already exists!`);
      await connection.end();
      return false;
    }

    // Insert user
    const [result] = await connection.query(
      `INSERT INTO users (username, password, email, type, auth_type, is_active) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, password, email, type, authType, true]
    );

    console.log(`✅ User "${username}" created successfully!`);
    console.log(`   User ID: ${result.insertId}`);
    console.log(`   Created: ${new Date().toISOString()}\n`);

    // Display all users
    const [users] = await connection.query(
      'SELECT id, username, type, auth_type, is_active, created_date FROM users'
    );

    console.log('📋 All Users in Database:\n');
    users.forEach(user => {
      const status = user.is_active ? '✓ Active' : '✗ Inactive';
      console.log(`   ID: ${user.id} | ${user.username} | Type: ${user.type} | Auth: ${user.auth_type} | ${status}`);
    });

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error adding user:', error.message);
    await connection.end();
    return false;
  }
}

// Get arguments from command line
const args = process.argv.slice(2);
const username = args[0];
const password = args[1];
const type = args[2] || 'user';
const authType = args[3] || 'local';
const email = args[4] || null;

if (!username || !password) {
  console.log('Usage: npm run db:add-user <username> <password> [type] [authType] [email]');
  console.log('\nExample: npm run db:add-user john_trainer mySecurePass123 trainer');
  console.log('\nAvailable types: user, trainer, manager, affiliate, agent, admin');
  process.exit(1);
}

addUser(username, password, type, authType, email);
