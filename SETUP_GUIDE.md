# Google Forms Clone - Setup Guide

## Complete Application Setup

This guide will walk you through setting up and running the complete Google Forms application with authentication, form creation, and management.

## Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn package manager

## Project Structure

```
google-form/
├── backend/          # Node.js + Express + Prisma backend
├── frontend/         # React + Vite frontend
└── docs/            # Documentation
```

## Backend Setup

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Database
DATABASE_URL="mysql://root:@localhost:3306/google_form"

# JWT Secret (use a strong random string)
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Email Configuration (for verification emails)
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-specific-password"

# Frontend URL
FRONTEND_URL="http://localhost:5173"

# Server Port
PORT=3001

# Node Environment
NODE_ENV="development"
```

### 4. Setup MySQL Database

1. Open MySQL command line or workbench
2. Create the database:

```sql
CREATE DATABASE google_form;
USE google_form;
```

### 5. Run Prisma Migrations

```bash
npx prisma generate
npx prisma db push
```

This will create all the necessary tables in your database.

### 6. Start the Backend Server

```bash
npm start
# or for development with auto-reload
npm run dev
```

The backend will run on `http://localhost:3001`

## Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Usage Flow

### 1. Create an Account

1. Open your browser and go to `http://localhost:5173`
2. You'll be redirected to the login page
3. Click "Create account" to sign up
4. Fill in your details:
   - Full Name
   - Email
   - Password (minimum 6 characters)
   - Contact Number (optional)
5. Click "Create account"
6. You'll see a success message

### 2. Login

1. After signup, you'll be redirected to the login page
2. Enter your email and password
3. Click "Sign in"
4. You'll be redirected to the Dashboard

### 3. Create a Form

1. On the Dashboard, click "Blank form" card
2. A new form will be created and you'll be taken to the Form Editor
3. Edit the form title and description at the top
4. Add questions using the floating toolbar on the right:
   - Click the `+` icon to add a new question
   - Choose question type from the dropdown
   - Add options for multiple choice, checkboxes, or dropdown questions
   - Toggle "Required" to make a question mandatory
5. Use the toolbar icons to:
   - Duplicate a question
   - Delete a question
   - Reorder questions by dragging

### 4. Manage Forms

From the Dashboard, you can:
- View all your created forms
- See response counts
- Click on a form to edit it
- Delete forms using the trash icon
- Search for forms (coming soon)

### 5. Additional Features

- **Preview**: Click the eye icon in the form editor to preview your form
- **Send**: Click the "Send" button to publish your form
- **Responses**: Click the "Responses" tab to view form submissions
- **Settings**: Configure form settings (coming soon)
- **Profile**: Click your user icon to access profile settings or logout

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify` - Verify email
- `POST /api/auth/reset-password` - Request password reset

### Forms
- `GET /api/forms` - Get all user's forms
- `POST /api/forms` - Create new form
- `GET /api/forms/:id` - Get form by ID
- `PUT /api/forms/:id` - Update form
- `DELETE /api/forms/:id` - Delete form

### Questions
- `POST /api/forms/:id/questions` - Add question to form
- `PUT /api/forms/:id/questions/:questionId` - Update question
- `DELETE /api/forms/:id/questions/:questionId` - Delete question
- `PUT /api/forms/:id/questions/reorder` - Reorder questions

### Users
- `GET /api/users/me` - Get current user info
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile

## Troubleshooting

### Backend won't start
- Check if MySQL is running
- Verify DATABASE_URL in .env file
- Make sure the database exists
- Run `npx prisma generate` again

### Frontend can't connect to backend
- Check if backend is running on port 3001
- Check browser console for CORS errors
- Verify API_URL in frontend files

### Login fails
- Make sure you've verified your email (check console logs)
- Check if JWT_SECRET is set in backend .env
- Clear browser localStorage and try again

### Database errors
- Run `npx prisma db push` to sync schema
- Check MySQL connection credentials
- Make sure MySQL server is running

## Technologies Used

### Frontend
- React 18
- Vite
- React Router
- Axios
- Lucide React (icons)
- TailwindCSS

### Backend
- Node.js
- Express
- Prisma ORM
- MySQL
- JWT Authentication
- bcrypt
- nodemailer

## Features

✅ User Authentication (Signup/Login/Logout)
✅ Protected Routes
✅ Form Creation and Management
✅ Dynamic Question Builder
✅ Multiple Question Types
✅ Drag-and-drop Question Reordering
✅ Real-time Form Editing
✅ Auto-save
✅ Form Deletion
✅ Response Count
✅ Beautiful Google Forms-like UI

## Development Tips

1. Keep both frontend and backend running simultaneously
2. Check browser console for frontend errors
3. Check terminal for backend errors
4. Use Prisma Studio to view database: `npx prisma studio`
5. Clear browser cache if you see stale data

## Production Deployment

For production deployment:
1. Set NODE_ENV to "production" in backend .env
2. Build frontend: `npm run build` in frontend directory
3. Use a process manager like PM2 for backend
4. Set up proper MySQL database with backups
5. Use environment variables for sensitive data
6. Enable HTTPS
7. Configure proper CORS settings
8. Set up email service (Gmail, SendGrid, etc.)

## Support

For issues or questions:
1. Check the console logs
2. Review this setup guide
3. Check the database schema in `backend/prisma/schema.prisma`
4. Verify all environment variables are set correctly

---

**Congratulations!** You now have a fully functional Google Forms clone running locally. Happy form building! 🎉
