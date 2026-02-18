# Trainer Slots & Availability - Updated System

## Overview

The trainer availability system has been restructured to:
- **Allow per-trainer slot configuration** - Each trainer can have different slot durations available
- **Consolidate schedules** - Regular weekly availability and special days are now in one table with a `type` field

## Database Tables

### slots Table (Global)
Defines all possible training session durations available in the system.

```sql
CREATE TABLE slots (
  id INT,
  duration_minutes INT UNIQUE,
  name VARCHAR(50) UNIQUE,
  description VARCHAR(255),
  created_date TIMESTAMP
);
```

**Predefined Slots:**
- 15 minutes - Quick consultation or warm-up
- 30 minutes - Short training session
- 45 minutes - Medium training session
- 1 hour - Full training session

### trainer_slots Table (Per-Trainer Configuration)
Maps trainers to their available slot durations. Each trainer can have a different set of enabled slots.

```sql
CREATE TABLE trainer_slots (
  id INT,
  trainer_id INT (FK users),
  slot_id INT (FK slots),
  is_available BOOLEAN,
  created_date TIMESTAMP
);
```

**Purpose:** Configure which slot durations each trainer offers. For example:
- John Trainer might offer: 30min, 45min, 1hr
- Sarah Trainer might offer: 15min, 30min, 1hr
- Mike Trainer might offer: 1hr only

### trainer_availability Table (Unified Schedule)
Consolidates both regular weekly schedules and special day exceptions.

```sql
CREATE TABLE trainer_availability (
  id INT,
  trainer_id INT (FK users),
  day VARCHAR(50),              -- Day of week for regular, date (YYYY-MM-DD) for special
  type ENUM('regular', 'special'),
  start_time TIME,
  end_time TIME,
  notes VARCHAR(255),
  is_active BOOLEAN,
  created_date TIMESTAMP
);
```

**Key Changes:**
- **"day" field**: 
  - For regular: "Monday", "Tuesday", etc.
  - For special: "2026-02-20", "2026-03-15", etc.
- **"type" field**: 
  - "regular" = Recurring weekly schedule
  - "special" = One-time date (holiday, day off, modified hours)

**Consolidated Benefits:**
- No separate special_days table needed
- Single query can fetch all availability (regular + special)
- Easier to handle exceptions (day off = type='special', is_active=false)

## Migration

If upgrading from the old system:

```bash
npm run migrate:trainer-slots
```

This will:
1. Create the new `trainer_slots` table
2. Update `trainer_availability` with new columns
3. Drop the old `special_days` table
4. Assign all global slots to all trainers (as defaults)

## Setup Steps

### 1. Initialize Slots (if not already done)

```bash
npm run setup:slots
```

### 2. Migrate to New System

```bash
npm run migrate:trainer-slots
```

This creates `trainer_slots` table and assigns all slots to all trainers.

### 3. Configure Trainer Availability (Interactive)

```bash
npm run setup:trainer-availability
```

Features:
- Select trainer
- Choose between "Regular" (weekly) or "Special" (one-time date) availability
- For regular: Select day (Mon-Sun), enter hours
- For special: Enter date, mark working/day-off, optionally set custom hours and notes

## CLI Commands

```bash
# Initialize slot system
npm run setup:slots

# Migrate to new trainer-specific structure
npm run migrate:trainer-slots

# Interactive availability setup (regular + special days)
npm run setup:trainer-availability
```

## SQL Queries

### Get All Available Slots for a Trainer

```sql
SELECT 
    s.id,
    s.name,
    s.duration_minutes,
    ts.is_available
FROM trainer_slots ts
JOIN slots s ON ts.slot_id = s.id
WHERE ts.trainer_id = 3  -- John
  AND ts.is_available = 1
ORDER BY s.duration_minutes;
```

### Get Trainer's Weekly Schedule

```sql
SELECT 
    day,
    start_time,
    end_time
FROM trainer_availability
WHERE trainer_id = 3
  AND type = 'regular'
  AND is_active = 1
ORDER BY FIELD(day, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday');
```

### Get Trainer's Special Days (Next 30 Days)

```sql
SELECT 
    day,
    start_time,
    end_time,
    CASE 
        WHEN start_time = '00:00' AND end_time = '00:00' THEN 'Day Off'
        ELSE CONCAT('Working ', TIME_FORMAT(start_time, '%H:%i'), ' - ', TIME_FORMAT(end_time, '%H:%i'))
    END as status,
    notes
FROM trainer_availability
WHERE trainer_id = 3
  AND type = 'special'
  AND day >= CURDATE()
  AND day <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
ORDER BY day;
```

### Check if Trainer is Available on a Specific Date

```sql
SELECT 
    COALESCE(sd.id, 0) as has_special_day,
    COALESCE(sd.start_time, ta.start_time) as start_time,
    COALESCE(sd.end_time, ta.end_time) as end_time,
    sd.notes
FROM trainer_availability ta
LEFT JOIN trainer_availability sd ON ta.trainer_id = sd.trainer_id 
    AND sd.type = 'special' 
    AND sd.day = '2026-02-20'  -- Check this date
WHERE ta.trainer_id = 3
  AND ta.type = 'regular'
  AND ta.day = DAYNAME(STR_TO_DATE('2026-02-20', '%Y-%m-%d'))
  AND ta.is_active = 1;
```

### Generate Available Booking Slots for a Date

```sql
SELECT 
    u.username as trainer,
    DATE '2026-02-20' as booking_date,
    ta.start_time,
    ta.end_time,
    s.name as slot_duration,
    s.duration_minutes
FROM users u
JOIN trainer_availability ta ON u.id = ta.trainer_id
JOIN trainer_slots ts ON u.id = ts.trainer_id
JOIN slots s ON ts.slot_id = s.id
LEFT JOIN trainer_availability special_check ON u.id = special_check.trainer_id
    AND special_check.type = 'special'
    AND special_check.day = '2026-02-20'
WHERE u.type = 'trainer'
  AND ta.type = 'regular'
  AND ta.day = 'Friday'  -- This date is a Friday
  AND ta.is_active = 1
  AND ts.is_available = 1
  AND (special_check.id IS NULL OR special_check.start_time != '00:00')  -- Not a day off
ORDER BY u.username, s.duration_minutes;
```

## Example: Complete Setup

```bash
# 1. Create initial trainers
npm run db:add-user john_fit SecurePass123 trainer
npm run db:add-user sarah_coach SecurePass456 trainer

# 2. Setup slots system
npm run setup:slots

# 3. Migrate to new structure
npm run migrate:trainer-slots

# 4. Add availability (interactive)
npm run setup:trainer-availability
# Then follow prompts to set:
# - John: Mon-Fri 08:00-17:00, Sat 09:00-13:00
# - Sarah: Tue-Thu 10:00-18:00, Sat-Sun 09:00-17:00
# - Add special: John off on 2026-02-20
# - Add special: Sarah special hours 2026-02-14 10:00-16:00
```

## Data Consistency Notes

- Each trainer can only have ONE availability per day for each type (regular/special)
- Special days completely override regular schedules for that date
- A "day off" special day has start_time='00:00' and end_time='00:00'
- `is_available = false` in trainer_slots means that trainer doesn't offer that slot duration

## Performance Tips

For booking systems:
- Index on `trainer_availability(trainer_id, type)` for quick filtering
- Cache regular schedules since they don't change often
- Query special dates only when needed
- Pre-compute available slots at off-peak times
