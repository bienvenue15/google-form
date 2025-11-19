# TODO List for Google-Forms-Style Application

## 1. Project Setup
- [x] Create project directory structure (frontend/, backend/, docker/, docs/)
- [ ] Set up MySQL database manually (no Docker)
- [x] Initialize backend Node.js project with JavaScript, install dependencies (Express, Prisma, bcrypt, jsonwebtoken, nodemailer, multer, uuid, nodemon (dev))
- [x] Initialize frontend Vite React JavaScript project, install dependencies (Tailwind CSS, react-router-dom, axios, @dnd-kit/*)

## 2. Database Design and Setup
- [x] Design MySQL schema with Prisma: Users, Forms, Questions, Responses, Templates, etc.
- [ ] Create Prisma migrations and seed data (test users, sample forms)
- [ ] Set up database connection and ORM configuration

## 3. Backend Authentication & User Management
- [x] Implement user signup with email verification (token emailed)
- [x] Implement login with JWT and secure cookies
- [x] Implement password reset via email
- [x] Add role support (normal user, admin)
- [x] Create user management endpoints (CRUD for users, profile)

## 4. Backend Form Management
- [x] Create form CRUD endpoints (create, read, update, delete forms)
- [x] Implement question types and validation rules
- [x] Add form settings (title, description, theme, etc.)
- [x] Support templates gallery (save/reuse templates)

## 5. Backend Responses & Analytics
- [x] Implement response submission endpoint with rate limiting
- [x] Store responses with timestamps and identifiers
- [x] Create analytics endpoints (aggregate data, charts)
- [x] Add export functionality (CSV, PDF)

## 6. Backend File Uploads & Security
- [x] Implement file upload handling (local storage, design for S3)
- [x] Add CSRF protection, input sanitization, parameterized queries
- [x] Validate and sanitize uploaded files

## 7. Frontend Authentication UI
- [x] Create signup, login, password reset forms
- [x] Implement email verification flow
- [x] Add protected routes with JWT handling

## 8. Frontend Dashboard
- [x] Build dashboard listing forms (thumbnails, sort/filter)
- [x] Add templates gallery
- [x] Implement form actions (rename, delete, duplicate, open in new tab)

## 9. Frontend Form Builder
- [x] Create form editor with drag-and-drop questions
- [x] Support all question types with properties pane
- [x] Add auto-save, preview mode, publish/unpublish
- [x] Implement toolbar (add question, duplicate, etc.)

## 10. Frontend Form Response & Analytics
- [x] Build public form response page
- [x] Create analytics page with charts and export options
- [x] Handle file uploads in responses

## 11. Admin Panel (Optional)
- [x] Add admin routes and UI for viewing users, forms, analytics

## 12. Testing & Documentation
- [ ] Write unit tests for backend core logic
- [ ] Write integration tests for critical endpoints
- [ ] Generate OpenAPI/Swagger documentation
- [ ] Create README with run instructions, test credentials, Postman requests

## 13. Deployment & Final Touches
- [ ] Create manual setup instructions (no Docker)
- [ ] Provide accessibility checklist and next features list
- [ ] Test end-to-end functionality (registration, form creation, responses, export)
- [ ] Verify acceptance criteria
