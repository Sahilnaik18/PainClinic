import { CalendarDays, MoveHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import PatientDetailDrawer from './PatientDetailDrawer';
import { adminApi } from '../services/api';
import { formatDate, formatTime, statusStyles, toTitleCase } from '../utils/format';

const makeWeekDays = (selectedDate) => {
  const start = new Date(selectedDate);
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start);
    current.setDate(start.getDate() + index);
    return current.toISOString().slice(0, 10);
  });
};

const CalendarPage = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [days, setDays] = useState({});
  const [blockedByDay, setBlockedByDay] = useState({});
  const [detailTarget, setDetailTarget] = useState(null);

  const load = async () => {
    try {
      const { data } = await adminApi.getCalendarAppointments({ date: selectedDate });
      setDays(data.days || {});
      setBlockedByDay(data.blockedByDay || {});
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load calendar appointments.');
    }
  };

  useEffect(() => {
    load();
  }, [selectedDate]);

  const weekDays = useMemo(() => makeWeekDays(selectedDate), [selectedDate]);

  const handleDrop = async (event, day) => {
    event.preventDefault();
    const raw = event.dataTransfer.getData('application/json');
    if (!raw) return;

    try {
      const item = JSON.parse(raw);
      await adminApi.moveAppointment(item.id, { targetDate: day, targetTime: item.preferredTime });
      toast.success('Appointment moved on the calendar.');
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to move appointment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-brand-dark">Calendar View</h2>
            <p className="mt-2 text-sm text-brand-light">Drag and drop appointments across the 7-day planner to reschedule faster.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-brand-dark">
              <MoveHorizontal size={14} className="mr-1 inline" />
              Drag appointments to another day
            </span>
            <input type="date" className="input-base max-w-48" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2 2xl:grid-cols-3">
        {weekDays.map((day) => {
          const appointments = days[day] || [];
          const blocked = blockedByDay[day] || [];
          return (
            <div
              key={day}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, day)}
              className="rounded-[28px] bg-white p-6 shadow-soft"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-bold text-brand-dark">{formatDate(day)}</p>
                  <p className="mt-1 text-sm text-brand-light">{appointments.length} appointments</p>
                </div>
                <CalendarDays size={18} className="text-brand-primary" />
              </div>

              {blocked.length ? (
                <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-700">
                  Blocked: {blocked.map((item) => (item.isFullDay ? item.title : `${item.title} (${item.startTime}-${item.endTime})`)).join(', ')}
                </div>
              ) : null}

              <div className="mt-5 space-y-3">
                {appointments.length ? (
                  appointments.map((appointment) => (
                    <button
                      key={appointment.id}
                      type="button"
                      draggable
                      onDragStart={(event) => event.dataTransfer.setData('application/json', JSON.stringify(appointment))}
                      onClick={() => setDetailTarget({ appointmentId: appointment.id, patientId: appointment.patientId })}
                      className="w-full rounded-2xl bg-slate-50 p-4 text-left transition hover:bg-slate-100"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-brand-dark">{appointment.fullName}</p>
                          <p className="mt-1 text-sm text-brand-light">
                            {formatTime(appointment.preferredTime)} • {appointment.service}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[appointment.status]}`}>
                          {toTitleCase(appointment.status)}
                        </span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-brand-border p-6 text-center text-sm text-brand-light">
                    Drop an appointment here or use this day as a quiet slot.
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {detailTarget ? (
        <PatientDetailDrawer
          appointmentId={detailTarget.appointmentId}
          patientId={detailTarget.patientId}
          onClose={() => setDetailTarget(null)}
          onUpdated={load}
        />
      ) : null}
    </div>
  );
};

export default CalendarPage;
