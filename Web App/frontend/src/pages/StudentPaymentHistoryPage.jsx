import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { authService } from '../services/api';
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
      console.log('[StudentHistory] Fetching fees for student ID:', studentId);
      const feesResponse = await axios.get(`http://localhost:5000/api/fees/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('[StudentHistory] Fees response:', feesResponse.data);
      setFees(feesResponse.data);

      setLoading(false);
    } catch (error) {
      console.error('[StudentHistory] Failed to fetch student data:', error);
      console.error('[StudentHistory] Error details:', error.response?.data);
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
    return new Date(dateString).toLocaleString('en-PH');
  };

  const getStatusBadge = (status) => {
    const badges = {
      Success: 'bg-green-100 text-green-800',
      Pending: 'bg-yellow-100 text-yellow-800',
      Failed: 'bg-red-100 text-red-800',
      Paid: 'bg-green-100 text-green-800',
      Partial: 'bg-yellow-100 text-yellow-800',
      Unpaid: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600 font-semibold">Loading student data...</div>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-600">Student not found</p>
          <button onClick={() => navigate('/admin/students')} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-xl">
            Back to Students
          </button>
        </div>
      </div>
    );
  }

  const successfulPayments = payments.filter(p => p.status === 'Success');
  const totalPaid = successfulPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Student Payment History
            </h1>
            <p className="text-gray-600">Complete payment and tuition records</p>
          </div>
          <button
            onClick={() => navigate('/admin/students')}
            className="px-6 py-3 bg-white text-gray-700 border-2 border-gray-300 rounded-xl hover:border-blue-500 hover:text-blue-600 transition-all duration-300 font-semibold shadow-md flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Students
          </button>
        </div>

        {/* Student Info Card */}
        <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-3xl shadow-2xl p-8 mb-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>
          <div className="relative z-10">
            <div className="flex items-start gap-6 mb-6">
              <div className="bg-white bg-opacity-20 backdrop-blur-lg rounded-2xl w-24 h-24 flex items-center justify-center text-5xl font-bold shadow-lg">
                {student.fullName?.charAt(0)}
              </div>
              <div className="flex-1">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Student ID</p>
                    <p className="text-2xl font-bold">{student.studentNumber}</p>
                  </div>
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Name</p>
                    <p className="text-2xl font-bold">{student.fullName}</p>
                  </div>
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Email</p>
                    <p className="text-lg">{student.email}</p>
                  </div>
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Course</p>
                    <p className="text-lg font-semibold">{student.course || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Year Level</p>
                    <p className="text-lg font-semibold">{student.yearLevel || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Address</p>
                    <p className="text-lg">{student.address || 'Not set'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-blue-500">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Payments</p>
            <p className="text-3xl font-bold text-gray-900">{payments.length}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-green-500">
            <p className="text-sm font-medium text-gray-600 mb-1">Successful Payments</p>
            <p className="text-3xl font-bold text-green-600">{successfulPayments.length}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-500">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Amount Paid</p>
            <p className="text-2xl font-bold text-purple-600">{formatCurrency(totalPaid)}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-orange-500">
            <p className="text-sm font-medium text-gray-600 mb-1">Tuition Records</p>
            <p className="text-3xl font-bold text-orange-600">{fees.length}</p>
          </div>
        </div>

        {/* Payment History */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Payment History
          </h2>
          {payments.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-600 text-lg">No payment records found for this student.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {payment.paymentType}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {payment.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {formatCurrency(payment.amount)}
                      </td>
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
          )}
        </div>

        {/* Tuition Fee Records */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Tuition Fee Records
          </h2>
          {fees.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-600 text-lg">No tuition records found for this student.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Semester</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">School Year</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PRELIM</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">MIDTERM</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PREFINAL</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">FINAL</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {fees.map((fee) => {
                    const prelim = fee.paymentPeriods?.find(p => p.periodName === 'Prelim');
                    const midterm = fee.paymentPeriods?.find(p => p.periodName === 'Midterm');
                    const prefinal = fee.paymentPeriods?.find(p => p.periodName === 'Prefinal');
                    const final = fee.paymentPeriods?.find(p => p.periodName === 'Final');
                    
                    return (
                      <tr key={fee.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {fee.feeType}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {fee.semester}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                          {formatCurrency(fee.totalAmount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {prelim ? (
                            <span className={prelim.isPaid ? 'text-green-600 font-semibold' : ''}>
                              {formatCurrency(prelim.amount)}
                              {prelim.isPaid && ' ✓'}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {midterm ? (
                            <span className={midterm.isPaid ? 'text-green-600 font-semibold' : ''}>
                              {formatCurrency(midterm.amount)}
                              {midterm.isPaid && ' ✓'}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {prefinal ? (
                            <span className={prefinal.isPaid ? 'text-green-600 font-semibold' : ''}>
                              {formatCurrency(prefinal.amount)}
                              {prefinal.isPaid && ' ✓'}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {final ? (
                            <span className={final.isPaid ? 'text-green-600 font-semibold' : ''}>
                              {formatCurrency(final.amount)}
                              {final.isPaid && ' ✓'}
                            </span>
                          ) : '-'}
                        </td>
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
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentPaymentHistoryPage;
