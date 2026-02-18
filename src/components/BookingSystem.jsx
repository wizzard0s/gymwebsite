import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/BookingSystem.css';

function BookingSystem() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Trainer selection state
  const [trainers, setTrainers] = useState([]);
  const [selectedTrainer, setSelectedTrainer] = useState(null);

  // Calendar and availability state
  const [availableSchedule, setAvailableSchedule] = useState({ regularDays: [], specialDays: [] });
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [datesWithAvailability, setDatesWithAvailability] = useState(new Set());

  // Slot selection state
  const [selectedDate, setSelectedDate] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // Booking form state
  const [bookingForm, setBookingForm] = useState({
    memberName: '',
    memberPhone: '',
    memberEmail: '',
    notes: ''
  });

  // Bookings state
  const [bookings, setBookings] = useState([]);
  const [bookingsTab, setBookingsTab] = useState(false);

  // Initialize
  useEffect(() => {
    if (user) {
      loadTrainers();
      // If trainer, auto-select themselves
      if (user.type === 'trainer') {
        setSelectedTrainer(user.id);
      }
    }
  }, [user]);

  // Load availability when selected trainer changes
  useEffect(() => {
    console.log('useEffect triggered: selectedTrainer =', selectedTrainer, ', user type =', user?.type);
    if (selectedTrainer && user?.type !== 'trainer') {
      console.log('useEffect: Loading availability for trainer:', selectedTrainer);
      loadTrainerAvailability(selectedTrainer);
    }
  }, [selectedTrainer, token, user]);

  // Load trainers for manager/affiliate
  const loadTrainers = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/bookings/trainers', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to load trainers');
      const data = await response.json();
      setTrainers(data.data);
    } catch (err) {
      setError(`Error loading trainers: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Load trainer's availability
  const loadTrainerAvailability = async (trainerId) => {
    try {
      console.log('loadTrainerAvailability called for trainer:', trainerId);
      setError('');
      setSelectedDate(null);
      setAvailableSlots([]);
      setDatesWithAvailability(new Set()); // Reset dates

      const response = await fetch(
        `http://localhost:5000/api/bookings/trainers/${trainerId}/dates`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to load availability');
      }
      
      const data = await response.json();
      console.log('Availability data loaded:', data.data);
      setAvailableSchedule(data.data);


      // Mark available dates
      const availableDates = new Set();
      // Add regular weekdays for next 3 months
      const weekdayMap = { 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 'Thursday': 4, 'Friday': 5, 'Saturday': 6, 'Sunday': 0 };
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
      // Add special days
      data.data.specialDays.forEach(day => {
        availableDates.add(day.day);
      });
      console.log('Available dates set:', Array.from(availableDates).slice(0, 10));
      console.log('Total available dates:', availableDates.size);
      setDatesWithAvailability(availableDates);
      console.log('datesWithAvailability state updated');
    } catch (err) {
      setError(`Error loading availability: ${err.message}`);
    }
  };

  // Load available slots for selected date
  const loadSlotsForDate = async (date) => {
    try {
      setError('');
      const response = await fetch(
        `http://localhost:5000/api/bookings/trainers/${selectedTrainer}/slots?date=${date}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error('Failed to load slots');
      const data = await response.json();
      setAvailableSlots(data.data);
    } catch (err) {
      setError(`Error loading slots: ${err.message}`);
    }
  };

  // Handle date selection
  const handleSelectDate = async (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    await loadSlotsForDate(date);
  };

  // Handle slot selection
  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
  };

  // Handle form input
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setBookingForm(prev => ({ ...prev, [name]: value }));
  };

  // Submit booking
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!bookingForm.memberName || !bookingForm.memberPhone) {
      setError('Name and phone number are required');
      return;
    }

    if (!selectedSlot) {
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
          trainerId: selectedTrainer,
          bookingDate: selectedDate,
          slotStartTime: selectedSlot.startTime,
          slotEndTime: selectedSlot.endTime,
          slotDurationMinutes: selectedSlot.duration,
          memberName: bookingForm.memberName,
          memberPhone: bookingForm.memberPhone,
          memberEmail: bookingForm.memberEmail || null,
          notes: bookingForm.notes || null
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message);
      }

      const data = await response.json();
      setMessage(`✓ Booking confirmed! ID: ${data.data.bookingId}`);
      setBookingForm({ memberName: '', memberPhone: '', memberEmail: '', notes: '' });
      setSelectedSlot(null);
      setSelectedDate(null);
      setAvailableSlots([]);
      
      // Reload bookings
      await loadBookings(selectedTrainer);
    } catch (err) {
      setError(`Booking failed: ${err.message}`);
    }
  };

  // Load bookings
  const loadBookings = async (trainerId) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/bookings?trainerId=${trainerId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error('Failed to load bookings');
      const data = await response.json();
      setBookings(data.data);
    } catch (err) {
      console.error('Error loading bookings:', err);
    }
  };

  // Handle view bookings tab
  const handleViewBookings = async () => {
    if (!bookingsTab && selectedTrainer) {
      await loadBookings(selectedTrainer);
    }
    setBookingsTab(!bookingsTab);
  };

  // Render calendar
  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    return (
      <div className="calendar">
        <div className="calendar-header">
          <button onClick={() => setCurrentMonth(new Date(year, month - 1))}>←</button>
          <h3>{monthName}</h3>
          <button onClick={() => setCurrentMonth(new Date(year, month + 1))}>→</button>
        </div>
        <div className="calendar-weekdays">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="calendar-days">
          {weeks.map((week, wi) => (
            week.map((day, di) => {
              const dateStr = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;
              const hasAvailability = dateStr && datesWithAvailability.has(dateStr);
              const isPast = dateStr && new Date(dateStr) < new Date().setHours(0, 0, 0, 0);
              const isSelected = dateStr === selectedDate;
              
              // Log all dates in current month for debugging
              if (day && (day === 18 || day === 20 || day === 23)) {
                console.log('Calendar date check - day:', day, 'dateStr:', dateStr, 'hasAvailability:', hasAvailability, 'datesWithAvailability first 5:', Array.from(datesWithAvailability).slice(0, 5));
              }

              return (
                <button
                  key={`${wi}-${di}`}
                  className={`calendar-day ${hasAvailability && !isPast ? 'available' : ''} ${isSelected ? 'selected' : ''} ${isPast ? 'past' : ''}`}
                  onClick={() => hasAvailability && !isPast && handleSelectDate(dateStr)}
                  disabled={!hasAvailability || isPast}
                >
                  {day}
                </button>
              );
            })
          ))}
        </div>
      </div>
    );
  };

  // Render status badge
  const getStatusBadge = (status) => {
    const colors = {
      pending: '#FFC107',
      approved: '#28A745',
      completed: '#17A2B8',
      no_show: '#DC3545'
    };
    return <span className="status-badge" style={{ backgroundColor: colors[status] || '#999' }}>{status}</span>;
  };

  if (loading) {
    return <div className="booking-system loading">Loading booking system...</div>;
  }

  // Show access denied for unauthorized users
  if (!user || !['trainer', 'manager', 'affiliate'].includes(user.type)) {
    return (
      <div className="booking-system">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>Only trainers, managers, and affiliates can make bookings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-system">
      <div className="booking-header">
        <div className="header-content">
          <div className="header-left">
            <h1>📅 Booking System</h1>
            <p>Hello, {user.username}</p>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      {/* Trainer Selection - only for managers/affiliates */}
      {user.type !== 'trainer' && (
        <div className="section">
          <h2>Select Trainer</h2>
          <div className="trainer-select">
            {trainers.length === 0 ? (
              <p className="no-data">No trainers available</p>
            ) : trainers.length >= 10 ? (
              <select
                className="trainer-dropdown"
                value={selectedTrainer || ''}
                onChange={(e) => {
                  const trainerId = parseInt(e.target.value);
                  console.log('Trainer selected from dropdown:', trainerId);
                  setSelectedTrainer(trainerId);
                }}
              >
                <option value="">-- Select a Trainer --</option>
                {trainers.map(trainer => (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.username} ({trainer.available_days} days available)
                  </option>
                ))}
              </select>
            ) : (
              trainers.map(trainer => (
                <button
                  key={trainer.id}
                  className={`trainer-btn ${selectedTrainer === trainer.id ? 'selected' : ''}`}
                  onClick={() => {
                    console.log('Trainer clicked:', trainer.id, trainer.username);
                    setSelectedTrainer(trainer.id);
                  }}
                >
                  <div className="trainer-name">{trainer.username}</div>
                  <div className="trainer-info">{trainer.available_days} days available</div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Trainer info for trainers */}
      {user.type === 'trainer' && (
        <div className="section trainer-info-section">
          <p className="trainer-self-info">You are logged in as a trainer. You can view and manage your own bookings below.</p>
        </div>
      )}

      {/* Only show booking interface if trainer is selected */}
      {selectedTrainer && (
        <>
          <div className="section booking-status" style={{ display: 'block', visibility: 'visible' }}>
            <p className="status-text">Trainer selected: <strong>{trainers.find(t => t.id === selectedTrainer)?.username || 'Loading...'}</strong></p>
            <p className="availability-text">Available dates highlighted in <span style={{ color: '#4caf50' }}>green</span></p>
          </div>
          
          {/* Calendar */}
          <div className="section">
            <h2>Select Date</h2>
            {renderCalendar()}
            {selectedDate && (
              <div className="selected-date-display">
                Selected: <strong>{new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong>
              </div>
            )}
          </div>

          {/* Available Slots */}
          {selectedDate && (
            <div className="section">
              <h2>Available Time Slots</h2>
              {availableSlots.length === 0 ? (
                <p className="no-data">No available slots for this date</p>
              ) : (
                <div className="slots-grid">
                  {availableSlots.map((slot, idx) => (
                    <button
                      key={idx}
                      className={`slot-btn ${selectedSlot?.startTime === slot.startTime ? 'selected' : ''}`}
                      onClick={() => handleSelectSlot(slot)}
                    >
                      <div className="slot-time">{slot.startTime} - {slot.endTime}</div>
                      <div className="slot-duration">{slot.duration}min</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Booking Form */}
          {selectedDate && selectedSlot && (
            <div className="section">
              <h2>Book Session</h2>
              <form onSubmit={handleSubmitBooking} className="booking-form">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    name="memberName"
                    value={bookingForm.memberName}
                    onChange={handleFormChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    name="memberPhone"
                    value={bookingForm.memberPhone}
                    onChange={handleFormChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email (Optional)</label>
                  <input
                    type="email"
                    name="memberEmail"
                    value={bookingForm.memberEmail}
                    onChange={handleFormChange}
                    placeholder="Enter email address"
                  />
                </div>

                <div className="form-group">
                  <label>Notes (Optional)</label>
                  <textarea
                    name="notes"
                    value={bookingForm.notes}
                    onChange={handleFormChange}
                    placeholder="Any special requests or notes"
                    rows="3"
                  />
                </div>

                <div className="booking-summary">
                  <p><strong>Date:</strong> {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  <p><strong>Time:</strong> {selectedSlot.startTime} - {selectedSlot.endTime} ({selectedSlot.duration} min)</p>
                </div>

                <button type="submit" className="submit-btn">Confirm Booking</button>
              </form>
            </div>
          )}

          {/* Bookings List */}
          <div className="section">
            <button className="view-bookings-btn" onClick={handleViewBookings}>
              {bookingsTab ? '▼ Hide Bookings' : '▶ View Bookings'}
            </button>

            {bookingsTab && (
              <div className="bookings-list">
                {bookings.length === 0 ? (
                  <p className="no-data">No bookings yet</p>
                ) : (
                  <div className="bookings-table">
                    {bookings.map(booking => (
                      <div key={booking.id} className="booking-card">
                        <div className="booking-header-row">
                          <div className="booking-date">{new Date(booking.booking_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</div>
                          <div className="booking-time">{booking.slot_start_time} ({booking.slot_duration_minutes}min)</div>
                          {getStatusBadge(booking.status)}
                        </div>
                        <div className="booking-details">
                          <div><strong>{booking.member_name}</strong></div>
                          <div className="booking-contact">{booking.member_phone}</div>
                          {booking.member_email && <div className="booking-email">{booking.member_email}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default BookingSystem;
