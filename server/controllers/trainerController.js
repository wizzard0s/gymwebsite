import pool from '../config/database.js';

// Get trainer's availability (regular + special days)
export const getTrainerAvailability = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;

    const connection = await pool.getConnection();
    
    // Get all availability (regular + special days)
    const [allAvailability] = await connection.query(
      `SELECT 
        id, day, time_blocks, is_active, notes
       FROM trainer_availability 
       WHERE trainer_id = ? AND is_active = 1
       ORDER BY day`,
      [trainerId]
    );

    // Separate regular (weekday names) from special (dates)
    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Special Day'];
    const regularSchedule = allAvailability.filter(a => weekdays.includes(a.day));
    const specialDays = allAvailability.filter(a => !weekdays.includes(a.day));

    connection.release();

    // Parse time_blocks JSON if it exists
    const processedRegular = regularSchedule.map(item => ({
      ...item,
      timeBlocks: item.time_blocks ? JSON.parse(item.time_blocks) : null
    }));

    const processedSpecial = specialDays.map(item => ({
      ...item,
      timeBlocks: item.time_blocks ? JSON.parse(item.time_blocks) : null
    }));

    res.status(200).json({
      success: true,
      data: {
        regularSchedule: processedRegular,
        specialDays: processedSpecial
      }
    });
  } catch (error) {
    console.error('Error fetching trainer availability:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching availability',
      error: error.message
    });
  }
};

// Update trainer's availability (add/update regular day schedule)
export const updateTrainerAvailability = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;
    const { day, timeBlocks, notes } = req.body;

    // Validate time blocks
    if (!timeBlocks || !Array.isArray(timeBlocks) || timeBlocks.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'timeBlocks array is required with at least one time block'
      });
    }

    if (!day) {
      return res.status(400).json({
        success: false,
        message: 'day is required'
      });
    }

    const connection = await pool.getConnection();
    
    // Check if availability already exists
    const [existing] = await connection.query(
      'SELECT id FROM trainer_availability WHERE trainer_id = ? AND day = ?',
      [trainerId, day]
    );

    let result;
    const timeBlocksJson = JSON.stringify(timeBlocks);
    
    if (existing.length > 0) {
      // Update existing
      [result] = await connection.query(
        'UPDATE trainer_availability SET time_blocks = ?, notes = ?, is_active = 1 WHERE trainer_id = ? AND day = ?',
        [timeBlocksJson, notes || null, trainerId, day]
      );
    } else {
      // Insert new
      [result] = await connection.query(
        'INSERT INTO trainer_availability (trainer_id, day, time_blocks, notes) VALUES (?, ?, ?, ?)',
        [trainerId, day, timeBlocksJson, notes || null]
      );
    }

    connection.release();

    res.status(200).json({
      success: true,
      message: 'Availability updated successfully',
      data: {
        day,
        timeBlocks,
        notes
      }
    });
  } catch (error) {
    console.error('Error updating trainer availability:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating availability',
      error: error.message
    });
  }
};

// Get trainer's slot configuration
export const getTrainerSlotConfig = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;

    const connection = await pool.getConnection();
    
    const [slotConfigs] = await connection.query(
      `SELECT 
        ts.id,
        ts.slot_id,
        s.name as slot_name,
        s.duration_minutes,
        ts.slots_per_hour,
        (ts.slots_per_hour * s.duration_minutes) as total_minutes_per_hour,
        ts.is_available
       FROM trainer_slots ts
       JOIN slots s ON ts.slot_id = s.id
       WHERE ts.trainer_id = ?
       ORDER BY s.duration_minutes`,
      [trainerId]
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: slotConfigs
    });
  } catch (error) {
    console.error('Error fetching trainer slot config:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching slot configuration',
      error: error.message
    });
  }
};

