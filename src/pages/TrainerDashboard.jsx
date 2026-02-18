import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import HourSlotEditor from '../components/HourSlotEditor';
import '../styles/TrainerDashboard.css';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Special Day'];

function TrainerDashboard() {
  const { user, token: authToken } = useAuth();
  const [availability, setAvailability] = useState([]);
  const [slotConfigs, setSlotConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('availability');
  const [selectedDay, setSelectedDay] = useState(null);
  const [formData, setFormData] = useState({
    startTime1: '', endTime1: '',
    startTime2: '', endTime2: '',
    startTime3: '', endTime3: '',
    startTime4: '', endTime4: '',
    notes: ''
  });
  const [slotFormData, setSlotFormData] = useState({
    slotId: null,
    slotsPerHour: 1
  });
  const [bookingMask, setBookingMask] = useState({}); // Format: { dayType: { hour: slotsCount } }
  const [selectedDayForMask, setSelectedDayForMask] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dateStates, setDateStates] = useState({}); // Format: { dateStr: 'available' | 'special' | null }
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth() + 1);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [bookings, setBookings] = useState([]);
  const [token, setToken] = useState('');
  const [addBookingForm, setAddBookingForm] = useState({
    memberName: '',
    memberPhone: '',
    memberEmail: '',
    notes: ''
  });
  const [availableDatesForBooking, setAvailableDatesForBooking] = useState(new Set());
  const [selectedDateForBooking, setSelectedDateForBooking] = useState(null);
  const [availableSlotsForBooking, setAvailableSlotsForBooking] = useState([]);
  const [selectedSlotForBooking, setSelectedSlotForBooking] = useState(null);

  useEffect(() => {
    setToken(authToken);
  }, [authToken]);

  useEffect(() => {
    if (user?.type === 'trainer') {
      fetchTrainerData();
      if (token) fetchBookings();
    }
  }, [user, token]);

  const fetchTrainerData = async () => {
    try {
      setLoading(true);
      setError('');

      const [availRes, slotsRes] = await Promise.all([
        fetch(`http://localhost:5000/api/trainers/${user.id}/availability`),
        fetch(`http://localhost:5000/api/trainers/${user.id}/slots`)
      ]);

      if (!availRes.ok || !slotsRes.ok) {
        throw new Error('Failed to fetch trainer data');
      }

      const availData = await availRes.json();
      const slotsData = await slotsRes.json();

      setAvailability(availData.data.regularSchedule || []);
      setSlotConfigs(slotsData.data || []);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching trainer data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      if (!token) return;
      const response = await fetch(`http://localhost:5000/api/bookings?trainerId=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load bookings');
      const data = await response.json();
      setBookings(data.data || []);
    } catch (err) {
      console.error('Error loading bookings:', err);
    }
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (!response.ok) throw new Error('Failed to update booking status');
      setMessage(`Booking status updated to ${newStatus}`);
      fetchBookings();
    } catch (err) {
      setError(`Error updating booking: ${err.message}`);
    }
  };

  const loadAvailableBookingDates = async () => {
    try {
      setError('');
      setMessage('');
      console.log('Loading available booking dates for trainer:', user.id);
      
      const response = await fetch(
        `http://localhost:5000/api/bookings/trainers/${user.id}/dates`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to load availability');
      }
      
      const data = await response.json();
      console.log('Available dates response:', data);
      
      // Mark available dates
      const availableDates = new Set();
      const today = new Date();
      for (let i = 0; i < 90; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        if (data.data.regularDays.some(d => d.day === dayName)) {
          const dateStr = date.toISOString().split('T')[0];
          availableDates.add(dateStr);
        }
      }
      data.data.specialDays?.forEach(day => {
        availableDates.add(day.day);
      });
      
      console.log(`Found ${availableDates.size} available dates`);
      setAvailableDatesForBooking(availableDates);
      setMessage(`Found ${availableDates.size} available dates. Click a date to see time slots.`);
    } catch (err) {
      console.error('Error loading available dates:', err);
      setError(`Error loading available dates: ${err.message}`);
      setAvailableDatesForBooking(new Set());
    }
  };

  const loadSlotsForBookingDate = async (date) => {
    try {
      setError('');
      console.log('Loading slots for date:', date, 'trainer:', user.id);
      
      const response = await fetch(
        `http://localhost:5000/api/bookings/trainers/${user.id}/slots?date=${date}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const data = await response.json();
      console.log('Slots response:', data);
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load slots');
      }
      
      if (!data.success) {
        throw new Error(data.message || 'Server returned error');
      }
      
      if (!data.data || data.data.length === 0) {
        setError('No available slots for this date');
        setAvailableSlotsForBooking([]);
        return;
      }
      
      setAvailableSlotsForBooking(data.data);
      setMessage(`Found ${data.data.length} available slots`);
    } catch (err) {
      console.error('Error loading slots:', err);
      setError(`Error loading slots: ${err.message}`);
      setAvailableSlotsForBooking([]);
    }
  };

  const submitNewBooking = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!addBookingForm.memberName || !addBookingForm.memberPhone) {
      setError('Name and phone number are required');
      return;
    }

    if (!selectedSlotForBooking) {
      setError('Please select a time slot');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trainerId: user.id,
          bookingDate: selectedDateForBooking,
          slotStartTime: selectedSlotForBooking.startTime,
          slotEndTime: selectedSlotForBooking.endTime,
          slotDurationMinutes: selectedSlotForBooking.duration,
          memberName: addBookingForm.memberName,
          memberPhone: addBookingForm.memberPhone,
          memberEmail: addBookingForm.memberEmail || null,
          notes: addBookingForm.notes || null
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message);
      }

      const data = await response.json();
      setMessage(`✓ Booking created! ID: ${data.data.bookingId}`);
      setAddBookingForm({ memberName: '', memberPhone: '', memberEmail: '', notes: '' });
      setSelectedSlotForBooking(null);
      setSelectedDateForBooking(null);
      setAvailableSlotsForBooking([]);
      fetchBookings();
    } catch (err) {
      setError(`Booking failed: ${err.message}`);
    }
  };

  const handleAvailabilityChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    if (!selectedDay) {
      setError('Please select a day');
      return;
    }

    // Check that at least one time block is filled
    const blocks = [
      { start: formData.startTime1, end: formData.endTime1 },
      { start: formData.startTime2, end: formData.endTime2 },
      { start: formData.startTime3, end: formData.endTime3 },
      { start: formData.startTime4, end: formData.endTime4 }
    ];

    const filledBlocks = blocks.filter(b => b.start && b.end);
    if (filledBlocks.length === 0) {
      setError('Please set at least one time block');
      return;
    }

    // Validate times are in 15-minute increments and ordering
    for (let i = 0; i < filledBlocks.length; i++) {
      const block = filledBlocks[i];
      const [startH, startM] = block.start.split(':').map(Number);
      const [endH, endM] = block.end.split(':').map(Number);

      if (startM % 15 !== 0 || endM % 15 !== 0) {
        setError(`Block ${i + 1}: Times must be in 15-minute increments`);
        return;
      }

      if (block.start >= block.end) {
        setError(`Block ${i + 1}: Start time must be before end time`);
        return;
      }

      // Check if next block start is after this block end
      if (i < filledBlocks.length - 1) {
        if (filledBlocks[i + 1].start < block.end) {
          setError(`Block ${i + 2}: Start time must be after or equal to previous block's end time`);
          return;
        }
      }
    }

    try {
      setError('');
      const response = await fetch(`http://localhost:5000/api/trainers/${user.id}/availability`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: selectedDay,
          timeBlocks: filledBlocks,
          notes: formData.notes || null
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message);
      }

      setMessage('Availability updated successfully');
      setFormData({ startTime1: '', endTime1: '', startTime2: '', endTime2: '', startTime3: '', endTime3: '', startTime4: '', endTime4: '', notes: '' });
      setSelectedDay(null);
      await fetchTrainerData();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSlotChange = (e) => {
    const { name, value } = e.target;
    setSlotFormData(prev => ({
      ...prev,
      [name]: name === 'slotsPerHour' ? parseInt(value) : value
    }));
  };

  const handleUpdateSlotConfig = async (slotId) => {
    if (!slotFormData.slotsPerHour || slotFormData.slotsPerHour <= 0) {
      setError('Slots per hour must be greater than 0');
      return;
    }

    try {
      setError('');
      const response = await fetch(
        `http://localhost:5000/api/trainers/${user.id}/slots/${slotId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotId,
            slotsPerHour: slotFormData.slotsPerHour
          })
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message);
      }

      const data = await response.json();
      setMessage(`Slot updated: ${data.data.totalMinutesPerHour} minutes per hour`);
      setSlotFormData({ slotId: null, slotsPerHour: 1 });
      await fetchTrainerData();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCalendarDateClick = (day, month = null, year = null) => {
    const targetMonth = month || calendarMonth;
    const targetYear = year || calendarYear;
    const dateStr = `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    setDateStates(prev => {
      const currentState = prev[dateStr];
      let newState;
      
      // Cycle: null -> 'available' -> 'special' -> null
      if (!currentState) {
        newState = 'available';
      } else if (currentState === 'available') {
        newState = 'special';
      } else {
        newState = null;
      }
      
      return {
        ...prev,
        [dateStr]: newState
      };
    });
  };

  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month - 1, 1).getDay();
  };

  const isDatePast = (year, month, day) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(year, month - 1, day);
    return checkDate < today;
  };

  const renderSingleMonth = (month, year) => {
    const daysInMonth = getDaysInMonth(month, year);
    const firstDay = getFirstDayOfMonth(month, year);
    const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'short', year: 'numeric' });
    
    const days = [];
    
    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-empty"></div>);
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const state = dateStates[dateStr] || null;
      const isPast = isDatePast(year, month, day);
      
      let title = isPast ? 'Past date' : 'Click to cycle: Available → Special → None';
      
      days.push(
        <button
          key={day}
          type="button"
          className={`calendar-day ${state ? state : ''} ${isPast ? 'past' : ''}`}
          onClick={() => !isPast && handleCalendarDateClick(day, month, year)}
          disabled={isPast}
          title={title}
        >
          {day}
        </button>
      );
    }
    
    return (
      <div className="calendar-month">
        <div className="calendar-month-header">{monthName}</div>
        <div className="calendar-weekdays">
          <div>S</div>
          <div>M</div>
          <div>T</div>
          <div>W</div>
          <div>T</div>
          <div>F</div>
          <div>S</div>
        </div>
        <div className="calendar-days">
          {days}
        </div>
      </div>
    );
  };

  const renderCalendar = () => {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    let nextMonth = calendarMonth + 1;
    let nextYear = calendarYear;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }

    return (
      <div className="calendar-container">
        <div className="calendar-legend">
          <div className="legend-item">
            <div className="legend-box" style={{background: 'white', border: '1px solid #ddd'}}></div>
            <span className="legend-text">None</span>
          </div>
          <div className="legend-item">
            <div className="legend-box available"></div>
            <span className="legend-text">Available</span>
          </div>
          <div className="legend-item">
            <div className="legend-box special"></div>
            <span className="legend-text">Special Day</span>
          </div>
        </div>
        <div className="calendar-wrapper">
          {renderSingleMonth(calendarMonth, calendarYear)}
          {renderSingleMonth(nextMonth, nextYear)}
        </div>
      </div>
    );
  };

  const handleBookingMaskChange = (hour, slotId, operation) => {
    setBookingMask(prev => {
      const dayMask = prev[selectedDayForMask] || {};
      const hourSlots = dayMask[hour] || {};
      const currentCount = hourSlots[slotId] || 0;

      const slot = slotConfigs.find(s => s.slot_id === slotId);
      if (!slot) return prev;

      let newCount = currentCount;
      if (operation === 'increment') {
        newCount = currentCount + 1;
      } else if (operation === 'decrement') {
        newCount = Math.max(0, currentCount - 1);
      }

      // Validate total doesn't exceed 60 minutes
      const currentTotalMinutes = Object.entries(hourSlots).reduce((sum, [sid, count]) => {
        const s = slotConfigs.find(x => x.slot_id === parseInt(sid));
        return sum + (s?.duration_minutes || 0) * count;
      }, 0);

      const newTotalMinutes = currentTotalMinutes - (currentCount * slot.duration_minutes) + (newCount * slot.duration_minutes);

      if (newTotalMinutes > 60) {
        setError(`Cannot add: ${newCount}×${slot.duration_minutes}min would total ${newTotalMinutes} minutes (max 60)`);
        return prev;
      }

      setError('');
      return {
        ...prev,
        [selectedDayForMask]: {
          ...dayMask,
          [hour]: {
            ...hourSlots,
            [slotId]: newCount
          }
        }
      };
    });
  };

  const getTotalMinutesForHour = (hour) => {
    const maskForDay = bookingMask[selectedDayForMask] || {};
    const hourSlots = maskForDay[hour] || {};
    return Object.entries(hourSlots).reduce((sum, [slotId, count]) => {
      const slot = slotConfigs.find(s => s.slot_id === parseInt(slotId));
      return sum + (slot?.duration_minutes || 0) * count;
    }, 0);
  };

  const loadBookingMask = async (dayName) => {
    try {
      const response = await fetch(`http://localhost:5000/api/trainers/${user.id}/booking-mask?day=${dayName}`);
      if (!response.ok) {
        // If no mask exists yet, just use empty
        setBookingMask(prev => ({
          ...prev,
          [dayName]: {}
        }));
        return;
      }
      const data = await response.json();
      setBookingMask(prev => ({
        ...prev,
        [dayName]: data.data
      }));
    } catch (err) {
      console.error('Error loading booking mask:', err);
      // Initialize empty mask if there's an error
      setBookingMask(prev => ({
        ...prev,
        [dayName]: {}
      }));
    }
  };

  const handleSelectDayForMask = (day) => {
    setSelectedDayForMask(day);
    loadBookingMask(day);
  };

  const saveBookingMask = async () => {
    try {
      setError('');
      const response = await fetch(`http://localhost:5000/api/trainers/${user.id}/booking-mask`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: selectedDayForMask,
          maskData: bookingMask[selectedDayForMask] || {}
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message);
      }

      setMessage(`Booking mask saved for ${selectedDayForMask}`);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(`Failed to save booking mask: ${err.message}`);
    }
  };

  const renderBookingMask = () => {
    const maskForDay = bookingMask[selectedDayForMask] || {};
    const dayAvailability = availability.find(a => a.day === selectedDayForMask);
    let availableHours = [];

    if (dayAvailability) {
      // Get hours from time blocks
      if (dayAvailability.timeBlocks && Array.isArray(dayAvailability.timeBlocks)) {
        dayAvailability.timeBlocks.forEach(block => {
          const startHour = parseInt(block.start.substring(0, 2));
          const endHour = parseInt(block.end.substring(0, 2));
          for (let h = startHour; h < endHour; h++) {
            if (!availableHours.includes(h)) {
              availableHours.push(h);
            }
          }
        });
        availableHours.sort((a, b) => a - b);
      }
    }

    if (availableHours.length === 0) {
      return (
        <div className="booking-mask">
          <div className="mask-header">
            <h3>Slot Sequence - {selectedDayForMask}</h3>
          </div>
          <p className="no-availability">No availability set for {selectedDayForMask}. Please set availability first.</p>
        </div>
      );
    }

    return (
      <div className="booking-mask">
        <div className="mask-header">
          <h3>Slot Sequence - {selectedDayForMask}</h3>
          {dayAvailability && (
            <p className="availability-range">
              {dayAvailability.timeBlocks && Array.isArray(dayAvailability.timeBlocks) && (
                <>
                  {dayAvailability.timeBlocks.map((block, idx) => (
                    <span key={idx}>
                      {block.start.substring(0, 5)} - {block.end.substring(0, 5)}
                      {idx < dayAvailability.timeBlocks.length - 1 && ' | '}
                    </span>
                  ))}
                </>
              )}
            </p>
          )}
        </div>
        <div className="hour-editors">
          {availableHours.map(hour => (
            <HourSlotEditor
              key={hour}
              hour={hour}
              slots={maskForDay[hour] || []}
              onUpdate={(slots) => {
                setBookingMask(prev => ({
                  ...prev,
                  [selectedDayForMask]: {
                    ...prev[selectedDayForMask],
                    [hour]: slots
                  }
                }));
                setError('');
              }}
              slotConfigs={slotConfigs}
            />
          ))}
        </div>
        <button 
          type="button"
          className="save-btn"
          onClick={saveBookingMask}
        >
          Save Booking Mask
        </button>
      </div>
    );
  };

  if (!user || user.type !== 'trainer') {
    return (
      <div className="trainer-dashboard">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>This page is only available for trainers.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="trainer-dashboard loading">Loading your configuration...</div>;
  }

  return (
    <div className="trainer-dashboard">
      <div className="trainer-header">
        <h1>👨‍🏫 Trainer Dashboard</h1>
        <p>Welcome, {user.username}</p>
      </div>

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'availability' ? 'active' : ''}`}
          onClick={() => setActiveTab('availability')}
        >
          📅 Availability
        </button>
        <button
          className={`tab-btn ${activeTab === 'slots' ? 'active' : ''}`}
          onClick={() => setActiveTab('slots')}
        >
          ⏱️ Slot Configuration
        </button>
        <button
          className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('bookings');
          }}
        >
          📋 My Bookings
        </button>
        <button
          className={`tab-btn ${activeTab === 'add-booking' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('add-booking');
            loadAvailableBookingDates();
          }}
        >
          ➕ Add Booking
        </button>
      </div>

      {message && <div className="success-message">{message}</div>}
      {error && <div className="error-message">{error}</div>}

      {/* Availability Tab */}
      {activeTab === 'availability' && (
        <div className="tab-content">
          <div className="section">
            <h2>Availability</h2>
            <p className="section-desc">Set your working hours for each day of the week</p>

            {availability.length > 0 && (
              <div className="current-schedule">
                <h3>Schedule:</h3>
                <div className="schedule-grid">
                  {availability.map(slot => {
                    const blocks = slot.timeBlocks && Array.isArray(slot.timeBlocks) ? slot.timeBlocks : [];
                    return (
                      <div key={slot.id} className="schedule-card">
                        <div className="schedule-day">{slot.day}</div>
                        <div className="schedule-time">
                          {blocks.map((b, idx) => (
                            <div key={idx}>{b.start.substring(0, 5)} - {b.end.substring(0, 5)}</div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleAddAvailability} className="availability-form">
              <div className="day-selector">
                <label>Days:</label>
                <div className="day-buttons">
                  {days.map(day => {
                    const hasDay = availability.some(a => a.day === day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`day-btn ${selectedDay === day ? 'selected' : ''} ${hasDay ? 'has-schedule' : ''}`}
                        onClick={() => {
                          if (selectedDay === day) {
                            setSelectedDay(null);
                          } else {
                            setSelectedDay(day);
                            const existing = availability.find(a => a.day === day);
                            if (existing) {
                              // Use time blocks
                              const blocks = Array.isArray(existing.timeBlocks) ? existing.timeBlocks : [];
                              const newFormData = { notes: existing.notes || '' };
                              blocks.forEach((block, idx) => {
                                if (idx < 4) {
                                  newFormData[`startTime${idx + 1}`] = block.start ? block.start.substring(0, 5) : '';
                                  newFormData[`endTime${idx + 1}`] = block.end ? block.end.substring(0, 5) : '';
                                }
                              });
                              // Fill empty blocks
                              for (let i = blocks.length; i < 4; i++) {
                                newFormData[`startTime${i + 1}`] = '';
                                newFormData[`endTime${i + 1}`] = '';
                              }
                              setFormData(newFormData);
                            } else {
                              setFormData({ startTime1: '', endTime1: '', startTime2: '', endTime2: '', startTime3: '', endTime3: '', startTime4: '', endTime4: '', notes: '' });

                            }
                          }
                        }}
                        title={hasDay ? 'Click to edit' : 'Click to add'}
                      >
                        {day.substring(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedDay && (
                <div className="time-inputs">
                  <h3>Time Blocks for {selectedDay}</h3>
                  {[1, 2, 3, 4].map(blockNum => (
                    <div key={blockNum} className="time-block">
                      <label className="block-label">Block {blockNum} <span className="optional">(optional)</span></label>
                      <div className="time-row">
                        <div className="time-group">
                          <label>Start</label>
                          <input
                            type="time"
                            value={formData[`startTime${blockNum}`]}
                            onChange={(e) => setFormData(prev => ({ ...prev, [`startTime${blockNum}`]: e.target.value }))}
                          />
                        </div>
                        <div className="time-group">
                          <label>End</label>
                          <input
                            type="time"
                            value={formData[`endTime${blockNum}`]}
                            onChange={(e) => setFormData(prev => ({ ...prev, [`endTime${blockNum}`]: e.target.value }))}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  <input
                    type="text"
                    placeholder="Notes (optional)"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="notes-input"
                  />
                  <button type="submit" className="save-btn">Save {selectedDay}</button>
                </div>
              )}

              {renderCalendar()}
            </form>
          </div>
        </div>
      )}

      {/* Slots Tab */}
      {activeTab === 'slots' && (
        <div className="tab-content">
          <div className="section">
            <h2>Booking Mask - Slots Per Hour</h2>
            <p className="section-desc">Configure available slots for each hour of each day</p>

            <div className="day-selector">
              <label>Select Day Type:</label>
              <div className="day-buttons">
                {days.map(day => (
                  <button
                    key={day}
                    type="button"
                    className={`day-btn ${selectedDayForMask === day ? 'selected' : ''}`}
                    onClick={() => handleSelectDayForMask(day)}
                  >
                    {day.substring(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            {selectedDayForMask && renderBookingMask()}
          </div>
        </div>
      )}

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="tab-content">
          <div className="section">
            <h2>📋 My Bookings</h2>
            {bookings.length === 0 ? (
              <p className="no-data">No bookings yet</p>
            ) : (
              <div className="bookings-list">
                {bookings.map((booking) => (
                  <div key={booking.id} className="booking-card">
                    <div className="booking-header">
                      <div>
                        <h3>{booking.member_name}</h3>
                        <p className="booking-date">
                          {new Date(booking.booking_date).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}{' '}
                          at {booking.slot_start_time}
                        </p>
                      </div>
                      <span className={`status-badge status-${booking.status}`}>
                        {booking.status}
                      </span>
                    </div>
                    <div className="booking-details">
                      <p><strong>Phone:</strong> {booking.member_phone}</p>
                      {booking.member_email && (
                        <p><strong>Email:</strong> {booking.member_email}</p>
                      )}
                      {booking.notes && (
                        <p><strong>Notes:</strong> {booking.notes}</p>
                      )}
                      <p><strong>Duration:</strong> {booking.slot_duration_minutes} minutes</p>
                    </div>
                    {booking.status === 'pending' && (
                      <div className="booking-actions">
                        <button
                          className="btn-approve"
                          onClick={() => updateBookingStatus(booking.id, 'approved')}
                        >
                          ✓ Approve
                        </button>
                        <button
                          className="btn-decline"
                          onClick={() => updateBookingStatus(booking.id, 'no_show')}
                        >
                          ✗ Decline
                        </button>
                      </div>
                    )}
                    {booking.status === 'approved' && (
                      <div className="booking-actions">
                        <button
                          className="btn-complete"
                          onClick={() => updateBookingStatus(booking.id, 'completed')}
                        >
                          ✓ Mark Completed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Booking Tab */}
      {activeTab === 'add-booking' && (
        <div className="tab-content">
          <div className="section">
            <h2>➕ Create a New Booking</h2>
            <form onSubmit={submitNewBooking} className="booking-form">
              {/* Member Details */}
              <div className="form-group">
                <label>Member Name *</label>
                <input
                  type="text"
                  name="memberName"
                  value={addBookingForm.memberName}
                  onChange={(e) => setAddBookingForm({ ...addBookingForm, memberName: e.target.value })}
                  placeholder="Enter member name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  name="memberPhone"
                  value={addBookingForm.memberPhone}
                  onChange={(e) => setAddBookingForm({ ...addBookingForm, memberPhone: e.target.value })}
                  placeholder="Enter phone number"
                  required
                />
              </div>

              <div className="form-group">
                <label>Email (Optional)</label>
                <input
                  type="email"
                  name="memberEmail"
                  value={addBookingForm.memberEmail}
                  onChange={(e) => setAddBookingForm({ ...addBookingForm, memberEmail: e.target.value })}
                  placeholder="Enter email address"
                />
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea
                  name="notes"
                  value={addBookingForm.notes}
                  onChange={(e) => setAddBookingForm({ ...addBookingForm, notes: e.target.value })}
                  placeholder="Any special notes for this booking"
                  rows="3"
                />
              </div>

              {/* Date Selection */}
              <div className="form-section">
                <h3>Select Date</h3>
                {availableDatesForBooking.size === 0 ? (
                  <p className="no-data">No available dates</p>
                ) : (
                  <div className="date-grid">
                    {Array.from(availableDatesForBooking).sort().map((dateStr) => {
                      const date = new Date(dateStr);
                      const isSelected = selectedDateForBooking === dateStr;
                      const isPast = date < new Date();
                      return (
                        <button
                          key={dateStr}
                          type="button"
                          className={`date-btn ${isSelected ? 'selected' : ''} ${isPast ? 'past' : ''}`}
                          onClick={() => {
                            setSelectedDateForBooking(dateStr);
                            setSelectedSlotForBooking(null);
                            loadSlotsForBookingDate(dateStr);
                          }}
                          disabled={isPast}
                        >
                          {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Slot Selection */}
              {selectedDateForBooking && (
                <div className="form-section">
                  <h3>Select Time Slot</h3>
                  {availableSlotsForBooking.length === 0 ? (
                    <p className="no-data">No available slots for this date</p>
                  ) : (
                    <div className="slots-grid">
                      {availableSlotsForBooking.map((slot, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`slot-btn ${selectedSlotForBooking?.startTime === slot.startTime ? 'selected' : ''}`}
                          onClick={() => setSelectedSlotForBooking(slot)}
                        >
                          <div className="slot-time">{slot.startTime} - {slot.endTime}</div>
                          <div className="slot-duration">{slot.duration}min</div>
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedSlotForBooking && (
                    <div className="selected-slot-display">
                      ✓ Selected: <strong>{selectedSlotForBooking.startTime} - {selectedSlotForBooking.endTime}</strong>
                    </div>
                  )}
                </div>
              )}

              <button type="submit" className="submit-btn">
                ✓ Create Booking
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainerDashboard;
