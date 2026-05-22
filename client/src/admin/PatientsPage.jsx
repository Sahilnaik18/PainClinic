import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import { formatDate } from '../utils/format';

const PatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        const { data } = await adminApi.getPatients({ search });
        setPatients(data.patients || []);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load patients.');
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-brand-dark">Patient History</h2>
        <p className="mt-2 text-sm text-brand-light">Track repeat patients, recent visits, and upcoming follow-ups in one place.</p>
      </div>

      <label className="relative block rounded-[28px] bg-white p-5 shadow-soft">
        <Search className="absolute left-9 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="input-base pl-11"
          placeholder="Search by patient name or phone"
        />
      </label>

      <div className="grid gap-5 xl:grid-cols-2">
        {patients.length ? (
          patients.map((patient) => (
            <article key={patient.id} className="rounded-[28px] bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-brand-dark">{patient.fullName}</h3>
                  <p className="mt-1 text-sm text-brand-light">{patient.phone}</p>
                  {patient.email ? <p className="text-sm text-brand-light">{patient.email}</p> : null}
                </div>
                <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-brand-dark">
                  {patient.appointments.length} recent appointments
                </div>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">Recent Visits</p>
                  <div className="mt-3 space-y-2 text-sm text-brand-light">
                    {patient.appointments.length ? (
                      patient.appointments.map((appointment) => (
                        <div key={appointment.id}>
                          <p className="font-semibold text-brand-dark">{formatDate(appointment.preferredDate)}</p>
                          <p>{appointment.service} • {appointment.status}</p>
                        </div>
                      ))
                    ) : (
                      <p>No visits yet.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">Follow-Ups</p>
                  <div className="mt-3 space-y-2 text-sm text-brand-light">
                    {patient.followUps.length ? (
                      patient.followUps.map((followUp) => (
                        <div key={followUp.id}>
                          <p className="font-semibold text-brand-dark">{followUp.title}</p>
                          <p>{formatDate(followUp.followUpDate)} • {followUp.status}</p>
                        </div>
                      ))
                    ) : (
                      <p>No follow-ups scheduled.</p>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-[28px] bg-white p-10 text-sm text-brand-light shadow-soft">No patients found yet.</div>
        )}
      </div>
    </div>
  );
};

export default PatientsPage;
