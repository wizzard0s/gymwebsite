# GymWebsite - Setup Instructions

## Database Setup

### 1. Create Database Schema
Run the SQL script to create the users and audit_log tables:

```sql
-- Connect to your MySQL server and run:
source server/db/schema.sql
```

Or execute the SQL commands in `server/db/schema.sql` manually in your MySQL client.

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and update with your actual credentials (already done with provided values):

```env
MYSQL_HOST=102.222.124.10
MYSQL_USER=themaatx_dev
MYSQL_PASSWORD=M@M@5t3r_1234_!@#$
MYSQL_DATABASE=themaatx_gymsite
MYSQL_PORT=3306
NODE_ENV=development
SERVER_PORT=5000
```

### 3. Install Dependencies

```bash
# Frontend dependencies
npm install

# Backend dependencies (from root)
npm install --save express cors dotenv mysql2
npm install --save-dev nodemon
```

### 4. Update package.json Scripts

Add these scripts to `package.json`:

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "server": "node server/index.js",
  "server:dev": "nodemon server/index.js"
}
```

### 5. Run the Application

**Terminal 1 - Frontend (Vite Dev Server):**
```bash
npm run dev
```
Visit: `http://localhost:3000`

**Terminal 2 - Backend (Express Server):**
```bash
npm run server:dev
```
Server runs on: `http://localhost:5000`

## API Endpoints

### Users API

- **GET** `/api/users` - Get all users
- **GET** `/api/users/:id` - Get user by ID
- **POST** `/api/users` - Create new user
- **PUT** `/api/users/:id` - Update user
- **DELETE** `/api/users/:id` - Delete user
- **GET** `/api/health` - Server health check
- **GET** `/api/db-test` - Test database connection

### Example POST /api/users (Create User)

```json
{
  "username": "johndoe",
  "password": "SecurePass123!",
  "email": "john@example.com",
  "type": "member",
  "auth_type": "local"
}
```

## Database Schema

### users table
- `id` - Primary key (auto increment)
- `username` - Unique username (required)
- `password` - Hashed password (required)
- `email` - User email (optional)
- `type` - User type (member, trainer, admin, etc.)
- `auth_type` - Authentication type (local, google, facebook, etc.)
- `created_date` - Auto timestamp on creation
- `updated_date` - Auto timestamp on update
- `is_active` - Account status (default: true)
- `last_login` - Last login timestamp

### user_audit_log table
- Tracks all user activities for auditing/logging purposes

## Security Notes

⚠️ **Important for Production:**
1. Install bcrypt for password hashing: `npm install bcrypt`
2. Update `userController.js` to use actual bcrypt hashing
3. Implement JWT authentication
4. Add rate limiting for API endpoints
5. Use HTTPS in production
6. Implement proper CORS configuration
7. Add request validation with express-validator
8. Never commit `.env.local` to version control

## Project Structure

```
gymwebsite/
├── src/                    # React frontend
├── server/                 # Node.js backend
│   ├── config/
│   │   └── database.js     # MySQL connection config
│   ├── controllers/
│   │   └── userController.js  # User business logic
│   ├── routes/
│   │   └── userRoutes.js      # User API endpoints
│   ├── db/
│   │   └── schema.sql         # Database schema
│   └── index.js               # Express server entry point
├── .env.local              # Sensitive credentials (NOT in git)
├── .env.example            # Template for environment vars
└── package.json
```

## Testing API Endpoints

Using curl or Postman:

```bash
# Health check
curl http://localhost:5000/api/health

# Test database connection
curl http://localhost:5000/api/db-test

# Get all users
curl http://localhost:5000/api/users

# Create new user
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPass123!",
    "email": "test@example.com",
    "type": "member",
    "auth_type": "local"
  }'
```

## Troubleshooting

### Database Connection Issues
- Verify MySQL server is running
- Check credentials in `.env.local`
- Ensure firewall allows connection to 102.222.124.10:3306
- Test with: `curl http://localhost:5000/api/db-test`

### Port Already in Use
- Change `SERVER_PORT` in `.env.local` if 5000 is busy
- Or: `npx kill-port 5000`

### Missing Dependencies
- Run: `npm install` from root directory
- Ensure `package.json` has been updated with new dependencies

## Next Steps

1. ✅ Set up environment variables
2. ✅ Create database tables using schema.sql
3. ✅ Install backend dependencies
4. ✅ Start backend server: `npm run server:dev`
5. ✅ Start frontend: `npm run dev`
6. ✅ Test API endpoints
7. → Implement frontend login/registration forms
8. → Add JWT authentication
9. → Add password hashing with bcrypt
