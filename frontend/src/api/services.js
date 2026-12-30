import api from './client';

export const healthApi = {
  check: () => api.get('/api/health').then((r) => r.data),
};

export const authApi = {
  registerUser: (payload) => api.post('/api/auth/register/user', payload).then((r) => r.data),
  registerDriver: (payload) => api.post('/api/auth/register/driver', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
};

export const userApi = {
  getMe: () => api.get('/api/users/me').then((r) => r.data),
  updateMe: (payload) => api.put('/api/users/me', payload).then((r) => r.data),
  getMyRides: (params = { page: 0, size: 10 }) => api.get('/api/users/me/rides', { params }).then((r) => r.data),
};

export const driverApi = {
  getMe: () => api.get('/api/drivers/me').then((r) => r.data),
  updateMe: (payload) => api.put('/api/drivers/me', payload).then((r) => r.data),
  updateMyAvailability: (status) => api.patch('/api/drivers/me/availability', { status }).then((r) => r.data),
  getMyRides: (params = { page: 0, size: 20 }) => api.get('/api/drivers/me/rides', { params }).then((r) => r.data),
  getAvailable: (params = { page: 0, size: 10 }) => api.get('/api/drivers/available', { params }).then((r) => r.data),
  getById: (id) => api.get(`/api/drivers/${id}`).then((r) => r.data),
};

export const fareApi = {
  getRates: () => api.get('/api/fares/rates').then((r) => r.data),
  estimate: (payload) => api.post('/api/fares/estimate', payload).then((r) => r.data),
};

export const rideApi = {
  request: (payload) => api.post('/api/rides', payload).then((r) => r.data),
  getById: (id) => api.get(`/api/rides/${id}`).then((r) => r.data),
  getByCode: (code) => api.get(`/api/rides/code/${encodeURIComponent(code)}`).then((r) => r.data),
  getHistory: (params = { page: 0, size: 10 }) => api.get('/api/rides/history', { params }).then((r) => r.data),
  assignDriver: (id, driverId) => api.post(`/api/rides/${id}/assign`, driverId ? { driverId } : {}).then((r) => r.data),
  accept: (id) => api.post(`/api/rides/${id}/accept`).then((r) => r.data),
  reject: (id, reason) => api.post(`/api/rides/${id}/reject`, reason ? { reason } : {}).then((r) => r.data),
  start: (id) => api.post(`/api/rides/${id}/start`).then((r) => r.data),
  complete: (id) => api.post(`/api/rides/${id}/complete`).then((r) => r.data),
  cancel: (id, reason) => api.post(`/api/rides/${id}/cancel`, reason ? { reason } : {}).then((r) => r.data),
};

export const bookingApi = {
  create: (payload) => api.post('/api/bookings', payload).then((r) => r.data),
  getById: (id) => api.get(`/api/bookings/${id}`).then((r) => r.data),
  getByCode: (code) => api.get(`/api/bookings/code/${encodeURIComponent(code)}`).then((r) => r.data),
  getTransaction: (id) => api.get(`/api/bookings/${id}/transaction`).then((r) => r.data),
  confirm: (id) => api.post(`/api/bookings/${id}/confirm`).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/api/bookings/${id}/status`, { status }).then((r) => r.data),
  cancel: (id) => api.post(`/api/bookings/${id}/cancel`).then((r) => r.data),
  getHistory: (params = { page: 0, size: 10 }) => api.get('/api/bookings/history', { params }).then((r) => r.data),
};

export const adminApi = {
  getSummary: () => api.get('/api/admin/summary').then((r) => r.data),
  getUsers: (params = { page: 0, size: 20 }) => api.get('/api/admin/users', { params }).then((r) => r.data),
  getDrivers: (params = { page: 0, size: 20 }) => api.get('/api/admin/drivers', { params }).then((r) => r.data),
  getRides: (params = { page: 0, size: 20 }) => api.get('/api/admin/rides', { params }).then((r) => r.data),
  getBookings: (params = { page: 0, size: 20 }) => api.get('/api/admin/bookings', { params }).then((r) => r.data),
};
