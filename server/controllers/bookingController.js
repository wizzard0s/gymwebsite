import pool from '../config/database.js';

/**
 * Get available trainers (for managers/affiliates)
 * Returns list of trainers with their availability
 */
export const getAvailableTrainers = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    const [trainers] = await connection.query(
      `SELECT DISTINCT u.id, u.username, 
              COUNT(DISTINCT ta.day) as available_days
       FROM users u
       LEFT JOIN trainer_availability ta ON u.id = ta.trainer_id AND ta.is_active = 1
       WHERE u.type = 'trainer' AND u.is_active = 1
       GROUP BY u.id, u.username
       ORDER BY u.username`
    );

    connection.release();

    res.status(200).json({
      success: true,
      data: trainers
    });
  } catch (error) {
    console.error('Error fetching available trainers:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trainers',
      error: error.message
    });
  }
};

/**
 * Get available dates (months/days) for a trainer
 * Returns all dates where the trainer has availability
 */
export const getAvailableDatesForTrainer = async (req, res) => {
  try {
    const { trainerId } = req.params;
    const connection = await pool.getConnection();

    // Get trainer's regular availability
    const [availability] = await connection.query(
      `SELECT day, time_blocks 
       FROM trainer_availability 
       WHERE trainer_id = ? AND is_active = 1
       ORDER BY 
         CASE day
           WHEN 'Monday' THEN 1
           WHEN 'Tuesday' THEN 2
           WHEN 'Wednesday' THEN 3
           WHEN 'Thursday' THEN 4
           WHEN 'Friday' THEN 5
           WHEN 'Saturday' THEN 6
           WHEN 'Sunday' THEN 7
           ELSE 8
         END`,
      [trainerId]
    );

    connection.release();

    if (availability.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No availability found for this trainer'
      });
    }

    // Parse time blocks and organize by weekday/special days
    const regularDays = [];
    const specialDays = [];
    const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    availability.forEach(item => {
      const timeBlocks = JSON.parse(item.time_blocks || '[]');
      if (weekdayNames.includes(item.day)) {
        regularDays.push({
          day: item.day,
          timeBlocks
        });
      } else {
        specialDays.push({
          day: item.day,
          timeBlocks
        });
      }
    });

    res.status(200).json({
      success: true,
      data: {
        regularDays,
        specialDays
      }
    });
  } catch (error) {
    console.error('Error fetching available dates:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching available dates',
      error: error.message
    });
  }
};

/**
 * Get available slots for a trainer on a specific date
 * Applies booking mask and returns available time slots
 */
