import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import api from '@/utils/api';
import { toast } from 'sonner';
import { 
  Calendar, 
  Clock, 
  Copy, 
  ExternalLink, 
  CheckCircle,
  Users,
  TrendingUp
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

function EmployeeDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [bookings, setBookings] = useState([]);
  const [todayBookings, setTodayBookings] = useState([]);
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);

  const bookingLink = `${window.location.origin}/book/${user?.booking_slug}`;

  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'meetings') {
      fetchBookings();
    }
    if (activeTab === 'availability') {
      fetchAvailability();
    }
    if (activeTab === 'customers') {
      fetchBookings();
    }
  }, [activeTab]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const [allResponse, todayResponse, upcomingResponse] = await Promise.all([
        api.get('/bookings'),
        api.get('/bookings/today'),
        api.get('/bookings/upcoming')
      ]);
      setBookings(allResponse.data);
      setTodayBookings(todayResponse.data);
      setUpcomingBookings(upcomingResponse.data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const response = await api.get('/availability');
      setAvailability(response.data);
      
      // Initialize default availability if none exists
      if (response.data.length === 0) {
        const defaultAvailability = [];
        for (let day = 0; day < 5; day++) { // Mon-Fri
          defaultAvailability.push({
            day_of_week: day,
            start_time: '09:00',
            end_time: '17:00',
            is_available: true
          });
        }
        setAvailability(defaultAvailability);
      }
    } catch (error) {
      console.error('Failed to fetch availability:', error);
      toast.error('Failed to load availability');
    } finally {
      setLoading(false);
    }
  };

  const copyBookingLink = () => {
    navigator.clipboard.writeText(bookingLink);
    toast.success('Booking link copied!');
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/cancel`);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      toast.error('Failed to cancel booking');
    }
  };

  const handleSaveAvailability = async () => {
    try {
      await api.put('/availability/batch', availability);
      toast.success('Availability updated successfully');
    } catch (error) {
      console.error('Failed to update availability:', error);
      toast.error('Failed to update availability');
    }
  };

  const updateAvailability = (index, field, value) => {
    const newAvailability = [...availability];
    newAvailability[index] = { ...newAvailability[index], [field]: value };
    setAvailability(newAvailability);
  };

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Get unique customers from bookings
  const customers = bookings.reduce((acc, booking) => {
    const existing = acc.find(c => c.email === booking.customer_email);
    if (!existing) {
      acc.push({
        name: booking.customer_name,
        email: booking.customer_email,
        phone: booking.customer_phone,
        meetings_count: 1,
        last_meeting: booking.start_time
      });
    } else {
      existing.meetings_count += 1;
      if (new Date(booking.start_time) > new Date(existing.last_meeting)) {
        existing.last_meeting = booking.start_time;
      }
    }
    return acc;
  }, []);

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div>
            <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-lg text-text-secondary mb-8">Here's your schedule overview</p>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card data-testid="stat-card-today">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Today's Meetings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{todayBookings.length}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <Clock className="inline w-3 h-3 mr-1" />
                    Scheduled for today
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="stat-card-upcoming">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Upcoming Meetings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{upcomingBookings.length}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <Calendar className="inline w-3 h-3 mr-1" />
                    Next 30 days
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="stat-card-total">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Total Bookings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{bookings.length}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <TrendingUp className="inline w-3 h-3 mr-1" />
                    All time
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Booking Link Card */}
            <Card className="mb-8 border-2 border-secondary/20 bg-gradient-to-br from-white to-secondary/5" data-testid="booking-link-card">
              <CardHeader>
                <CardTitle className="text-xl font-heading">Your Booking Link</CardTitle>
                <CardDescription>Share this link with customers to let them book meetings with you</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3">
                  <Input 
                    value={bookingLink} 
                    readOnly 
                    className="font-mono text-sm"
                    data-testid="booking-link-input"
                  />
                  <Button 
                    onClick={copyBookingLink} 
                    variant="outline"
                    data-testid="copy-link-button"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </Button>
                  <Button 
                    onClick={() => window.open(bookingLink, '_blank')}
                    className="bg-secondary hover:bg-secondary-hover"
                    data-testid="open-link-button"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Today's Meetings */}
            <Card data-testid="todays-meetings-card">
              <CardHeader>
                <CardTitle className="text-xl font-heading">Today's Meetings</CardTitle>
                <CardDescription>
                  {todayBookings.length === 0 ? 'No meetings scheduled for today' : `${todayBookings.length} meeting(s) scheduled`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {todayBookings.length > 0 ? (
                  <div className="space-y-4">
                    {todayBookings.map((booking) => (
                      <div 
                        key={booking.id} 
                        className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        data-testid={`today-booking-${booking.id}`}
                      >
                        <div>
                          <h4 className="font-semibold text-slate-900">{booking.meeting_title}</h4>
                          <p className="text-sm text-text-secondary mt-1">
                            {booking.customer_name} • {format(parseISO(booking.start_time), 'h:mm a')}
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-status-success/10 text-status-success border-status-success">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Confirmed
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-muted">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No meetings scheduled for today</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Meetings Tab */}
        {activeTab === 'meetings' && (
          <div>
            <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-8">
              All Meetings
            </h1>

            <Card data-testid="all-meetings-table">
              <CardContent className="p-0">
                {bookings.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="font-semibold">Customer</TableHead>
                        <TableHead className="font-semibold">Meeting Title</TableHead>
                        <TableHead className="font-semibold">Date & Time</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bookings.map((booking) => (
                        <TableRow key={booking.id} data-testid={`booking-row-${booking.id}`}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{booking.customer_name}</div>
                              <div className="text-sm text-text-muted">{booking.customer_email}</div>
                            </div>
                          </TableCell>
                          <TableCell>{booking.meeting_title}</TableCell>
                          <TableCell>
                            {format(parseISO(booking.start_time), 'MMM dd, yyyy')}
                            <br />
                            <span className="text-sm text-text-muted">
                              {format(parseISO(booking.start_time), 'h:mm a')}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline"
                              className={
                                booking.status === 'confirmed' 
                                  ? 'bg-status-success/10 text-status-success border-status-success'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }
                            >
                              {booking.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {booking.status === 'confirmed' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleCancelBooking(booking.id)}
                                data-testid={`cancel-booking-${booking.id}`}
                              >
                                Cancel
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 text-text-muted">
                    <Calendar className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg">No meetings yet</p>
                    <p className="text-sm mt-2">Share your booking link to start receiving meeting requests</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Availability Tab */}
        {activeTab === 'availability' && (
          <div>
            <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
              Availability Settings
            </h1>
            <p className="text-lg text-text-secondary mb-8">
              Set your weekly availability for bookings
            </p>

            <Card data-testid="availability-settings">
              <CardContent className="p-6">
                <div className="space-y-6">
                  {availability.map((avail, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 border border-slate-200 rounded-lg">
                      <div className="flex items-center gap-3 w-40">
                        <Switch
                          checked={avail.is_available}
                          onCheckedChange={(checked) => updateAvailability(index, 'is_available', checked)}
                          data-testid={`availability-toggle-${index}`}
                        />
                        <Label className="font-medium">{dayNames[avail.day_of_week]}</Label>
                      </div>
                      
                      {avail.is_available && (
                        <div className="flex items-center gap-4 flex-1">
                          <div className="flex items-center gap-2">
                            <Label className="text-sm text-text-secondary">From</Label>
                            <Input
                              type="time"
                              value={avail.start_time}
                              onChange={(e) => updateAvailability(index, 'start_time', e.target.value)}
                              className="w-32"
                              data-testid={`availability-start-${index}`}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Label className="text-sm text-text-secondary">To</Label>
                            <Input
                              type="time"
                              value={avail.end_time}
                              onChange={(e) => updateAvailability(index, 'end_time', e.target.value)}
                              className="w-32"
                              data-testid={`availability-end-${index}`}
                            />
                          </div>
                        </div>
                      )}
                      
                      {!avail.is_available && (
                        <span className="text-text-muted italic">Unavailable</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-6 border-t">
                  <Button 
                    onClick={handleSaveAvailability}
                    className="bg-primary hover:bg-primary-hover"
                    data-testid="save-availability-button"
                  >
                    Save Availability
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Customers Tab */}
        {activeTab === 'customers' && (
          <div>
            <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-8">
              Your Customers
            </h1>

            <Card data-testid="customers-table">
              <CardContent className="p-0">
                {customers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="font-semibold">Name</TableHead>
                        <TableHead className="font-semibold">Email</TableHead>
                        <TableHead className="font-semibold">Phone</TableHead>
                        <TableHead className="font-semibold">Meetings</TableHead>
                        <TableHead className="font-semibold">Last Meeting</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customers.map((customer, index) => (
                        <TableRow key={index} data-testid={`customer-row-${index}`}>
                          <TableCell className="font-medium">{customer.name}</TableCell>
                          <TableCell>{customer.email}</TableCell>
                          <TableCell>{customer.phone || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{customer.meetings_count}</Badge>
                          </TableCell>
                          <TableCell>{format(parseISO(customer.last_meeting), 'MMM dd, yyyy')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 text-text-muted">
                    <Users className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg">No customers yet</p>
                    <p className="text-sm mt-2">Customers will appear here after they book meetings with you</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default EmployeeDashboard;
