import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { paymentService, authService, feeService } from '../services/api';

function NewPaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = authService.getCurrentUser();
  const feeFromState = location.state;
  
  const [fee, setFee] = useState(null);
  const [selectedPeriods, setSelectedPeriods] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    if (feeFromState?.feeId) {
      console.log('[NewPaymentPage] Fee from state:', feeFromState);
      loadFeeDetails();
    } else {
      console.log('[NewPaymentPage] No fee in state, redirecting to balance page');
      navigate('/balance');
    }
  }, []);

  const loadFeeDetails = async () => {
    try {
      console.log('[NewPaymentPage] Loading fee details for ID:', feeFromState.feeId);
      const balance = await feeService.getMyBalance();
      console.log('[NewPaymentPage] Balance data:', balance);
      const feeData = balance.fees.find(f => f.id === feeFromState.feeId);
      console.log('[NewPaymentPage] Found fee:', feeData);
      if (!feeData) {
        console.error('[NewPaymentPage] Fee not found in balance data');
        setError('Fee not found');
      } else if (!feeData.paymentPeriods || feeData.paymentPeriods.length === 0) {
        console.error('[NewPaymentPage] No payment periods in fee data');
        setError('No payment periods available for this fee');
      }
      setFee(feeData);
    } catch (err) {
      console.error('[NewPaymentPage] Error loading fee:', err);
      setError('Failed to load fee details');
    } finally {
      setLoading(false);
    }
  };

  const togglePeriod = (periodId) => {
    setSelectedPeriods(prev => 
      prev.includes(periodId) 
        ? prev.filter(id => id !== periodId)
        : [...prev, periodId]
    );
  };

  const toggleFullPayment = () => {
    const unpaidPeriods = fee.paymentPeriods.filter(p => !p.isPaid);
    if (selectedPeriods.length === unpaidPeriods.length) {
      setSelectedPeriods([]);
    } else {
      setSelectedPeriods(unpaidPeriods.map(p => p.id));
    }
  };

  const calculateTotal = () => {
    if (!fee) return 0;
    return fee.paymentPeriods
      .filter(p => selectedPeriods.includes(p.id))
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (selectedPeriods.length === 0) {
      setError('Please select at least one payment period');
      return;
    }

    setShowConfirmModal(true);
  };

  const confirmPayment = async () => {
    setLoading(true);
    setShowConfirmModal(false);

    try {
      const response = await paymentService.initiatePayment({
        paymentType: fee.feeType,
        amount: calculateTotal(),
        description: `${fee.semester} - ${selectedPeriods.length} period(s)`,
        feeStructureId: fee.id,
        selectedPeriodIds: selectedPeriods
      });

      if (response.checkoutUrl) {
        window.location.href = response.checkoutUrl;
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment initiation failed');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600 font-semibold">Loading...</div>
        </div>
      </div>
    );
  }

  if (!fee || !fee.paymentPeriods || fee.paymentPeriods.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center bg-white rounded-3xl shadow-2xl p-12 max-w-md">
          <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-2xl font-bold text-gray-900 mb-3">No Payment Periods Available</p>
          <p className="text-gray-600 mb-6">There are no payment periods to display for this fee.</p>
          <button 
            onClick={() => navigate('/balance')} 
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 font-semibold shadow-lg transition-all duration-300"
          >
            Go Back to Balance
          </button>
        </div>
      </div>
    );
  }

  const unpaidPeriods = fee.paymentPeriods.filter(p => !p.isPaid);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 backdrop-blur-lg bg-opacity-90 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Make Payment</h1>
              <p className="text-sm text-gray-600">Select payment periods to proceed</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Fee Summary Card */}
        <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-3xl shadow-2xl p-8 mb-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-32 -mt-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full -ml-24 -mb-24"></div>
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-2">{fee.feeType}</h2>
            <p className="text-blue-100 mb-6">{fee.semester}</p>
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white bg-opacity-20 backdrop-blur-lg rounded-2xl p-4">
                <p className="text-blue-100 text-sm mb-1">Total Amount</p>
                <p className="text-3xl font-bold">₱{fee.totalAmount.toLocaleString()}</p>
              </div>
              <div className="bg-white bg-opacity-20 backdrop-blur-lg rounded-2xl p-4">
                <p className="text-blue-100 text-sm mb-1">Remaining Balance</p>
                <p className="text-3xl font-bold">₱{fee.balance.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            <div className="flex items-center mb-6">
              <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-3 mr-4">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Select Payment Period(s)</h3>
            </div>
            <div className="space-y-4">
              {['Prelim', 'Midterm', 'Prefinal', 'Final'].map((periodName) => {
                const period = fee.paymentPeriods.find(p => p.periodName === periodName);
                if (!period) return null;
                return (
                  <label
                    key={period.id}
                    className={`flex items-center justify-between p-5 rounded-2xl border-2 transition-all duration-300 ${
                      period.isPaid
                        ? 'bg-green-50 border-green-300 cursor-not-allowed shadow-sm'
                        : selectedPeriods.includes(period.id)
                        ? 'bg-blue-50 border-blue-500 cursor-pointer shadow-lg transform scale-105'
                        : 'bg-white border-gray-300 hover:border-blue-400 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <input
                        type="checkbox"
                        checked={period.isPaid || selectedPeriods.includes(period.id)}
                        onChange={() => !period.isPaid && togglePeriod(period.id)}
                        disabled={period.isPaid}
                        className="w-6 h-6 text-blue-600 rounded-lg cursor-pointer"
                      />
                      <div>
                        <p className="font-bold text-lg text-gray-900">{period.periodName}</p>
                        {period.isPaid && (
                          <p className="text-sm text-green-600 flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Paid on {new Date(period.paidAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className={`font-bold text-2xl ${
                      period.isPaid ? 'text-green-600 line-through' : 'text-gray-900'
                    }`}>
                      ₱{period.amount.toLocaleString()}
                    </p>
                  </label>
                );
              })}

              {unpaidPeriods.length > 1 && (
                <label
                  className={`flex items-center justify-between p-5 rounded-2xl border-2 cursor-pointer transition-all duration-300 ${
                    selectedPeriods.length === unpaidPeriods.length
                      ? 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-500 shadow-lg transform scale-105'
                      : 'bg-gradient-to-r from-gray-50 to-gray-100 border-gray-300 hover:border-purple-400 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <input
                      type="checkbox"
                      checked={selectedPeriods.length === unpaidPeriods.length}
                      onChange={toggleFullPayment}
                      className="w-6 h-6 text-purple-600 rounded-lg"
                    />
                    <div>
                      <p className="font-bold text-lg text-gray-900 flex items-center gap-2">
                        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        FULL PAYMENT
                      </p>
                      <p className="text-sm text-gray-600">Pay all remaining periods</p>
                    </div>
                  </div>
                  <p className="font-bold text-2xl text-purple-600">₱{fee.balance.toLocaleString()}</p>
                </label>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5 mb-6 flex items-center gap-3">
              <svg className="w-6 h-6 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-red-700 font-medium">{error}</p>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex justify-between items-center mb-6 pb-6 border-b-2 border-gray-200">
              <span className="text-xl font-bold text-gray-700">Total to Pay:</span>
              <span className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">₱{calculateTotal().toLocaleString()}</span>
            </div>
            <button
              type="submit"
              disabled={selectedPeriods.length === 0 || loading}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 font-bold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Proceed to Payment
            </button>
          </div>
        </form>
      </main>

      {/* Confirm Payment Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full animate-slideUp">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-t-3xl">
              <h2 className="text-3xl font-bold flex items-center gap-3">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Confirm Payment
              </h2>
            </div>
            <div className="p-8">
              <p className="text-gray-700 mb-6 text-lg">You are about to pay for the following periods:</p>
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 space-y-3 mb-6 border-2 border-gray-200">
                {fee.paymentPeriods
                  .filter(p => selectedPeriods.includes(p.id))
                  .map(p => (
                    <div key={p.id} className="flex justify-between items-center">
                      <span className="text-gray-700 font-medium flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {p.periodName}
                      </span>
                      <span className="font-bold text-lg">₱{p.amount.toLocaleString()}</span>
                    </div>
                  ))}
                <div className="border-t-2 border-gray-300 pt-3 mt-3 flex justify-between font-bold text-xl">
                  <span className="text-gray-900">Total:</span>
                  <span className="text-blue-600">₱{calculateTotal().toLocaleString()}</span>
                </div>
              </div>
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 flex items-start gap-3">
                <svg className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-800">You will be redirected to PayMongo secure payment gateway to complete your transaction.</p>
              </div>
            </div>
            <div className="bg-gray-50 p-6 rounded-b-3xl flex gap-4">
              <button 
                onClick={() => setShowConfirmModal(false)} 
                className="flex-1 px-6 py-3 bg-white text-gray-700 border-2 border-gray-300 rounded-xl hover:border-gray-400 hover:bg-gray-50 font-semibold transition-all duration-300"
              >
                Cancel
              </button>
              <button 
                onClick={confirmPayment} 
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300"
              >
                Confirm & Pay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NewPaymentPage;
