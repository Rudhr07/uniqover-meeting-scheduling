import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import api from '@/utils/api';
import { toast } from 'sonner';
import {
  Users,
  Calendar,
  TrendingUp,
  Clock,
  Shield,
  Trash2,
  CheckCircle
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    total_users: 0,
    total_bookings: 0,
    upcoming_bookings: 0,
    today_bookings: 0
  });
  const [loading, setLoading] = useState(true);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, userId: null, userName: '' });
  const [deleteBookingDialog, setDeleteBookingDialog] = useState({ open: false, bookingId: null });

  useEffect(() => {
    if (activeTab === 'overview') {
      fetchStats();
      fetchBookings();
    }
    if (activeTab === 'users') {
      fetchUsers();
    }
    if (activeTab === 'bookings') {
      fetchBookings();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const response = await api.get('/analytics/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      toast.error('Failed to load statistics');
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/bookings');
      setBookings(response.data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.patch(`/users/${userId}/role`, null, {
        params: { role: newRole }
      });
      toast.success('User role updated');
      fetchUsers();
    } catch (error) {
      console.error('Failed to update role:', error);
      toast.error('Failed to update user role');
    }
  };

  const handleDeleteUser = async () => {
    try {
      await api.delete(`/users/${deleteDialog.userId}`);
      toast.success('User deleted successfully');
      setDeleteDialog({ open: false, userId: null, userName: '' });
      fetchUsers();
      fetchStats();
    } catch (error) {
      console.error('Failed to delete user:', error);
      toast.error(error.response?.data?.detail || 'Failed to delete user');
    }
  };

  const handleDeleteBooking = async () => {
    try {
      await api.delete(`/bookings/${deleteBookingDialog.bookingId}`);
      toast.success('Booking deleted successfully');
      setDeleteBookingDialog({ open: false, bookingId: null });
      fetchBookings();
      fetchStats();
    } catch (error) {
      console.error('Failed to delete booking:', error);
      toast.error('Failed to delete booking');
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
                  Admin Dashboard
                </h1>
                <p className="text-lg text-text-secondary">Platform overview and analytics</p>
              </div>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary">
                <Shield className="w-4 h-4 mr-1" />
                Admin
              </Badge>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card data-testid="admin-stat-users">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Total Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{stats.total_users}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <Users className="inline w-3 h-3 mr-1" />
                    Employees & Admins
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="admin-stat-bookings">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Total Bookings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{stats.total_bookings}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <TrendingUp className="inline w-3 h-3 mr-1" />
                    All time
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="admin-stat-today">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Today's Meetings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{stats.today_bookings}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <Clock className="inline w-3 h-3 mr-1" />
                    Scheduled for today
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="admin-stat-upcoming">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Upcoming Meetings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-heading font-bold text-slate-900">{stats.upcoming_bookings}</div>
                  <p className="text-xs text-text-muted mt-1">
                    <Calendar className="inline w-3 h-3 mr-1" />
                    Next 30 days
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Bookings */}
            <Card data-testid="admin-recent-bookings">
              <CardHeader>
                <CardTitle className="text-xl font-heading">Recent Bookings</CardTitle>
                <CardDescription>Latest meeting bookings across all employees</CardDescription>
              </CardHeader>
              <CardContent>
                {bookings.length > 0 ? (
                  <div className="space-y-4">
                    {bookings.slice(0, 5).map((booking) => (
                      <div 
                        key={booking.id} 
                        className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        data-testid={`recent-booking-${booking.id}`}
                      >
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-900">{booking.meeting_title}</h4>
                          <p className="text-sm text-text-secondary mt-1">
                            {booking.customer_name} with {booking.employee_name}
                          </p>
                          <p className="text-xs text-text-muted mt-1">
                            {format(parseISO(booking.start_time), 'MMM dd, yyyy • h:mm a')}
                          </p>
                        </div>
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
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-text-muted">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>No bookings yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
                  User Management
                </h1>
                <p className="text-lg text-text-secondary">Manage employees and admins</p>
              </div>
            </div>

            <Card data-testid="users-management-table">
              <CardContent className="p-0">
                {users.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="font-semibold">User</TableHead>
                        <TableHead className="font-semibold">Email</TableHead>
                        <TableHead className="font-semibold">Role</TableHead>
                        <TableHead className="font-semibold">Calendar Status</TableHead>
                        <TableHead className="font-semibold">Booking Link</TableHead>
                        <TableHead className="font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {user.picture ? (
                                <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
                                  {user.name.charAt(0)}
                                </div>
                              )}
                              <span className="font-medium">{user.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Select
                              value={user.role}
                              onValueChange={(value) => handleRoleChange(user.id, value)}
                            >
                              <SelectTrigger className="w-32" data-testid={`role-select-${user.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="employee">Employee</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            {user.calendar_synced ? (
                              <Badge variant="outline" className="bg-status-success/10 text-status-success border-status-success">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Connected
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300">
                                Not Connected
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-slate-100 px-2 py-1 rounded">
                              /book/{user.booking_slug}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteDialog({ open: true, userId: user.id, userName: user.name })}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              data-testid={`delete-user-${user.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 text-text-muted">
                    <Users className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg">No users yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* All Bookings Tab */}
        {activeTab === 'bookings' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
                  All Bookings
                </h1>
                <p className="text-lg text-text-secondary">View and manage all platform bookings</p>
              </div>
            </div>

            <Card data-testid="all-bookings-management-table">
              <CardContent className="p-0">
                {bookings.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="font-semibold">Customer</TableHead>
                        <TableHead className="font-semibold">Employee</TableHead>
                        <TableHead className="font-semibold">Meeting Title</TableHead>
                        <TableHead className="font-semibold">Date & Time</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bookings.map((booking) => (
                        <TableRow key={booking.id} data-testid={`admin-booking-row-${booking.id}`}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{booking.customer_name}</div>
                              <div className="text-sm text-text-muted">{booking.customer_email}</div>
                            </div>
                          </TableCell>
                          <TableCell>{booking.employee_name}</TableCell>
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
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteBookingDialog({ open: true, bookingId: booking.id })}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              data-testid={`delete-booking-${booking.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 text-text-muted">
                    <Calendar className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg">No bookings yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Delete User Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteDialog.userName}</strong>? This action cannot be undone.
              All their bookings and availability will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-user">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-red-600 hover:bg-red-700"
              data-testid="confirm-delete-user"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Booking Dialog */}
      <AlertDialog open={deleteBookingDialog.open} onOpenChange={(open) => setDeleteBookingDialog({ ...deleteBookingDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Booking</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this booking? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-booking">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBooking}
              className="bg-red-600 hover:bg-red-700"
              data-testid="confirm-delete-booking"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}

export default AdminDashboard;
