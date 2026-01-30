# UniQover - Meeting Scheduling Platform

A professional enterprise-grade internal meeting scheduling platform built with React, FastAPI, and MongoDB.

## 🎯 Features

### For Employees
- **Personal Booking Link**: Each employee gets a unique shareable link
- **Google Calendar Integration**: Automatic two-way sync with Google Calendar
- **Dashboard**: View today's meetings, upcoming bookings, and customer list
- **Availability Management**: Set weekly availability hours
- **Meeting Management**: View and cancel bookings

### For Admins
- **User Management**: Add/remove users, change roles (admin/employee)
- **Global Overview**: View all bookings across the organization
- **Analytics**: Track total users, bookings, and meeting statistics
- **Full Control**: Manage all bookings and users from central dashboard

### For Customers (Public)
- **Easy Booking**: Simple 3-step booking process
- **Time Slot Selection**: Visual calendar and time picker
- **Instant Confirmation**: Receive calendar invites via email
- **Professional UI**: Clean, trust-focused design

## 🛠 Tech Stack

- **Frontend**: React 19, React Router, TailwindCSS, Shadcn/UI
- **Backend**: FastAPI, Python 3.11
- **Database**: MongoDB (Motor async driver)
- **Authentication**: Google OAuth 2.0, JWT
- **Calendar**: Google Calendar API

## 🚀 Setup Instructions

### Prerequisites

1. **Google Cloud Project Setup**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable the following APIs:
     - Google Calendar API
     - Google+ API (for OAuth)
   
2. **Create OAuth 2.0 Credentials**
   - Navigate to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Application type: "Web application"
   - Add authorized redirect URI:
     ```
     https://appointsync-4.preview.emergentagent.com/auth/callback
     ```
   - Save the Client ID and Client Secret

### Backend Configuration

1. Update `/app/backend/.env` with your credentials:

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="uniqover_db"
CORS_ORIGINS="*"
JWT_SECRET="uniqover-secret-key-change-in-production-12345"

# Add your Google OAuth credentials here
GOOGLE_CLIENT_ID="your-client-id-here.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-client-secret-here"

# Optional: Restrict to company domain (e.g., "yourcompany.com")
COMPANY_DOMAIN=""

FRONTEND_URL="https://appointsync-4.preview.emergentagent.com"
```

2. Restart the backend:
```bash
sudo supervisorctl restart backend
```

### Testing Locally

1. Login with Google (first user becomes admin)
2. Access admin dashboard to:
   - View analytics
   - Manage users
   - Promote users to admin
3. Access employee dashboard to:
   - Get your booking link
   - Set availability
   - View meetings
4. Share booking link with customers

## 📱 User Roles

### Admin
- Full system access
- User management (create, delete, change roles)
- View all bookings across employees
- Analytics and statistics

### Employee
- Personal booking link
- Google Calendar sync
- Manage own availability
- View and manage own bookings
- Customer list

## 🔗 Key Routes

### Employee/Admin Routes (Authenticated)
- `/login` - Google OAuth login
- `/dashboard` - Main dashboard (role-based routing)
- `/admin/*` - Admin-only pages

### Customer Routes (Public)
- `/book/:employeeSlug` - Public booking page for customers

### API Endpoints
- `GET /api/auth/google/url` - Get OAuth URL
- `POST /api/auth/google/callback` - OAuth callback
- `GET /api/auth/me` - Current user info
- `GET /api/bookings` - List bookings
- `POST /api/bookings/public` - Create booking (public)
- `GET /api/users` - List users (admin)
- `GET /api/availability` - Get/set availability
- `GET /api/analytics/stats` - Platform statistics (admin)

## 🎨 Design System

### Colors
- **Primary Blue**: `#2C4563` (Navy)
- **Accent Gold**: `#F2A900` (Warm gold)
- **Background**: `#F8FAFC` (Light slate)
- **Text**: Slate-900 to Slate-500

### Typography
- **Headings**: Manrope (bold, tracking-tight)
- **Body**: Inter (clean, readable)
- **Monospace**: JetBrains Mono

### Components
- Built with Shadcn/UI
- Consistent spacing and shadows
- Professional fintech aesthetic

## 🔐 Security Features

- JWT-based authentication
- Google OAuth 2.0
- Company domain restriction (optional)
- Role-based access control (RBAC)
- Secure password-less authentication

## 📊 Database Schema

### Users Collection
```javascript
{
  id: UUID,
  email: String,
  name: String,
  picture: String,
  role: "admin" | "employee",
  google_tokens: Object,
  calendar_synced: Boolean,
  booking_slug: String,
  created_at: DateTime
}
```

### Bookings Collection
```javascript
{
  id: UUID,
  employee_id: UUID,
  employee_name: String,
  employee_email: String,
  customer_name: String,
  customer_email: String,
  customer_phone: String,
  meeting_title: String,
  start_time: DateTime,
  end_time: DateTime,
  status: "confirmed" | "cancelled" | "completed",
  google_event_id: String,
  notes: String,
  created_at: DateTime
}
```

### Availability Collection
```javascript
{
  id: UUID,
  employee_id: UUID,
  day_of_week: 0-6, // 0=Monday, 6=Sunday
  start_time: "HH:MM",
  end_time: "HH:MM",
  is_available: Boolean
}
```

## 🚨 Important Notes

1. **First User = Admin**: The first user to sign up automatically becomes an admin
2. **Google Calendar Permissions**: Users must grant calendar access during login
3. **Time Zones**: All times are stored in UTC and converted for display
4. **Booking Duration**: Default meeting duration is 30 minutes
5. **Availability**: Default availability is Mon-Fri, 9 AM - 5 PM

## 📝 Next Steps

### Phase 2 (Future Enhancements)
- Email notifications (SendGrid/Resend)
- SMS reminders (Twilio)
- Custom meeting durations
- Recurring meetings
- Team scheduling
- Meeting notes and attachments
- Video conferencing integration (Zoom/Meet)
- Advanced analytics and reporting
- Export bookings to CSV
- Custom branding per employee

## 🐛 Troubleshooting

### "Google OAuth not configured" error
- Make sure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set in `/app/backend/.env`
- Restart backend after updating: `sudo supervisorctl restart backend`

### Calendar events not creating
- Check that Google Calendar API is enabled in your Google Cloud project
- Verify OAuth scopes include `https://www.googleapis.com/auth/calendar`
- Ensure user has granted calendar permissions

### Booking link not working
- Verify employee has a valid `booking_slug` in the database
- Check that the employee exists and is active

## 📄 License

Proprietary - Internal Use Only

## 🙏 Support

For issues or questions, contact your system administrator.

---

**Built with ❤️ for enterprise scheduling needs**
