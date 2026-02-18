# Package-Based Booking System - Setup & Implementation Guide

## Overview

The booking system has been converted from **individual slot bookings** to a **package-based model** where:

- **Affiliates** sell pre-configured **packages** (bundles of training hours) on behalf of trainers
- **Admins/Managers** create, configure, and assign packages to trainers with commission structures
- **Trainers** see packages sold on their behalf and confirm payment reception
- **Managers** track affiliate commissions and process payouts

## Database Schema

### New Tables Created

```sql
-- Base package definitions
packages
├── id (Primary Key)
├── name (e.g., "Gold Bundle - 20 Hours")
├── description
├── total_hours (e.g., 20, 10.5)
├── price (customer pays)
├── default_affiliate_commission (default commission for affiliates)
├── is_active
└── created_by_id (manager who created it)

-- Package assignments to trainers with optional commission overrides
trainer_packages
├── id
├── trainer_id (Foreign Key → users)
├── package_id (Foreign Key → packages)
├── commission_override (optional, overrides default commission)
├── is_available
└── created_date

-- Sales records - when affiliate sells a package
affiliate_sales
├── id
├── package_id
├── trainer_id
├── affiliate_id
├── customer_name
├── customer_email
├── customer_phone
├── sale_price (what customer pays)
├── commission_amount (what affiliate earns)
├── status (pending→sold→paid→used)
├── payment_received_date
├── commission_paid_date
└── notes

-- Track affiliate commission payouts
affiliate_commission_payouts
├── id
├── affiliate_id
├── total_amount
├── status (pending, processed)
├── sales_included (JSON array of sale IDs)
├── processed_date
└── processed_by_id (manager who processed)
```

## API Endpoints

### Admin/Manager - Package Management

**Create Package**
```
POST /api/packages
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Gold Bundle - 20 Hours",
  "description": "20 training hours, flexible scheduling",
  "totalHours": 20,
  "price": 500.00,
  "defaultAffiliateCommission": 50.00
}

Response: { success: true, data: { id: 1 } }
```

**Get All Packages**
```
GET /api/packages
Authorization: Bearer <token>

Response: { success: true, data: [packages...] }
```

**Update Package**
```
PUT /api/packages/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated name",
  "price": 550.00,
  "isActive": true
}
```

**Delete Package (soft delete)**
```
DELETE /api/packages/:id
Authorization: Bearer <token>

Response: { success: true, message: "Package deleted successfully" }
```

**Assign Package to Trainer**
```
POST /api/packages/assign
Authorization: Bearer <token>
Content-Type: application/json

{
  "trainerId": 3,
  "packageId": 1,
  "commissionOverride": 75.00  // Optional - overrides default
}

Response: { success: true, message: "Package assigned to trainer successfully" }
```

### Affiliate - Sell Packages

**Get Available Packages for Trainer**
```
GET /api/packages/trainers/:trainerId/available
Authorization: Bearer <token>

Response: {
  success: true,
  data: [
    {
      id: 1,
      name: "Gold - 20 Hours",
      total_hours: 20,
      price: 500,
      default_affiliate_commission: 50,
      commission_override: null  // if trainer-specific
    }
  ]
}
```

**Record a Sale**
```
POST /api/packages/sales
Authorization: Bearer <token>
Content-Type: application/json

{
  "packageId": 1,
  "trainerId": 3,
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+1234567890",
  "salePrice": 500.00  // Can differ from package default price
}

Response: {
  success: true,
  data: {
    saleId: 42,
    commissionAmount: 50.00
  }
}
```

**Get My Sales & Commissions**
```
GET /api/packages/sales/my
Authorization: Bearer <token>

Response: {
  success: true,
  data: {
    sales: [
      {
        id: 42,
        customer_name: "John Doe",
        package_name: "Gold - 20 Hours",
        trainer_name: "trainer_username",
        sale_price: 500.00,
        commission_amount: 50.00,
        status: "sold",  // pending, sold, paid, used
        created_date: "2024-01-15T10:30:00Z"
      }
    ],
    summary: {
      totalSales: 5,
      pendingCommission: 250.00,
      paidCommission: 100.00
    }
  }
}
```

### Trainer - Manage Sold Packages

