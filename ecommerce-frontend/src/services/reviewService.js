import api from './api';

const reviewService = {
  async getProductReviews(productId) {
    const response = await api.get(`/products/${productId}/reviews`);
    return response.data;
  },

  async addReview(productId, rating, comment) {
    const response = await api.post(`/products/${productId}/reviews`, { rating, comment });
    return response.data;
  },
};

export default reviewService;
