import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { feeService } from '../services/api';
import { formatAmount } from '../utils/formatAmount';

export default function BalancePage() {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const data = await feeService.getMyBalance();
      setBalance(data);
    } catch (error) {
      console.error('Failed to load balance:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'partial': return 'bg-yellow-100 text-yellow-800';
      case 'unpaid': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading balance...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 backdrop-blur-lg bg-opacity-90 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">My Balance</h1>
              <p className="text-sm text-gray-600">View and manage your financial obligations</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Compact summary */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4 flex-1">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Assessment</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">₱{formatAmount(balance?.totalDue)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Paid</p>
                <p className="mt-1 text-2xl font-bold text-green-600">₱{formatAmount(balance?.totalPaid)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Outstanding Balance</p>
                <p className="mt-1 text-2xl font-bold text-orange-600">₱{formatAmount(balance?.totalBalance)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Overdue</p>
                <p className="mt-1 text-2xl font-bold text-red-600">₱{formatAmount(balance?.overdueAmount)}</p>
              </div>
            </div>
            {balance?.totalBalance > 0 && (
              <p className="text-sm font-semibold text-orange-700 bg-orange-50 border border-orange-200 rounded-xl px-4 py-2">
                Pay an open fee below
              </p>
            )}
          </div>
        </section>

        {/* Fee Cards */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center mb-6">
            <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-3 mr-4">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">Fee Breakdown</h2>
          </div>
          
          {balance?.fees?.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <p className="text-xl font-semibold text-gray-700 mb-2">No fees assigned yet</p>
              <p className="text-gray-500">Contact the admin office for fee assessment</p>
            </div>
          ) : (
            <div className="space-y-6">
              {balance?.fees?.map((fee) => (
                <div key={fee.id} className="border-2 border-gray-200 rounded-2xl p-6 transition-all duration-300 bg-gradient-to-br from-white to-gray-50">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-1">{fee.feeType}</h3>
                      <p className="text-gray-600 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {fee.semester}
                      </p>
                    </div>
                    <span className={`px-4 py-2 rounded-xl text-sm font-bold shadow-md ${getStatusColor(fee.status)}`}>
                      {fee.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                      <p className="text-sm text-gray-600 mb-1">Total Assessment</p>
                      <p className="text-xl font-bold text-gray-900">₱{formatAmount(fee.totalAmount)}</p>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                      <p className="text-sm text-gray-600 mb-1">Total Paid</p>
                      <p className="text-xl font-bold text-green-600">₱{formatAmount(fee.paidAmount)}</p>
                    </div>
                    <div className="bg-orange-50 rounded-xl p-4 border border-orange-200">
                      <p className="text-sm text-gray-600 mb-1">Outstanding Balance</p>
                      <p className="text-xl font-bold text-orange-600">₱{formatAmount(fee.balance)}</p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                      <span>Payment Progress</span>
                      <span className="text-blue-600">{((fee.paidAmount / fee.totalAmount) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4 shadow-inner">
                      <div
                        className="bg-gradient-to-r from-blue-500 via-purple-500 to-purple-600 h-4 rounded-full transition-all duration-500 shadow-md"
                        style={{ width: `${(fee.paidAmount / fee.totalAmount) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <p className="text-sm text-gray-600">Due Date</p>
                        <p className={`text-sm font-bold ${fee.isOverdue ? 'text-red-600' : 'text-gray-900'}`}>
                          {new Date(fee.dueDate).toLocaleDateString()}
                          {fee.isOverdue && ' (OVERDUE)'}
                        </p>
                      </div>
                    </div>
                    {fee.balance > 0 && (
                      <button
                        onClick={() => navigate('/payments/new', { state: { feeId: fee.id, feeType: fee.feeType, balance: fee.balance } })}
                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        Pay Now
                      </button>
                    )}
                  </div>

                  {fee.paymentPeriods?.length > 0 && (
                    <div className="pt-6 border-t-2 border-gray-200">
                      <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                        </svg>
                        Payment Periods
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {['Prelim', 'Midterm', 'Prefinal', 'Final'].map((periodName) => {
                          const period = fee.paymentPeriods.find(p => p.periodName === periodName);
                          if (!period) return null;
                          return (
                            <div key={period.id} className={`flex justify-between items-center p-4 rounded-xl border-2 transition-all duration-300 ${
                              period.isPaid 
                                ? 'bg-green-50 border-green-300 shadow-sm' 
                                : 'bg-white border-gray-300 hover:border-blue-400 hover:shadow-md'
                            }`}>
                              <div className="flex items-center gap-3">
                                {period.isPaid ? (
                                  <div className="bg-green-500 rounded-full p-1">
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </div>
                                ) : (
                                  <div className="w-7 h-7 rounded-full border-3 border-gray-300"></div>
                                )}
                                <div>
                                  <p className={`font-bold ${
                                    period.isPaid ? 'text-green-700' : 'text-gray-900'
                                  }`}>{period.periodName}</p>
                                  {period.isPaid && period.paidAt && (
                                    <p className="text-xs text-green-600">
                                      Paid: {new Date(period.paidAt).toLocaleDateString()}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-bold text-lg ${
                                  period.isPaid ? 'text-green-600 line-through' : 'text-gray-900'
                                }`}>
                                  ₱{formatAmount(period.amount)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex justify-between items-center p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border-2 border-blue-300 font-bold mt-4 shadow-md">
                        <span className="text-gray-900 text-lg">Total Remaining:</span>
                        <span className="text-blue-600 text-2xl">₱{formatAmount(fee.balance)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
