import pool from '../config/database.js';

// =============== PACKAGE MANAGEMENT (ADMIN) ===============

export const createPackage = async (req, res) => {
  try {
    const { name, description, totalHours, price, defaultAffiliateCommission } = req.body;

    if (!name || !totalHours || !price || defaultAffiliateCommission === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, totalHours, price, defaultAffiliateCommission'
      });
    }

    const connection = await pool.getConnection();

    const [result] = await connection.query(
      `INSERT INTO packages (name, description, total_hours, price, default_affiliate_commission, created_by_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, description || null, totalHours, price, defaultAffiliateCommission, req.user.id]
    );

    connection.release();

    res.status(201).json({
      success: true,
      message: 'Package created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Error creating package:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating package',
      error: error.message
    });
  }
};

export const getAllPackages = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [packages] = await connection.query(
      `SELECT * FROM packages WHERE is_active = 1 ORDER BY created_date DESC`
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: packages
    });
  } catch (error) {
    console.error('Error fetching packages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching packages',
      error: error.message
    });
  }
};

export const updatePackage = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, totalHours, price, defaultAffiliateCommission, isActive, status } = req.body;

    const connection = await pool.getConnection();

    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      values.push(description);
    }
    if (totalHours !== undefined) {
      fields.push('total_hours = ?');
      values.push(totalHours);
    }
    if (price !== undefined) {
      fields.push('price = ?');
      values.push(price);
    }
    if (defaultAffiliateCommission !== undefined) {
      fields.push('default_affiliate_commission = ?');
      values.push(defaultAffiliateCommission);
    }
    if (isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(isActive);
    }
    if (status !== undefined) {
      fields.push('status = ?');
      values.push(status);
    }

    if (fields.length === 0) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);
    const query = `UPDATE packages SET ${fields.join(', ')} WHERE id = ?`;

    await connection.query(query, values);
    connection.release();

    res.status(200).json({
      success: true,
      message: 'Package updated successfully'
    });
  } catch (error) {
    console.error('Error updating package:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating package',
      error: error.message
    });
  }
};

export const deletePackage = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    // Soft delete
    await connection.query('UPDATE packages SET is_active = 0 WHERE id = ?', [id]);

    connection.release();

    res.status(200).json({
      success: true,
      message: 'Package deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting package:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting package',
      error: error.message
    });
  }
};

// =============== TRAINER PACKAGE ASSIGNMENT ===============

export const assignPackageToTrainer = async (req, res) => {
  try {
    const { trainerId, packageId, commissionOverride } = req.body;

    if (!trainerId || !packageId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: trainerId, packageId'
      });
    }

    const connection = await pool.getConnection();

    // Check if already assigned
    const [existing] = await connection.query(
      'SELECT id FROM trainer_packages WHERE trainer_id = ? AND package_id = ?',
      [trainerId, packageId]
    );

    if (existing.length > 0) {
      connection.release();
      return res.status(409).json({
        success: false,
        message: 'Package already assigned to this trainer'
      });
    }

    await connection.query(
      `INSERT INTO trainer_packages (trainer_id, package_id, commission_override)
       VALUES (?, ?, ?)`,
      [trainerId, packageId, commissionOverride || null]
    );

    connection.release();

    res.status(201).json({
      success: true,
      message: 'Package assigned to trainer successfully'
    });
  } catch (error) {
    console.error('Error assigning package:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning package',
      error: error.message
    });
  }
};

export const getTrainerPackages = async (req, res) => {
  try {
    const { trainerId } = req.params;
    const connection = await pool.getConnection();

    // Only return packages assigned to this trainer
    const [packages] = await connection.query(
      `SELECT p.*, tp.commission_override, tp.id as assignment_id
       FROM packages p
       JOIN trainer_packages tp ON p.id = tp.package_id
       WHERE tp.trainer_id = ? AND tp.is_available = 1 AND p.is_active = 1
       ORDER BY p.created_date DESC`,
      [trainerId]
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: packages
    });
  } catch (error) {
    console.error('Error fetching trainer packages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trainer packages',
      error: error.message
    });
  }
};

// =============== AFFILIATE SALES ===============

export const createSale = async (req, res) => {
  try {
    const { packageId, trainerId, customerName, customerEmail, customerPhone, salePrice } = req.body;
    const affiliateId = req.user.id;

    if (!packageId || !trainerId || !customerName || !salePrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const connection = await pool.getConnection();

    // Get package to calculate commission
    const [packageData] = await connection.query(
      'SELECT * FROM packages WHERE id = ? AND is_active = 1',
      [packageId]
    );

    if (packageData.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }

    // Check if package is assigned to trainer
    const [assignment] = await connection.query(
      'SELECT * FROM trainer_packages WHERE trainer_id = ? AND package_id = ? AND is_available = 1',
      [trainerId, packageId]
    );

    if (assignment.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Package not available for this trainer'
      });
    }

    // Calculate commission (use override if exists, else default)
    const commissionAmount =
      assignment[0].commission_override !== null
        ? assignment[0].commission_override
        : packageData[0].default_affiliate_commission;

    const [result] = await connection.query(
      `INSERT INTO affiliate_sales 
       (package_id, trainer_id, affiliate_id, customer_name, customer_email, customer_phone, sale_price, commission_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [packageId, trainerId, affiliateId, customerName, customerEmail, customerPhone, salePrice, commissionAmount]
    );

    connection.release();

    res.status(201).json({
      success: true,
      message: 'Sale recorded successfully',
      data: {
        saleId: result.insertId,
        commissionAmount
      }
    });
  } catch (error) {
    console.error('Error creating sale:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating sale',
      error: error.message
    });
  }
};

