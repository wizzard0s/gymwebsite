# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-18

### Added

#### Frontend Features
- React 18 + Vite application with modular component architecture
- Role-based navigation system with 4 user types (Admin, Manager, Trainer, Affiliate)
- **Admin Dashboard**
  - User management (create, edit, deactivate users)
  - User role assignment
  - Commission and sales tracking
  - Compressed UI with proper content scaling

- **Package Manager**
  - Create, edit, and manage training packages
  - Modal-based package creation form
  - Package list with status tracking
  - Package status: Active, Inactive, Terminated

- **Trainer Package Assignments**
  - Table-based interface with trainer filter dropdown
  - View all trainer assignments with pagination (20 records/page)
  - Assign packages to trainers with commission override
  - Toggle package availability per trainer
  - Modal form for package assignment

- **Affiliate Package Sales**
  - Multi-step sales wizard
  - Select trainer → Select package → Enter customer details
  - Track sales and calculate commissions
  - Sales history with commission status

- **Authentication System**
  - JWT-based login/logout
  - Protected routes based on user roles
  - Secure token storage in localStorage

- **Currency System**
  - Multi-currency support with ZAR as primary (symbol "R")
  - Consistent price formatting across all displays
  - Currency formatter utility function

#### Backend Features
- Express.js API server with modular route structure
- Database connection pooling with MySQL
- JWT authentication middleware
- Role-based authorization

#### API Endpoints
- **Users**: Create, list, update, deactivate users
- **Packages**: CRUD operations with status management
- **Trainer Assignments**: Get list, assign packages, update status
- **Affiliate Sales**: Record sales, retrieve sales history
- **Currencies**: List, create, update currencies

#### Database
- MySQL/MariaDB schema with normalized tables
- User roles and permissions system
- Package management tables (packages, trainer_packages)
- Sales tracking (affiliate_sales)
- Currency support (currencies table with 10 defaults)
- Migration scripts for all components

#### Styling & UI
- Flexbox-based responsive layout
- Modal dialogs for forms
- Pagination controls
- Status badges (Active/Inactive)
- Compact admin dashboard styling
- Color-coded commission and status displays

### Technical Foundation
- Git version control with initial commit
- Comprehensive README with setup instructions
- Environment configuration with .env.local
- ESLint for code quality
- Nodemon for development auto-reload
- Vite for fast frontend development

### Database Migrations
- User roles setup
- Currency initialization (10 default currencies)
- Package system tables
- Trainer package assignments
- Affiliate sales tracking

### Documentation
- Comprehensive README with architecture overview
- API endpoint documentation
- Database setup instructions
- Authentication & role information
- Troubleshooting guide
- Environment variable reference
- Package system guide
- Trainer availability guide
- Admin authentication guide

[1.0.0]: https://github.com/yourusername/gymwebsite/releases/tag/v1.0.0
