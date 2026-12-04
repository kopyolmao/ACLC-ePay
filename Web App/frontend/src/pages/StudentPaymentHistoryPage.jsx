import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { authService } from '../services/api';
import { formatPaymentDescription } from '../utils/formatPaymentDescription';
import axios from 'axios';

function StudentPaymentHistoryPage() {
  const navigate = useNavigate();
  const { studentId } = useParams();
  const [student, setStudent] = useState(null);
  const [payments, setPayments] = useState([]);
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentData();
  }, [studentId]);

  const fetchStudentData = async () => {
    try {
      const token = localStorage.getItem('token');

      // Fetch student details
      const studentsResponse = await axios.get('http://localhost:5000/api/students', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const studentData = studentsResponse.data.find(s => s.id === parseInt(studentId));
      setStudent(studentData);

      // Fetch student payments
      const paymentsResponse = await axios.get('http://localhost:5000/api/payments/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const studentPayments = paymentsResponse.data.filter(p => p.studentId === parseInt(studentId));
      setPayments(studentPayments);

      // Fetch student fees
      const feesResponse = await axios.get(`http://localhost:5000/api/fees/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFees(feesResponse.data);

      setLoading(false);
    } catch (error) {
      console.error('[StudentHistory] Failed to fetch student data:', error);
      setLoading(false);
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
      Failed: 'bg-red-100 text-red-800',
      Paid: 'bg-emerald-100 text-emerald-800',
      Partial: 'bg-amber-100 text-amber-800',
      Unpaid: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-700';
  };

  const periodValue = (period) =>
    period ? `${formatCurrency(period.amount)}${period.isPaid ? ' ✓' : ''}` : '-';

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#14225A] mx-auto mb-4"></div>
          <p className="text-sm font-semibold text-gray-500">Loading student data...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-full flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900">Student not found</p>
          <button
            onClick={() => navigate('/admin/students')}
            className="mt-4 px-4 py-2 bg-[#14225A] text-white rounded-xl text-sm font-semibold hover:bg-[#0F1B47]"
          >
            Back to Students
          </button>
        </div>
      </div>
    );
  }

  const successfulPayments = payments.filter(p => p.status === 'Success');
  const totalPaid = successfulPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-full">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto pl-16 pr-4 sm:pr-6 lg:px-8 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Student Payment History</h1>
              <p className="text-sm text-gray-500">Complete payment and tuition records</p>
            </div>
            <button
              onClick={() => navigate('/admin/students')}
              className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Students
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Student info */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-[#14225A] text-white flex items-center justify-center text-2xl font-bold">
              {student.fullName?.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate">{student.fullName}</h2>
              <p className="text-sm text-gray-500">{student.studentNumber}</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Course</dt>
              <dd className="mt-1 text-sm font-semibold text-gray-900">{student.course || 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Year Level</dt>
              <dd className="mt-1 text-sm font-semibold text-gray-900">{student.yearLevel || 'Not set'}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Address</dt>
              <dd className="mt-1 text-sm font-semibold text-gray-900">{student.address || 'Not set'}</dd>
            </div>
          </dl>
        </section>

        {/* Summary band */}
        <section className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
          <dl className="grid grid-cols-2 gap-px lg:grid-cols-4">
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Payments</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{payments.length}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Successful</dt>
              <dd className="mt-1 text-2xl font-bold text-emerald-600">{successfulPayments.length}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Paid</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{formatCurrency(totalPaid)}</dd>
            </div>
            <div className="bg-white px-6 py-5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Tuition Records</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{fees.length}</dd>
            </div>
          </dl>
        </section>

        {/* Payment history */}
        <section className="bg-white rounded-2xl border border-gray-200 mb-6">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-lg font-bold text-gray-900">Payment History</h2>
          </div>
          {payments.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">No payment records found for this student.</p>
          ) : (
            <>
              <div className="divide-y divide-gray-100 md:hidden">
                {payments.map((payment) => (
                  <div key={payment.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{formatDate(payment.createdAt)}</p>
                        <p className="text-xs text-gray-500">{payment.paymentType}</p>
                      </div>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadge(payment.status)}`}>
                        {payment.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">{formatPaymentDescription(payment.description) || '-'}</p>
                    <p className="mt-2 text-lg font-bold text-gray-900">{formatCurrency(payment.amount)}</p>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(payment.createdAt)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{payment.paymentType}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{formatPaymentDescription(payment.description) || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{formatCurrency(payment.amount)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(payment.status)}`}>
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Tuition records */}
        <section className="bg-white rounded-2xl border border-gray-200">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-lg font-bold text-gray-900">Tuition Fee Records</h2>
          </div>
          {fees.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">No tuition records found for this student.</p>
          ) : (
            <>
              <div className="divide-y divide-gray-100 md:hidden">
                {fees.map((fee) => {
                  const prelim = fee.paymentPeriods?.find(p => p.periodName === 'Prelim');
                  const midterm = fee.paymentPeriods?.find(p => p.periodName === 'Midterm');
                  const prefinal = fee.paymentPeriods?.find(p => p.periodName === 'Prefinal');
                  const final = fee.paymentPeriods?.find(p => p.periodName === 'Final');
                  return (
                    <div key={fee.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{fee.feeType}</p>
                          <p className="text-xs text-gray-500">{fee.semester}</p>
                        </div>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadge(fee.status)}`}>
                          {fee.status}
                        </span>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <dt className="text-xs text-gray-500">Total</dt>
                          <dd className="font-semibold text-gray-900">{formatCurrency(fee.totalAmount)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Prelim</dt>
                          <dd className="text-gray-900">{periodValue(prelim)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Midterm</dt>
                          <dd className="text-gray-900">{periodValue(midterm)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Prefinal</dt>
                          <dd className="text-gray-900">{periodValue(prefinal)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Final</dt>
                          <dd className="text-gray-900">{periodValue(final)}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Fee Type</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Semester</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Total</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Prelim</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Midterm</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Prefinal</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Final</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {fees.map((fee) => {
                      const prelim = fee.paymentPeriods?.find(p => p.periodName === 'Prelim');
                      const midterm = fee.paymentPeriods?.find(p => p.periodName === 'Midterm');
                      const prefinal = fee.paymentPeriods?.find(p => p.periodName === 'Prefinal');
                      const final = fee.paymentPeriods?.find(p => p.periodName === 'Final');
                      return (
                        <tr key={fee.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{fee.feeType}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{fee.semester}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{formatCurrency(fee.totalAmount)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{periodValue(prelim)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{periodValue(midterm)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{periodValue(prefinal)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{periodValue(final)}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(fee.status)}`}>
                              {fee.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default StudentPaymentHistoryPage;
