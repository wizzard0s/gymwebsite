# Admin Authentication & User Management

## Features

✅ **Login System** - Admin authentication with demo credentials  
✅ **Admin Dashboard** - Full user management interface  
✅ **User Creation** - Add users with roles: user, manager, affiliate, agent  
✅ **User Listing** - View all registered users with details  
✅ **User Deletion** - Remove users (except admin account)  
✅ **Session Persistence** - Login state saved in localStorage  
✅ **Responsive Design** - Works on desktop, tablet, and mobile  

---

## Architecture

### Authentication Flow

```
App.jsx
├── AuthProvider (Context)
│   ├── user state
│   ├── login() function
│   └── logout() function
│
├── If NOT logged in → Login Page
├── If admin → Admin Dashboard
└── If regular user → Public Website
```

### File Structure

```
src/
├── context/
│   └── AuthContext.jsx          # Auth state management
├── pages/
│   ├── Login.jsx                # Login form
│   └── AdminDashboard.jsx       # User management interface
├── styles/
│   ├── Login.css                # Login page styles
│   └── AdminDashboard.css       # Dashboard styles
└── App.jsx                       # Main app with routing logic
```

---

## Default Admin Credentials

**Username:** `admin`  
**Password:** `M@M@5t3r_1234_!@#$`  
**Type:** admin  
**Auth Type:** local  

---

## How to Use

### 1. Start the Application

**Terminal 1 - Backend Server:**
```powershell
npm run server:dev
```
Runs on `http://localhost:5000`

**Terminal 2 - Frontend:**
```powershell
npm run dev
```
Runs on `http://localhost:3000`

### 2. Login

1. Navigate to `http://localhost:3000`
2. Enter admin credentials:
   - Username: `admin`
   - Password: `M@M@5t3r_1234_!@#$`
3. Click "Login"

### 3. Admin Dashboard

Once logged in, you'll see:

#### Add New User Section
- **Username**: Required, must be unique
- **Password**: Required, minimum 8 characters
- **Email**: Optional
- **User Type**: Select from:
  - user
  - manager
  - affiliate
  - agent
- **Auth Type**: Currently only "local" is supported

#### Users Table
Shows all registered users with:
- ID
- Username
- Email (if provided)
- Type (with color-coded badges)
- Auth Type
- Status (Active/Inactive)
- Created Date
- Delete Action (for non-admin users)

---

## User Types/Roles

| Type | Description | Use Case |
|------|-------------|----------|
| **user** | Regular gym member | Standard member account |
| **manager** | Gym location/department manager | Manage specific gym area |
| **affiliate** | Partner or referral partner | Commission-based partnership |
| **agent** | Sales/support agent | Customer service & sales |
| **admin** | System administrator | Full system access |

---

## API Integration

The admin dashboard uses these API endpoints:

### Get All Users
```
GET http://localhost:5000/api/users
```

### Get User by ID
```
GET http://localhost:5000/api/users/:id
```

### Create New User
```
POST http://localhost:5000/api/users
Content-Type: application/json

{
  "username": "john_doe",
  "password": "SecurePass123",
  "email": "john@example.com",
  "type": "user",
  "auth_type": "local"
}
```

### Update User
```
PUT http://localhost:5000/api/users/:id
Content-Type: application/json

{
  "username": "updated_username",
  "email": "new@example.com",
  "type": "manager",
  "is_active": true
}
```

### Delete User
```
DELETE http://localhost:5000/api/users/:id
```

---

## Security Notes

⚠️ **Current Implementation:**
- Passwords are stored in plain text (development only)
- Session stored in localStorage (not secure for production)
- Demo credentials hardcoded in Login component

🔒 **For Production:**

1. **Use Bcrypt for password hashing:**
```powershell
npm install bcrypt
```

2. **Implement JWT Token Authentication:**
```javascript
// server/controllers/userController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Hash password before storing
const hashedPassword = await bcrypt.hash(password, 10);

// Generate JWT on login
const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET);
```

3. **Store tokens securely:**
- Use httpOnly cookies instead of localStorage
- Add token expiration
- Implement refresh tokens

4. **Add API authentication middleware:**
```javascript
// Verify JWT token on protected routes
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};
```

---

## Session Management

### Login Process
```javascript
// User enters credentials → Login.jsx
const login = (userData) => {
  setUser(userData);
  localStorage.setItem('currentUser', JSON.stringify(userData));
  // Redirects to Admin Dashboard
};
```

### Logout Process
```javascript
const logout = () => {
  setUser(null);
  localStorage.removeItem('currentUser');
  // Redirects to Login page
};
```

### Persist Session
```javascript
useEffect(() => {
  const storedUser = localStorage.getItem('currentUser');
  if (storedUser) {
    setUser(JSON.parse(storedUser));
  }
}, []);
```

---

## Testing Checklist

- [ ] Login with admin credentials
- [ ] View all users in table
- [ ] Add new user with all types
- [ ] Verify password validation (8+ chars)
- [ ] Verify unique username validation
- [ ] Delete user (non-admin)
- [ ] Logout and login again
- [ ] Check session persistence (refresh page)
- [ ] Test on mobile/tablet responsive design

---

## Troubleshooting

### "Connection refused" error
- Ensure backend server is running: `npm run server:dev`
- Check if port 5000 is in use

### "Cannot POST /api/users"
- Backend server may not be running
- Check CORS configuration in server/index.js

### Login form not responding
- Check browser console for JavaScript errors
- Ensure .env.local has correct database credentials

### Users not showing in table after creation
- Check network tab in Developer Tools
- Verify API response in Network tab
- Check browser console for errors

---

## Customization

### Change Admin Credentials
Edit `src/pages/Login.jsx`:
```javascript
if (username === 'admin' && password === 'YourNewPassword') {
  login({...});
}
```

### Add More User Types
1. Update database USER_TYPE enum
2. Add to `AdminDashboard.jsx` select options
3. Add CSS badge style in `AdminDashboard.css`

### Customize Dashboard Colors
Edit `src/styles/AdminDashboard.css`:
```css
.type-newtype {
  background: #yourcolor;
  color: #textcolor;
}
```

---

## Future Enhancements

- [ ] Password hashing with bcrypt
- [ ] JWT token authentication
- [ ] Role-based access control (RBAC)
- [ ] User profile editing
- [ ] Bulk user import (CSV)
- [ ] User activity logging
- [ ] Email notifications
- [ ] Two-factor authentication (2FA)
- [ ] User search and filtering
- [ ] Pagination for large user lists
