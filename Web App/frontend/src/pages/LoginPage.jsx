import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authService } from '../services/api';

const NAVY = '#14225A';
const RED = '#E11D2E';

const trustPoints = [
  { label: '24/7 payments', icon: 'schedule' },
  { label: 'Instant e-receipts', icon: 'receipt' },
  { label: 'Secure PayMongo checkout', icon: 'shield' },
];

const TrustIcon = ({ name }) => {
  const paths = {
    schedule: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    receipt: (
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" />
        <path d="M9 8h6M9 12h6" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
};

function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login(formData.email, formData.password);
      
      toast.success('Login successful!');
      
      localStorage.removeItem('mustChangePassword');
      if (response.mustChangePassword) {
        localStorage.setItem('mustChangePassword', 'true');
        localStorage.setItem('userEmail', formData.email);
        navigate('/change-password');
      } else {
        navigate(response.role?.toLowerCase() === 'admin' ? '/admin/dashboard' : '/dashboard');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(errorMsg);
      toast.error(errorMsg);
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen w-full bg-[#F8F9FC] text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Brand panel */}
      <section
        className="relative hidden w-[52%] flex-col justify-between overflow-hidden px-16 py-12 text-white lg:flex"
        style={{ backgroundColor: NAVY }}
      >
        {/* Diamond motif echoing the ACLC mark */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-[520px] w-[520px] opacity-20"
          fill="none"
          viewBox="0 0 200 200"
        >
          <polygon points="100,8 192,100 100,192 8,100" stroke="currentColor" strokeWidth="18" />
          <polygon fill="currentColor" fillOpacity="0.35" points="100,42 158,100 100,158 42,100" />
        </svg>

        <header className="relative z-10 flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
            <img src="/logo.webp" alt="ACLC College logo" className="h-full w-full object-contain" />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-base font-semibold leading-6 tracking-tight">ACLC College</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
              Mandaue City
            </span>
          </div>
        </header>

        <div className="relative z-10 max-w-lg">
          <div className="mb-6 h-1 w-12 rounded-full" style={{ backgroundColor: RED }} />
          <h1 className="mb-4 text-4xl font-bold leading-[44px] tracking-tight">
            Pay tuition. Skip the line.
          </h1>
          <p className="mb-10 text-base leading-6 text-slate-300">
            Settle your school fees anytime, from anywhere — with instant digital receipts.
          </p>
          <ul className="flex flex-col gap-4">
            {trustPoints.map((point) => (
              <li key={point.label} className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <TrustIcon name={point.icon} />
                </span>
                <span className="text-sm font-semibold">{point.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <footer className="relative z-10 text-xs font-semibold text-slate-400">
          © 2026 ACLC College Mandaue City
        </footer>
      </section>

      {/* Form panel */}
      <section className="flex w-full items-center justify-center px-6 py-12 lg:w-[48%] lg:px-16">
        <div className="flex w-full max-w-[440px] flex-col">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
              <img src="/logo.webp" alt="ACLC College logo" className="h-full w-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold leading-6" style={{ color: NAVY }}>
                ACLC ePay
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Mandaue City
              </span>
            </div>
          </div>

          <span
            className="mb-2 text-xs font-semibold uppercase tracking-[0.16em]"
            style={{ color: RED }}
          >
            E-Cashier Portal
          </span>
          <h2 className="mb-2 text-2xl font-bold leading-8 tracking-tight" style={{ color: NAVY }}>
            Welcome back
          </h2>
          <p className="mb-6 text-sm text-slate-600">
            Sign in with your school email or student number.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-3 rounded-xl border border-[#F5C2C7] bg-[#FDECEE] p-4 text-sm font-semibold text-[#93000A]"
            >
              <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: RED }} />
              <svg
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="identifier" className="text-xs font-semibold tracking-wide text-slate-900">
                Email Address or USN
              </label>
              <div className="relative flex items-center">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
                <input
                  id="identifier"
                  name="email"
                  type="text"
                  autoComplete="username"
                  placeholder="student@aclc.edu.ph or 2026-0001"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(error)}
                  className="h-12 w-full rounded-xl border border-[#E6E9F2] bg-white pl-11 pr-4 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#14225A] focus:outline-none focus:ring-2 focus:ring-[#14225A]/25"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-xs font-semibold tracking-wide text-slate-900">
                Password
              </label>
              <div className="relative flex items-center">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                >
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 118 0v4" />
                </svg>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(error)}
                  className="h-12 w-full rounded-xl border border-[#E6E9F2] bg-white pl-11 pr-16 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#14225A] focus:outline-none focus:ring-2 focus:ring-[#14225A]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 rounded-lg px-2 py-1 text-xs font-semibold transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14225A]"
                  style={{ color: NAVY }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14225A] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ backgroundColor: NAVY }}
            >
              {loading ? (
                <>
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    viewBox="0 0 24 24"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-600">
            For account concerns, visit the Cashier&rsquo;s Office.
          </p>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