export const getAvailableSlotsForDate = async (req, res) => {
  try {
    const { trainerId } = req.params;
    const { date } = req.query;

    console.log(`=== getAvailableSlotsForDate called ===`);
    console.log(`trainerId: ${trainerId}, date: ${date}`);

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'date parameter is required'
      });
    }

    const connection = await pool.getConnection();

    // Parse date to get day of week
    const bookingDate = new Date(date);
    const dayOfWeek = bookingDate.toLocaleDateString('en-US', { weekday: 'long' });

    console.log(`Parsed date: ${bookingDate.toISOString()}, day of week: ${dayOfWeek}`);

    // Try to get special day availability first (exact date match)
    const [specialDay] = await connection.query(
      `SELECT time_blocks FROM trainer_availability 
       WHERE trainer_id = ? AND day = ? AND is_active = 1`,
      [trainerId, date]
    );

    console.log(`Special day availability: ${specialDay.length} records`);

    // Fall back to regular weekday
    const [regularDay] = await connection.query(
      `SELECT time_blocks FROM trainer_availability 
       WHERE trainer_id = ? AND day = ? AND is_active = 1`,
      [trainerId, dayOfWeek]
    );

    console.log(`Regular day (${dayOfWeek}) availability: ${regularDay.length} records`);

    const availability = specialDay.length > 0 ? specialDay[0] : regularDay[0];

    if (!availability) {
      console.log('No availability found for trainer on this date/day');
      connection.release();
      return res.status(404).json({
        success: false,
        message: `No availability found for trainer on ${dayOfWeek}. Please set up availability in the Availability tab.`
      });
    }

    // Get booking mask for this day type (regular day pattern)
    const [maskData] = await connection.query(
      `SELECT hour, slots FROM trainer_booking_mask 
       WHERE trainer_id = ? AND day = ?
       ORDER BY hour`,
      [trainerId, dayOfWeek]
    );

    console.log(`Booking mask records for ${dayOfWeek}: ${maskData.length}`);

    // If no mask data, try to get the first available mask as default
    if (maskData.length === 0) {
      console.log(`No booking mask configured for trainer ${trainerId} on ${dayOfWeek}`);
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'No slot configuration for this day. Please configure slots in the Slot Configuration tab.'
      });
    }

    // Get existing bookings for this date to avoid double-booking
    const [bookings] = await connection.query(
      `SELECT slot_start_time, slot_end_time FROM bookings
       WHERE trainer_id = ? AND booking_date = ? AND status != 'no_show'`,
      [trainerId, date]
    );

    console.log(`Existing bookings for ${date}: ${bookings.length}`);

    connection.release();

    // Parse time blocks and create slots based on booking mask
    let timeBlocks = [];
    try {
      timeBlocks = JSON.parse(availability.time_blocks);
      console.log(`Parsed time blocks: ${JSON.stringify(timeBlocks)}`);
    } catch (e) {
      console.error('Error parsing time blocks:', e);
      return res.status(400).json({
        success: false,
        message: 'Error parsing trainer availability'
      });
    }

    const availableSlots = [];
    const bookedTimes = new Set(bookings.map(b => b.slot_start_time));

    console.log(`Processing ${timeBlocks.length} time blocks...`);

    timeBlocks.forEach((block, blockIdx) => {
      try {
        const [startHour, startMinute] = block.start.split(':').map(Number);
        const [endHour, endMinute] = block.end.split(':').map(Number);

        console.log(`Block ${blockIdx}: ${block.start} to ${block.end} (hours ${startHour} to ${endHour})`);

        // Generate slots for each hour in this block
        for (let hour = startHour; hour < endHour; hour++) {
          const hourMask = maskData.find(m => m.hour === hour);
          if (!hourMask) {
            console.log(`  Hour ${hour}: No mask data found`);
            continue;
          }

          let slotSequence = [];
          try {
            slotSequence = JSON.parse(hourMask.slots || '[]');
            console.log(`  Hour ${hour}: Found ${slotSequence.length} slots in sequence`);
          } catch (e) {
            console.error(`Error parsing slots for hour ${hour}:`, e);
            continue;
          }

          if (slotSequence.length === 0) {
            console.log(`  Hour ${hour}: Empty slot sequence`);
            continue;
          }

          // Generate slots from sequence
          let currentMinute = 0;
          slotSequence.forEach((slot, slotIdx) => {
            const slotDuration = slot.duration || 20; // Default 20 minutes
            const startMinuteSlot = currentMinute;
            const endMinuteSlot = currentMinute + slotDuration;

            const startTime = `${String(hour).padStart(2, '0')}:${String(startMinuteSlot).padStart(2, '0')}`;
            const endTime = `${String(hour).padStart(2, '0')}:${String(endMinuteSlot).padStart(2, '0')}`;

            // Check if slot is already booked
            if (!bookedTimes.has(startTime)) {
              availableSlots.push({
                startTime,
                endTime,
                duration: slotDuration
              });
              console.log(`    Slot ${slotIdx} at ${startTime}-${endTime}: AVAILABLE`);
            } else {
              console.log(`    Slot ${slotIdx} at ${startTime}-${endTime}: BOOKED`);
            }

            currentMinute = endMinuteSlot;
          });
        }
      } catch (e) {
        console.error(`Error processing block ${blockIdx}:`, block, e);
      }
    });

    console.log(`Total available slots generated: ${availableSlots.length}`);

    res.status(200).json({
      success: true,
      data: availableSlots
    });
  } catch (error) {
    console.error('=== ERROR in getAvailableSlotsForDate ===');
    console.error('Error object:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Error fetching available slots',
      error: error.message,
      details: error.stack
    });
  }
};

/**
 * Create a new booking
 * Requires: trainer_id, booking_date, slot_start_time, slot_end_time, slot_duration_minutes, member_name, member_phone, member_email (optional)
 */