export const getAffiliateSales = async (req, res) => {
  try {
    const affiliateId = req.user.id;
    const connection = await pool.getConnection();

    const [sales] = await connection.query(
      `SELECT s.*, p.name as package_name, p.total_hours, p.price,
              u.username as trainer_name
       FROM affiliate_sales s
       JOIN packages p ON s.package_id = p.id
       JOIN users u ON s.trainer_id = u.id
       WHERE s.affiliate_id = ?
       ORDER BY s.created_date DESC`,
      [affiliateId]
    );

    // Calculate totals
    const summary = {
      totalSales: sales.length,
      pendingCommission: sales
        .filter(s => s.status === 'sold' && s.commission_paid_date === null)
        .reduce((sum, s) => sum + parseFloat(s.commission_amount), 0),
      paidCommission: sales
        .filter(s => s.commission_paid_date !== null)
        .reduce((sum, s) => sum + parseFloat(s.commission_amount), 0)
    };

    connection.release();

    res.status(200).json({
      success: true,
      data: {
        sales,
        summary
      }
    });
  } catch (error) {
    console.error('Error fetching affiliate sales:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching affiliate sales',
      error: error.message
    });
  }
};

// =============== TRAINER - MARK PAYMENT RECEIVED ===============

export const markSaleAsPaid = async (req, res) => {
  try {
    const { saleId } = req.params;
    const trainerId = req.user.id;

    const connection = await pool.getConnection();

    // Verify trainer owns this sale
    const [sale] = await connection.query(
      'SELECT * FROM affiliate_sales WHERE id = ? AND trainer_id = ?',
      [saleId, trainerId]
    );

    if (sale.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Sale not found or you do not have permission'
      });
    }

    // Update sale status to 'paid'
    await connection.query(
      'UPDATE affiliate_sales SET status = "paid", payment_received_date = NOW(), payment_confirmed_by_id = ? WHERE id = ?',
      [trainerId, saleId]
    );

    connection.release();

    res.status(200).json({
      success: true,
      message: 'Sale marked as paid successfully'
    });
  } catch (error) {
    console.error('Error marking sale as paid:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking sale as paid',
      error: error.message
    });
  }
};

export const getTrainerSoldPackages = async (req, res) => {
  try {
    const trainerId = req.user.id;
    const connection = await pool.getConnection();

    const [sales] = await connection.query(
      `SELECT s.*, p.name as package_name, p.total_hours, p.price,
              u.username as affiliate_name
       FROM affiliate_sales s
       JOIN packages p ON s.package_id = p.id
       JOIN users u ON s.affiliate_id = u.id
       WHERE s.trainer_id = ?
       ORDER BY s.created_date DESC`,
      [trainerId]
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: sales
    });
  } catch (error) {
    console.error('Error fetching trainer sold packages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sold packages',
      error: error.message
    });
  }
};

// =============== MANAGER - COMMISSION PAYOUT ===============

export const getPendingAffiliateCommissions = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    // Get all affiliates with pending commission
    const [commissions] = await connection.query(
      `SELECT u.id, u.username,
              COUNT(DISTINCT s.id) as sales_count,
              SUM(CASE WHEN s.status = 'sold' AND s.commission_paid_date IS NULL THEN s.commission_amount ELSE 0 END) as pending_amount,
              SUM(CASE WHEN s.commission_paid_date IS NOT NULL THEN s.commission_amount ELSE 0 END) as paid_amount
       FROM users u
       LEFT JOIN affiliate_sales s ON u.id = s.affiliate_id
       WHERE u.type = 'affiliate'
       GROUP BY u.id, u.username
       HAVING pending_amount > 0
       ORDER BY pending_amount DESC`
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: commissions
    });
  } catch (error) {
    console.error('Error fetching commissions:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching commissions',
      error: error.message
    });
  }
};

