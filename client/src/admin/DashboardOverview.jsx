import { BellRing, CalendarClock, CalendarX2, Clock3, LoaderCircle, PhoneCall } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { DonutComparison, MiniBarChart } from './AdminCharts';
import { adminApi } from '../services/api';
import { formatDate, formatDateTime, statusStyles, toTitleCase } from '../utils/format';

const DashboardOverview = () => {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [{ data: statsData }, { data: logsData }] = await Promise.all([adminApi.getStats(), adminApi.getAuditLogs()]);
      setStats(statsData);
      setLogs(logsData.logs || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load dashboard stats.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const runReminders = async () => {
    try {
      const { data } = await adminApi.runReminders();
      toast.success(`Sent ${data.appointmentReminders} appointment reminders and ${data.followUpReminders} follow-up reminders.`);
      load();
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
        ['Patient Records', stats.totalPatients],
        ['Pending Follow-Ups', stats.pendingFollowUps],
        ['Total Visits', stats.sessionSummary?.totalVisits || 0],
        ['Active Cases', stats.sessionSummary?.activeCases || 0],
      ]
    : [];

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-[28px] bg-white shadow-soft">
        <LoaderCircle className="animate-spin text-brand-primary" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-[28px] bg-white p-6 shadow-soft">
            <p className="text-sm text-brand-light">{label}</p>
            <p className="mt-3 font-display text-4xl font-bold text-brand-dark">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display text-xl font-semibold text-brand-dark">Upcoming summary panel</p>
              <p className="mt-1 text-sm text-brand-light">The next most important operational items for reception and follow-up.</p>
            </div>
            <button type="button" onClick={runReminders} className="btn-primary">
              <BellRing size={16} />
              Run Due Reminders
            </button>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <CalendarClock size={18} className="text-brand-primary" />
                <p className="font-semibold text-brand-dark">Next 5 appointments</p>
              </div>
              <div className="mt-4 space-y-3">
                {stats?.upcoming?.nextAppointments?.length ? (
                  stats.upcoming.nextAppointments.map((item) => (
                    <div key={item.id} className="rounded-2xl bg-white p-3">
                      <p className="font-semibold text-brand-dark">{item.fullName}</p>
                      <p className="mt-1 text-sm text-brand-light">
                        {formatDate(item.preferredDate)} • {item.preferredTime}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-brand-light">No upcoming appointments.</p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {[
                ['Pending confirmations', stats?.upcoming?.pendingConfirmations, Clock3],
                ['Overdue follow-ups', stats?.upcoming?.overdueFollowUps, PhoneCall],
                ['Today blocked slots', stats?.upcoming?.todayBlockedSlots, CalendarX2],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-3">
                    <Icon size={18} className="text-brand-primary" />
                    <p className="text-sm text-brand-light">{label}</p>
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-brand-dark">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-soft">
          <p className="font-display text-xl font-semibold text-brand-dark">Follow-up reminder console</p>
          <p className="mt-1 text-sm text-brand-light">Monitor today’s follow-ups, overdue items, and unsent reminders.</p>
          <div className="mt-6 space-y-4">
            {[
              ['Today follow-ups', stats?.reminders?.todayFollowUps || 0],
              ['Overdue follow-ups', stats?.reminders?.overdueFollowUps || 0],
              ['Reminders not sent', stats?.reminders?.remindersNotSent || 0],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm text-brand-light">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-brand-dark">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <MiniBarChart
          title="Daily bookings"
          subtitle="Next 7 days booking intensity"
          items={(stats?.charts?.dailyBookings || []).map((item) => ({ label: item.date, count: item.count }))}
        />
        <MiniBarChart
          title="Monthly appointments"
          subtitle="High-level booking trend"
          items={(stats?.charts?.monthlyBookings || []).map((item) => ({ label: item.month, count: item.count }))}
        />
        <DonutComparison title="Pending vs completed" subtitle="Operational conversion view" items={stats?.charts?.statusComparison || []} />
        <DonutComparison title="Online vs offline patients" subtitle="Source mix across bookings" items={stats?.charts?.sourceComparison || []} />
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
        <p className="font-display text-xl font-semibold text-brand-dark">Recent Activity</p>
        <p className="mt-1 text-sm text-brand-light">Audit trail across login events, reminder runs, and appointment changes.</p>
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
