import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Clock3, LoaderCircle, Mail, MessageCircle, Send, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { appointmentApi } from '../services/api';
import { clinicInfo, services } from '../utils/constants';
import { formatDate } from '../utils/format';
import { appointmentSchema } from '../utils/validation';

const initialValues = {
  fullName: '',
  age: '',
  phone: '',
  email: '',
  service: '',
  preferredDate: '',
  preferredTime: '',
  slotId: '',
  complaint: '',
};

const AppointmentForm = () => {
  const [result, setResult] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookingMode, setBookingMode] = useState('slot');
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: initialValues,
  });

  const selectedDate = watch('preferredDate');
  const selectedService = watch('service');
  const selectedSlotId = watch('slotId');

  useEffect(() => {
    const loadSlots = async () => {
      if (!selectedDate) {
        setSlots([]);
        setValue('slotId', '');
        if (bookingMode === 'slot') {
          setValue('preferredTime', '');
        }
        return;
      }

      try {
        setSlotsLoading(true);
        const { data } = await appointmentApi.getSlots({
          date: selectedDate,
          service: selectedService || undefined,
        });
        setSlots(data.slots || []);
      } catch (error) {
        setSlots([]);
        toast.error(error.response?.data?.message || 'Unable to load available slots.');
      } finally {
        setSlotsLoading(false);
      }
    };

    loadSlots();
  }, [selectedDate, selectedService, setValue, bookingMode]);

  useEffect(() => {
    if (bookingMode !== 'slot') return;
    const slot = slots.find((item) => item.id === selectedSlotId);
    setValue('preferredTime', slot?.time || '');
  }, [selectedSlotId, slots, setValue, bookingMode]);

  const onSubmit = async (values) => {
    try {
      if (bookingMode === 'slot' && !values.slotId) {
        toast.error('Please choose an available slot before submitting.');
        return;
      }

      if (bookingMode === 'manual' && !values.preferredTime) {
        toast.error('Please enter your preferred direct appointment time.');
        return;
      }

      const payload = {
        ...values,
        slotId: bookingMode === 'slot' ? values.slotId || undefined : undefined,
        preferredTime: bookingMode === 'slot' ? values.preferredTime : values.preferredTime,
      };

      const { data } = await appointmentApi.create(payload);
      setResult(data);
      setShowSuccessModal(true);
      toast.success('Your appointment request has been submitted. Clinic will confirm via WhatsApp.');
      reset(initialValues);
      setSlots([]);
      setBookingMode('slot');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to submit appointment request.');
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
      <form onSubmit={handleSubmit(onSubmit)} className="glass-card rounded-[32px] p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Full Name</label>
            <input className="input-base" placeholder="Enter patient name" {...register('fullName')} />
            {errors.fullName ? <p className="mt-2 text-xs text-brand-error">{errors.fullName.message}</p> : null}
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Age</label>
            <input type="number" className="input-base" placeholder="Age" {...register('age')} />
            {errors.age ? <p className="mt-2 text-xs text-brand-error">{errors.age.message}</p> : null}
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Phone Number</label>
            <input className="input-base" placeholder="10 digit mobile number" {...register('phone')} />
            {errors.phone ? <p className="mt-2 text-xs text-brand-error">{errors.phone.message}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Email Address</label>
            <input className="input-base" placeholder="Optional for confirmations" {...register('email')} />
            {errors.email ? <p className="mt-2 text-xs text-brand-error">{errors.email.message}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Service</label>
            <select className="input-base" {...register('service')}>
              <option value="">Select service</option>
              {services.map((service) => (
                <option key={service.title} value={service.title}>
                  {service.title}
                </option>
              ))}
            </select>
            {errors.service ? <p className="mt-2 text-xs text-brand-error">{errors.service.message}</p> : null}
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Preferred Date</label>
            <input type="date" min={new Date().toISOString().split('T')[0]} className="input-base" {...register('preferredDate')} />
            {errors.preferredDate ? <p className="mt-2 text-xs text-brand-error">{errors.preferredDate.message}</p> : null}
          </div>
          <div className="sm:col-span-1">
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Booking Method</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setBookingMode('slot');
                  setValue('preferredTime', '');
                }}
                className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                  bookingMode === 'slot'
                    ? 'border-brand-primary bg-blue-50 text-brand-primary'
                    : 'border-brand-border bg-white text-brand-dark'
                }`}
              >
                Live Slot
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingMode('manual');
                  setValue('slotId', '');
                  setValue('preferredTime', '');
                }}
                className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                  bookingMode === 'manual'
                    ? 'border-brand-primary bg-blue-50 text-brand-primary'
                    : 'border-brand-border bg-white text-brand-dark'
                }`}
              >
                Direct Time
              </button>
            </div>
          </div>

          {bookingMode === 'slot' ? (
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-brand-dark">Available Slot</label>
              <select className="input-base" {...register('slotId')} disabled={!selectedDate || slotsLoading}>
                <option value="">{slotsLoading ? 'Loading slots...' : 'Select available slot'}</option>
                {slots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.time} ({slot.availableCount} left)
                  </option>
                ))}
              </select>
              {!slotsLoading && selectedDate && !slots.length ? (
                <p className="mt-2 text-xs text-amber-600">No active slots for this date yet. You can switch to Direct Time or choose another date.</p>
              ) : null}
              <input type="hidden" {...register('preferredTime')} />
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-brand-dark">Preferred Direct Time</label>
              <div className="relative">
                <Clock3 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="time" className="input-base pl-11" {...register('preferredTime')} />
              </div>
              <p className="mt-2 text-xs text-brand-light">
                Use this if you want to request a custom time directly. The clinic will confirm availability on WhatsApp.
              </p>
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-brand-dark">Brief Complaint</label>
            <textarea rows="4" className="input-base" placeholder="Describe the issue or symptoms" {...register('complaint')} />
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary mt-6 w-full">
          {isSubmitting ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
          Submit Appointment Request
        </button>
      </form>

      <div className="space-y-5">
        <div className="rounded-[32px] bg-gradient-to-br from-brand-primary to-brand-accent p-8 text-white shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">Booking Promise</p>
          <h3 className="mt-4 font-display text-3xl font-bold">Choose the booking style that fits the patient.</h3>
          <p className="mt-4 text-sm leading-7 text-blue-50">
            Pick a managed live slot for faster confirmation, or send a direct custom time request if you need a more flexible appointment.
          </p>
        </div>

        <div className="glass-card rounded-[32px] p-6">
          <p className="font-display text-xl font-semibold text-brand-dark">Clinic Details</p>
          <div className="mt-4 space-y-3 text-sm text-brand-light">
            <p>{clinicInfo.doctor}</p>
            <p>{clinicInfo.location}</p>
            <p>{clinicInfo.phone}</p>
            <p>{clinicInfo.hours}</p>
          </div>
        </div>

        <div className="rounded-[32px] border border-brand-border bg-white p-6 shadow-soft">
          <p className="font-display text-lg font-semibold text-brand-dark">What happens next</p>
          <div className="mt-4 space-y-3 text-sm text-brand-light">
            <p>1. Choose either a live available slot or a custom direct time request.</p>
            <p>2. Submit your request with symptoms and contact details.</p>
            <p>3. Continue on WhatsApp for faster confirmation from the clinic team.</p>
          </div>
        </div>
      </div>

      {result && showSuccessModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4">
          <div className="w-full max-w-xl rounded-[32px] bg-white p-8 shadow-soft">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">Appointment Submitted</p>
            <h3 className="mt-3 font-display text-3xl font-bold text-brand-dark">Clinic will confirm via WhatsApp</h3>
            <p className="mt-4 text-sm leading-7 text-brand-light">
              Your appointment request has been stored successfully with pending status and is visible to the clinic team in the admin dashboard.
            </p>
            <div className="mt-6 grid gap-4 rounded-3xl bg-slate-50 p-5 text-sm text-brand-light sm:grid-cols-2">
              <div>
                <UserRound className="mb-2 text-brand-primary" size={18} />
                <p className="font-semibold text-brand-dark">{result.appointment.fullName}</p>
                <p>{result.appointment.service}</p>
              </div>
              <div>
                <CalendarDays className="mb-2 text-brand-secondary" size={18} />
                <p className="font-semibold text-brand-dark">{formatDate(result.appointment.preferredDate)}</p>
                <p>{result.appointment.preferredTime}</p>
              </div>
              <div className="sm:col-span-2">
                <Mail className="mb-2 text-brand-accent" size={18} />
                <p>Your request is ready for WhatsApp and optional email follow-up.</p>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setShowSuccessModal(false)} className="btn-secondary flex-1">
                Close
              </button>
              <a href={result.whatsappLink} target="_blank" rel="noreferrer" className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-700">
                <MessageCircle size={18} />
                Continue on WhatsApp
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AppointmentForm;
