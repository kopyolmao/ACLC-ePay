import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, paymentService } from '../services/api';
import api from '../services/api';

function AdminDashboardPage() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalPayments: 0,
    totalAmount: 0,
    pendingPayments: 0,
    successPayments: 0,
    failedPayments: 0
  });
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [now] = useState(new Date());

  useEffect(() => {
    if (user.role?.toLowerCase() !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const [payments, students] = await Promise.all([
        paymentService.getAllPayments(),
        api.get('/students').then((res) => res.data)
      ]);

      const totalAmount = payments
        .filter((p) => p.status === 'Success')
        .reduce((sum, p) => sum + p.amount, 0);
      const pending = payments.filter((p) => p.status === 'Pending').length;
      const success = payments.filter((p) => p.status === 'Success').length;
      const failed = payments.filter((p) => p.status === 'Failed').length;
      const uniqueStudents = students.filter((s) => s.role?.toLowerCase() === 'student').length;

      setStats({
        totalStudents: uniqueStudents,
        totalPayments: payments.length,
        totalAmount,
        pendingPayments: pending,
        successPayments: success,
        failedPayments: failed
      });

      setRecentPayments(payments.slice(0, 10));
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch admin data', err);
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchAdminData();
    } finally {
      setRefreshing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      Success: 'bg-emerald-100 text-emerald-800',
      Pending: 'bg-amber-100 text-amber-800',
      Failed: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#14225A] mx-auto mb-4"></div>
          <p className="text-sm font-semibold text-gray-500">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  const statusTotal =
    stats.successPayments + stats.pendingPayments + stats.failedPayments;
  const percent = (count) => (statusTotal > 0 ? (count / statusTotal) * 100 : 0);

  const quickActions = [
    {
      label: 'Fee Management',
      description: 'Create and manage fees',
      path: '/admin/fees',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      )
    },
    {
      label: 'Manage Students',
      description: 'View student records and balances',
      path: '/admin/students',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      )
    },
    {
      label: 'Review Payments',
      description: 'Check and update payment statuses',
      path: '/admin/payments',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      )
    }
  ];

  return (
    <div className="min-h-full">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto pl-16 pr-4 sm:pr-6 lg:px-8 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E11D2E]">
                Administrator Panel
              </p>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-sm text-gray-500">
                As of {now.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })} · {now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 sm:self-auto"
            >
              <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <section aria-label="Summary" className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
          <dl className="grid grid-cols-2 gap-px lg:grid-cols-4">
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Students</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{stats.totalStudents}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Revenue</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{formatCurrency(stats.totalAmount)}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Payments</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{stats.totalPayments}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Pending</dt>
              <dd className={`mt-1 text-2xl font-bold ${stats.pendingPayments > 0 ? 'text-amber-700' : 'text-gray-900'}`}>
                {stats.pendingPayments}
              </dd>
            </div>
          </dl>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-bold text-gray-900">Payment Status</h2>
                <span className="text-xs font-medium text-gray-500">{statusTotal} total</span>
              </div>
              {statusTotal > 0 ? (
                <div
                  className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100"
                  role="img"
                  aria-label={`Success ${stats.successPayments}, Pending ${stats.pendingPayments}, Failed ${stats.failedPayments}`}
                >
                  <div className="bg-emerald-500" style={{ width: `${percent(stats.successPayments)}%` }} />
                  <div className="bg-amber-400" style={{ width: `${percent(stats.pendingPayments)}%` }} />
                  <div className="bg-[#E11D2E]" style={{ width: `${percent(stats.failedPayments)}%` }} />
                </div>
              ) : (
                <div className="mt-4 h-2.5 w-full rounded-full bg-gray-100" />
              )}
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <dt className="text-gray-500">Success</dt>
                  <dd className="font-semibold text-gray-900">{stats.successPayments}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <dt className="text-gray-500">Pending</dt>
                  <dd className="font-semibold text-gray-900">{stats.pendingPayments}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#E11D2E]" />
                  <dt className="text-gray-500">Failed</dt>
                  <dd className="font-semibold text-gray-900">{stats.failedPayments}</dd>
                </div>
              </dl>
            </section>

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">Recent Payments</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <th className="px-6 py-3 font-semibold">Student</th>
                      <th className="hidden px-6 py-3 font-semibold md:table-cell">USN</th>
                      <th className="hidden px-6 py-3 font-semibold sm:table-cell">Type</th>
                      <th className="px-6 py-3 font-semibold">Amount</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="hidden px-6 py-3 font-semibold sm:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentPayments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">
                          No payments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      recentPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td className="whitespace-nowrap px-6 py-4 font-medium text-gray-900">
                            {payment.studentName}
                          </td>
                          <td className="hidden whitespace-nowrap px-6 py-4 text-gray-500 md:table-cell">
                            {payment.studentNumber}
                          </td>
                          <td className="hidden whitespace-nowrap px-6 py-4 text-gray-500 sm:table-cell">
                            {payment.paymentType}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 font-semibold text-gray-900">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadge(payment.status)}`}>
                              {payment.status}
                            </span>
                          </td>
                          <td className="hidden whitespace-nowrap px-6 py-4 text-gray-500 sm:table-cell">
                            {formatDate(payment.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside>
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {quickActions.map((action) => (
                  <button
                    key={action.path}
                    onClick={() => navigate(action.path)}
                    className="flex w-full items-center gap-3 px-6 py-4 text-left hover:bg-gray-50"
                  >
                    <svg className="h-5 w-5 shrink-0 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {action.icon}
                    </svg>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-gray-900">{action.label}</span>
                      <span className="block text-xs text-gray-500">{action.description}</span>
                    </span>
                    <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboardPage;
