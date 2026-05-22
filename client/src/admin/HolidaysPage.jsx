import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarOff, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { adminApi } from '../services/api';
import { formatDate } from '../utils/format';

const schema = z.object({
  date: z.string().min(1, 'Date is required'),
  title: z.string().min(2, 'Title is required'),
  notes: z.string().optional(),
  isFullDay: z.boolean().default(true),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
});

const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getMonthGrid = (cursor) => {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
};

const HolidaysPage = () => {
  const [blocks, setBlocks] = useState([]);
  const [cursor, setCursor] = useState(() => new Date());
  const { register, handleSubmit, watch, reset, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      date: '',
      title: '',
      notes: '',
      isFullDay: true,
      startTime: '',
      endTime: '',
    },
  });
  const isFullDay = watch('isFullDay');

  const load = async () => {
    try {
      const { data } = await adminApi.getHolidayBlocks();
      setBlocks(data.holidayBlocks || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load holiday blocks.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const monthGrid = useMemo(() => getMonthGrid(cursor), [cursor]);

  const blockMap = useMemo(() => {
    const map = new Map();
    for (const block of blocks) {
      const key = new Date(block.date).toISOString().slice(0, 10);
      const values = map.get(key) || [];
      values.push(block);
      map.set(key, values);
    }
    return map;
  }, [blocks]);

  const onSubmit = async (values) => {
    try {
      await adminApi.createHolidayBlock(values);
      toast.success('Holiday block added successfully.');
      reset();
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create holiday block.');
    }
  };

  const remove = async (id) => {
    try {
      await adminApi.deleteHolidayBlock(id);
      toast.success('Holiday block removed.');
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete holiday block.');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <form onSubmit={handleSubmit(onSubmit)} className="rounded-[28px] bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-brand-dark">Holiday & Break Blocking</h2>
        <p className="mt-2 text-sm text-brand-light">Block full clinic holidays or partial breaks so those times never appear as live bookable slots.</p>
        <div className="mt-6 grid gap-4">
          <input type="date" className="input-base" {...register('date')} />
          <input className="input-base" placeholder="Holiday title" {...register('title')} />
          <label className="flex items-center gap-3 rounded-2xl border border-brand-border px-4 py-3 text-sm text-brand-dark">
            <input type="checkbox" {...register('isFullDay')} />
            Full day block
          </label>
          {!isFullDay ? (
            <div className="grid gap-4 md:grid-cols-2">
              <input type="time" className="input-base" {...register('startTime')} />
              <input type="time" className="input-base" {...register('endTime')} />
            </div>
          ) : null}
          <textarea rows="4" className="input-base" placeholder="Reason or notes" {...register('notes')} />
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <CalendarOff size={18} />
            Save Block
          </button>
        </div>
      </form>

      <div className="space-y-6">
        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <button type="button" onClick={() => setCursor((state) => new Date(state.getFullYear(), state.getMonth() - 1, 1))} className="rounded-full bg-slate-100 p-3 text-slate-700">
              <ChevronLeft size={18} />
            </button>
            <h2 className="font-display text-2xl font-bold text-brand-dark">
              {cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>
            <button type="button" onClick={() => setCursor((state) => new Date(state.getFullYear(), state.getMonth() + 1, 1))} className="rounded-full bg-slate-100 p-3 text-slate-700">
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2">
            {weekdayLabels.map((label) => (
              <div key={label} className="px-2 py-3 text-center text-xs font-semibold uppercase tracking-[0.18em] text-brand-light">
                {label}
              </div>
            ))}
            {monthGrid.map((date) => {
              const key = date.toISOString().slice(0, 10);
              const entries = blockMap.get(key) || [];
              const inMonth = date.getMonth() === cursor.getMonth();
              return (
                <div
                  key={key}
                  className={`min-h-24 rounded-2xl border p-2 ${
                    entries.length
                      ? 'border-emerald-200 bg-emerald-50'
                      : inMonth
                        ? 'border-brand-border bg-slate-50'
                        : 'border-slate-100 bg-slate-50/50 opacity-60'
                  }`}
                >
                  <p className="text-sm font-semibold text-brand-dark">{date.getDate()}</p>
                  <div className="mt-2 space-y-1">
                    {entries.slice(0, 2).map((entry) => (
                      <div key={entry.id} className="rounded-full bg-white px-2 py-1 text-[11px] font-medium text-emerald-800">
                        {entry.title}
                      </div>
                    ))}
                    {entries.length > 2 ? <div className="text-[11px] text-emerald-700">+{entries.length - 2} more</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <h2 className="font-display text-2xl font-bold text-brand-dark">Blocked Dates & Times</h2>
          <div className="mt-6 space-y-3">
            {blocks.length ? (
              blocks.map((block) => (
                <div key={block.id} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-brand-dark">{block.title}</p>
                      <p className="mt-1 text-sm text-brand-light">
                        {formatDate(block.date)} • {block.isFullDay ? 'Full day' : `${block.startTime} - ${block.endTime}`}
                      </p>
                    </div>
                    <button type="button" onClick={() => remove(block.id)} className="rounded-full bg-slate-200 p-2 text-slate-700">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-brand-light">No holiday blocks created yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HolidaysPage;
