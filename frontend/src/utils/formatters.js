export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoString;
  }
}

export function getStatusTone(status) {
  switch (status) {
    case 'COMPLETED':
    case 'CONFIRMED':
    case 'AVAILABLE':
    case 'PAID':
      return 'success';
    case 'REQUESTED':
    case 'PENDING':
    case 'BUSY':
      return 'warning';
    case 'ACCEPTED':
    case 'IN_PROGRESS':
      return 'info';
    case 'CANCELLED':
    case 'REJECTED':
    case 'FAILED':
      return 'danger';
    case 'OFFLINE':
    case 'REFUNDED':
      return 'neutral';
    default:
      return 'violet';
  }
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const response = error.response;
  if (!response) {
    return error.message === 'Network Error'
      ? 'Cannot reach the backend server. Ensure the Spring Boot API is running.'
      : error.message || fallback;
  }

  const data = response.data;
  if (data?.errors && typeof data.errors === 'object') {
    const firstFieldError = Object.values(data.errors)[0];
    if (firstFieldError) return firstFieldError;
  }
  if (data?.message) return data.message;

  switch (response.status) {
    case 400:
      return 'Invalid request. Please check your inputs.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return 'This record already exists.';
    case 500:
      return 'Internal server error. Please try again later.';
    default:
      return fallback;
  }
}

export const VEHICLE_TYPES = ['BIKE', 'AUTO', 'MINI', 'SEDAN', 'XUV'];
export const PAYMENT_METHODS = ['UPI', 'CARD', 'CASH'];
export const DRIVER_STATUSES = ['AVAILABLE', 'BUSY', 'OFFLINE'];

export const POPULAR_LOCATIONS = [
  { name: 'Pune Station', lat: 18.5289, lng: 73.8744 },
  { name: 'Pune Airport', lat: 18.5822, lng: 73.9197 },
  { name: 'Hinjewadi Phase 2', lat: 18.5913, lng: 73.7389 },
  { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
  { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
  { name: 'Shivajinagar', lat: 18.5308, lng: 73.8475 },
  { name: 'Baner', lat: 18.5590, lng: 73.7868 },
  { name: 'Hadapsar', lat: 18.5089, lng: 73.9260 },
];
