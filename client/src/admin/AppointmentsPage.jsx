import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  CircleX,
  Clock3,
  Download,
  LoaderCircle,
  MessageCircle,
  Phone,
  PlusCircle,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { adminApi, buildWhatsAppLink } from '../services/api';
import { clinicInfo, services } from '../utils/constants';
import { formatDate, statusStyles, toTitleCase } from '../utils/format';
import { appointmentSchema } from '../utils/validation';

const defaultRescheduleForm = {
  rescheduledDate: '',
  rescheduledTime: '',
  adminNote: '',
  slotId: '',
};

const defaultOfflineForm = {
  fullName: '',
  age: '',
  phone: '',
  email: '',
  service: '',
  preferredDate: '',
  preferredTime: '',
  slotId: '',
  complaint: '',
  source: 'OFFLINE',
  status: 'ACCEPTED',
  adminNote: 'Added by reception/admin as offline patient.',
};

const AppointmentsPage = ({ mode = 'all', fixedStatus = '' }) => {
  const [appointments, setAppointments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', status: '', date: '', source: '' });
  const [rescheduleAppointment, setRescheduleAppointment] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState(defaultRescheduleForm);
  const [rescheduleMode, setRescheduleMode] = useState('manual');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offlineMode, setOfflineMode] = useState('slot');
  const [slotOptions, setSlotOptions] = useState([]);
  const [slotLoading, setSlotLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: defaultOfflineForm,
  });

  const selectedOfflineDate = watch('preferredDate');
  const selectedOfflineService = watch('service');
  const selectedOfflineSlotId = watch('slotId');

  const fetchAppointments = async (page = pagination.page) => {
    try {
      setLoading(true);
      let response;
      if (mode === 'today') {
        response = await adminApi.getTodayAppointments();
        setAppointments(response.data);
      } else if (mode === 'pending') {
        response = await adminApi.getPendingAppointments();
        setAppointments(response.data);
      } else if (mode === 'status') {
        response = await adminApi.getAppointments({ page, pageSize: pagination.pageSize, status: fixedStatus });
        setAppointments(response.data.appointments || []);
        setPagination(response.data.pagination);
      } else {
        response = await adminApi.getAppointments({ page, pageSize: pagination.pageSize, ...filters });
        setAppointments(response.data.appointments || []);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments(1);
  }, [mode, fixedStatus]);

  useEffect(() => {
    if (mode === 'all') {
      const timeout = setTimeout(() => fetchAppointments(1), 350);
      return () => clearTimeout(timeout);
    }
  }, [filters, mode]);

  useEffect(() => {
    const loadOfflineSlots = async () => {
      if (!selectedOfflineDate) {
        setSlotOptions([]);
        return;
      }

      try {
        setSlotLoading(true);
        const { data } = await adminApi.getSlots({
          date: selectedOfflineDate,
          service: selectedOfflineService || undefined,
        });
        setSlotOptions(data.slots || []);
      } catch (error) {
        setSlotOptions([]);
      } finally {
        setSlotLoading(false);
      }
    };

    if (offlineModalOpen) {
      loadOfflineSlots();
    }
  }, [selectedOfflineDate, selectedOfflineService, offlineModalOpen]);

  useEffect(() => {
    if (offlineMode !== 'slot') return;
    const slot = slotOptions.find((item) => item.id === selectedOfflineSlotId);
    if (slot) {
      setValue('preferredTime', slot.time);
    }
  }, [selectedOfflineSlotId, slotOptions, setValue, offlineMode]);

  useEffect(() => {
    const loadRescheduleSlots = async () => {
      if (!rescheduleAppointment || !rescheduleForm.rescheduledDate) {
        setRescheduleSlots([]);
        return;
      }

      try {
        setRescheduleSlotsLoading(true);
        const { data } = await adminApi.getSlots({
          date: rescheduleForm.rescheduledDate,
          service: rescheduleAppointment.service || undefined,
        });
        setRescheduleSlots(data.slots || []);
      } catch (error) {
        setRescheduleSlots([]);
      } finally {
        setRescheduleSlotsLoading(false);
      }
    };

    if (rescheduleMode === 'slot') {
      loadRescheduleSlots();
    }
  }, [rescheduleAppointment, rescheduleForm.rescheduledDate, rescheduleAppointment?.service, rescheduleMode]);

  useEffect(() => {
    if (rescheduleMode !== 'slot') return;
    const slot = rescheduleSlots.find((item) => item.id === rescheduleForm.slotId);
    if (slot) {
      setRescheduleForm((state) => ({ ...state, rescheduledTime: slot.time }));
    }
  }, [rescheduleForm.slotId, rescheduleSlots, rescheduleMode]);

  const visibleAppointments = useMemo(() => appointments, [appointments]);

  const exportToCsv = () => {
    const rows = visibleAppointments.map((item) => ({
      name: item.fullName,
      phone: item.phone,
      service: item.service,
      date: formatDate(item.preferredDate),
      time: item.preferredTime,
      source: item.source,
      status: item.status,
    }));

    const header = Object.keys(rows[0] || {}).join(',');
    const body = rows.map((row) => Object.values(row).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'appointments.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const runAction = async (callback, successMessage) => {
    try {
      await callback();
      toast.success(successMessage);
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed.');
    }
  };

  const handleAccept = (appointment) =>
    runAction(async () => {
      const { data } = await adminApi.acceptAppointment(appointment.id);
      window.open(data.whatsappLink, '_blank', 'noopener,noreferrer');
    }, 'Appointment accepted.');

  const handleReject = (appointment) => {
    const reason = window.prompt('Enter rejection reason');
    if (!reason) return;

    runAction(async () => {
      const { data } = await adminApi.rejectAppointment(appointment.id, { reason });
      window.open(data.whatsappLink, '_blank', 'noopener,noreferrer');
    }, 'Appointment rejected.');
  };

  const handleComplete = (appointment) =>
    runAction(async () => {
      await adminApi.completeAppointment(appointment.id);
    }, 'Appointment marked as completed.');

  const handleDelete = (appointment) => {
    const confirmed = window.confirm(`Delete appointment for ${appointment.fullName}?`);
    if (!confirmed) return;

    runAction(async () => {
      await adminApi.deleteAppointment(appointment.id);
    }, 'Appointment deleted.');
  };

  const submitReschedule = async () => {
    if (!rescheduleAppointment) return;

    if (rescheduleMode === 'slot' && !rescheduleForm.slotId) {
      toast.error('Please choose a live slot for rescheduling.');
      return;
    }

    if (rescheduleMode === 'manual' && !rescheduleForm.rescheduledTime) {
      toast.error('Please enter a manual time for rescheduling.');
      return;
    }

    runAction(async () => {
      const payload = {
        ...rescheduleForm,
        slotId: rescheduleMode === 'slot' ? rescheduleForm.slotId || undefined : undefined,
        rescheduledTime: rescheduleMode === 'slot' ? rescheduleForm.rescheduledTime : rescheduleForm.rescheduledTime,
      };
      const { data } = await adminApi.rescheduleAppointment(rescheduleAppointment.id, payload);
      window.open(data.whatsappLink, '_blank', 'noopener,noreferrer');
      setRescheduleAppointment(null);
      setRescheduleForm(defaultRescheduleForm);
      setRescheduleMode('manual');
    }, 'Appointment rescheduled.');
  };

  const onSubmitOffline = async (values) => {
    try {
      if (offlineMode === 'slot' && !values.slotId) {
        toast.error('Please choose a live slot for the offline patient.');
        return;
      }

      if (offlineMode === 'manual' && !values.preferredTime) {
        toast.error('Please enter a manual appointment time for the offline patient.');
        return;
      }

      await adminApi.createOfflineAppointment({
        ...values,
        slotId: offlineMode === 'slot' ? values.slotId || undefined : undefined,
        preferredTime: offlineMode === 'slot' ? values.preferredTime : values.preferredTime,
        source: 'OFFLINE',
        status: 'ACCEPTED',
      });
      toast.success('Offline patient added successfully.');
      setOfflineModalOpen(false);
      setSlotOptions([]);
      setOfflineMode('slot');
      reset(defaultOfflineForm);
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create offline appointment.');
    }
  };

  const title =
    mode === 'today'
      ? 'Today Appointments'
      : mode === 'pending'
        ? 'Pending Appointments'
        : mode === 'status'
          ? `${toTitleCase(fixedStatus)} Appointments`
          : 'Appointment Management';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-brand-dark">{title}</h2>
          <p className="mt-2 text-sm text-brand-light">Search, filter, update status, or add offline patients directly from reception.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setOfflineModalOpen(true);
              setOfflineMode('slot');
              reset(defaultOfflineForm);
            }}
            className="btn-secondary"
          >
            <PlusCircle size={18} />
            Add Offline Patient
          </button>
          <button type="button" onClick={exportToCsv} className="btn-primary">
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      {mode === 'all' ? (
        <div className="grid gap-4 rounded-[28px] bg-white p-5 shadow-soft md:grid-cols-5">
          <label className="relative md:col-span-2">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              className="input-base pl-11"
              placeholder="Search by patient, phone, or service"
              value={filters.search}
              onChange={(event) => setFilters((state) => ({ ...state, search: event.target.value }))}
            />
          </label>
          <select className="input-base" value={filters.status} onChange={(event) => setFilters((state) => ({ ...state, status: event.target.value }))}>
            <option value="">All statuses</option>
            {['PENDING', 'ACCEPTED', 'REJECTED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'].map((status) => (
              <option key={status} value={status}>
                {toTitleCase(status)}
              </option>
            ))}
          </select>
          <select className="input-base" value={filters.source} onChange={(event) => setFilters((state) => ({ ...state, source: event.target.value }))}>
            <option value="">All sources</option>
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Offline</option>
          </select>
          <input type="date" className="input-base" value={filters.date} onChange={(event) => setFilters((state) => ({ ...state, date: event.target.value }))} />
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[28px] bg-white shadow-soft">
        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center">
            <LoaderCircle className="animate-spin text-brand-primary" size={28} />
          </div>
        ) : visibleAppointments.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-brand-light">
                <tr>
                  {['Patient Name', 'Phone', 'Service', 'Preferred Date', 'Preferred Time', 'Source', 'Status', 'Action'].map((head) => (
                    <th key={head} className="px-5 py-4 font-semibold">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleAppointments.map((appointment) => (
                  <tr key={appointment.id} className="border-t border-brand-border align-top">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-brand-dark">{appointment.fullName}</p>
                      {appointment.complaint ? <p className="mt-1 text-xs text-brand-light">{appointment.complaint}</p> : null}
                    </td>
                    <td className="px-5 py-4 text-brand-light">
                      <div>{appointment.phone}</div>
                      {appointment.email ? <div className="mt-1 text-xs">{appointment.email}</div> : null}
                    </td>
                    <td className="px-5 py-4 text-brand-light">{appointment.service}</td>
                    <td className="px-5 py-4 text-brand-light">{formatDate(appointment.preferredDate)}</td>
                    <td className="px-5 py-4 text-brand-light">{appointment.preferredTime}</td>
                    <td className="px-5 py-4 text-brand-light">{toTitleCase(appointment.source || 'ONLINE')}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[appointment.status]}`}>
                        {toTitleCase(appointment.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => handleAccept(appointment)} className="rounded-full bg-blue-100 p-2 text-blue-700" title="Accept">
                          <Check size={16} />
                        </button>
                        <button type="button" onClick={() => handleReject(appointment)} className="rounded-full bg-red-100 p-2 text-red-700" title="Reject">
                          <CircleX size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleAppointment(appointment);
                            setRescheduleMode('manual');
                            setRescheduleForm({
                              rescheduledDate: appointment.preferredDate.slice(0, 10),
                              rescheduledTime: appointment.preferredTime,
                              adminNote: appointment.adminNote || '',
                              slotId: '',
                            });
                          }}
                          className="rounded-full bg-purple-100 p-2 text-purple-700"
                          title="Reschedule"
                        >
                          <RotateCcw size={16} />
                        </button>
                        <button type="button" onClick={() => handleComplete(appointment)} className="rounded-full bg-emerald-100 p-2 text-emerald-700" title="Complete">
                          <Check size={16} />
                        </button>
                        <a
                          href={buildWhatsAppLink(
                            appointment.phone,
                            `Hello ${appointment.fullName}, this is ${clinicInfo.name}. We are reaching out regarding your appointment request.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-green-100 p-2 text-green-700"
                          title="WhatsApp patient"
                        >
                          <MessageCircle size={16} />
                        </a>
                        <a href={`tel:${appointment.phone}`} className="rounded-full bg-slate-100 p-2 text-slate-700" title="Call patient">
                          <Phone size={16} />
                        </a>
                        <button type="button" onClick={() => handleDelete(appointment)} className="rounded-full bg-slate-100 p-2 text-slate-700" title="Delete appointment">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-[240px] items-center justify-center px-6 text-center text-brand-light">
            No appointments found for the selected view.
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && mode !== 'today' && mode !== 'pending' ? (
        <div className="flex items-center justify-between rounded-[24px] bg-white px-5 py-4 shadow-soft">
          <p className="text-sm text-brand-light">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-3">
            <button type="button" disabled={pagination.page <= 1} onClick={() => fetchAppointments(pagination.page - 1)} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50">
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchAppointments(pagination.page + 1)}
              className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {rescheduleAppointment ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-soft">
            <h3 className="font-display text-2xl font-bold text-brand-dark">Reschedule Appointment</h3>
            <div className="mt-6 space-y-4">
              <input
                type="date"
                className="input-base"
                value={rescheduleForm.rescheduledDate}
                onChange={(event) =>
                  setRescheduleForm((state) => ({
                    ...state,
                    rescheduledDate: event.target.value,
                    ...(rescheduleMode === 'slot' ? { slotId: '', rescheduledTime: '' } : {}),
                  }))
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleMode('slot');
                    setRescheduleForm((state) => ({ ...state, slotId: '', rescheduledTime: '' }));
                  }}
                  className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                    rescheduleMode === 'slot'
                      ? 'border-brand-primary bg-blue-50 text-brand-primary'
                      : 'border-brand-border bg-white text-brand-dark'
                  }`}
                >
                  Live Slot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleMode('manual');
                    setRescheduleForm((state) => ({ ...state, slotId: '' }));
                  }}
                  className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                    rescheduleMode === 'manual'
                      ? 'border-brand-primary bg-blue-50 text-brand-primary'
                      : 'border-brand-border bg-white text-brand-dark'
                  }`}
                >
                  Manual Time
                </button>
              </div>

              {rescheduleMode === 'slot' ? (
                <select
                  className="input-base"
                  value={rescheduleForm.slotId}
                  onChange={(event) =>
                    setRescheduleForm((state) => ({
                      ...state,
                      slotId: event.target.value,
                    }))
                  }
                  disabled={!rescheduleForm.rescheduledDate || rescheduleSlotsLoading}
                >
                  <option value="">{rescheduleSlotsLoading ? 'Loading slots...' : 'Select live slot'}</option>
                  {rescheduleSlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.time} ({slot.availableCount} left)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="relative">
                  <Clock3 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="time"
                    className="input-base pl-11"
                    value={rescheduleForm.rescheduledTime}
                    onChange={(event) => setRescheduleForm((state) => ({ ...state, rescheduledTime: event.target.value }))}
                  />
                </div>
              )}

              <textarea
                rows="4"
                className="input-base"
                placeholder="Add note"
                value={rescheduleForm.adminNote}
                onChange={(event) => setRescheduleForm((state) => ({ ...state, adminNote: event.target.value }))}
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setRescheduleAppointment(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button type="button" onClick={submitReschedule} className="btn-primary flex-1">
                Save & Message
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {offlineModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-brand-dark">Add Offline Patient</h3>
                <p className="mt-1 text-sm text-brand-light">Create walk-in or phone-booked appointments directly from reception.</p>
              </div>
              <button type="button" onClick={() => setOfflineModalOpen(false)} className="btn-secondary">
                Close
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmitOffline)} className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Full Name</label>
                <input className="input-base" {...register('fullName')} />
                {errors.fullName ? <p className="mt-2 text-xs text-brand-error">{errors.fullName.message}</p> : null}
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Age</label>
                <input type="number" className="input-base" {...register('age')} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Phone</label>
                <input className="input-base" {...register('phone')} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Email</label>
                <input className="input-base" {...register('email')} />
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
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Date</label>
                <input type="date" className="input-base" {...register('preferredDate')} />
              </div>
              <div className="sm:col-span-1">
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Booking Method</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineMode('slot');
                      setValue('preferredTime', '');
                    }}
                    className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      offlineMode === 'slot'
                        ? 'border-brand-primary bg-blue-50 text-brand-primary'
                        : 'border-brand-border bg-white text-brand-dark'
                    }`}
                  >
                    Live Slot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineMode('manual');
                      setValue('slotId', '');
                      setValue('preferredTime', '');
                    }}
                    className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      offlineMode === 'manual'
                        ? 'border-brand-primary bg-blue-50 text-brand-primary'
                        : 'border-brand-border bg-white text-brand-dark'
                    }`}
                  >
                    Manual Time
                  </button>
                </div>
              </div>

              {offlineMode === 'slot' ? (
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-brand-dark">Slot</label>
                  <select className="input-base" {...register('slotId')}>
                    <option value="">{slotLoading ? 'Loading slots...' : 'Select live slot'}</option>
                    {slotOptions.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.time} ({slot.availableCount} left)
                      </option>
                    ))}
                  </select>
                  <input type="hidden" {...register('preferredTime')} />
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-brand-dark">Manual Time</label>
                  <div className="relative">
                    <Clock3 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input type="time" className="input-base pl-11" {...register('preferredTime')} />
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-brand-dark">Complaint</label>
                <textarea rows="4" className="input-base" {...register('complaint')} />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <PlusCircle size={18} />}
                  Save Offline Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AppointmentsPage;
