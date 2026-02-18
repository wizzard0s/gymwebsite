import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setupDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    port: process.env.MYSQL_PORT || 3306,
  });

  try {
    console.log('🔌 Connecting to MySQL database...');
    console.log(`📍 Host: ${process.env.MYSQL_HOST}`);
    console.log(`📊 Database: ${process.env.MYSQL_DATABASE}`);
    console.log('');

    // Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolon and filter empty statements
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    console.log(`📝 Found ${statements.length} SQL statements to execute\n`);

    // Execute each statement
    for (const statement of statements) {
      try {
        console.log(`⏳ Executing: ${statement.substring(0, 60)}...`);
        await connection.execute(statement);
        console.log(`✅ Success\n`);
      } catch (error) {
        console.error(`❌ Error: ${error.message}\n`);
      }
    }

    // Verify tables exist
    console.log('🔍 Verifying tables...\n');

    const [tables] = await connection.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = ?",
      [process.env.MYSQL_DATABASE]
    );

    console.log(`📋 Tables in ${process.env.MYSQL_DATABASE}:`);
    tables.forEach((row, index) => {
      console.log(`   ${index + 1}. ${row.TABLE_NAME}`);
    });

    // Get column info for users table
    console.log('\n📊 Users Table Schema:');
    const [columns] = await connection.query(
      "SELECT column_name, column_type, is_nullable, column_key FROM information_schema.columns WHERE table_schema = ? AND table_name = 'users'",
      [process.env.MYSQL_DATABASE]
    );

    columns.forEach(col => {
      const nullable = col.IS_NULLABLE === 'YES' ? '(nullable)' : '(required)';
      const key = col.COLUMN_KEY ? `[${col.COLUMN_KEY}]` : '';
      console.log(`   - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} ${nullable} ${key}`.trim());
    });

    console.log('\n✅ Database setup completed successfully!');
    console.log('\n📝 Ready to use. API endpoints:');
    console.log('   GET  /api/users');
    console.log('   GET  /api/users/:id');
    console.log('   POST /api/users');
    console.log('   PUT  /api/users/:id');
    console.log('   DELETE /api/users/:id');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

setupDatabase();
