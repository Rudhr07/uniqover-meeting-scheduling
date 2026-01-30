from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import os
import logging
import uuid
import jwt
import requests
from pathlib import Path
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request as GoogleRequest
from googleapiclient.discovery import build

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION = 7  # days

# Google OAuth Configuration (User will provide these)
GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')
GOOGLE_CLIENT_SECRET = os.environ.get('GOOGLE_CLIENT_SECRET', '')
GOOGLE_REDIRECT_URI = f"{os.environ.get('FRONTEND_URL', 'http://localhost:3000')}/auth/callback"
COMPANY_DOMAIN = os.environ.get('COMPANY_DOMAIN', '')  # e.g., "yourcompany.com" to restrict

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============= MODELS =============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    picture: Optional[str] = None
    role: str = "employee"  # admin or employee
    google_tokens: Optional[dict] = None
    calendar_synced: bool = False
    booking_slug: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str
    calendar_synced: bool
    booking_slug: str
    created_at: datetime

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    employee_name: str
    employee_email: str
    customer_name: str
    customer_email: EmailStr
    customer_phone: Optional[str] = None
    meeting_title: str
    start_time: datetime
    end_time: datetime
    status: str = "confirmed"  # confirmed, cancelled, completed
    google_event_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BookingCreate(BaseModel):
    employee_slug: str
    customer_name: str
    customer_email: EmailStr
    customer_phone: Optional[str] = None
    meeting_title: str
    start_time: datetime
    end_time: datetime
    notes: Optional[str] = None

