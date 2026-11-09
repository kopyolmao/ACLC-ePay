import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';

function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    studentNumber: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validate = (data) => ({
    studentNumber: !data.studentNumber
      ? 'Student number is required'
      : !/^\d+$/.test(data.studentNumber)
      ? 'Student number must contain numbers only'
      : '',
    fullName: !data.fullName
      ? 'Full name is required'
      : data.fullName.trim().length < 3
      ? 'Name must be at least 3 characters'
      : '',
    email: !data.email
      ? 'Email is required'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
      ? 'Enter a valid email address'
      : '',
    password: !data.password
      ? 'Password is required'
      : data.password.length < 6
      ? 'Password must be at least 6 characters'
      : !/(?=.*[A-Z])/.test(data.password)
      ? 'Must contain at least one uppercase letter'
      : !/(?=.*[0-9])/.test(data.password)
      ? 'Must contain at least one number'
      : '',
    confirmPassword: !data.confirmPassword
      ? 'Please confirm your password'
      : data.confirmPassword !== data.password
      ? 'Passwords do not match'
      : ''
  });

  const errors = validate(formData);
  const isFormValid = Object.values(errors).every(e => e === '');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleBlur = (e) => {
    setTouched({ ...touched, [e.target.name]: true });
  };

  const getFieldClass = (field) => {
    const base = 'w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 rounded-xl transition-all duration-200 text-gray-900 placeholder-gray-400';
    if (!touched[field]) return `${base} border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white`;
    if (errors[field]) return `${base} border-red-400 bg-red-50 focus:ring-2 focus:ring-red-400 focus:border-red-400`;
    return `${base} border-green-400 bg-green-50 focus:ring-2 focus:ring-green-400 focus:border-green-400`;
  };

  const getPasswordFieldClass = () => {
    const base = 'w-full pl-12 pr-12 py-3.5 bg-gray-50 border-2 rounded-xl transition-all duration-200 text-gray-900 placeholder-gray-400';
    if (!touched.password) return `${base} border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white`;
    if (errors.password) return `${base} border-red-400 bg-red-50 focus:ring-2 focus:ring-red-400 focus:border-red-400`;
    return `${base} border-green-400 bg-green-50 focus:ring-2 focus:ring-green-400 focus:border-green-400`;
  };

  const getConfirmFieldClass = () => {
    const base = 'w-full pl-12 pr-12 py-3.5 bg-gray-50 border-2 rounded-xl transition-all duration-200 text-gray-900 placeholder-gray-400';
    if (!touched.confirmPassword) return `${base} border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white`;
    if (errors.confirmPassword) return `${base} border-red-400 bg-red-50 focus:ring-2 focus:ring-red-400 focus:border-red-400`;
    return `${base} border-green-400 bg-green-50 focus:ring-2 focus:ring-green-400 focus:border-green-400`;
  };

  const FieldMessage = ({ field }) => {
    if (!touched[field]) return null;
    if (errors[field]) return <p className="mt-1.5 text-xs text-red-600 font-medium flex items-center gap-1"><span>✕</span>{errors[field]}</p>;
    return <p className="mt-1.5 text-xs text-green-600 font-medium flex items-center gap-1"><span>✓</span>Looks good!</p>;
  };

  const FieldIcon = ({ field, children }) => (
    <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${touched[field] && !errors[field] ? 'text-green-500' : touched[field] && errors[field] ? 'text-red-400' : 'text-gray-400'}`}>
      {children}
    </div>
  );

  const StatusIcon = ({ field }) => {
    if (!touched[field] || !formData[field]) return null;
    if (errors[field]) return (
      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
        <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
      </div>
    );
    return (
      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      </div>
    );
  };

  const passwordStrength = () => {
    const p = formData.password;
    if (!p) return { score: 0, label: '', color: '' };
    let score = 0;
    if (p.length >= 6) score++;
    if (p.length >= 10) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (score <= 1) return { score, label: 'Weak', color: 'bg-red-400' };
    if (score <= 2) return { score, label: 'Fair', color: 'bg-yellow-400' };
    if (score <= 3) return { score, label: 'Good', color: 'bg-blue-400' };
    return { score, label: 'Strong', color: 'bg-green-500' };
  };

  const strength = passwordStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ studentNumber: true, fullName: true, email: true, password: true, confirmPassword: true });
    if (!isFormValid) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await authService.register({
        studentNumber: formData.studentNumber,
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password
      });
      setSuccess('Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      setLoading(false);
    }
  };

  const EyeIcon = () => (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );

  const EyeOffIcon = () => (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white opacity-10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-white opacity-10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-pink-300 opacity-10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-3xl shadow-2xl mb-6 transform hover:scale-110 transition-transform duration-300 p-1">
            <img src="/logo.webp" alt="E-Cashier Logo" className="w-full h-full object-contain rounded-2xl" />
          </div>
          <h1 className="text-5xl font-extrabold text-white mb-3 tracking-tight drop-shadow-lg">E-Cashier</h1>
          <p className="text-xl text-indigo-100 font-medium">Create your student account</p>
        </div>

        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 border border-white/20">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">Student Registration</h2>
            <p className="text-gray-500">Fill in your details to get started</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Student Number */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Student Number</label>
              <div className="relative group">
                <FieldIcon field="studentNumber">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                  </svg>
                </FieldIcon>
                <input type="text" name="studentNumber" placeholder="e.g. 2026000001" value={formData.studentNumber} onChange={(e) => { if (/^\d*$/.test(e.target.value)) handleChange(e); }} onBlur={handleBlur} required className={getFieldClass('studentNumber')} />
                <StatusIcon field="studentNumber" />
              </div>
              <FieldMessage field="studentNumber" />
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
              <div className="relative group">
                <FieldIcon field="fullName">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </FieldIcon>
                <input type="text" name="fullName" placeholder="Enter your full name" value={formData.fullName} onChange={handleChange} onBlur={handleBlur} required className={getFieldClass('fullName')} />
                <StatusIcon field="fullName" />
              </div>
              <FieldMessage field="fullName" />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
              <div className="relative group">
                <FieldIcon field="email">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </FieldIcon>
                <input type="email" name="email" placeholder="student@school.edu" value={formData.email} onChange={handleChange} onBlur={handleBlur} required className={getFieldClass('email')} />
                <StatusIcon field="email" />
              </div>
              <FieldMessage field="email" />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative group">
                <FieldIcon field="password">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </FieldIcon>
                <input type={showPassword ? 'text' : 'password'} name="password" placeholder="Min. 6 characters" value={formData.password} onChange={handleChange} onBlur={handleBlur} required className={getPasswordFieldClass()} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-indigo-600 transition-colors">
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {formData.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4].map(i => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${strength.score >= i ? strength.color : 'bg-gray-200'}`}></div>
                    ))}
                  </div>
                  <p className={`text-xs font-medium ${strength.score <= 1 ? 'text-red-500' : strength.score <= 2 ? 'text-yellow-500' : strength.score <= 3 ? 'text-blue-500' : 'text-green-500'}`}>
                    Password strength: {strength.label}
                  </p>
                </div>
              )}
              <FieldMessage field="password" />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
              <div className="relative group">
                <FieldIcon field="confirmPassword">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </FieldIcon>
                <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" placeholder="Re-enter your password" value={formData.confirmPassword} onChange={handleChange} onBlur={handleBlur} required className={getConfirmFieldClass()} />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-indigo-600 transition-colors">
                  {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              <FieldMessage field="confirmPassword" />
            </div>

            {error && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3.5 rounded-xl flex items-center space-x-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium">{error}</span>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border-2 border-green-200 text-green-700 px-4 py-3.5 rounded-xl flex items-center space-x-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-medium">{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-bold text-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating Account...
                </span>
              ) : (
                <span className="flex items-center justify-center">
                  Create Account
                  <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              )}
            </button>
          </form>

          <p className="text-center mt-6 text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-600 font-bold hover:text-indigo-700 transition-colors">
              Sign In
            </Link>
          </p>
        </div>

        <p className="text-center mt-6 text-white/80 text-sm font-medium">© 2026 E-Cashier Portal. All rights reserved.</p>
      </div>
    </div>
  );
}

export default RegisterPage;
