import { zodResolver } from '@hookform/resolvers/zod';
import { BellPlus, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { adminApi } from '../services/api';
import { formatDate } from '../utils/format';

const schema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  appointmentId: z.string().optional(),
  title: z.string().min(2, 'Title is required'),
  notes: z.string().optional(),
  followUpDate: z.string().min(1, 'Date is required'),
  status: z.enum(['PENDING', 'DONE', 'MISSED', 'CANCELLED']).default('PENDING'),
});

const FollowUpsPage = () => {
  const [followUps, setFollowUps] = useState([]);
  const [patients, setPatients] = useState([]);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: '',
      appointmentId: '',
      title: '',
      notes: '',
      followUpDate: '',
      status: 'PENDING',
    },
  });

  const load = async () => {
    try {
      const [{ data: followUpData }, { data: patientData }] = await Promise.all([
        adminApi.getFollowUps(),
        adminApi.getPatients(),
      ]);
      setFollowUps(followUpData.followUps || []);
      setPatients(patientData.patients || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load follow-up data.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onSubmit = async (values) => {
    try {
      await adminApi.createFollowUp(values);
      toast.success('Follow-up scheduled successfully.');
      reset();
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create follow-up.');
    }
  };

  const markDone = async (followUp) => {
    try {
      await adminApi.updateFollowUp(followUp.id, {
        patientId: followUp.patientId,
        appointmentId: followUp.appointmentId || '',
        title: followUp.title,
        notes: followUp.notes || '',
        followUpDate: followUp.followUpDate.slice(0, 10),
        status: 'DONE',
      });
      toast.success('Follow-up marked as done.');
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update follow-up.');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <form onSubmit={handleSubmit(onSubmit)} className="rounded-[28px] bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-brand-dark">Schedule Follow-Up</h2>
        <p className="mt-2 text-sm text-brand-light">Create review visits, exercise check-ins, and recovery follow-ups for existing patients.</p>
        <div className="mt-6 grid gap-4">
          <select className="input-base" {...register('patientId')}>
            <option value="">Select patient</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.fullName} - {patient.phone}
              </option>
            ))}
          </select>
          {errors.patientId ? <p className="text-xs text-brand-error">{errors.patientId.message}</p> : null}
          <input className="input-base" placeholder="Follow-up title" {...register('title')} />
          <input type="date" className="input-base" {...register('followUpDate')} />
          <textarea rows="4" className="input-base" placeholder="Notes or home exercise follow-up points" {...register('notes')} />
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <BellPlus size={18} />
            Save Follow-Up
          </button>
        </div>
      </form>

      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-brand-dark">Upcoming Follow-Ups</h2>
        <div className="mt-6 space-y-3">
          {followUps.length ? (
            followUps.map((followUp) => (
              <div key={followUp.id} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-brand-dark">{followUp.title}</p>
                    <p className="mt-1 text-sm text-brand-light">
                      {followUp.patient?.fullName} • {formatDate(followUp.followUpDate)} • {followUp.status}
                    </p>
                    {followUp.notes ? <p className="mt-2 text-sm text-brand-light">{followUp.notes}</p> : null}
                  </div>
                  {followUp.status === 'PENDING' ? (
                    <button type="button" onClick={() => markDone(followUp)} className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                      <CheckCircle2 size={16} />
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-brand-light">No follow-ups scheduled yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowUpsPage;
