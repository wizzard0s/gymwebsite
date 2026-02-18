# User Roles Management

## Overview

The gym website now uses a centralized `user_roles` table in MySQL to manage all available user roles. This ensures role consistency across the application and makes it easy to add new roles.

## Database Tables

### user_roles Table
Stores the master list of available roles.

| Column | Type | Notes |
|--------|------|-------|
| id | INT | Primary Key, Auto-increment |
| name | VARCHAR(50) | Unique role name |
| description | VARCHAR(255) | Role description |
| created_date | TIMESTAMP | Auto-set on creation |
| updated_date | TIMESTAMP | Auto-updated |

**Available Roles:**
- `user` - Regular gym member
- `trainer` - Fitness trainer (NEW)
- `manager` - Gym manager
- `affiliate` - Affiliate partner
- `agent` - Support agent
- `admin` - Administrator

### users Table
User accounts reference roles from the `user_roles` table via the `type` field.

| Field | Type | Notes |
|-------|------|-------|
| id | INT | Primary key |
| username | VARCHAR(100) | Unique username |
| password | VARCHAR(255) | User password |
| email | VARCHAR(255) | Email address |
| **type** | VARCHAR(50) | Role name (references user_roles.name) |
| auth_type | VARCHAR(50) | Authentication type (e.g., 'local') |
| is_active | BOOLEAN | Account status |
| created_date | TIMESTAMP | Account creation date |
| updated_date | TIMESTAMP | Last update date |
| last_login | TIMESTAMP | Last login time |

## Setup

### Initial Setup
The `user_roles` table was automatically created with all role definitions by running:
```bash
npm run setup:roles
```

If you need to recreate it:
```bash
npm run setup:roles
```

## Adding Users

### Create a New User
Use the CLI command to add users with specific roles:

```bash
npm run db:add-user <username> <password> [type] [authType] [email]
```

**Examples:**

Add a trainer:
```bash
npm run db:add-user john_trainer mySecurePass123 trainer
```

Add a manager:
```bash
npm run db:add-user sarah_manager mySecurePass123 manager
```

Add a regular member:
```bash
npm run db:add-user mike_member mySecurePass123 user
```

Add an admin:
```bash
npm run db:add-user alice_admin mySecurePass123 admin
```

### Available Roles
- `user` - Default role for members
- `trainer` - Fitness trainers
- `manager` - Gym management
- `affiliate` - Partners/affiliates
- `agent` - Customer support staff
- `admin` - System administrators

## Adding New Roles

To add a new role to the system:

1. **Direct SQL:**
   ```sql
   INSERT INTO user_roles (name, description) 
   VALUES ('new_role', 'Description of the new role');
   ```

2. **Via MySQL:**
   ```bash
   mysql -h 102.222.124.10 -u themaatx_dev -p themaatx_gymsite
   ```
   Then run the INSERT query above.

## Backend Implementation

The Node.js backend validates user roles against the `user_roles` table when:
- Creating new users
- Processing login requests
- Managing user permissions

The `user.type` field stores the role name, which must exist in `user_roles.name`.

## Frontend

The login system authenticates users and returns their role information:
```json
{
  "user": {
    "id": 1,
    "username": "admin",
    "type": "admin",
    "auth_type": "local"
  }
}
```

## Database Queries

### View All Roles
```sql
SELECT * FROM user_roles ORDER BY name;
```

### View All Users with Their Roles
```sql
SELECT u.id, u.username, u.type, ur.description, u.is_active 
FROM users u 
LEFT JOIN user_roles ur ON u.type = ur.name 
ORDER BY u.username;
```

### Count Users by Role
```sql
SELECT type, COUNT(*) as count FROM users GROUP BY type;
```

### Find Trainers
```sql
SELECT id, username, email FROM users WHERE type = 'trainer' AND is_active = 1;
```

## Security Notes

- Passwords are stored in plain text (development only) - use bcrypt in production
- Role validation happens server-side
- User roles determine feature access on the frontend
- Consider adding role-based access control (RBAC) for sensitive operations

## Migration Guide

If migrating from a system without the `user_roles` table:

1. Run `npm run setup:roles` to create the table and populate roles
2. Existing users keep their `type` values unchanged
3. New users must have a `type` that exists in `user_roles.name`