export const createBooking = async (req, res) => {
  try {
    const userId = req.user?.id; // From auth middleware
    const userType = req.user?.type; // 'trainer', 'manager', or 'affiliate'
    
    const {
      trainerId,
      bookingDate,
      slotStartTime,
      slotEndTime,
      slotDurationMinutes,
      memberName,
      memberPhone,
      memberEmail,
      notes
    } = req.body;

    // Validation
    if (!trainerId || !bookingDate || !slotStartTime || !slotEndTime || !slotDurationMinutes || !memberName || !memberPhone) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: trainerId, bookingDate, slotStartTime, slotEndTime, slotDurationMinutes, memberName, memberPhone'
      });
    }

    // Trainers can only book for themselves
    if (userType === 'trainer' && parseInt(trainerId) !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Trainers can only create bookings for themselves'
      });
    }

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Check if slot is already booked
      const [existing] = await connection.query(
        `SELECT id FROM bookings 
         WHERE trainer_id = ? AND booking_date = ? AND slot_start_time = ? AND status != 'no_show'`,
        [trainerId, bookingDate, slotStartTime]
      );

      if (existing.length > 0) {
        throw new Error('This time slot is already booked');
      }

      // Create booking
      const [result] = await connection.query(
        `INSERT INTO bookings (
          trainer_id, member_name, member_phone, member_email, 
          booking_date, slot_start_time, slot_end_time, slot_duration_minutes,
          status, notes, created_by_id, created_by_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          trainerId,
          memberName,
          memberPhone,
          memberEmail || null,
          bookingDate,
          slotStartTime,
          slotEndTime,
          slotDurationMinutes,
          'pending',
          notes || null,
          userId,
          userType
        ]
      );

      await connection.commit();
      connection.release();

      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: {
          bookingId: result.insertId,
          trainerId,
          bookingDate,
          slotStartTime,
          slotEndTime,
          memberName,
          memberPhone,
          status: 'pending'
        }
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error creating booking',
      error: error.message
    });
  }
};

/**
 * Get bookings (with role-based filtering)
 * Trainers see only their own bookings
 * Managers/Affiliates can see bookings they created
 */
export const getBookings = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userType = req.user?.type;
    const { trainerId, from, to } = req.query;

    const connection = await pool.getConnection();

    let query = 'SELECT * FROM bookings WHERE 1=1';
    let params = [];

    // Role-based filtering
    if (userType === 'trainer') {
      query += ' AND trainer_id = ?';
      params.push(userId);
    } else if (trainerId) {
      query += ' AND trainer_id = ?';
      params.push(trainerId);
    }

    // Date range filtering
    if (from) {
      query += ' AND booking_date >= ?';
      params.push(from);
    }
    if (to) {
      query += ' AND booking_date <= ?';
      params.push(to);
    }

    query += ' ORDER BY booking_date DESC, slot_start_time DESC';

    const [bookings] = await connection.query(query, params);
    connection.release();

    res.status(200).json({
      success: true,
      data: bookings
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

/**
 * Update booking status
 * Only managers/trainers can approve/complete/mark as no-show
 */
export const updateBookingStatus = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userType = req.user?.type;
    const { bookingId } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'approved', 'completed', 'no_show'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const connection = await pool.getConnection();

    // Get the booking
    const [bookings] = await connection.query(
      'SELECT * FROM bookings WHERE id = ?',
      [bookingId]
    );

    if (bookings.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    // Authorization: only the trainer or manager can update
    if (userType === 'trainer' && booking.trainer_id !== userId) {
      connection.release();
      return res.status(403).json({
        success: false,
        message: 'You can only update bookings for yourself'
      });
    }

    // Update the booking
    let updateQuery = 'UPDATE bookings SET status = ?';
    let params = [status];

    if (status === 'approved') {
      updateQuery += ', approved_by_id = ?, approved_date = NOW()';
      params.push(userId);
    } else if (status === 'completed') {
      updateQuery += ', completed_date = NOW()';
    }

    updateQuery += ' WHERE id = ?';
    params.push(bookingId);

    await connection.query(updateQuery, params);
    connection.release();

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}`,
      data: {
        bookingId: parseInt(bookingId),
        status
      }
    });
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking status',
      error: error.message
    });
  }
};

/**
 * Delete a booking (only if pending)
 */
export const deleteBooking = async (req, res) => {
  try {
    const userId = req.user?.id;
    const userType = req.user?.type;
    const { bookingId } = req.params;

    const connection = await pool.getConnection();

    // Get the booking
    const [bookings] = await connection.query(
      'SELECT * FROM bookings WHERE id = ?',
      [bookingId]
    );

    if (bookings.length === 0) {
      connection.release();
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    // Can only delete pending bookings
    if (booking.status !== 'pending') {
      connection.release();
      return res.status(400).json({
        success: false,
        message: 'Can only delete pending bookings'
      });
    }

    // Authorization
    if (userType === 'trainer' && booking.trainer_id !== userId) {
      connection.release();
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own bookings'
      });
    }

    // Delete the booking
    await connection.query('DELETE FROM bookings WHERE id = ?', [bookingId]);
    connection.release();

    res.status(200).json({
      success: true,
      message: 'Booking deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting booking:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting booking',
      error: error.message
    });
  }
};
