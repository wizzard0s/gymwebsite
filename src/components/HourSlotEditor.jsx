import React, { useState } from 'react';
import '../styles/HourSlotEditor.css';

const SLOT_TYPES = [
  { duration: 15, label: '15m' },
  { duration: 30, label: '30m' },
  { duration: 45, label: '45m' },
  { duration: 60, label: '60m' }
];

function HourSlotEditor({ hour, slots = [], onUpdate, slotConfigs = [] }) {
  const [selectedSlot, setSelectedSlot] = useState(null);

  // Calculate total minutes used
  const totalMinutesUsed = slots.reduce((sum, slot) => sum + slot.duration, 0);
  const remainingMinutes = 60 - totalMinutesUsed;
  const isFull = remainingMinutes === 0;

  // Handle adding a slot
  const handleAddSlot = (duration) => {
    if (totalMinutesUsed + duration <= 60) {
      const updatedSlots = [...slots, { duration }];
      onUpdate(updatedSlots);
    }
  };

  // Handle removing a slot
  const handleRemoveSlot = (index) => {
    const updatedSlots = slots.filter((_, i) => i !== index);
    onUpdate(updatedSlots);
    setSelectedSlot(null);
  };

  // Get color for each slot based on duration
  const getSlotColor = (duration) => {
    const colors = {
      15: '#FF9800',  // orange
      30: '#2196F3',  // blue
      45: '#4CAF50',  // green
      60: '#9C27B0'   // purple
    };
    return colors[duration] || '#999';
  };

  // Calculate percentage width for each slot
  const getSlotWidth = (duration) => (duration / 60) * 100;

  return (
    <div className="hour-slot-editor">
      <div className="hour-header">
        <span className="hour-label">{String(hour).padStart(2, '0')}:00</span>
        <span className={`remaining-time ${isFull ? 'full' : ''}`}>
          {remainingMinutes}m remaining
        </span>
      </div>

      {/* Visual Hour Bar */}
      <div className="hour-bar">
        {slots.length === 0 ? (
          <div className="empty-bar">Empty</div>
        ) : (
          slots.map((slot, index) => (
            <div
              key={index}
              className={`slot-block ${selectedSlot === index ? 'selected' : ''}`}
              style={{
                backgroundColor: getSlotColor(slot.duration),
                width: `${getSlotWidth(slot.duration)}%`,
                cursor: 'pointer'
              }}
              onClick={() => setSelectedSlot(index)}
              title={`${slot.duration}min - click to remove`}
            >
              <span className="slot-duration">{slot.duration}m</span>
            </div>
          ))
        )}
      </div>

      {/* Slot Information */}
      {selectedSlot !== null && (
        <div className="slot-info">
          <p>
            {slots[selectedSlot].duration} minute slot
            {selectedSlot > 0 && (
              <> starts at {String(hour).padStart(2, '0')}:{String(slots.slice(0, selectedSlot).reduce((sum, s) => sum + s.duration, 0)).padStart(2, '0')}</>
            )}
          </p>
          <button 
            className="btn-remove"
            onClick={() => handleRemoveSlot(selectedSlot)}
          >
            Remove Slot
          </button>
        </div>
      )}

      {/* Add Slot Buttons */}
      <div className="slot-buttons">
        {SLOT_TYPES.map(type => (
          <button
            key={type.duration}
            className={`btn-add-slot ${totalMinutesUsed + type.duration > 60 ? 'disabled' : ''}`}
            onClick={() => handleAddSlot(type.duration)}
            disabled={totalMinutesUsed + type.duration > 60}
            title={totalMinutesUsed + type.duration > 60 ? 'No space available' : `Add ${type.duration}min slot`}
          >
            + {type.label}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="slot-legend">
        {SLOT_TYPES.map(type => (
          <div key={type.duration} className="legend-item">
            <div 
              className="legend-color" 
              style={{ backgroundColor: getSlotColor(type.duration) }}
            ></div>
            <span>{type.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HourSlotEditor;
