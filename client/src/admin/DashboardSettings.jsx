import { zodResolver } from '@hookform/resolvers/zod';
import { Coffee, PlusCircle, Save, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { adminApi } from '../services/api';
import { clinicInfo } from '../utils/constants';

const weekdays = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

const breakPresets = [
  { label: 'Lunch Break', dayOfWeek: 1, startTime: '12:30', endTime: '13:00' },
  { label: 'Morning Setup', dayOfWeek: 1, startTime: '08:00', endTime: '08:30' },
  { label: 'Doctor Visit Block', dayOfWeek: 3, startTime: '11:30', endTime: '13:30' },
];

const schema = z.object({
  sundayClosed: z.boolean(),
  openingTime: z.string().min(1, 'Opening time is required'),
  closingTime: z.string().min(1, 'Closing time is required'),
  weeklyClosedDays: z.array(z.number()),
  recurringBreaks: z.array(
    z.object({
      dayOfWeek: z.coerce.number().int().min(0).max(6),
      label: z.string().min(2, 'Break label is required'),
      startTime: z.string().min(1, 'Start time is required'),
      endTime: z.string().min(1, 'End time is required'),
    })
  ),
});

const DashboardSettings = () => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      sundayClosed: true,
      openingTime: '08:00',
      closingTime: '14:00',
      weeklyClosedDays: [],
      recurringBreaks: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'recurringBreaks',
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await adminApi.getSettings();
        reset({
          sundayClosed: Boolean(data.settings.sundayClosed),
          openingTime: data.settings.openingTime || '08:00',
          closingTime: data.settings.closingTime || '14:00',
          weeklyClosedDays: Array.isArray(data.settings.weeklyClosedDays) ? data.settings.weeklyClosedDays : [],
          recurringBreaks: Array.isArray(data.settings.recurringBreaks) ? data.settings.recurringBreaks : [],
        });
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load settings.');
      }
    };

    loadSettings();
  }, [reset]);

  const closedDays = watch('weeklyClosedDays');

  const toggleClosedDay = (day) => {
    const values = Array.isArray(closedDays) ? closedDays : [];
    setValue(
      'weeklyClosedDays',
      values.includes(day) ? values.filter((value) => value !== day) : [...values, day],
      { shouldValidate: true }
    );
  };

  const addPreset = (preset) => {
    const existing = getValues('recurringBreaks') || [];
    const found = existing.some(
      (item) =>
        Number(item.dayOfWeek) === Number(preset.dayOfWeek) &&
        item.label === preset.label &&
        item.startTime === preset.startTime &&
        item.endTime === preset.endTime
    );

    if (found) {
      toast('Preset already added.');
      return;
    }

    append(preset);
  };

  const onSubmit = async (values) => {
    try {
      await adminApi.updateSettings(values);
      toast.success('Availability settings updated successfully.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save settings.');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-6">
        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <h2 className="font-display text-2xl font-bold text-brand-dark">Clinic Information</h2>
          <div className="mt-6 space-y-4 text-sm text-brand-light">
            <p>
              <span className="font-semibold text-brand-dark">Clinic:</span> {clinicInfo.name}
            </p>
            <p>
              <span className="font-semibold text-brand-dark">Doctor:</span> {clinicInfo.doctor}
            </p>
            <p>
              <span className="font-semibold text-brand-dark">Phone:</span> {clinicInfo.phone}
            </p>
            <p>
              <span className="font-semibold text-brand-dark">Default Display Hours:</span> {clinicInfo.hours}
            </p>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <h2 className="font-display text-2xl font-bold text-brand-dark">Preset Breaks</h2>
          <p className="mt-2 text-sm text-brand-light">Add common clinic break patterns with one click.</p>
          <div className="mt-5 space-y-3">
            {breakPresets.map((preset) => (
              <button
                key={`${preset.label}-${preset.dayOfWeek}`}
                type="button"
                onClick={() => addPreset(preset)}
                className="flex w-full items-center justify-between rounded-2xl border border-brand-border px-4 py-3 text-left"
              >
                <div>
                  <p className="text-sm font-semibold text-brand-dark">{preset.label}</p>
                  <p className="mt-1 text-xs text-brand-light">
                    {weekdays.find((day) => day.value === preset.dayOfWeek)?.label} • {preset.startTime} - {preset.endTime}
                  </p>
                </div>
                <Coffee className="text-brand-primary" size={18} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-brand-dark">Availability Settings</h2>
            <p className="mt-2 text-sm text-brand-light">Manage recurring closure rules and clinic hours from one place.</p>
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Save size={18} />
            Save Settings
          </button>
        </div>

        <div className="mt-8 space-y-8">
          <div>
            <p className="text-sm font-semibold text-brand-dark">Clinic Hours</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <input type="time" className="input-base" {...register('openingTime')} />
              <input type="time" className="input-base" {...register('closingTime')} />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-brand-dark">Sunday Closed</p>
            <label className="mt-3 flex items-center gap-3 rounded-2xl border border-brand-border px-4 py-3 text-sm text-brand-dark">
              <input type="checkbox" {...register('sundayClosed')} />
              Keep Sunday closed by default
            </label>
          </div>

          <div>
            <p className="text-sm font-semibold text-brand-dark">Weekly Closed Days</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {weekdays.map((day) => (
                <label key={day.value} className="flex items-center gap-3 rounded-2xl border border-brand-border px-4 py-3 text-sm text-brand-dark">
                  <input
                    type="checkbox"
                    checked={Array.isArray(closedDays) && closedDays.includes(day.value)}
                    onChange={() => toggleClosedDay(day.value)}
                  />
                  {day.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-brand-dark">Recurring Break Blocks</p>
                <p className="mt-1 text-sm text-brand-light">Example: lunch break, outreach visits, or half-day clinic pauses.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  append({
                    dayOfWeek: 1,
                    label: 'Lunch Break',
                    startTime: '12:30',
                    endTime: '13:00',
                  })
                }
                className="btn-secondary"
              >
                <PlusCircle size={18} />
                Add Break
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {fields.length ? (
                fields.map((field, index) => (
                  <div key={field.id} className="rounded-2xl border border-brand-border p-4">
                    <div className="grid gap-3 md:grid-cols-[1fr_1.2fr_1fr_1fr_auto]">
                      <select className="input-base" {...register(`recurringBreaks.${index}.dayOfWeek`, { valueAsNumber: true })}>
                        {weekdays.map((day) => (
                          <option key={day.value} value={day.value}>
                            {day.label}
                          </option>
                        ))}
                      </select>
                      <input className="input-base" placeholder="Break label" {...register(`recurringBreaks.${index}.label`)} />
                      <input type="time" className="input-base" {...register(`recurringBreaks.${index}.startTime`)} />
                      <input type="time" className="input-base" {...register(`recurringBreaks.${index}.endTime`)} />
                      <button type="button" onClick={() => remove(index)} className="rounded-full bg-slate-100 p-3 text-slate-700">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-brand-border p-5 text-sm text-brand-light">
                  No recurring break rules added yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default DashboardSettings;
