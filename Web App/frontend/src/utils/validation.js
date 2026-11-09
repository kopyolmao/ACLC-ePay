// Email validation
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation
export const validatePassword = (password) => {
  return {
    length: password.length >= 8,
    hasUpperCase: /[A-Z]/.test(password),
    hasLowerCase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };
};

// Calculate password strength (0-4)
export const getPasswordStrength = (password) => {
  const checks = validatePassword(password);
  let strength = 0;
  
  if (checks.length) strength++;
  if (checks.hasUpperCase) strength++;
  if (checks.hasLowerCase) strength++;
  if (checks.hasNumber) strength++;
  if (checks.hasSpecialChar) strength++;
  
  return strength;
};

// Get password strength label and color
export const getPasswordStrengthInfo = (strength) => {
  const info = {
    0: { label: 'Very Weak', color: 'bg-red-500', textColor: 'text-red-600' },
    1: { label: 'Weak', color: 'bg-red-500', textColor: 'text-red-600' },
    2: { label: 'Fair', color: 'bg-orange-500', textColor: 'text-orange-600' },
    3: { label: 'Good', color: 'bg-yellow-500', textColor: 'text-yellow-600' },
    4: { label: 'Strong', color: 'bg-green-500', textColor: 'text-green-600' },
    5: { label: 'Very Strong', color: 'bg-green-600', textColor: 'text-green-700' }
  };
  
  return info[strength] || info[0];
};

// Student number validation
export const validateStudentNumber = (studentNumber) => {
  // Must be alphanumeric, 6-20 characters
  const regex = /^[a-zA-Z0-9]{6,20}$/;
  return regex.test(studentNumber);
};

// Name validation
export const validateName = (name) => {
  // Must be at least 2 characters, letters, spaces, hyphens, apostrophes
  const regex = /^[a-zA-Z\s\-']{2,100}$/;
  return regex.test(name.trim());
};

// Phone number validation (Philippine format)
export const validatePhoneNumber = (phone) => {
  // Optional: 09xxxxxxxxx or +639xxxxxxxxx
  const regex = /^(\+639|09)\d{9}$/;
  return !phone || regex.test(phone.replace(/\s/g, ''));
};

// Amount validation
export const validateAmount = (amount) => {
  const num = parseFloat(amount);
  return !isNaN(num) && num > 0 && num <= 999999999;
};
