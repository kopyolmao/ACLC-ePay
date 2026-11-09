import { getPasswordStrength, getPasswordStrengthInfo, validatePassword } from '../utils/validation';

function PasswordStrengthIndicator({ password }) {
  if (!password) return null;

  const strength = getPasswordStrength(password);
  const info = getPasswordStrengthInfo(strength);
  const checks = validatePassword(password);
  const percentage = (strength / 5) * 100;

  return (
    <div className="mt-2 space-y-2">
      {/* Strength Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full ${info.color} transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Strength Label */}
      <div className="flex items-center justify-between">
        <span className={`text-sm font-semibold ${info.textColor}`}>
          {info.label}
        </span>
        <span className="text-xs text-gray-500">{strength}/5</span>
      </div>

      {/* Requirements Checklist */}
      <div className="space-y-1 text-xs">
        <div className={`flex items-center gap-2 ${checks.length ? 'text-green-600' : 'text-gray-500'}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {checks.length ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
          <span>At least 8 characters</span>
        </div>
        <div className={`flex items-center gap-2 ${checks.hasUpperCase ? 'text-green-600' : 'text-gray-500'}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {checks.hasUpperCase ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
          <span>One uppercase letter</span>
        </div>
        <div className={`flex items-center gap-2 ${checks.hasLowerCase ? 'text-green-600' : 'text-gray-500'}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {checks.hasLowerCase ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
          <span>One lowercase letter</span>
        </div>
        <div className={`flex items-center gap-2 ${checks.hasNumber ? 'text-green-600' : 'text-gray-500'}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {checks.hasNumber ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
          <span>One number</span>
        </div>
        <div className={`flex items-center gap-2 ${checks.hasSpecialChar ? 'text-green-600' : 'text-gray-500'}`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {checks.hasSpecialChar ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
          <span>One special character</span>
        </div>
      </div>
    </div>
  );
}

export default PasswordStrengthIndicator;
