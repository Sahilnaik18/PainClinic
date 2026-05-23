import { AlertTriangle, ClipboardList, MessageCircle, Phone, Printer, Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi, buildWhatsAppLink } from '../services/api';
import { clinicInfo } from '../utils/constants';
import { formatDate, formatDateTime, statusStyles, toTitleCase } from '../utils/format';

const painAreaOptions = ['Neck', 'Upper Back', 'Lower Back', 'Shoulder', 'Knee', 'Ankle', 'Hip', 'Post-Surgery', 'Neurological'];

const printAppointmentSlip = (appointment) => {
  const popup = window.open('', '_blank', 'width=720,height=900');
  if (!popup) return;
  popup.document.write(`
    <html>
      <head><title>Appointment Slip</title></head>
      <body style="font-family:Arial,sans-serif;padding:32px;color:#0f172a">
        <h1 style="margin:0 0 8px">${clinicInfo.name}</h1>
        <p style="margin:0 0 24px">${clinicInfo.location}</p>
        <h2>Appointment Slip</h2>
        <p><strong>Patient:</strong> ${appointment.fullName}</p>
        <p><strong>Phone:</strong> ${appointment.phone}</p>
        <p><strong>Service:</strong> ${appointment.service}</p>
        <p><strong>Date:</strong> ${formatDate(appointment.preferredDate)}</p>
        <p><strong>Time:</strong> ${appointment.preferredTime}</p>
        <p><strong>Status:</strong> ${toTitleCase(appointment.status)}</p>
        <p><strong>Complaint:</strong> ${appointment.complaint || 'N/A'}</p>
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
};

const PatientDetailDrawer = ({ patientId, appointmentId, onClose, onUpdated }) => {
  const [loading, setLoading] = useState(true);
  const [patient, setPatient] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    notes: '',
    diagnosisNotes: '',
    painAreas: [],
    treatmentPlan: '',
    sessionNotes: '',
    precautions: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const appointmentResponse = appointmentId ? await adminApi.getAppointmentById(appointmentId) : null;
        const resolvedPatientId = patientId || appointmentResponse?.data?.appointment?.patientId;
        const patientResponse = resolvedPatientId ? await adminApi.getPatientById(resolvedPatientId) : null;
        const nextPatient = patientResponse?.data?.patient || null;
        setPatient(nextPatient);
        setAppointment(appointmentResponse?.data?.appointment || null);
        if (nextPatient) {
          setForm({
            notes: nextPatient.notes || '',
            diagnosisNotes: nextPatient.diagnosisNotes || '',
            painAreas: Array.isArray(nextPatient.painAreas) ? nextPatient.painAreas : [],
            treatmentPlan: nextPatient.treatmentPlan || '',
            sessionNotes: nextPatient.sessionNotes || '',
            precautions: nextPatient.precautions || '',
          });
        }
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load patient details.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [patientId, appointmentId]);

  const quickAppointment = appointment || patient?.appointments?.[0];

  const whatsappTemplates = useMemo(() => {
    if (!quickAppointment) return [];
    return [
      {
        label: 'Confirmation',
        text: `Hello ${quickAppointment.fullName}, your appointment with ${clinicInfo.name} is confirmed for ${formatDate(
          quickAppointment.preferredDate
        )} at ${quickAppointment.preferredTime}.`,
      },
      {
        label: 'Reschedule',
        text: `Hello ${quickAppointment.fullName}, we need to reschedule your appointment. Please reply with a suitable time.`,
      },
      {
        label: 'Follow-Up Reminder',
        text: `Hello ${quickAppointment.fullName}, this is a reminder to continue your follow-up care at ${clinicInfo.name}.`,
      },
      {
        label: 'Payment Reminder',
        text: `Hello ${quickAppointment.fullName}, this is a reminder from ${clinicInfo.name} regarding your consultation payment.`,
      },
    ];
  }, [quickAppointment]);

  const saveNotes = async () => {
    if (!patient) return;
    try {
      setSaving(true);
      const { data } = await adminApi.updatePatientNotes(patient.id, form);
      setPatient(data.patient);
      toast.success('Patient notes updated.');
      onUpdated?.();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update patient notes.');
    } finally {
      setSaving(false);
    }
  };

  const togglePainArea = (value) => {
    setForm((state) => ({
      ...state,
      painAreas: state.painAreas.includes(value)
        ? state.painAreas.filter((item) => item !== value)
        : [...state.painAreas, value],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-brand-dark/45">
      <div className="h-full w-full max-w-3xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-brand-light">Patient profile</p>
            <h3 className="font-display text-3xl font-bold text-brand-dark">{patient?.fullName || appointment?.fullName || 'Patient details'}</h3>
            <p className="mt-2 text-sm text-brand-light">
              {(patient?.phone || appointment?.phone || 'No phone')} {patient?.lastVisitAt ? `• Last visit ${formatDate(patient.lastVisitAt)}` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>

        {loading ? (
          <div className="py-20 text-center text-brand-light">Loading details...</div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              {[
                ['Total visits', patient?.metrics?.totalVisits || 0],
                ['Active cases', patient?.metrics?.activeCases || 0],
                ['Completed cases', patient?.metrics?.completedCases || 0],
                ['Follow-ups', patient?.followUps?.length || 0],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[24px] bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-brand-light">{label}</p>
                  <p className="mt-2 font-display text-3xl font-bold text-brand-dark">{value}</p>
                </div>
              ))}
            </div>

            {quickAppointment ? (
              <div className="rounded-[28px] border border-brand-border p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-brand-light">Quick actions</p>
                    <p className="mt-1 font-semibold text-brand-dark">{quickAppointment.service}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={`tel:${quickAppointment.phone}`} className="btn-secondary">
                      <Phone size={16} />
                      Call
                    </a>
                    <a
                      href={buildWhatsAppLink(quickAppointment.phone, `Hello ${quickAppointment.fullName}, this is ${clinicInfo.name}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary"
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </a>
                    <button type="button" onClick={() => printAppointmentSlip(quickAppointment)} className="btn-secondary">
                      <Printer size={16} />
                      Print Slip
                    </button>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {whatsappTemplates.map((template) => (
                    <a
                      key={template.label}
                      href={buildWhatsAppLink(quickAppointment.phone, template.text)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-green-50 px-4 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-100"
                    >
                      {template.label}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-6">
                <section className="rounded-[28px] border border-brand-border p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="font-display text-xl font-semibold text-brand-dark">Richer patient notes</h4>
                      <p className="mt-1 text-sm text-brand-light">Track diagnosis, pain areas, treatment plan, and session context.</p>
                    </div>
                    <button type="button" disabled={saving} onClick={saveNotes} className="btn-primary">
                      <Save size={16} />
                      Save Notes
                    </button>
                  </div>
                  <div className="mt-5 grid gap-4">
                    <textarea className="input-base min-h-24" placeholder="General notes" value={form.notes} onChange={(event) => setForm((state) => ({ ...state, notes: event.target.value }))} />
                    <textarea className="input-base min-h-24" placeholder="Diagnosis notes" value={form.diagnosisNotes} onChange={(event) => setForm((state) => ({ ...state, diagnosisNotes: event.target.value }))} />
                    <div>
                      <p className="mb-3 text-sm font-semibold text-brand-dark">Pain areas</p>
                      <div className="flex flex-wrap gap-2">
                        {painAreaOptions.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => togglePainArea(item)}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                              form.painAreas.includes(item)
                                ? 'bg-brand-primary text-white'
                                : 'bg-slate-100 text-brand-dark hover:bg-slate-200'
                            }`}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea className="input-base min-h-24" placeholder="Treatment plan" value={form.treatmentPlan} onChange={(event) => setForm((state) => ({ ...state, treatmentPlan: event.target.value }))} />
                    <textarea className="input-base min-h-24" placeholder="Session notes" value={form.sessionNotes} onChange={(event) => setForm((state) => ({ ...state, sessionNotes: event.target.value }))} />
                    <textarea className="input-base min-h-24" placeholder="Precautions" value={form.precautions} onChange={(event) => setForm((state) => ({ ...state, precautions: event.target.value }))} />
                  </div>
                </section>

                <section className="rounded-[28px] border border-brand-border p-5">
                  <h4 className="font-display text-xl font-semibold text-brand-dark">Previous appointments</h4>
                  <div className="mt-4 space-y-3">
                    {patient?.appointments?.length ? (
                      patient.appointments.map((item) => (
                        <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="font-semibold text-brand-dark">{item.service}</p>
                              <p className="mt-1 text-sm text-brand-light">
                                {formatDate(item.preferredDate)} • {item.preferredTime}
                              </p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[item.status]}`}>{toTitleCase(item.status)}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-brand-light">No appointments recorded yet.</p>
                    )}
                  </div>
                </section>
              </div>

              <div className="space-y-6">
                <section className="rounded-[28px] border border-brand-border p-5">
                  <div className="flex items-center gap-3">
                    <ClipboardList className="text-brand-primary" size={18} />
                    <h4 className="font-display text-xl font-semibold text-brand-dark">Follow-ups</h4>
                  </div>
                  <div className="mt-4 space-y-3">
                    {patient?.followUps?.length ? (
                      patient.followUps.map((followUp) => (
                        <div key={followUp.id} className="rounded-2xl bg-slate-50 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-brand-dark">{followUp.title}</p>
                              <p className="mt-1 text-sm text-brand-light">{formatDate(followUp.followUpDate)}</p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[followUp.status] || 'bg-slate-100 text-slate-700'}`}>
                              {toTitleCase(followUp.status)}
                            </span>
                          </div>
                          {followUp.notes ? <p className="mt-2 text-sm text-brand-light">{followUp.notes}</p> : null}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-brand-light">No follow-ups scheduled.</p>
                    )}
                  </div>
                </section>

                {appointment ? (
                  <section className="rounded-[28px] border border-brand-border p-5">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="text-brand-primary" size={18} />
                      <h4 className="font-display text-xl font-semibold text-brand-dark">Appointment timeline</h4>
                    </div>
                    <div className="mt-4 space-y-4">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm font-semibold text-brand-dark">Created</p>
                        <p className="mt-1 text-sm text-brand-light">{formatDateTime(appointment.createdAt)}</p>
                      </div>
                      {appointment.activities?.length ? (
                        appointment.activities.map((item) => (
                          <div key={item.id} className="rounded-2xl bg-slate-50 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-semibold text-brand-dark">{item.label}</p>
                              <p className="text-xs text-brand-light">{formatDateTime(item.createdAt)}</p>
                            </div>
                            {item.message ? <p className="mt-2 text-sm text-brand-light">{item.message}</p> : null}
                            {item.user ? <p className="mt-2 text-xs text-brand-light">by {item.user.name}</p> : null}
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-brand-light">No activity events recorded yet.</p>
                      )}
                    </div>
                  </section>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDetailDrawer;
