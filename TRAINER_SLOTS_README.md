# Trainer Slots & Availability Management

## Overview

The trainer scheduling system allows you to:
- Define available training session durations (slots)
- Set trainers' weekly availability schedules  
- Manage special days (holidays, days off, modified schedules)

## Database Tables

### slots Table
Defines available training session durations.

| Column | Type | Notes |
|--------|------|-------|
| id | INT | Primary Key |
| duration_minutes | INT | Duration in minutes (UNIQUE) |
| name | VARCHAR(50) | Friendly name (UNIQUE) |
| description | VARCHAR(255) | Slot description |
| created_date | TIMESTAMP | Creation timestamp |

**Default Slots:**
- 15 minutes - "15 minutes" - Quick consultation or warm-up
- 30 minutes - "30 minutes" - Short training session
- 45 minutes - "45 minutes" - Medium training session
- 60 minutes - "1 hour" - Full training session

### trainer_availability Table
Defines each trainer's weekly schedule.

| Column | Type | Notes |
|--------|------|-------|
| id | INT | Primary Key |
| trainer_id | INT | FK to users table |
| day_of_week | ENUM | Monday through Sunday |
| start_time | TIME | Session start (HH:MM) |
| end_time | TIME | Session end (HH:MM) |
| is_active | BOOLEAN | Enable/disable this availability |
| created_date | TIMESTAMP | Creation timestamp |
| updated_date | TIMESTAMP | Last update timestamp |

**Constraints:**
- Each trainer can have ONE availability per day of the week
- `trainer_id` must be a user with `type = 'trainer'`

### special_days Table
Defines exceptions to the weekly schedule (holidays, days off, modified hours).

| Column | Type | Notes |
|--------|------|-------|
| id | INT | Primary Key |
| trainer_id | INT | FK to users table |
| event_date | DATE | The special date (YYYY-MM-DD) |
| is_working | BOOLEAN | TRUE = working day, FALSE = day off |
| start_time | TIME | Override start time (optional) |
| end_time | TIME | Override end time (optional) |
| notes | VARCHAR(255) | Reason/notes for the special day |
| created_date | TIMESTAMP | Creation timestamp |
| updated_date | TIMESTAMP | Last update timestamp |

**Constraints:**
- Each trainer can have ONE special day entry per date
- If `is_working = FALSE`, it overrides the regular schedule
- If `is_working = TRUE`, optionally provide custom start/end times

## Setup

### 1. Initialize Slots & Tables

Run this once to create all three tables and populate default slots:

```bash
npm run setup:slots
```

**Output:**
```
📋 Setting up trainer slots and availability system...
✅ slots table created successfully
✅ trainer_availability table created successfully
✅ special_days table created successfully

📝 Inserting slot durations...
   ✅ Slot "15 minutes" (15min) added
   ✅ Slot "30 minutes" (30min) added
   ✅ Slot "45 minutes" (45min) added
   ✅ Slot "1 hour" (60min) added
```

### 2. Create Trainers

Create trainer accounts:

```bash
npm run db:add-user john_trainer SecurePassword123 trainer
npm run db:add-user sarah_trainer SecurePassword123 trainer
```

### 3. Set Trainer Weekly Schedules

Add availability for each trainer:

```bash
npm run setup:trainer-schedule
```

This interactive script will:
- List all available trainers
- Let you select a trainer
- Let you select a day
- Let you enter start and end times
- Show the updated schedule

**Example Interactive Session:**
```
👨‍🏫 Trainer Schedule Setup
========================================

Available Trainers:
  1. john_trainer
  2. sarah_trainer

Select trainer ID: 1

Setting up schedule for: john_trainer

Days of the week:
  1. Monday
  2. Tuesday
  ...7. Sunday

Select day (1-7): 1

Start time (HH:MM, e.g., 08:00): 08:00
End time (HH:MM, e.g., 17:00): 17:00

✅ Schedule added for Monday

📅 john_trainer's Schedule:
   Monday: 08:00 - 17:00
```

### 4. Add Special Days

Mark holidays, time off, or modified schedules:

```bash
# Day off (holiday)
npm run db:special-day 1 2026-02-20

# Working with modified hours
npm run db:special-day 1 2026-02-20 yes 10:00 14:00 "Saturday special session"

# Return from vacation
npm run db:special-day 1 2026-02-25 yes 08:00 17:00 "Back from vacation"
```