export const markCommissionAsPaid = async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const { salesIds } = req.body;
    const managerId = req.user.id;

    if (!Array.isArray(salesIds) || salesIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'salesIds must be a non-empty array'
      });
    }

    const connection = await pool.getConnection();

    // Calculate total commission
    const placeholders = salesIds.map(() => '?').join(',');
    const [sales] = await connection.query(
      `SELECT SUM(commission_amount) as total FROM affiliate_sales 
       WHERE id IN (${placeholders}) AND affiliate_id = ? AND status = 'sold' AND commission_paid_date IS NULL`,
      [...salesIds, affiliateId]
    );

    if (!sales[0].total) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'No pending commissions found for these sales'
      });
    }

    const totalAmount = parseFloat(sales[0].total);

    // Create payout record
    const [payoutResult] = await connection.query(
      `INSERT INTO affiliate_commission_payouts (affiliate_id, total_amount, sales_included, processed_by_id, processed_date)
       VALUES (?, ?, ?, ?, NOW())`,
      [affiliateId, totalAmount, JSON.stringify(salesIds), managerId]
    );

    // Mark sales as commission paid
    const updateQuery = `UPDATE affiliate_sales SET commission_paid_date = NOW(), commission_paid_by_id = ? WHERE id IN (${placeholders})`;
    await connection.query(updateQuery, [managerId, ...salesIds]);

    connection.release();

    res.status(201).json({
      success: true,
      message: 'Commission payout processed successfully',
      data: {
        payoutId: payoutResult.insertId,
        totalAmount,
        salaryCount: salesIds.length
      }
    });
  } catch (error) {
    console.error('Error processing commission payout:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing commission payout',
      error: error.message
    });
  }
};

export const getCommissionPayoutHistory = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [payouts] = await connection.query(
      `SELECT p.*, u.username as affiliate_name, m.username as processed_by
       FROM affiliate_commission_payouts p
       JOIN users u ON p.affiliate_id = u.id
       LEFT JOIN users m ON p.processed_by_id = m.id
       ORDER BY p.created_date DESC`
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: payouts
    });
  } catch (error) {
    console.error('Error fetching payout history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payout history',
      error: error.message
    });
  }
};

export const getAffiliatePendingSales = async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const connection = await pool.getConnection();

    // Get all sales for this affiliate that have been sold but commission not yet paid
    const [sales] = await connection.query(
      `SELECT id, package_id, trainer_id, customer_name, sale_price, commission_amount, status, payment_received_date
       FROM affiliate_sales
       WHERE affiliate_id = ? AND status = 'sold' AND commission_paid_date IS NULL
       ORDER BY created_date DESC`,
      [affiliateId]
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: sales
    });
  } catch (error) {
    console.error('Error fetching affiliate pending sales:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching affiliate pending sales',
      error: error.message
    });
  }
};

/**
 * Get all trainers with their assigned packages
 */
export const getTrainersWithPackages = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [trainers] = await connection.query(`
      SELECT DISTINCT u.id, u.username, u.email
      FROM users u
      WHERE u.type = 'trainer'
      ORDER BY u.username
    `);

    const trainersWithPackages = await Promise.all(
      trainers.map(async (trainer) => {
        const [packages] = await connection.query(`
          SELECT 
            tp.id as assignment_id,
            p.id as package_id,
            p.name,
            p.description,
            p.total_hours,
            p.price,
            p.default_affiliate_commission,
            tp.commission_override,
            tp.is_available
          FROM trainer_packages tp
          JOIN packages p ON tp.package_id = p.id
          WHERE tp.trainer_id = ?
          ORDER BY p.name
        `, [trainer.id]);

        return {
          ...trainer,
          packages: packages || []
        };
      })
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: trainersWithPackages
    });
  } catch (error) {
    console.error('Error fetching trainers with packages:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trainers with packages',
      error: error.message
    });
  }
};

/**
 * Update trainer package assignment (mark as active/inactive)
 */
export const updateTrainerPackageAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_available } = req.body;

    if (typeof is_available !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'is_available must be a boolean'
      });
    }

    const connection = await pool.getConnection();

    await connection.query(
      `UPDATE trainer_packages SET is_available = ? WHERE id = ?`,
      [is_available, id]
    );

    connection.release();

    res.status(200).json({
      success: true,
      message: `Package assignment marked as ${is_available ? 'active' : 'inactive'}`
    });
  } catch (error) {
    console.error('Error updating trainer package assignment:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating trainer package assignment',
      error: error.message
    });
  }
};
