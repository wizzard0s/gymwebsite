import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function testConnection() {
  console.log('🔍 MySQL Connection Diagnostic\n');
  console.log('📋 Configuration:');
  console.log(`   Host: ${process.env.MYSQL_HOST}`);
  console.log(`   Port: ${process.env.MYSQL_PORT || 3306}`);
  console.log(`   User: ${process.env.MYSQL_USER}`);
  console.log(`   Password: ${process.env.MYSQL_PASSWORD ? '●●●●●●●●●●' : '(not set)'}`);
  console.log(`   Database: ${process.env.MYSQL_DATABASE}\n`);

  try {
    console.log('🔌 Attempting connection...');
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      port: process.env.MYSQL_PORT || 3306,
      // Don't specify database yet, just connect to server
    });

    console.log('✅ Connection successful!\n');

    // Check if database exists
    try {
      const [databases] = await connection.query(
        "SHOW DATABASES LIKE ?",
        [process.env.MYSQL_DATABASE]
      );

      if (databases.length > 0) {
        console.log(`✅ Database "${process.env.MYSQL_DATABASE}" exists`);
      } else {
        console.log(`⚠️  Database "${process.env.MYSQL_DATABASE}" does NOT exist`);
        console.log(`   Creating database...\n`);
        await connection.query(`CREATE DATABASE ${process.env.MYSQL_DATABASE}`);
        console.log(`✅ Database "${process.env.MYSQL_DATABASE}" created\n`);
      }
    } catch (dbError) {
      console.error('❌ Database check failed:', dbError.message);
    }

    // Try to select the database
    try {
      await connection.query(`USE ${process.env.MYSQL_DATABASE}`);
      console.log(`✅ Selected database "${process.env.MYSQL_DATABASE}"\n`);

      // Check if users table exists
      const [tables] = await connection.query(
        "SHOW TABLES LIKE 'users'"
      );

      if (tables.length > 0) {
        console.log('✅ Users table already exists');
        const [columns] = await connection.query(
          "DESCRIBE users"
        );
        console.log('\n📋 Current table structure:');
        columns.forEach(col => {
          console.log(`   - ${col.Field}: ${col.Type}`);
        });
      } else {
        console.log('📝 Users table does not exist. Running setup...\n');
        
        // Create users table
        await connection.query(`
          CREATE TABLE users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            email VARCHAR(255),
            type VARCHAR(50) NOT NULL DEFAULT 'member',
            auth_type VARCHAR(50) NOT NULL DEFAULT 'local',
            created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            is_active BOOLEAN DEFAULT TRUE,
            last_login TIMESTAMP NULL,
            INDEX idx_username (username),
            INDEX idx_email (email),
            INDEX idx_created_date (created_date)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        console.log('✅ Users table created\n');

        // Create audit log table
        await connection.query(`
          CREATE TABLE user_audit_log (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            action VARCHAR(100) NOT NULL,
            details TEXT,
            ip_address VARCHAR(45),
            created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_user_id (user_id),
            INDEX idx_created_date (created_date)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        console.log('✅ Audit log table created\n');

        // Verify tables were created
        const [newTables] = await connection.query("SHOW TABLES");
        console.log(`📋 Database now contains ${newTables.length} table(s):`);
        newTables.forEach(table => {
          const tableName = table[`Tables_in_${process.env.MYSQL_DATABASE}`];
          console.log(`   ✓ ${tableName}`);
        });
      }
    } catch (tableError) {
      console.error('❌ Table setup failed:', tableError.message);
    }

    await connection.end();
    console.log('\n✅ Setup complete!');

  } catch (error) {
    console.error('\n❌ Connection failed!\n');
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('🔐 Access Denied - Possible causes:');
      console.error('   1. Username or password is incorrect');
      console.error('   2. User does not exist in MySQL');
      console.error('   3. User permissions are restricted');
      console.error('\n📝 Check your .env.local file:');
      console.error(`   MYSQL_USER=${process.env.MYSQL_USER}`);
      console.error(`   MYSQL_PASSWORD=${process.env.MYSQL_PASSWORD}`);
      console.error(`   MYSQL_HOST=${process.env.MYSQL_HOST}`);
    } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      console.error('🌐 Connection error - Possible causes:');
      console.error('   1. Host is not reachable (102.222.124.10)');
      console.error('   2. MySQL port 3306 is blocked by firewall');
      console.error('   3. MySQL server is not running');
      console.error('   4. Incorrect host address');
    } else {
      console.error('Error details:', error.message);
    }

    process.exit(1);
  }
}

testConnection();
