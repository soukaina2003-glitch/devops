import api from './api';

const adminService = {
  async updateStock(productId, stockQuantity) {
    const response = await api.put(`/inventory/${productId}`, { stockQuantity });
    return response.data;
  },

  async getLowStockProducts() {
    const response = await api.get('/inventory/low-stock');
    return response.data;
  },

  async getDashboardAnalytics(filters = {}) {
    const params = new URLSearchParams();
    if (filters.period) params.append('period', filters.period);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    const query = params.toString();
    const response = await api.get(`/admin/analytics/dashboard${query ? `?${query}` : ''}`);
    return response.data;
  },

  async getCustomers(search = '') {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    const response = await api.get(`/admin/customers${params}`);
    return response.data;
  },

  async getCustomerById(id) {
    const response = await api.get(`/admin/customers/${id}`);
    return response.data;
  },

  async getCustomerOrders(id) {
    const response = await api.get(`/admin/customers/${id}/orders`);
    return response.data;
  },

  async toggleCustomerStatus(id, enabled) {
    const response = await api.put(`/admin/customers/${id}/status`, { enabled });
    return response.data;
  },

  async getNotifications(type = 'ALL', unreadOnly = false) {
    const params = new URLSearchParams();
    if (type && type !== 'ALL') params.append('type', type);
    if (unreadOnly) params.append('unreadOnly', 'true');
    const query = params.toString();
    const response = await api.get(`/admin/notifications${query ? `?${query}` : ''}`);
    return response.data;
  },

  async getUnreadNotificationsCount() {
    const response = await api.get('/admin/notifications/unread-count');
    return response.data;
  },

  async markNotificationRead(id) {
    const response = await api.put(`/admin/notifications/${id}/read`);
    return response.data;
  },

  async markAllNotificationsRead() {
    const response = await api.put('/admin/notifications/read-all');
    return response.data;
  },

  async getAllReviews() {
    const response = await api.get('/admin/reviews');
    return response.data;
  },

  async moderateReview(id, approved) {
    const response = await api.put(`/admin/reviews/${id}/moderate`, { approved });
    return response.data;
  },

  async deleteReview(id) {
    await api.delete(`/admin/reviews/${id}`);
  },
};

export default adminService;