// Update trainer's slot configuration (slots per hour)
export const updateTrainerSlotConfig = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;
    const { slotId, slotsPerHour, isAvailable } = req.body;

    if (!slotId || slotsPerHour === undefined) {
      return res.status(400).json({
        success: false,
        message: 'slotId and slotsPerHour are required'
      });
    }

    if (slotsPerHour <= 0) {
      return res.status(400).json({
        success: false,
        message: 'slotsPerHour must be greater than 0'
      });
    }

    const connection = await pool.getConnection();
    
    // Get slot duration to validate
    const [slot] = await connection.query(
      'SELECT duration_minutes FROM slots WHERE id = ?',
      [slotId]
    );

    if (slot.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }

    const totalMinutes = slotsPerHour * slot[0].duration_minutes;

    if (totalMinutes > 60) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: `Invalid configuration: ${slotsPerHour} slots of ${slot[0].duration_minutes}min = ${totalMinutes}min. Maximum is 60 minutes per hour.`,
        validation: {
          slotsRequested: slotsPerHour,
          slotDuration: slot[0].duration_minutes,
          totalMinutes,
          maxAllowed: 60
        }
      });
    }

    // Update trainer slot config
    const [result] = await connection.query(
      'UPDATE trainer_slots SET slots_per_hour = ?, is_available = ? WHERE trainer_id = ? AND slot_id = ?',
      [slotsPerHour, isAvailable !== undefined ? isAvailable : true, trainerId, slotId]
    );

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Trainer slot configuration not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Slot configuration updated successfully',
      data: {
        slotId,
        slotsPerHour,
        totalMinutesPerHour: totalMinutes,
        isAvailable: isAvailable !== undefined ? isAvailable : true
      }
    });
  } catch (error) {
    console.error('Error updating trainer slot config:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating slot configuration',
      error: error.message
    });
  }
};

// Disable/enable a slot for a trainer
export const toggleTrainerSlot = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;
    const slotId = req.params.slotId;
    const { isAvailable } = req.body;

    const connection = await pool.getConnection();
    
    const [result] = await connection.query(
      'UPDATE trainer_slots SET is_available = ? WHERE trainer_id = ? AND slot_id = ?',
      [isAvailable, trainerId, slotId]
    );

    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Trainer slot not found'
      });
    }

    res.status(200).json({
      success: true,
      message: `Slot ${isAvailable ? 'enabled' : 'disabled'} successfully`,
      data: {
        slotId,
        isAvailable
      }
    });
  } catch (error) {
    console.error('Error toggling trainer slot:', error);
    res.status(500).json({
      success: false,
      message: 'Error toggling slot',
      error: error.message
    });
  }
};
// Get booking mask for a trainer and day
export const getBookingMask = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;
    const { day } = req.query;

    if (!day) {
      return res.status(400).json({
        success: false,
        message: 'day parameter is required'
      });
    }

    const connection = await pool.getConnection();
    
    const [maskData] = await connection.query(
      `SELECT hour, slots 
       FROM trainer_booking_mask 
       WHERE trainer_id = ? AND day = ?
       ORDER BY hour`,
      [trainerId, day]
    );

    connection.release();

    // Transform into the format used by frontend: { hour: [...slots] }
    const mask = {};
    maskData.forEach(row => {
      mask[row.hour] = row.slots ? JSON.parse(row.slots) : [];
    });

    res.status(200).json({
      success: true,
      data: mask
    });
  } catch (error) {
    console.error('Error fetching booking mask:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking mask',
      error: error.message
    });
  }
};

// Update booking mask for a trainer and day
export const updateBookingMask = async (req, res) => {
  try {
    const trainerId = req.params.trainerId;
    const { day, maskData } = req.body;

    if (!day || !maskData) {
      return res.status(400).json({
        success: false,
        message: 'day and maskData are required'
      });
    }

    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Delete existing mask for this day
      await connection.query(
        'DELETE FROM trainer_booking_mask WHERE trainer_id = ? AND day = ?',
        [trainerId, day]
      );

      // Insert new mask entries
      for (const hour in maskData) {
        const slots = maskData[hour];
        if (Array.isArray(slots) && slots.length > 0) {
          const slotsJson = JSON.stringify(slots);
          await connection.query(
            `INSERT INTO trainer_booking_mask (trainer_id, day, hour, slots) 
             VALUES (?, ?, ?, ?)`,
            [trainerId, day, parseInt(hour), slotsJson]
          );
        }
      }

      await connection.commit();
      connection.release();

      res.status(200).json({
        success: true,
        message: `Booking mask updated for ${day}`
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Error updating booking mask:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking mask',
      error: error.message
    });
  }
};