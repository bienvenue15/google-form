# 🚀 Quick Test - Verify Everything Works

## ✅ Pre-flight Checklist

### 1. Backend Status
```bash
cd backend
npm start
```

**Look for:**
- ✅ "Server running on port 3001"
- ❌ NO "circular dependency" warnings
- ❌ NO "DATABASE_URL" errors

### 2. Frontend Status
```bash
cd frontend
npm run dev
```

**Look for:**
- ✅ "Local: http://localhost:5173/"
- ❌ NO import errors

---

## 🧪 5-Minute Test

### Test 1: Signup (1 min)
1. Go to `http://localhost:5173/signup`
2. Fill form:
   - Name: `Test User`
   - Email: `test@example.com`
   - Password: `test123`
3. Click "Create account"

**Expected:** ✅ Success message → Auto-redirect to login

**If it fails:** Check backend terminal for errors

---

### Test 2: Login (1 min)
1. Enter:
   - Email: `test@example.com`
   - Password: `test123`
2. Click "Sign in"

**Expected:** ✅ Redirect to Dashboard

**If it fails:** Check if user was created in database

---

### Test 3: Dashboard Design Check (1 min)
**Should see:**
- ✅ Top navigation with search bar
- ✅ "Start a new form" heading
- ✅ Blank form card (with + icon)
- ✅ 5 Template cards:
  - Party Invite (yellow)
  - Contact Information (green)
  - RSVP (gray)
  - T-Shirt Sign Up (purple)
  - Event Registration (red)
- ✅ "Template gallery" link (top right)
- ✅ User profile icon (top right)

**Matches Image 2?** ✅

---

### Test 4: Create Form (1 min)
1. Click "Blank form" card
2. Wait for redirect

**Expected:**
- ✅ New form created
- ✅ Redirects to Form Editor
- ✅ URL: `/form/[some-id]/edit`

**If it fails:** Check backend `/api/forms` endpoint

---

### Test 5: Form Editor Design Check (1 min)
**Should see:**

#### Top Header:
- ✅ Menu icon (left)
- ✅ "Untitled form" (editable)
- ✅ Star icon
- ✅ "All changes saved" text
- ✅ Icons: Undo, Redo, Preview, Theme, Link, Collaborators
- ✅ Purple "Send" button
- ✅ User avatar (right)

#### Tabs:
- ✅ Questions (active, purple underline)
- ✅ Responses
- ✅ Settings

#### Form Area:
- ✅ Purple top border on first card
- ✅ "Untitled form" title (editable)
- ✅ "Form description" field

#### Floating Sidebar (right):
- ✅ + (Add question)
- ✅ Other icons (Import, Text, Image, Video, Section)

**Matches Image 1?** ✅

---

### Test 6: Add Question (1 min)
1. Click the **+** button (floating sidebar)
2. Question card appears

**Should see:**
- ✅ "Untitled Question" text field
- ✅ Image icon
- ✅ "Multiple choice" dropdown
- ✅ "Option 1" with radio button
- ✅ "Add option" and "add Other" links
- ✅ Bottom toolbar:
  - Copy icon (duplicate)
  - Trash icon (delete)
  - "Required" toggle
  - 3-dot menu

---

### Test 7: Edit Question (30 sec)
1. Click question text → Type "What is your name?"
2. Click dropdown → Select "Short answer"
3. Toggle "Required" switch

**Expected:**
- ✅ Changes save automatically
- ✅ "All changes saved" appears in header

---

### Test 8: Back to Dashboard (30 sec)
1. Click menu icon (top left)
2. Should return to dashboard

**Should see:**
- ✅ Your new form in "Today" section
- ✅ Shows current time (e.g., "12:47 PM")
- ✅ Hover → Row highlights
- ✅ Click 3-dot menu → See options:
  - Rename
  - Open in new tab
  - Remove

---

## 📊 Results

| Test | Status | Time |
|------|--------|------|
| Signup | ⬜ | ___ |
| Login | ⬜ | ___ |
| Dashboard Design | ⬜ | ___ |
| Create Form | ⬜ | ___ |
| Editor Design | ⬜ | ___ |
| Add Question | ⬜ | ___ |
| Edit Question | ⬜ | ___ |
| Back to Dashboard | ⬜ | ___ |

**All ✅?** → **YOU'RE READY TO GO!** 🎉

---

## 🐛 Troubleshooting

### Problem: Backend won't start
**Solutions:**
1. Check MySQL is running
2. Verify `.env` file exists in `/backend`
3. Run `npx prisma generate`
4. Check port 3001 is free

### Problem: "DATABASE_URL not found"
**Solutions:**
1. Create `/backend/.env` file
2. Add: `DATABASE_URL="mysql://root:@localhost:3306/google_form"`
3. Restart backend

### Problem: "Cannot read properties of undefined (reading 'user')"
**Solutions:**
1. Stop backend (Ctrl+C)
2. Run `npx prisma generate`
3. Start backend again

### Problem: Frontend shows 401 errors
**Solutions:**
1. Clear localStorage: `localStorage.clear()`
2. Login again
3. Check JWT_SECRET in `.env`

### Problem: Forms not showing in dashboard
**Solutions:**
1. Check backend terminal for errors
2. Open DevTools → Network tab
3. Look for `/api/forms` request
4. Check response

### Problem: Question won't save
**Solutions:**
1. Check backend terminal
2. Verify form ID is correct
3. Check authorization token

---

## 🎯 Quick Database Check

### Check if user was created:
```sql
SELECT * FROM users WHERE email = 'test@example.com';
```

### Check if form was created:
```sql
SELECT * FROM forms ORDER BY createdAt DESC LIMIT 1;
```

### Check if question was created:
```sql
SELECT * FROM questions ORDER BY id DESC LIMIT 1;
```

---

## ✨ Success Criteria

**Your app is working if:**
1. ✅ Can signup without errors
2. ✅ Can login and see dashboard
3. ✅ Dashboard matches Image 2
4. ✅ Can create blank form
5. ✅ Form editor matches Image 1
6. ✅ Can add questions
7. ✅ Changes auto-save
8. ✅ Forms appear in dashboard
9. ✅ Can delete forms
10. ✅ Everything is responsive

**ALL ✅?** → **PERFECT! Start building forms!** 🚀

---

## 📞 Need Help?

### Check these files:
- `FIXES_APPLIED.md` - All bug fixes
- `CIRCULAR_DEPENDENCY_FIX.md` - Backend fix details
- `GOOGLE_FORMS_COMPLETE_GUIDE.md` - Complete documentation

### Common commands:
```bash
# Restart backend
cd backend && npm start

# Restart frontend
cd frontend && npm run dev

# Regenerate Prisma client
cd backend && npx prisma generate

# View database
cd backend && npx prisma studio

# Clear everything and restart
# 1. Stop both servers (Ctrl+C)
# 2. Clear browser data (F12 → Application → Clear storage)
# 3. Restart backend
# 4. Restart frontend
# 5. Test again
```

---

**Ready? Start testing!** ⏱️
