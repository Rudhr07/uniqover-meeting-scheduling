import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import axios from 'axios';
import { toast } from 'sonner';
import { Clock, CheckCircle, User, Mail, Phone, FileText } from 'lucide-react';
import { format, addDays, setHours, setMinutes, isSameDay } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function BookingPage() {
  const { employeeSlug } = useParams();
  const [step, setStep] = useState(1); // 1: Select Date/Time, 2: Fill Details, 3: Confirmation
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    meeting_title: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  useEffect(() => {
    fetchEmployeeInfo();
  }, [employeeSlug]);

  const fetchEmployeeInfo = async () => {
    try {
      const response = await axios.get(`${API}/employee/${employeeSlug}`);
      setEmployee(response.data);
    } catch (error) {
      console.error('Failed to fetch employee info:', error);
      toast.error('Employee not found');
    } finally {
      setLoading(false);
    }
  };

  // Generate available time slots (9 AM - 5 PM, 30-minute intervals)
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour < 17; hour++) {
      for (let minute of [0, 30]) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
  };

  const handleNext = () => {
    if (step === 1 && selectedDate && selectedTime) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.customer_name || !formData.customer_email || !formData.meeting_title) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);

    try {
      // Create datetime objects
      const [hours, minutes] = selectedTime.split(':');
      const startTime = setMinutes(setHours(selectedDate, parseInt(hours)), parseInt(minutes));
      const endTime = new Date(startTime.getTime() + 30 * 60000); // 30 minutes later

      await axios.post(`${API}/bookings/public`, {
        employee_slug: employeeSlug,
        customer_name: formData.customer_name,
        customer_email: formData.customer_email,
        customer_phone: formData.customer_phone,
        meeting_title: formData.meeting_title,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        notes: formData.notes
      });

      setBookingConfirmed(true);
      setStep(3);
      toast.success('Booking confirmed!');
    } catch (error) {
      console.error('Booking failed:', error);
      toast.error(error.response?.data?.detail || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-2xl font-heading font-semibold text-slate-900">Employee not found</h2>
          <p className="mt-2 text-text-secondary">The booking link you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <img 
            src="https://customer-assets.emergentagent.com/job_appointsync-4/artifacts/rnogskbt_uniqover_logo.png" 
            alt="UniQover Logo" 
            className="h-12 w-auto mx-auto mb-6"
          />
          <h1 className="text-4xl font-heading font-bold text-slate-900 tracking-tight mb-2">
            Book a Meeting
          </h1>
          <p className="text-lg text-text-secondary">
            Schedule time with {employee.name}
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center justify-center mb-8 gap-4">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-text-muted'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-primary text-white' : 'bg-slate-200'}`}>
              1
            </div>
            <span className="text-sm font-medium hidden sm:inline">Select Time</span>
          </div>
          <div className="w-12 h-0.5 bg-slate-200"></div>
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-text-muted'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-primary text-white' : 'bg-slate-200'}`}>
              2
            </div>
            <span className="text-sm font-medium hidden sm:inline">Your Details</span>
          </div>
          <div className="w-12 h-0.5 bg-slate-200"></div>
          <div className={`flex items-center gap-2 ${step >= 3 ? 'text-primary' : 'text-text-muted'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-primary text-white' : 'bg-slate-200'}`}>
              3
            </div>
            <span className="text-sm font-medium hidden sm:inline">Confirm</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-8">
          {/* Step 1: Date & Time Selection */}
          {step === 1 && (
            <div data-testid="booking-step-1">
              <h2 className="text-2xl font-heading font-semibold text-slate-900 mb-6">
                Select Date & Time
              </h2>
              
              <div className="grid md:grid-cols-2 gap-8">
                {/* Calendar */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-3 block">Select Date</Label>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={handleDateSelect}
                    disabled={(date) => date < new Date() || date > addDays(new Date(), 30)}
                    className="border rounded-md"
                  />
                </div>

                {/* Time Slots */}
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-3 block">
                    {selectedDate ? `Available Times - ${format(selectedDate, 'MMM dd, yyyy')}` : 'Select a date first'}
                  </Label>
                  <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto pr-2">
                    {selectedDate && timeSlots.map((time) => (
                      <Button
                        key={time}
                        data-testid={`time-slot-${time}`}
                        variant={selectedTime === time ? "default" : "outline"}
                        onClick={() => handleTimeSelect(time)}
                        className={`text-sm ${selectedTime === time ? 'bg-primary hover:bg-primary-hover' : 'hover:bg-slate-50'}`}
                      >
                        <Clock className="w-4 h-4 mr-2" />
                        {time}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <Button
                  data-testid="next-to-details-button"
                  onClick={handleNext}
                  disabled={!selectedDate || !selectedTime}
                  className="bg-secondary text-secondary-foreground hover:bg-secondary-hover font-bold px-8 py-2.5"
                >
                  Next: Enter Details
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Customer Details Form */}
          {step === 2 && (
            <div data-testid="booking-step-2">
              <h2 className="text-2xl font-heading font-semibold text-slate-900 mb-6">
                Your Information
              </h2>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-4 mb-6">
                <p className="text-sm text-text-secondary">
                  <strong className="text-slate-900">Selected Time:</strong> {format(selectedDate, 'EEEE, MMMM dd, yyyy')} at {selectedTime}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="customer_name" className="text-sm font-medium text-slate-700">
                    Full Name <span className="text-red-500">*</span>
                  </Label>
                  <div className="mt-1.5 relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <Input
                      id="customer_name"
                      name="customer_name"
                      data-testid="customer-name-input"
                      value={formData.customer_name}
                      onChange={handleInputChange}
                      placeholder="John Doe"
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="customer_email" className="text-sm font-medium text-slate-700">
                    Email Address <span className="text-red-500">*</span>
                  </Label>
                  <div className="mt-1.5 relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <Input
                      id="customer_email"
                      name="customer_email"
                      type="email"
                      data-testid="customer-email-input"
                      value={formData.customer_email}
                      onChange={handleInputChange}
                      placeholder="john@example.com"
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="customer_phone" className="text-sm font-medium text-slate-700">
                    Phone Number
                  </Label>
                  <div className="mt-1.5 relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <Input
                      id="customer_phone"
                      name="customer_phone"
                      data-testid="customer-phone-input"
                      value={formData.customer_phone}
                      onChange={handleInputChange}
                      placeholder="+1 (555) 123-4567"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="meeting_title" className="text-sm font-medium text-slate-700">
                    Meeting Title <span className="text-red-500">*</span>
                  </Label>
                  <div className="mt-1.5 relative">
                    <FileText className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <Input
                      id="meeting_title"
                      name="meeting_title"
                      data-testid="meeting-title-input"
                      value={formData.meeting_title}
                      onChange={handleInputChange}
                      placeholder="e.g., Product Demo"
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes" className="text-sm font-medium text-slate-700">
                    Additional Notes
                  </Label>
                  <Textarea
                    id="notes"
                    name="notes"
                    data-testid="meeting-notes-input"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Any specific topics or questions you'd like to discuss?"
                    className="mt-1.5 min-h-[100px]"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    data-testid="back-button"
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    data-testid="confirm-booking-button"
                    className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary-hover font-bold"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Booking'}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && bookingConfirmed && (
            <div data-testid="booking-step-3" className="text-center py-8">
              <CheckCircle className="w-20 h-20 text-status-success mx-auto mb-6" />
              <h2 className="text-3xl font-heading font-bold text-slate-900 mb-4">
                Booking Confirmed!
              </h2>
              <p className="text-lg text-text-secondary mb-8">
                Your meeting has been scheduled successfully.
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 max-w-md mx-auto text-left space-y-3">
                <div>
                  <strong className="text-slate-900">Meeting with:</strong> {employee.name}
                </div>
                <div>
                  <strong className="text-slate-900">Date & Time:</strong> {format(selectedDate, 'EEEE, MMMM dd, yyyy')} at {selectedTime}
                </div>
                <div>
                  <strong className="text-slate-900">Meeting Title:</strong> {formData.meeting_title}
                </div>
                <div>
                  <strong className="text-slate-900">Your Email:</strong> {formData.customer_email}
                </div>
              </div>

              <p className="mt-8 text-sm text-text-muted">
                A calendar invitation has been sent to your email address.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookingPage;
