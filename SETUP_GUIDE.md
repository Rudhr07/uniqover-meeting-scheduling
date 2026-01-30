# 🚀 UniQover Setup Guide

## ⚡ Quick Start (5 minutes)

Your UniQover Meeting Scheduling Platform is ready! You just need to configure Google OAuth to enable login.

---

## 📋 Step 1: Create Google OAuth Credentials

### A. Go to Google Cloud Console
1. Visit: https://console.cloud.google.com/
2. Create a new project OR select an existing project
3. Project name suggestion: "UniQover Meeting Platform"

### B. Enable Required APIs
1. Go to **"APIs & Services"** > **"Library"**
2. Search and enable:
   - ✅ **Google Calendar API**
   - ✅ **Google+ API**

### C. Create OAuth 2.0 Credentials
1. Go to **"APIs & Services"** > **"Credentials"**
2. Click **"+ CREATE CREDENTIALS"** > **"OAuth client ID"**
3. If prompted, configure OAuth consent screen:
   - User Type: **Internal** (for company-only) or **External**
   - App name: **UniQover**
   - User support email: Your email
   - Developer contact: Your email
   - Scopes: Add **`userinfo.email`**, **`userinfo.profile`**, **`calendar`**
   - Save and continue

4. Create OAuth Client ID:
   - Application type: **Web application**
   - Name: **UniQover Web Client**
   
5. **Add Authorized Redirect URI** (CRITICAL):
   ```
   https://appointsync-4.preview.emergentagent.com/auth/callback
   ```

6. Click **CREATE**

7. **Copy Your Credentials**:
   - ✅ Client ID (looks like: `xxxxx.apps.googleusercontent.com`)
   - ✅ Client Secret (looks like: `GOCSPX-xxxxx`)

---

## 📝 Step 2: Configure Backend

### Update Environment Variables

I need you to provide:

1. **Google Client ID**: `_____________________`
2. **Google Client Secret**: `_____________________`

Once you provide these, I'll update the backend configuration and restart the service.

**Optional Configuration:**
- **Company Domain**: If you want to restrict login to a specific email domain (e.g., only `@yourcompany.com` emails), provide the domain name. Otherwise, leave empty to allow any Google account.

---

## ✅ Step 3: Test the Platform

After configuration, you can:

1. **Login**: Visit the app and click "Sign in with Google"
2. **First User = Admin**: The first person to sign up becomes the admin automatically
3. **Admin Dashboard**: 
   - Manage users
   - View all bookings
   - Access analytics
4. **Employee Dashboard**:
   - Get your personal booking link
   - Set your availability
   - View your meetings
5. **Share Booking Link**: Give your booking link to customers

---

## 🎯 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     UNIQOVER PLATFORM                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  🔐 Authentication (Google OAuth 2.0)                       │
│      ↓                                                       │
│  👤 User (Admin or Employee)                                │
│      ↓                                                       │
│  🏠 Dashboard                                               │
│      ├─ Overview (Stats, Today's Meetings)                 │
│      ├─ All Meetings (View, Cancel)                        │
│      ├─ Availability Settings                              │
│      └─ Customer List                                       │
│                                                              │
│  🔗 Personal Booking Link                                   │
│      ↓                                                       │
│  🌐 Public Booking Page                                     │
│      ├─ Step 1: Select Date & Time                         │
│      ├─ Step 2: Enter Customer Details                     │
│      └─ Step 3: Confirmation                               │
│                                                              │
│  📅 Google Calendar Integration                             │
│      └─ Auto-create events in employee's calendar          │
│                                                              │
│  👑 Admin Dashboard (Admin Only)                            │
│      ├─ User Management (Add/Remove/Change Roles)          │
│      ├─ All Bookings (Company-wide)                        │
│      └─ Analytics (Users, Bookings, Statistics)            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 What's Included

✅ **Professional Login Page** - Clean, branded Google OAuth login
✅ **Admin Dashboard** - Full user and booking management
✅ **Employee Dashboard** - Personal meetings, availability, booking link
✅ **Customer Booking Portal** - 3-step booking flow with calendar
✅ **Google Calendar Sync** - Automatic event creation
✅ **Role-Based Access** - Admin vs Employee permissions
✅ **Responsive Design** - Works on desktop, tablet, and mobile
✅ **Modern UI** - Enterprise-grade fintech aesthetic
✅ **Security** - JWT tokens, OAuth 2.0, role-based access control

---

## 📦 Tech Stack

- **Frontend**: React 19, TailwindCSS, Shadcn/UI, React Router
- **Backend**: FastAPI (Python), Motor (MongoDB async)
- **Database**: MongoDB
- **Auth**: Google OAuth 2.0 + JWT
- **Calendar**: Google Calendar API

---

## 🔒 Security Features

- ✅ Password-less authentication (Google OAuth)
- ✅ JWT token-based sessions
- ✅ Role-based access control (RBAC)
- ✅ Company domain restriction (optional)
- ✅ Isolated user calendars
- ✅ Secure API endpoints

---

## 💡 Usage Flow

### For Employees:
1. Login with Google → Dashboard
2. Copy your booking link from the dashboard
3. Share with customers via email/website
4. Set your weekly availability
5. View and manage meetings

### For Customers:
1. Click employee's booking link
2. Select date and time
3. Enter contact details
4. Confirm booking
5. Receive calendar invite

### For Admins:
1. Login with Google → Admin Dashboard
2. View platform statistics
3. Manage users (promote to admin, delete)
4. View all bookings across company
5. Delete bookings if needed

---

## 🚨 Important Notes

⚠️ **First User Becomes Admin**: The first person to sign up automatically gets admin role

⚠️ **Calendar Permissions**: Users must grant calendar access when logging in

⚠️ **Redirect URI**: Must match exactly in Google Console: 
   `https://appointsync-4.preview.emergentagent.com/auth/callback`

⚠️ **Time Zones**: All times stored in UTC, displayed in user's local time

⚠️ **Default Availability**: Monday-Friday, 9 AM - 5 PM (customizable)

---

## 🎯 Next Steps

After setup:

1. ✅ Login and verify admin dashboard works
2. ✅ Set your availability
3. ✅ Test booking flow with your booking link
4. ✅ Invite team members to sign up (they'll be employees by default)
5. ✅ Promote users to admin if needed

**Ready to configure? Please provide your Google OAuth credentials above!**

---

## 📞 Need Help?

Common issues:
- **"OAuth not configured"** → Add credentials to backend .env
- **"Redirect URI mismatch"** → Verify exact URL in Google Console
- **"Calendar not syncing"** → Check Google Calendar API is enabled
- **"Can't delete user"** → Admins cannot delete themselves

**Current Status**: ✅ Platform built and running. Waiting for Google OAuth credentials to enable login.
