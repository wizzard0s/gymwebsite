import pool from '../config/database.js';

/**
 * Migration: Add status column to packages table
 * Status values: active, inactive, terminated
 */
async function addPackageStatus() {
  const connection = await pool.getConnection();

  try {
    console.log('Adding status column to packages table...\n');

    // Check if column exists
    const result = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME = 'packages' AND COLUMN_NAME = 'status'`
    );

    if (result.length === 0) {
      // Add status column
      await connection.query(`
        ALTER TABLE packages 
        ADD COLUMN status VARCHAR(20) DEFAULT 'active' 
        COMMENT 'Package status: active, inactive, or terminated'
      `);
      console.log('✓ status column added to packages table');

      // Add index for status
      await connection.query(`
        ALTER TABLE packages 
        ADD INDEX idx_status (status)
      `);
      console.log('✓ Status index added');
    } else {
      console.log('✓ status column already exists');
    }

    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await connection.release();
  }
}

addPackageStatus();
