# Gym Website - Package-Based Booking System

A modern React.js + Express.js full-stack web application for a gym business with a package-based booking system, trainer management, affiliate sales tracking, and admin dashboard.

## System Overview

The application enables:
- **Admins/Managers** to create and manage training packages, assign packages to trainers, and track affiliate commissions
- **Trainers** to view their contracted packages and availability
- **Affiliates** to sell trainer packages to customers and track sales commissions
- **CMS** with user role-based access control (Admin, Manager, Trainer, Affiliate)

## Tech Stack

- **Frontend**: React 18 + Vite + React Router
- **Backend**: Express.js (Node.js)
- **Database**: MySQL/MariaDB (remote)
- **Authentication**: JWT tokens
- **Currency Support**: Multi-currency system (default: ZAR with symbol "R")

## Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- MySQL/MariaDB database access

### Installation

1. Clone and navigate to the project:
```bash
cd gymwebsite
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env.local
```
Edit `.env.local` with your database credentials and API settings.

4. Set up the database:
```bash
npm run setup:db
npm run setup:roles
npm run migrate:currencies
```

5. Start both frontend and backend:

**Terminal 1 - Frontend (Vite dev server on port 3000):**
```bash
npm run dev
```

**Terminal 2 - Backend (Express server on port 5000):**
```bash
npm run server:dev
```

Access the application at `http://localhost:3000`

## Project Structure

```
gymwebsite/
├── public/                     # Static assets
├── src/                        # Frontend source
│   ├── components/             # React components
│   │   ├── Navigation.jsx
│   │   ├── BookingSystem.jsx
│   │   ├── LoginModal.jsx
│   │   └── ...
│   ├── pages/                  # Page components
│   │   ├── AdminDashboard.jsx
│   │   ├── PackageManager.jsx
│   │   ├── TrainerPackageAssignments.jsx
│   │   ├── AffiliatePackageSales.jsx
│   │   └── ...
│   ├── styles/                 # CSS stylesheets
│   ├── context/                # React context
│   ├── utils/                  # Utilities
│   └── App.jsx
├── server/                     # Backend source
│   ├── config/                 # Database config
│   ├── controllers/            # Business logic
│   ├── routes/                 # API endpoints
│   ├── middleware/             # Auth middleware
│   ├── db/                     # Migrations
│   └── index.js
├── package.json
├── vite.config.js
└── README.md
```

## Features

### Package Management
- Create and manage training packages with hours, price, and commission
- Assign packages to trainers with optional per-trainer commission overrides
- Track package status (Active, Inactive, Terminated)
- Pagination support (20 records per page)

### Trainer Package Assignments
- View all trainers and their assigned packages
- Table-based interface with filtering and action buttons
- Toggle package availability per trainer
- Modal-based package assignment form

### Affiliate Sales
- Multi-step sales wizard
- Track all sales with commission calculations
- Real-time commission status updates

### Admin Dashboard
- User management (Create, edit, deactivate)
- User role assignment
- Role-based access control
- Analytics and reporting

### Currency System
- Multi-currency support (default: ZAR)
- 10 default currencies
- Consistent price formatting

## API Endpoints

### Authentication
- `POST /api/users/login` - Login user
- `POST /api/users/logout` - Logout user

### Packages
- `GET /api/packages` - List packages
- `POST /api/packages` - Create package
- `PATCH /api/packages/:id` - Update package
- `DELETE /api/packages/:id` - Terminate package

### Trainer Assignments
- `GET /api/packages/trainers/assignments/list` - Get assignments
- `POST /api/packages/assign` - Assign package
- `PATCH /api/packages/assignment/:id` - Update status

### Affiliate Sales
- `POST /api/packages/sales` - Record sale
- `GET /api/packages/sales/my` - Get sales

### Users
- `GET /api/users` - List users
- `POST /api/users` - Create user
- `PATCH /api/users/:id` - Update user

## Database Setup

```bash
# Initial setup
npm run setup:db                  # Create tables
npm run setup:roles               # Create roles

# Migrations
npm run migrate:currencies        # Create currencies
npm run migrate:package-status    # Add status to packages
npm run setup:slots               # Create trainer slots
npm run migrate:trainer-slots     # Migrate slots
npm run migrate:bookings          # Create bookings
npm run migrate:booking-mask      # Create booking mask
```

## Available Scripts

### Frontend
- `npm run dev` - Start dev server
- `npm run build` - Build for production
- `npm run preview` - Preview build
- `npm run lint` - Run linter

### Backend & Database
- `npm run server` - Start server
- `npm run server:dev` - Start with auto-reload
- `npm run db:test` - Test connection
- `npm run db:add-user` - Add user

## Authentication & Roles

4 user roles with specific permissions:

1. **Admin** - Full system access
2. **Manager** - Package management
3. **Trainer** - View packages
4. **Affiliate** - Sell packages

Authentication via JWT tokens stored in localStorage.

## Environment Variables

Create `.env.local`:

```
VITE_API_URL=http://localhost:5000
VITE_APP_NAME=Gym Website

DB_HOST=your_host
DB_PORT=3306
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=your_dbname

JWT_SECRET=your_secret
JWT_EXPIRY=24h

NODE_ENV=development
```

## Troubleshooting

**Port already in use:**
```bash
Get-Process node | Stop-Process -Force
```

**Database connection error:**
- Verify credentials in `.env.local`
- Check MySQL server is running
- Verify network connectivity

**JWT authentication failed:**
- Clear browser localStorage
- Login again
- Verify JWT_SECRET matches

## License

MIT

---

**Version**: 1.0.0
**Last Updated**: February 2026
