import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function createUserRolesTable() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('📋 Setting up user roles table...\n');

    // Create user_roles table
    console.log('Creating user_roles table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description VARCHAR(255),
        created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ user_roles table created successfully\n');

    // Insert default roles
    const roles = [
      { name: 'user', description: 'Regular gym member' },
      { name: 'trainer', description: 'Fitness trainer' },
      { name: 'manager', description: 'Gym manager' },
      { name: 'affiliate', description: 'Affiliate partner' },
      { name: 'agent', description: 'Support agent' },
      { name: 'admin', description: 'Administrator' }
    ];

    console.log('📝 Inserting role definitions...\n');
    
    for (const role of roles) {
      try {
        await connection.query(
          'INSERT INTO user_roles (name, description) VALUES (?, ?)',
          [role.name, role.description]
        );
        console.log(`   ✅ Role "${role.name}" added`);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`   ℹ️  Role "${role.name}" already exists`);
        } else {
          throw error;
        }
      }
    }

    // Display all roles
    console.log('\n📊 All Roles in Database:\n');
    const [roles_list] = await connection.query(
      'SELECT id, name, description, created_date FROM user_roles ORDER BY id'
    );
    
    roles_list.forEach(role => {
      console.log(`   ID: ${role.id} | ${role.name} | ${role.description}`);
    });

    // Display current users with their types
    console.log('\n👥 Current Users:\n');
    const [users] = await connection.query(
      'SELECT id, username, type, auth_type, is_active FROM users'
    );
    
    users.forEach(user => {
      const status = user.is_active ? '✓ Active' : '✗ Inactive';
      console.log(`   ID: ${user.id} | ${user.username} | Role: ${user.type} | ${status}`);
    });

    console.log('\n✅ Setup completed successfully!\n');
    console.log('📌 Notes:');
    console.log('   - user_roles table is now the source of truth for available roles');
    console.log('   - users.type field references role names from user_roles.name');
    console.log('   - New "trainer" role has been added');

    await connection.end();
    return true;

  } catch (error) {
    console.error('❌ Error setting up user roles table:', error.message);
    await connection.end();
    return false;
  }
}

createUserRolesTable();
