import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, feeService, paymentService } from '../services/api';
import { formatAmount } from '../utils/formatAmount';
import { formatPaymentDescription } from '../utils/formatPaymentDescription';
import OnboardingTour from '../components/OnboardingTour';
import LumeMascot from '../components/LumeMascot';

const formatDate = (value) => new Date(value).toLocaleDateString('en-PH', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
});

const statusClass = (status) => {
  switch (status) {
    case 'Success': return 'bg-green-100 text-green-800';
    case 'Pending': return 'bg-yellow-100 text-yellow-800';
    case 'Failed': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-700';
  }
};

function DashboardPage() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const [stats, setStats] = useState({ totalDue: 0, totalPaid: 0, totalBalance: 0, fees: [] });
  const [payments, setPayments] = useState([]);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    if (user.role?.toLowerCase() === 'admin') {
      navigate('/admin/dashboard');
      return;
    }
    loadData();
  }, [user.role, navigate]);

  useEffect(() => {
    if (user.role?.toLowerCase() === 'admin') return undefined;
    if (localStorage.getItem('ecashierTourDone') === 'true') return undefined;
    const timer = setTimeout(() => setShowTour(true), 900);
    return () => clearTimeout(timer);
  }, [user.role]);

  const loadData = async () => {
    try {
      const [balance, history] = await Promise.all([
        feeService.getMyBalance(),
        paymentService.getHistory().catch(() => [])
      ]);
      setStats({
        totalDue: balance.totalDue || 0,
        totalPaid: balance.totalPaid || 0,
        totalBalance: balance.totalBalance || 0,
        fees: balance.fees || []
      });
      setPayments(history || []);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  const closeTour = useCallback(() => {
    localStorage.setItem('ecashierTourDone', 'true');
    setShowTour(false);
  }, []);

  if (user.role?.toLowerCase() === 'admin') {
    return null;
  }

  const firstName = user.fullName?.split(' ')[0] || 'Student';
  const openFees = stats.fees.filter((fee) => fee.balance > 0);
  const nextFee = [...openFees].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];
  const recentPayments = payments.slice(0, 3);
  const hasReceipt = payments.some((payment) => payment.status === 'Success');

  const steps = [
    {
      label: 'Check your assessment',
      done: stats.totalDue > 0,
      detail: stats.totalDue > 0 ? 'Your fees are posted.' : 'No fees posted yet.'
    },
    {
      label: 'Settle your balance',
      done: stats.totalDue > 0 && stats.totalBalance <= 0,
      detail: stats.totalBalance > 0
        ? `₱${formatAmount(stats.totalBalance)} remaining`
        : 'Nothing outstanding.'
    },
    {
      label: 'Download your receipt',
      done: hasReceipt,
      detail: hasReceipt ? 'Your receipt is ready.' : 'Appears after a successful payment.'
    }
  ];

  const goToPay = () => {
    if (nextFee?.paymentPeriods?.length > 0) {
      navigate('/payments/new', {
        state: { feeId: nextFee.id, feeType: nextFee.feeType, balance: nextFee.balance }
      });
      return;
    }
    navigate('/balance');
  };

  return (
    <div className="min-h-full">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div data-tour="welcome">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E11D2E]">Student Portal</p>
              <h1 className="text-2xl font-bold text-gray-900">Hi, {firstName}</h1>
              <p className="text-sm text-gray-500">
                {user.studentNumber} · {new Date().toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowTour(true)}
                className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
              >
                Take the tour
              </button>
              <button
                onClick={() => navigate('/balance')}
                className="px-4 py-2 rounded-xl bg-[#14225A] text-white font-semibold hover:bg-[#0F1B47]"
              >
                My Balance
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <section
            data-tour="balance"
            className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Outstanding Balance</p>
                <p className="mt-1 text-4xl font-bold text-gray-900">₱{formatAmount(stats.totalBalance)}</p>
                <p className="mt-2 text-sm text-gray-500">
                  {stats.totalBalance > 0
                    ? `${openFees.length} open fee${openFees.length === 1 ? '' : 's'}${nextFee ? ` · next due ${formatDate(nextFee.dueDate)}` : ''}`
                    : 'All fees are settled.'}
                </p>
              </div>
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${stats.totalBalance > 0 ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}`}>
                {stats.totalBalance > 0 ? 'Balance due' : 'All paid'}
              </span>
            </div>

            <div data-tour="pay" className="mt-5 flex flex-wrap gap-3">
              {stats.totalBalance > 0 ? (
                <button
                  onClick={goToPay}
                  className="px-5 py-3 rounded-xl bg-[#E11D2E] text-white font-bold hover:bg-[#C41626]"
                >
                  Pay Now
                </button>
              ) : (
                <button
                  onClick={() => navigate('/payments/history')}
                  className="px-5 py-3 rounded-xl bg-[#14225A] text-white font-bold hover:bg-[#0F1B47]"
                >
                  View Receipts
                </button>
              )}
              <button
                onClick={() => navigate('/balance')}
                className="px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
              >
                View fee breakdown
              </button>
              <button
                onClick={() => navigate('/payments/history')}
                className="px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
              >
                Payment History
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Assessment</p>
                <p className="mt-1 text-xl font-bold text-gray-900">₱{formatAmount(stats.totalDue)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Paid</p>
                <p className="mt-1 text-xl font-bold text-green-600">₱{formatAmount(stats.totalPaid)}</p>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900">Next steps</h2>
            <ol className="mt-4 space-y-4">
              {steps.map((step, index) => (
                <li key={step.label} className="flex gap-3">
                  <span className={`mt-0.5 w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                    step.done ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {step.done ? '✓' : index + 1}
                  </span>
                  <div>
                    <p className={`text-sm font-bold ${step.done ? 'text-gray-900' : 'text-gray-700'}`}>{step.label}</p>
                    <p className="text-xs text-gray-500">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button
              onClick={() => navigate('/payments/history')}
              className="mt-5 w-full px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
            >
              View receipts
            </button>
          </section>
        </div>

        <section data-tour="history" className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Recent payments</h2>
              <p className="text-sm text-gray-500">Your last three transactions and receipts.</p>
            </div>
            <button
              onClick={() => navigate('/payments/history')}
              className="text-sm font-semibold text-[#14225A] hover:underline"
            >
              View all
            </button>
          </div>

          {recentPayments.length === 0 ? (
            <div className="mt-6 rounded-xl bg-gray-50 p-6 text-center">
              <p className="font-semibold text-gray-700">No payments yet</p>
              <p className="mt-1 text-sm text-gray-500">Once you pay a fee, your receipt appears here.</p>
              <button
                onClick={() => navigate('/balance')}
                className="mt-4 px-4 py-2 rounded-xl bg-[#14225A] text-white font-semibold hover:bg-[#0F1B47]"
              >
                Pay a fee
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-gray-100">
              {recentPayments.map((payment) => (
                <button
                  key={payment.id}
                  onClick={() => navigate('/payments/history')}
                  className="w-full flex items-center justify-between gap-4 py-3 text-left hover:bg-gray-50 rounded-lg px-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{payment.paymentType}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {formatDate(payment.paidAt || payment.createdAt)} · {formatPaymentDescription(payment.description) || 'Payment'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-gray-900">₱{formatAmount(payment.amount)}</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusClass(payment.status)}`}>
                      {payment.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      {!showTour && (
        <LumeMascot
          size={144}
          label="LUMÉ companion"
          className="hidden xl:block fixed z-[60] bottom-16 left-[74px] drop-shadow-2xl"
        />
      )}

      <OnboardingTour open={showTour} onClose={closeTour} />
    </div>
  );
}

export default DashboardPage;