class Availability(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    day_of_week: int  # 0=Monday, 6=Sunday
    start_time: str  # HH:MM format
    end_time: str  # HH:MM format
    is_available: bool = True

class AvailabilityCreate(BaseModel):
    day_of_week: int
    start_time: str
    end_time: str
    is_available: bool = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ============= AUTH UTILITIES =============

def create_jwt_token(user_data: dict) -> str:
    """Create JWT token for user"""
    payload = {
        "user_id": user_data["id"],
        "email": user_data["email"],
        "role": user_data["role"],
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify JWT token and return current user"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current_user: dict = Depends(get_current_user)):
    """Require admin role"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def get_google_credentials(user: dict) -> Optional[Credentials]:
    """Get and refresh Google credentials for user"""
    if not user.get("google_tokens"):
        return None
    
    tokens = user["google_tokens"]
    creds = Credentials(
        token=tokens.get("access_token"),
        refresh_token=tokens.get("refresh_token"),
        token_uri="https://oauth2.googleapis.com/token",
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET
    )
    
    # Refresh if expired
    if creds.expired and creds.refresh_token:
        creds.refresh(GoogleRequest())
        # Update tokens in database
        await db.users.update_one(
            {"id": user["id"]},
            {"$set": {"google_tokens.access_token": creds.token}}
        )
    
    return creds

# ============= AUTH ROUTES =============

@api_router.get("/auth/google/url")
async def get_google_auth_url():
    """Get Google OAuth URL for frontend to redirect"""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET")
    
    scopes = [
        "openid",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/userinfo.profile",
        "https://www.googleapis.com/auth/calendar"
    ]
    
    auth_url = (
        "https://accounts.google.com/o/oauth2/v2/auth?"
        f"client_id={GOOGLE_CLIENT_ID}&"
        f"redirect_uri={GOOGLE_REDIRECT_URI}&"
        "response_type=code&"
        f"scope={'+'.join(scopes)}&"
        "access_type=offline&"
        "prompt=consent"
    )
    
    return {"url": auth_url}

@api_router.post("/auth/google/callback")
async def google_callback(code: str):
    """Handle Google OAuth callback"""
    try:
        # Exchange code for tokens
        token_response = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code"
            }
        )
        
        if token_response.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to exchange code for tokens")
        
        tokens = token_response.json()
        
        # Get user info
        user_info_response = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {tokens['access_token']}"}
        )
        
        if user_info_response.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to get user info")
        
        user_info = user_info_response.json()
        
        # Check company domain restriction if set
        if COMPANY_DOMAIN and not user_info["email"].endswith(f"@{COMPANY_DOMAIN}"):
            raise HTTPException(status_code=403, detail=f"Only {COMPANY_DOMAIN} email addresses are allowed")
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_info["email"]}, {"_id": 0})
        
        if existing_user:
            # Update tokens
            await db.users.update_one(
                {"email": user_info["email"]},
                {"$set": {
                    "google_tokens": tokens,
                    "calendar_synced": True,
                    "picture": user_info.get("picture")
                }}
            )
            user_data = {**existing_user, "google_tokens": tokens, "calendar_synced": True}
        else:
            # Create new user (first user is admin)
            user_count = await db.users.count_documents({})
            new_user = User(
                email=user_info["email"],
                name=user_info.get("name", user_info["email"]),
                picture=user_info.get("picture"),
                role="admin" if user_count == 0 else "employee",
                google_tokens=tokens,
                calendar_synced=True
            )
            user_dict = new_user.model_dump()
            user_dict["created_at"] = user_dict["created_at"].isoformat()
            await db.users.insert_one(user_dict)
            user_data = new_user.model_dump()
        
        # Create JWT token
        jwt_token = create_jwt_token(user_data)
        
        return TokenResponse(
            access_token=jwt_token,
            user=UserResponse(**user_data)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"OAuth callback error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(**current_user)

# ============= USER ROUTES =============

@api_router.get("/users", response_model=List[UserResponse])
async def list_users(current_user: dict = Depends(require_admin)):
    """List all users (admin only)"""
    users = await db.users.find({}, {"_id": 0, "google_tokens": 0}).to_list(1000)
    return [UserResponse(**user) for user in users]

@api_router.patch("/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, current_user: dict = Depends(require_admin)):
    """Update user role (admin only)"""
    if role not in ["admin", "employee"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"role": role}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "Role updated successfully"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(require_admin)):
    """Delete user (admin only)"""
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Also delete user's bookings and availability
    await db.bookings.delete_many({"employee_id": user_id})
    await db.availability.delete_many({"employee_id": user_id})
    
    return {"message": "User deleted successfully"}

# ============= BOOKING ROUTES =============

@api_router.get("/bookings", response_model=List[Booking])
async def list_bookings(current_user: dict = Depends(get_current_user)):
    """List bookings (all for admin, own for employee)"""
    query = {} if current_user["role"] == "admin" else {"employee_id": current_user["id"]}
    bookings = await db.bookings.find(query, {"_id": 0}).sort("start_time", -1).to_list(1000)
    return [Booking(**booking) for booking in bookings]

@api_router.get("/bookings/upcoming", response_model=List[Booking])
async def list_upcoming_bookings(current_user: dict = Depends(get_current_user)):
    """List upcoming bookings"""
    query = {
        "start_time": {"$gte": datetime.now(timezone.utc).isoformat()},
        "status": "confirmed"
    }
    if current_user["role"] != "admin":
        query["employee_id"] = current_user["id"]
    
    bookings = await db.bookings.find(query, {"_id": 0}).sort("start_time", 1).to_list(100)
    return [Booking(**booking) for booking in bookings]

@api_router.get("/bookings/today", response_model=List[Booking])
async def list_today_bookings(current_user: dict = Depends(get_current_user)):
    """List today's bookings"""
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    
    query = {
        "start_time": {"$gte": today_start.isoformat(), "$lt": today_end.isoformat()},
        "status": "confirmed"
    }
    if current_user["role"] != "admin":
        query["employee_id"] = current_user["id"]
    
    bookings = await db.bookings.find(query, {"_id": 0}).sort("start_time", 1).to_list(100)
    return [Booking(**booking) for booking in bookings]

@api_router.post("/bookings/public", response_model=Booking)
async def create_booking_public(booking_data: BookingCreate):
    """Create booking (public endpoint for customers)"""
    # Find employee by slug
    employee = await db.users.find_one({"booking_slug": booking_data.employee_slug}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check if time slot is available
    existing_booking = await db.bookings.find_one({
        "employee_id": employee["id"],
        "status": "confirmed",
        "$or": [
            {"start_time": {"$lt": booking_data.end_time.isoformat()}, "end_time": {"$gt": booking_data.start_time.isoformat()}}
        ]
    })
    
    if existing_booking:
        raise HTTPException(status_code=409, detail="Time slot not available")
    
    # Create booking
    booking = Booking(
        employee_id=employee["id"],
        employee_name=employee["name"],
        employee_email=employee["email"],
        customer_name=booking_data.customer_name,
        customer_email=booking_data.customer_email,
        customer_phone=booking_data.customer_phone,
        meeting_title=booking_data.meeting_title,
        start_time=booking_data.start_time,
        end_time=booking_data.end_time,
        notes=booking_data.notes
    )
    
    # Create Google Calendar event
    try:
        creds = await get_google_credentials(employee)
        if creds:
            service = build('calendar', 'v3', credentials=creds)
            event = {
                'summary': booking_data.meeting_title,
                'description': f"Meeting with {booking_data.customer_name}\nEmail: {booking_data.customer_email}\nPhone: {booking_data.customer_phone or 'N/A'}\nNotes: {booking_data.notes or 'N/A'}",
                'start': {'dateTime': booking_data.start_time.isoformat(), 'timeZone': 'UTC'},
                'end': {'dateTime': booking_data.end_time.isoformat(), 'timeZone': 'UTC'},
                'attendees': [
                    {'email': booking_data.customer_email}
                ]
            }
            
            calendar_event = service.events().insert(calendarId='primary', body=event).execute()
            booking.google_event_id = calendar_event['id']
    except Exception as e:
        logger.error(f"Failed to create calendar event: {e}")
    
    # Save to database
    booking_dict = booking.model_dump()
    booking_dict["start_time"] = booking_dict["start_time"].isoformat()
    booking_dict["end_time"] = booking_dict["end_time"].isoformat()
    booking_dict["created_at"] = booking_dict["created_at"].isoformat()
    await db.bookings.insert_one(booking_dict)
    
    return booking

@api_router.patch("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, current_user: dict = Depends(get_current_user)):
    """Cancel booking"""
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check permission
    if current_user["role"] != "admin" and booking["employee_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update status
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": "cancelled"}}
    )
    
    # Delete from Google Calendar
    try:
        if booking.get("google_event_id"):
            creds = await get_google_credentials(current_user)
            if creds:
                service = build('calendar', 'v3', credentials=creds)
                service.events().delete(calendarId='primary', eventId=booking["google_event_id"]).execute()
    except Exception as e:
        logger.error(f"Failed to delete calendar event: {e}")
    
    return {"message": "Booking cancelled successfully"}

@api_router.delete("/bookings/{booking_id}")
async def delete_booking(booking_id: str, current_user: dict = Depends(require_admin)):
    """Delete booking (admin only)"""
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Delete from Google Calendar
    try:
        if booking.get("google_event_id"):
            employee = await db.users.find_one({"id": booking["employee_id"]}, {"_id": 0})
            if employee:
                creds = await get_google_credentials(employee)
                if creds:
                    service = build('calendar', 'v3', credentials=creds)
                    service.events().delete(calendarId='primary', eventId=booking["google_event_id"]).execute()
    except Exception as e:
        logger.error(f"Failed to delete calendar event: {e}")
    
    await db.bookings.delete_one({"id": booking_id})
    return {"message": "Booking deleted successfully"}

# ============= AVAILABILITY ROUTES =============

@api_router.get("/availability", response_model=List[Availability])
async def get_availability(current_user: dict = Depends(get_current_user)):
    """Get user's availability"""
    availability = await db.availability.find({"employee_id": current_user["id"]}, {"_id": 0}).to_list(100)
    return [Availability(**avail) for avail in availability]

@api_router.get("/availability/{employee_slug}", response_model=List[Availability])
async def get_employee_availability(employee_slug: str):
    """Get employee availability (public)"""
    employee = await db.users.find_one({"booking_slug": employee_slug}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    availability = await db.availability.find({"employee_id": employee["id"]}, {"_id": 0}).to_list(100)
    return [Availability(**avail) for avail in availability]

@api_router.post("/availability", response_model=Availability)
async def create_availability(avail_data: AvailabilityCreate, current_user: dict = Depends(get_current_user)):
    """Create availability slot"""
    availability = Availability(
        employee_id=current_user["id"],
        **avail_data.model_dump()
    )
    
    await db.availability.insert_one(availability.model_dump())
    return availability

@api_router.put("/availability/batch")
async def update_availability_batch(availability_list: List[AvailabilityCreate], current_user: dict = Depends(get_current_user)):
    """Update all availability (replace)"""
    # Delete existing
    await db.availability.delete_many({"employee_id": current_user["id"]})
    
    # Insert new
    if availability_list:
        new_availability = [
            Availability(employee_id=current_user["id"], **avail.model_dump()).model_dump()
            for avail in availability_list
        ]
        await db.availability.insert_many(new_availability)
    
    return {"message": "Availability updated successfully"}

@api_router.delete("/availability/{avail_id}")
async def delete_availability(avail_id: str, current_user: dict = Depends(get_current_user)):
    """Delete availability slot"""
    result = await db.availability.delete_one({"id": avail_id, "employee_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Availability not found")
    return {"message": "Availability deleted successfully"}

# ============= EMPLOYEE PUBLIC INFO =============

@api_router.get("/employee/{employee_slug}")
async def get_employee_info(employee_slug: str):
    """Get employee public info for booking page"""
    employee = await db.users.find_one(
        {"booking_slug": employee_slug},
        {"_id": 0, "google_tokens": 0}
    )
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    return {
        "name": employee["name"],
        "email": employee["email"],
        "picture": employee.get("picture"),
        "booking_slug": employee["booking_slug"]
    }

# ============= CALENDAR ROUTES =============

@api_router.get("/calendar/events")
async def get_calendar_events(start_date: str, end_date: str, current_user: dict = Depends(get_current_user)):
    """Get calendar events from Google Calendar"""
    try:
        creds = await get_google_credentials(current_user)
        if not creds:
            raise HTTPException(status_code=400, detail="Calendar not connected")
        
        service = build('calendar', 'v3', credentials=creds)
        events_result = service.events().list(
            calendarId='primary',
            timeMin=start_date,
            timeMax=end_date,
            singleEvents=True,
            orderBy='startTime'
        ).execute()
        
        return events_result.get('items', [])
    except Exception as e:
        logger.error(f"Failed to fetch calendar events: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch calendar events")

# ============= ANALYTICS ROUTES =============

@api_router.get("/analytics/stats")
async def get_analytics_stats(current_user: dict = Depends(require_admin)):
    """Get analytics statistics (admin only)"""
    total_users = await db.users.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    upcoming_bookings = await db.bookings.count_documents({
        "start_time": {"$gte": datetime.now(timezone.utc).isoformat()},
        "status": "confirmed"
    })
    today_bookings = await db.bookings.count_documents({
        "start_time": {
            "$gte": datetime.now(timezone.utc).replace(hour=0, minute=0, second=0).isoformat(),
            "$lt": (datetime.now(timezone.utc).replace(hour=0, minute=0, second=0) + timedelta(days=1)).isoformat()
        },
        "status": "confirmed"
    })
    
    return {
        "total_users": total_users,
        "total_bookings": total_bookings,
        "upcoming_bookings": upcoming_bookings,
        "today_bookings": today_bookings
    }

# ============= HEALTH CHECK =============

@api_router.get("/")
async def root():
    return {"message": "UniQover API", "status": "running"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()