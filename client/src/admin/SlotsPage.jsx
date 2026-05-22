import { CalendarPlus, LoaderCircle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import { services } from '../utils/constants';
import { formatDate } from '../utils/format';

const defaultSlotForm = {
  date: new Date().toISOString().slice(0, 10),
  time: '08:00',
  service: '',
  capacity: 1,
  isActive: true,
  notes: '',
};

const SlotsPage = () => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [holidayBlocks, setHolidayBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(defaultSlotForm);

  const loadSlots = async (targetDate = date) => {
    try {
      setLoading(true);
      const { data } = await adminApi.getSlots({ date: targetDate });
      setSlots(data.slots || []);
      setHolidayBlocks(data.holidayBlocks || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load slots.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlots(date);
  }, [date]);

  const handleCreate = async (event) => {
    event.preventDefault();
    try {
      await adminApi.createSlot(form);
      toast.success('Slot created successfully.');
      setForm(defaultSlotForm);
      loadSlots();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create slot.');
    }
  };

  const handleDelete = async (slotId) => {
    const confirmed = window.confirm('Delete this slot?');
    if (!confirmed) return;

    try {
      await adminApi.deleteSlot(slotId);
      toast.success('Slot deleted.');
      loadSlots();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete slot.');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <form onSubmit={handleCreate} className="rounded-[28px] bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-brand-dark">Create Appointment Slot</h2>
        <p className="mt-2 text-sm text-brand-light">Control the live slot inventory shown to online patients and reception staff.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <input type="date" className="input-base" value={form.date} onChange={(event) => setForm((state) => ({ ...state, date: event.target.value }))} />
          <input type="time" className="input-base" value={form.time} onChange={(event) => setForm((state) => ({ ...state, time: event.target.value }))} />
          <select className="input-base sm:col-span-2" value={form.service} onChange={(event) => setForm((state) => ({ ...state, service: event.target.value }))}>
            <option value="">All services</option>
            {services.map((service) => (
              <option key={service.title} value={service.title}>
                {service.title}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            className="input-base"
            value={form.capacity}
            onChange={(event) => setForm((state) => ({ ...state, capacity: Number(event.target.value) }))}
          />
          <label className="flex items-center gap-3 rounded-2xl border border-brand-border px-4 py-3 text-sm text-brand-dark">
            <input type="checkbox" checked={form.isActive} onChange={(event) => setForm((state) => ({ ...state, isActive: event.target.checked }))} />
            Active slot
          </label>
          <textarea
            rows="4"
            className="input-base sm:col-span-2"
            placeholder="Optional notes"
            value={form.notes}
            onChange={(event) => setForm((state) => ({ ...state, notes: event.target.value }))}
          />
        </div>
        <button type="submit" className="btn-primary mt-6">
          <CalendarPlus size={18} />
          Add Slot
        </button>
      </form>

      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-brand-dark">Slot Inventory</h2>
            <p className="mt-2 text-sm text-brand-light">Review capacity, bookings, and holiday conflicts for each clinic-approved slot.</p>
          </div>
          <input type="date" className="input-base max-w-48" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="mt-6 space-y-3">
          {holidayBlocks.length ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-semibold">Blocked clinic times on this date</p>
              <div className="mt-2 space-y-1">
                {holidayBlocks.map((block) => (
                  <p key={block.id}>
                    {block.title} - {block.isFullDay ? 'Full day' : `${block.startTime} to ${block.endTime}`}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
          {loading ? (
            <div className="flex min-h-[180px] items-center justify-center">
              <LoaderCircle className="animate-spin text-brand-primary" size={28} />
            </div>
          ) : slots.length ? (
            slots.map((slot) => (
              <div key={slot.id} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-brand-dark">
                      {formatDate(slot.date)} at {slot.time}
                    </p>
                    <p className="mt-1 text-sm text-brand-light">
                      {slot.service || 'All services'} • Capacity {slot.capacity} • {slot.bookedCount} booked • {slot.availableCount} available
                    </p>
                    {slot.isBlocked ? <p className="mt-1 text-xs font-semibold text-amber-700">Blocked by holiday or clinic break</p> : null}
                  </div>
                  <button type="button" onClick={() => handleDelete(slot.id)} className="rounded-full bg-slate-200 p-2 text-slate-700">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-brand-light">No slots created for this date yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SlotsPage;
