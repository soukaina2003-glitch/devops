import api from './api';

const orderService = {
  async placeOrder(orderData) {
    const response = await api.post('/orders', orderData);
    return response.data;
  },

  async getMyOrders() {
    const response = await api.get('/orders/my-orders');
    return response.data;
  },

  async getOrderById(id) {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  async getAllOrders(page = 0, size = 10, filters = {}) {
    const params = new URLSearchParams({
      page,
      size,
      sortBy: filters.sortBy || 'createdAt',
      sortDir: filters.sortDir || 'DESC',
    });
    if (filters.status && filters.status !== 'ALL') params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);

    const response = await api.get(`/orders?${params}`);
    return response.data;
  },

  async updateOrderStatus(id, status, note) {
    const response = await api.put(`/orders/${id}/status`, { status, note });
    return response.data;
  },

  async cancelOrder(id) {
    const response = await api.post(`/orders/${id}/cancel`);
    return response.data;
  },
};

export default orderService;
