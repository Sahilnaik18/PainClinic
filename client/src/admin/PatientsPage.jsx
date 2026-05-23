import { Phone, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import PatientDetailDrawer from './PatientDetailDrawer';
import { adminApi } from '../services/api';
import { formatDate, toTitleCase } from '../utils/format';

const PatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const load = async (term = '') => {
    try {
      const { data } = await adminApi.getPatients({ search: term });
      setPatients(data.patients || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load patients.');
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      load(search);
    }, 250);

    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-brand-dark">Patient History</h2>
        <p className="mt-2 text-sm text-brand-light">Search by phone fast, review case history, and open a full patient profile in one click.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.3fr_0.7fr]">
        <label className="relative block rounded-[28px] bg-white p-5 shadow-soft">
          <Search className="absolute left-9 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input-base pl-11"
            placeholder="Search by patient name, phone, or email"
          />
        </label>
        <div className="rounded-[28px] bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <Phone className="text-brand-primary" size={18} />
            <div>
              <p className="text-sm text-brand-light">Fast phone search</p>
              <p className="font-semibold text-brand-dark">Type any 10-digit fragment to find repeat patients quickly.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {patients.length ? (
          patients.map((patient) => (
            <button
              key={patient.id}
              type="button"
              onClick={() => setSelectedPatientId(patient.id)}
              className="rounded-[28px] bg-white p-6 text-left shadow-soft transition hover:-translate-y-0.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-brand-dark">{patient.fullName}</h3>
                  <p className="mt-1 text-sm text-brand-light">{patient.phone}</p>
                  {patient.email ? <p className="text-sm text-brand-light">{patient.email}</p> : null}
                </div>
                <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-brand-dark">
                  {patient.metrics?.totalVisits || 0} visits
                </div>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">Recent visits</p>
                  <div className="mt-3 space-y-2 text-sm text-brand-light">
                    {patient.appointments.length ? (
                      patient.appointments.slice(0, 3).map((appointment) => (
                        <div key={appointment.id}>
                          <p className="font-semibold text-brand-dark">{formatDate(appointment.preferredDate)}</p>
                          <p>
                            {appointment.service} • {toTitleCase(appointment.status)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p>No visits yet.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary">Case snapshot</p>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="text-xs text-brand-light">Total</p>
                      <p className="font-display text-2xl font-bold text-brand-dark">{patient.metrics?.totalVisits || 0}</p>
                    </div>
                    <div>
                      <p className="text-xs text-brand-light">Active</p>
                      <p className="font-display text-2xl font-bold text-brand-dark">{patient.metrics?.activeCases || 0}</p>
                    </div>
                    <div>
                      <p className="text-xs text-brand-light">Done</p>
                      <p className="font-display text-2xl font-bold text-brand-dark">{patient.metrics?.completedCases || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))
        ) : (
          <div className="rounded-[28px] bg-white p-10 text-sm text-brand-light shadow-soft">No patients found yet.</div>
        )}
      </div>

      {selectedPatientId ? <PatientDetailDrawer patientId={selectedPatientId} onClose={() => setSelectedPatientId(null)} onUpdated={() => load(search)} /> : null}
    </div>
  );
};

export default PatientsPage;