**Get Packages Sold to Me**
```
GET /api/packages/trainer/sold
Authorization: Bearer <token>

Response: {
  success: true,
  data: [
    {
      id: 42,
      customer_name: "John Doe",
      customer_phone: "+1234567890",
      package_name: "Gold - 20 Hours",
      affiliate_name: "affiliate_username",
      total_hours: 20,
      sale_price: 500.00,
      status: "sold"  // or paid, used
    }
  ]
}
```

**Mark Sale as Paid**
```
PUT /api/packages/sales/:saleId/mark-paid
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "paid"
}

Response: { success: true, message: "Sale marked as paid successfully" }
```

Changes sale status from `pending` or `sold` to `paid`, and records the payment date.

### Manager - Commission Management

**Get Pending Affiliate Commissions**
```
GET /api/packages/commissions/pending
Authorization: Bearer <token>

Response: {
  success: true,
  data: [
    {
      id: 2,  // affiliate user ID
      username: "affiliate_username",
      sales_count: 5,
      pending_amount: 250.00,  // awaiting payout
      paid_amount: 100.00  // already paid
    }
  ]
}
```

**Get Affiliate's Pending Sales (for payout)**
```
GET /api/packages/affiliate/:affiliateId/pending-sales
Authorization: Bearer <token>

Response: {
  success: true,
  data: [
    {
      id: 42,
      package_id: 1,
      customer_name: "John Doe",
      commission_amount: 50.00,
      status: "sold"
    }
  ]
}
```

**Mark Commission as Paid**
```
POST /api/packages/commissions/mark-paid/:affiliateId
Authorization: Bearer <token>
Content-Type: application/json

{
  "salesIds": [42, 43, 44]  // Array of sale IDs to include in payout
}

Response: {
  success: true,
  data: {
    payoutId: 10,
    totalAmount: 150.00,
    salaryCount: 3
  }
}
```

**Get Commission Payout History**
```
GET /api/packages/commissions/history
Authorization: Bearer <token>

Response: {
  success: true,
  data: [
    {
      id: 10,
      affiliate_name: "affiliate_username",
      total_amount: 150.00,
      sales_included: "[42, 43, 44]",  // JSON array
      processed_date: "2024-01-20T14:30:00Z",
      processed_by: "manager_username"
    }
  ]
}
```

## Frontend Components

### PackageManager.jsx
- **Path**: `src/pages/PackageManager.jsx`
- **For**: Admin/Manager users
- **Tabs**:
  1. **Package List** - View all created packages
  2. **Create Package** - Create new packages with hours, price, default commission
  3. **Assign to Trainer** - Assign packages to trainers (with optional commission override)

### AffiliatePackageSales.jsx
- **Path**: `src/pages/AffiliatePackageSales.jsx`
- **For**: Affiliate users
- **Tabs**:
  1. **Sell Package** - Multi-step form
     - Select trainer → Select package → Enter customer details → Record sale
  2. **My Sales & Commissions** - Track all sales with commission status

### TrainerPackageView.jsx
- **Path**: `src/pages/TrainerPackageView.jsx`
- **For**: Trainer users
- **Features**:
  - View all packages sold on your behalf
  - Filter by status (all, pending, confirmed, paid)
  - Mark sales as paid once customer payment received
  - View statistics (total sales, pending, revenue)

### ManagerCommissionPanel.jsx
- **Path**: `src/pages/ManagerCommissionPanel.jsx`
- **For**: Manager users
- **Tabs**:
  1. **Pending Commissions** - Affiliates with unpaid commissions
     - Select affiliates to pay
     - Process payout in bulk
  2. **Payout History** - View all past payouts

## User Workflows

### Admin/Manager: Creating & Configuring Packages

1. Login as manager/admin
2. Navigate to "📦 Packages" (if not on AdminDashboard)
3. Click "➕ Create Package"
   - Name: "Gold - 20 Hours"
   - Hours: 20
   - Price: $500
   - Default Commission: $50 (what each affiliate earns when they sell it)
4. Click "🔗 Assign to Trainer"
   - Select trainer
   - Select package
   - Optionally override commission (e.g., different commit for this trainer)
5. Package is now available for affiliates to sell

### Affiliate: Selling Packages

