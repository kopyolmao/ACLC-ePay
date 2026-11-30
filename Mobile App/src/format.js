export const peso = (amount) =>
  '₱' + Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila' }) : '—';
