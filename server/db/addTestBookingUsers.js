import pool from '../config/database.js';

/**
 * Add test users for booking system: manager and affiliate
 */
async function addTestUsers() {
  const connection = await pool.getConnection();
  
  try {
    console.log('Adding test manager and affiliate users...\n');

    // Add manager user
    const managerUsername = 'manager_test';
    const managerPassword = 'Manager123!'; // Change in production
    const managerEmail = 'manager@gymfit.test';

    try {
      const [managerResult] = await connection.query(
        `INSERT INTO users (username, password, email, type, auth_type, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [managerUsername, managerPassword, managerEmail, 'manager', 'local']
      );
      console.log(`✓ Manager user created`);
      console.log(`  Username: ${managerUsername}`);
      console.log(`  Password: ${managerPassword}`);
      console.log(`  Email: ${managerEmail}\n`);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        console.log(`ℹ Manager user already exists\n`);
      } else {
        throw error;
      }
    }

    // Add affiliate user
    const affiliateUsername = 'affiliate_test';
    const affiliatePassword = 'Affiliate123!'; // Change in production
    const affiliateEmail = 'affiliate@gymfit.test';

    try {
      const [affiliateResult] = await connection.query(
        `INSERT INTO users (username, password, email, type, auth_type, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [affiliateUsername, affiliatePassword, affiliateEmail, 'affiliate', 'local']
      );
      console.log(`✓ Affiliate user created`);
      console.log(`  Username: ${affiliateUsername}`);
      console.log(`  Password: ${affiliatePassword}`);
      console.log(`  Email: ${affiliateEmail}\n`);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        console.log(`ℹ Affiliate user already exists\n`);
      } else {
        throw error;
      }
    }

    connection.release();
    console.log('✅ Test users setup completed');
    
  } catch (error) {
    connection.release();
    console.error('❌ Error adding test users:', error);
    throw error;
  }
}

// Run
try {
  await addTestUsers();
  process.exit(0);
} catch (error) {
  process.exit(1);
}
