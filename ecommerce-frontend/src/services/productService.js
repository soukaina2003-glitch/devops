import api from './api';

const productService = {
  async getProducts(page = 0, size = 12, filters = {}) {
    const params = new URLSearchParams({
      page,
      size,
      sortBy: filters.sortBy || 'id',
      sortDir: filters.sortDir || 'ASC',
    });

    if (filters.categoryId) params.append('categoryId', filters.categoryId);
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.append('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.append('maxPrice', filters.maxPrice);
    if (filters.search) params.append('search', filters.search);

    const response = await api.get(`/products?${params}`);
    return response.data;
  },

  async getAdminProducts(page = 0, size = 10, filters = {}) {
    const params = new URLSearchParams({
      page,
      size,
      sortBy: filters.sortBy || 'id',
      sortDir: filters.sortDir || 'DESC',
    });

    if (filters.available !== undefined && filters.available !== '') params.append('available', filters.available);
    if (filters.categoryId) params.append('categoryId', filters.categoryId);
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.append('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.append('maxPrice', filters.maxPrice);
    if (filters.search) params.append('search', filters.search);

    const response = await api.get(`/products/admin?${params}`);
    return response.data;
  },

  async getProductById(id) {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  async getRelatedProducts(id) {
    const response = await api.get(`/products/${id}/related`);
    return response.data;
  },

  async createProduct(productData) {
    const response = await api.post('/products', productData);
    return response.data;
  },

  async updateProduct(id, productData) {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
  },

  async deleteProduct(id) {
    await api.delete(`/products/${id}`);
  },

  async exportProducts() {
    const response = await api.get('/products/export');
    return response.data;
  },

  async importProducts(rows) {
    const response = await api.post('/products/import', rows);
    return response.data;
  },

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/uploads/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Backward-compatible category methods on productService
  async getCategories() {
    const response = await api.get('/categories');
    return response.data;
  },

  async createCategory(categoryData) {
    const response = await api.post('/categories', categoryData);
    return response.data;
  },

  async updateCategory(id, categoryData) {
    const response = await api.put(`/categories/${id}`, categoryData);
    return response.data;
  },

  async deleteCategory(id) {
    await api.delete(`/categories/${id}`);
  },
};

export default productService;
