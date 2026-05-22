import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import { statusStyles, toTitleCase } from '../utils/format';

const CalendarPage = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [days, setDays] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await adminApi.getCalendarAppointments({ date: selectedDate });
        setDays(data.days || {});
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load calendar appointments.');
      }
    };

    load();
  }, [selectedDate]);

  const entries = Object.entries(days);

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-brand-dark">Calendar View</h2>
            <p className="mt-2 text-sm text-brand-light">A weekly appointment snapshot for reception planning and quick follow-ups.</p>
          </div>
          <input type="date" className="input-base max-w-48" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {entries.length ? (
          entries.map(([day, appointments]) => (
            <div key={day} className="rounded-[28px] bg-white p-6 shadow-soft">
              <p className="font-display text-2xl font-bold text-brand-dark">{day}</p>
              <div className="mt-5 space-y-3">
                {appointments.map((appointment) => (
                  <div key={appointment.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-brand-dark">{appointment.fullName}</p>
                        <p className="mt-1 text-sm text-brand-light">
                          {appointment.preferredTime} • {appointment.service} • {appointment.source}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[appointment.status]}`}>
                        {toTitleCase(appointment.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[28px] bg-white p-10 text-sm text-brand-light shadow-soft">No appointments found in this 7-day window.</div>
        )}
      </div>
    </div>
  );
};

export default CalendarPage;
