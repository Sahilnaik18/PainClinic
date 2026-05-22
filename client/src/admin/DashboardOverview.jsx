import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import { formatDateTime, toTitleCase } from '../utils/format';

const DashboardOverview = () => {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [{ data: statsData }, { data: logsData }] = await Promise.all([
          adminApi.getStats(),
          adminApi.getAuditLogs(),
        ]);
        setStats(statsData);
        setLogs(logsData.logs || []);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load dashboard stats.');
      }
    };

    load();
  }, []);

  const runReminders = async () => {
    try {
      const { data } = await adminApi.runReminders();
      toast.success(`Sent ${data.appointmentReminders} appointment reminders and ${data.followUpReminders} follow-up reminders.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to process reminders.');
    }
  };

  const cards = stats
    ? [
        ['Total Appointments', stats.totalAppointments],
        ['Today Appointments', stats.todayAppointments],
        ['Pending Appointments', stats.pendingAppointments],
        ['Accepted Appointments', stats.acceptedAppointments],
        ['Completed Appointments', stats.completedAppointments],
        ['Rejected Appointments', stats.rejectedAppointments],
        ['Online Bookings', stats.onlineAppointments],
        ['Offline Patients', stats.offlineAppointments],
        ['Upcoming Slots', stats.upcomingSlots],
        ['Patient Records', stats.totalPatients],
        ['Pending Follow-Ups', stats.pendingFollowUps],
        ['Holiday Blocks', stats.holidayBlocks],
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-[28px] bg-white p-6 shadow-soft">
            <p className="text-sm text-brand-light">{label}</p>
            <p className="mt-3 font-display text-4xl font-bold text-brand-dark">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-display text-xl font-semibold text-brand-dark">Reminder Console</p>
            <p className="mt-1 text-sm text-brand-light">Run tomorrow’s appointment and follow-up reminders manually whenever needed.</p>
          </div>
          <button type="button" onClick={runReminders} className="btn-primary">
            Run Due Reminders
          </button>
        </div>
      </div>

      {stats?.statusBreakdown?.length ? (
        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <p className="font-display text-xl font-semibold text-brand-dark">Status Breakdown</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {stats.statusBreakdown.map((item) => (
              <div key={item.status} className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm text-brand-light">{toTitleCase(item.status)}</p>
                <p className="mt-2 text-2xl font-bold text-brand-dark">{item._count.status}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-[28px] bg-white p-6 shadow-soft">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-xl font-semibold text-brand-dark">Recent Activity</p>
            <p className="mt-1 text-sm text-brand-light">Audit logs help track login events, slot edits, and appointment changes.</p>
          </div>
        </div>
        <div className="mt-6 space-y-3">
          {logs.length ? (
            logs.map((log) => (
              <div key={log.id} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-brand-dark">{toTitleCase(log.action)}</p>
                  <p className="text-xs text-brand-light">{formatDateTime(log.createdAt)}</p>
                </div>
                <p className="mt-1 text-sm text-brand-light">
                  {log.user?.name || 'System'} • {log.entityType} • {log.entityId}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-brand-light">No recent audit entries yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