1. Login as affiliate
2. Automatically shown on "💰 Package Sales Center"
3. Click "💰 Sell Package" tab
4. **Step 1**: Select trainer to sell for
5. **Step 2**: Select package (shows commission you'll earn)
6. **Step 3**: Enter customer details (name, phone, email, sale price)
7. Click "Record Sale"
   - Commission is immediately tracked
   - Can view in "📊 My Sales & Commissions" tab
8. Status shows:
   - **⏳ Pending Payment**: Sale recorded, awaiting customer payment
   - **✓ Sale Confirmed**: Payment confirmed by trainer
   - **💰 Paid to Trainer**: Trainer has paid you (manager processed payout)

### Trainer: Confirming Package Sales & Payment

1. Login as trainer
2. Click "📦 Sold Packages" in navbar
3. See all packages sold on their behalf with:
   - Customer info
   - Package size
   - Affiliate who sold it
   - Sale status
4. Once customer pays, click "✓ Mark as Paid"
5. This updates status to "💰 Paid" and triggers commission calculation

### Manager: Processing Affiliate Payouts

1. Login as manager
2. Click "💵 Commissions" in navbar
3. **Pending Commissions** tab shows:
   - All affiliates with unpaid commissions
   - Total pending amounts
4. Select checkboxes for affiliates to pay
5. Click "✓ Process Payout"
   - Creates payout record
   - Marks sales' commission as paid
6. View history in "📊 Payout History" tab

## Status Flow

```
Sale Created (Pending)
    ↓
Trainer Confirms Payment (Mark as Paid → Status: Paid)
    ↓
Manager Processes Commission Payout → Affiliate Paid
    ↓
Package Used (Optional) → Status: Used
```

## Setting Up Test Data

### 1. Create the database tables:

```bash
cd server
node db/createPackageTables.js
```

### 2. Create test users (if needed):

```bash
# Use existing endpoint or manually insert:
# Manager user (type='manager')
# Trainer user (type='trainer')
# Affiliate user (type='affiliate')
```

### 3. Create sample packages:

Using PackageManager UI or API:
```
POST /api/packages
{
  "name": "Starter - 10 Hours",
  "totalHours": 10,
  "price": 250.00,
  "defaultAffiliateCommission": 25.00
}
```

### 4. Assign to trainers:

```
POST /api/packages/assign
{
  "trainerId": 3,
  "packageId": 1
}
```

## Important Notes

1. **Commission Calculation**: When an affiliate sells a package, the commission is calculated at sale time using:
   - Override commission (if set for that trainer) OR
   - Default commission (from package)

2. **Payment Flow**: 
   - Affiliate sells → Sales recorded in `pending` status
   - Trainer confirms customer paid → Status changes to `paid`
   - Manager processes payout → Commission paid date recorded

3. **Role-Based Access**:
   - ADMIN: Full access (can create packages, assign, manage all)
   - MANAGER: Package management, commission payouts
   - TRAINER: View & confirm sold packages
   - AFFILIATE: Sell packages, track commissions

4. **Database Constraints**:
   - Unique constraint on (trainer_id, package_id)
   - Unique constraint on (trainer_id, booking_date, slot_start_time)
   - Soft delete on packages (is_active flag)

## Troubleshooting

**Affiliate can't see packages for trainer**
- Check trainer_packages table - package must be assigned with is_available=1
- Check packages table - package must have is_active=1

**Commission amount not showing correctly**
- Check trainer_packages.commission_override
- If NULL, uses packages.default_affiliate_commission

**Sales not appearing in trainer view**
- Must have status='pending' or 'sold' or 'paid' 
- Check trainer_id matches logged-in user

**Payout not processing**
- Affiliate must have sales with status='sold' and commission_paid_date=NULL
- Use GET /api/packages/affiliate/:id/pending-sales to verify

## API Testing

### Quick Test Sequence:

1. **Manager creates package**:
   ```bash
   POST http://localhost:5000/api/packages
   ```

2. **Manager assigns to trainer**:
   ```bash
   POST http://localhost:5000/api/packages/assign
   ```

3. **Affiliate sells package**:
   ```bash
   POST http://localhost:5000/api/packages/sales
   ```

4. **Affiliate views their sales**:
   ```bash
   GET http://localhost:5000/api/packages/sales/my
   ```

5. **Trainer marks as paid**:
   ```bash
   PUT http://localhost:5000/api/packages/sales/:saleId/mark-paid
   ```

6. **Manager gets pending commissions**:
   ```bash
   GET http://localhost:5000/api/packages/commissions/pending
   ```

7. **Manager processes payout**:
   ```bash
   POST http://localhost:5000/api/packages/commissions/mark-paid/:affiliateId
   ```

All endpoints require `Authorization: Bearer <token>` header.

