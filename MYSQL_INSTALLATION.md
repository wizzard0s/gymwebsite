# MySQL Installation Guide for Windows

## Option 1: Download MySQL Community Edition (Easiest)

### Step 1: Download MySQL Installer
1. Go to: https://dev.mysql.com/downloads/installer/
2. Click "Download" for "mysql-installer-community-X.X.X.msi"
3. Choose "No thanks, just download"

### Step 2: Run the Installer
1. Open the downloaded `.msi` file
2. Choose "Server only" or "Full" installation
3. Click "Configure MySQL Server" → "TCP/IP" (Port 3306)
4. Continue through setup (use default options)

### Step 3: Verify Installation
Open PowerShell and run:
```powershell
mysql --version
```

Should show: `mysql Ver 8.0.X for Win64 on x86_64`

---

## Option 2: Quick Install via Chocolatey (If you have it)

```powershell
choco install mysql -y
```

---

## Option 3: Portable MySQL (No Installation)

1. Download from: https://dev.mysql.com/downloads/mysql/ → "Windows (x86, 64-bit), ZIP Archive"
2. Extract to: `C:\MySQL`
3. Add to Windows PATH:
   - Right-click Start → "Edit environment variables"
   - Click "Environment Variables"
   - Under "System variables", click "Path" → "Edit"
   - Click "New" and add: `C:\MySQL\bin`
   - Click OK, OK, OK

---

## Test Connection to Your Server

Once MySQL CLI is installed, test the connection:

```powershell
mysql -h 102.222.124.10 -u themaatx_dev -pM@M@5t3r_1234_!@#$
```

If successful, you'll see: `mysql>`

Then run:
```sql
CREATE DATABASE IF NOT EXISTS themaatx_gymsite;
USE themaatx_gymsite;
```

---

## Setup Database Tables

Once MySQL CLI is working and you can connect, run:

```powershell
cd c:\Users\nico.debeer\Dev\gymwebsite
npm run setup:db
```

This will:
1. Create the `users` table with:
   - username, password, email
   - type, auth_type
   - created_date, updated_date
   - is_active, last_login

2. Create the `user_audit_log` table

---

## Node.js Setup Script (Alternative to CLI)

Once mysql2 is installed and you have valid credentials, run:

```powershell
cd c:\Users\nico.debeer\Dev\gymwebsite
node server/db/setupDatabase.js
```

This will connect via Node.js and create all tables automatically.

---

## Troubleshooting

### "Access denied for user 'themaatx_dev'"
- Verify credentials in `.env.local`
- Ensure the user exists in MySQL server
- Check if database `themaatx_gymsite` exists

### "Can't connect to MySQL server on '102.222.124.10'"
- Firewall may be blocking port 3306
- MySQL server may not be accepting remote connections
- Check if IP address and port are correct

### "mysql: The term 'mysql' is not recognized"
- MySQL CLI is not installed or not in PATH
- Try restarting PowerShell after installation
- Or add `C:\Program Files\MySQL\MySQL Server 8.0\bin` to PATH manually

---

## Next Steps

1. ✅ Install MySQL Community Edition
2. ✅ Verify: `mysql --version`
3. ✅ Test connection: `mysql -h 102.222.124.10 -u themaatx_dev -p`
4. ✅ Run: `npm run setup:db`
5. ✅ Start backend: `npm run server:dev`
6. ✅ Start frontend: `npm run dev`
