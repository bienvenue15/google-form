# Quick Start Guide

## Get Started in 5 Minutes

### 1. Setup Backend

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file (copy from .env.example and update values)
cp .env.example .env

# Setup database
npx prisma generate
npx prisma db push

# Start backend server
npm start
```

Backend will run on: http://localhost:3001

### 2. Setup Frontend

Open a new terminal:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will run on: http://localhost:5173

### 3. Use the Application

1. Open http://localhost:5173 in your browser
2. Click "Create account" to sign up
3. Login with your credentials
4. Click "Blank form" to create your first form
5. Add questions using the toolbar
6. Click "Send" to publish your form

## Important Notes

- Make sure MySQL is running before starting the backend
- Update the `.env` file in the backend directory with your database credentials
- Both frontend and backend must be running simultaneously
- Default MySQL connection: `mysql://root:@localhost:3306/google_form`

## Need Help?

See the complete [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions and troubleshooting.

## Features at a Glance

✅ User authentication with email verification
✅ Create and manage multiple forms
✅ Multiple question types (short answer, paragraph, multiple choice, checkboxes, dropdown, date)
✅ Drag-and-drop question reordering
✅ Real-time auto-save
✅ Beautiful Google Forms-inspired UI
✅ Form preview and publishing
✅ Response tracking
✅ User profile management

Happy form building! 🚀
