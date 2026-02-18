#!/bin/bash
# Database setup script - Run this to create tables

echo "🚀 GymWebsite Database Setup"
echo "============================"
echo ""

if [ ! -f ".env.local" ]; then
  echo "❌ Error: .env.local file not found!"
  echo "Please create .env.local with database credentials"
  exit 1
fi

echo "📦 Installing dependencies..."
npm install --save mysql2 dotenv

echo ""
echo "🗄️  Creating database tables..."
node server/db/setupDatabase.js

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Database setup complete!"
  echo ""
  echo "Next steps:"
  echo "1. Start the server: npm run server:dev"
  echo "2. API will be available at http://localhost:5000"
else
  echo ""
  echo "❌ Database setup failed. Check your credentials:"
  echo "   - MYSQL_HOST"
  echo "   - MYSQL_USER"
  echo "   - MYSQL_PASSWORD"
  echo "   - MYSQL_DATABASE"
  echo ""
  echo "Edit .env.local and try again."
  exit 1
fi
