import api from './api';

const inventoryService = {
  async updateStock(productId, stockQuantity) {
    const response = await api.put(`/inventory/${productId}`, { stockQuantity });
    return response.data;
  },

  async adjustStock(productId, payload) {
    const response = await api.post(`/inventory/${productId}/adjust`, payload);
    return response.data;
  },

  async updateThreshold(productId, lowStockThreshold) {
    const response = await api.put(`/inventory/${productId}/threshold`, { lowStockThreshold });
    return response.data;
  },

  async getSummary() {
    const response = await api.get('/inventory/summary');
    return response.data;
  },

  async getLowStockProducts() {
    const response = await api.get('/inventory/low-stock');
    return response.data;
  },

  async getMovements(page = 0, size = 15, filters = {}) {
    const params = new URLSearchParams({ page, size });
    if (filters.type && filters.type !== 'ALL') params.append('type', filters.type);
    if (filters.productId) params.append('productId', filters.productId);
    if (filters.search) params.append('search', filters.search);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    const response = await api.get(`/inventory/movements?${params}`);
    return response.data;
  },

  async getProductMovements(productId) {
    const response = await api.get(`/inventory/movements/product/${productId}`);
    return response.data;
  },
};

export default inventoryService;