**Parameters:**
- `trainerId`: The trainer's user ID
- `eventDate`: Date in YYYY-MM-DD format
- `working` (optional): 'yes' or '1' for working day, omit for day off
- `startTime` (optional): Override start time (HH:MM)
- `endTime` (optional): Override end time (HH:MM)
- `notes` (optional): Reason/description

## Usage Examples

### Example 1: Setup Complete Trainer Schedule

```bash
# Create trainer
npm run db:add-user john_trainer MyPassword123 trainer

# Create trainer
npm run db:add-user sarah_trainer MyPassword123 trainer

# Setup slots
npm run setup:slots

# Add john's availability (interactive)
npm run setup:trainer-schedule
# Select john_trainer, then add: Mon-Fri 08:00-17:00, Sat 09:00-13:00

# Add sarah's availability (interactive)
npm run setup:trainer-schedule
# Select sarah_trainer, then add: Tue-Thu 10:00-18:00, Sat-Sun 09:00-17:00

# Mark special days
npm run db:special-day 1 2026-02-20  # John day off on Valentine's Day
npm run db:special-day 2 2026-02-14 yes 10:00 16:00 "Special Valentine's session"
```

### Example 2: Query Available Slots for a Date Range

```sql
-- Get all trainers availability for this week
SELECT 
    u.username,
    ta.day_of_week,
    ta.start_time,
    ta.end_time,
    s.duration_minutes,
    s.name
FROM trainer_availability ta
JOIN users u ON ta.trainer_id = u.id
CROSS JOIN slots s
WHERE ta.is_active = 1
  AND ta.trainer_id = 1  -- Change to specific trainer
ORDER BY FIELD(ta.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
         s.duration_minutes;
```

### Example 3: Check Special Days for Planning

```sql
-- Upcoming special days (next 30 days)
SELECT 
    u.username,
    sd.event_date,
    CASE sd.is_working 
        WHEN 1 THEN 'Working' 
        ELSE 'Day Off' 
    END as status,
    sd.start_time,
    sd.end_time,
    sd.notes
FROM special_days sd
JOIN users u ON sd.trainer_id = u.id
WHERE sd.event_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
ORDER BY sd.event_date;
```

### Example 4: Generate Available Slots for Booking

```sql
-- Get available time slots for a specific trainer on a specific date
-- Accounting for special days
SELECT 
    u.username,
    DATE '2026-02-20' as booking_date,
    ta.start_time,
    ta.end_time,
    s.duration_minutes,
    s.name as slot_name
FROM users u
JOIN trainer_availability ta ON u.id = ta.trainer_id
CROSS JOIN slots s
LEFT JOIN special_days sd ON u.id = sd.trainer_id 
    AND DATE(DATE '2026-02-20') = sd.event_date
WHERE u.type = 'trainer'
    AND u.id = 1  -- Specific trainer
    AND ta.is_active = 1
    AND (sd.id IS NULL OR sd.is_working = 1)  -- Exclude day offs
    AND DAYNAME(DATE '2026-02-20') = ta.day_of_week
ORDER BY s.duration_minutes;
```

## CLI Commands

| Command | Purpose | Notes |
|---------|---------|-------|
| `npm run setup:slots` | Create tables & load default slots | Run once |
| `npm run setup:trainer-schedule` | Interactive trainer availability setup | Run per trainer |
| `npm run db:special-day` | Add special day (holiday, day off, etc) | Run as needed |

## Frontend Integration (Coming Soon)

Once the backend is complete, the frontend will:
- Display available trainers
- Show their weekly schedule
- Handle booking with available slot durations
- Respect special days and holidays

## Security Notes

- Only users with `type = 'trainer'` can have availability
- Validate input times are in valid HH:MM format
- Special days with `is_working = false` completely override weekly schedule
- Consider adding admin-only access controls for schedule management

## Troubleshooting

**Q: "Trainer not found" when adding special day**
A: Make sure the user has `type = 'trainer'` in the users table. Create with: `npm run db:add-user <username> <password> trainer`

**Q: Can't set same availability for multiple days**
A: Use the interactive setup (`npm run setup:trainer-schedule`) for each day individually, as each trainer can have one availability config per day.

**Q: Special day not working**
A: Remember the format is YYYY-MM-DD. Also check that `is_working` parameter is correct (yes/no or 1/0).
