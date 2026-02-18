import pool from '../config/database.js';

/**
 * Get all active currencies
 */
export const getAllCurrencies = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [currencies] = await connection.query(
      'SELECT * FROM currencies WHERE is_active = 1 ORDER BY code ASC'
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: currencies
    });
  } catch (error) {
    console.error('Error fetching currencies:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching currencies',
      error: error.message
    });
  }
};

/**
 * Get currency by code
 */
export const getCurrencyByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const connection = await pool.getConnection();

    const [currencies] = await connection.query(
      'SELECT * FROM currencies WHERE code = ? AND is_active = 1',
      [code.toUpperCase()]
    );

    connection.release();

    if (currencies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Currency not found'
      });
    }

    res.status(200).json({
      success: true,
      data: currencies[0]
    });
  } catch (error) {
    console.error('Error fetching currency:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching currency',
      error: error.message
    });
  }
};

/**
 * Create new currency (admin only)
 */
export const createCurrency = async (req, res) => {
  try {
    const { code, symbol, name } = req.body;

    if (!code || !symbol || !name) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: code, symbol, name'
      });
    }

    const connection = await pool.getConnection();

    // Check if currency already exists
    const [existing] = await connection.query(
      'SELECT id FROM currencies WHERE code = ?',
      [code.toUpperCase()]
    );

    if (existing.length > 0) {
      connection.release();
      return res.status(409).json({
        success: false,
        message: 'Currency code already exists'
      });
    }

    const [result] = await connection.query(
      'INSERT INTO currencies (code, symbol, name) VALUES (?, ?, ?)',
      [code.toUpperCase(), symbol, name]
    );

    connection.release();

    res.status(201).json({
      success: true,
      message: 'Currency created successfully',
      data: {
        id: result.insertId,
        code: code.toUpperCase(),
        symbol,
        name
      }
    });
  } catch (error) {
    console.error('Error creating currency:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating currency',
      error: error.message
    });
  }
};

/**
 * Update currency (admin only)
 */
export const updateCurrency = async (req, res) => {
  try {
    const { id } = req.params;
    const { symbol, name, is_active } = req.body;

    const connection = await pool.getConnection();

    const fields = [];
    const values = [];

    if (symbol !== undefined) {
      fields.push('symbol = ?');
      values.push(symbol);
    }
    if (name !== undefined) {
      fields.push('name = ?');
      values.push(name);
    }
    if (is_active !== undefined) {
      fields.push('is_active = ?');
      values.push(is_active);
    }

    if (fields.length === 0) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);
    const query = `UPDATE currencies SET ${fields.join(', ')} WHERE id = ?`;

    await connection.query(query, values);
    connection.release();

    res.status(200).json({
      success: true,
      message: 'Currency updated successfully'
    });
  } catch (error) {
    console.error('Error updating currency:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating currency',
      error: error.message
    });
  }
};

/**
 * Deactivate currency (soft delete - admin only)
 */
export const deactivateCurrency = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    await connection.query(
      'UPDATE currencies SET is_active = 0 WHERE id = ?',
      [id]
    );

    connection.release();

    res.status(200).json({
      success: true,
      message: 'Currency deactivated successfully'
    });
  } catch (error) {
    console.error('Error deactivating currency:', error);
    res.status(500).json({
      success: false,
      message: 'Error deactivating currency',
      error: error.message
    });
  }
};

/**
 * Get currency statistics
 */
export const getCurrencyStats = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [stats] = await connection.query(`
      SELECT 
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_count,
        COUNT(CASE WHEN is_active = 0 THEN 1 END) as inactive_count,
        COUNT(*) as total_count
      FROM currencies
    `);

    connection.release();

    res.status(200).json({
      success: true,
      data: stats[0]
    });
  } catch (error) {
    console.error('Error fetching currency stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching currency statistics',
      error: error.message
    });
  }
};
