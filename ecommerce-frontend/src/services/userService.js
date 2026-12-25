import api from './api';

const userService = {
  async getProfile() {
    const response = await api.get('/users/me');
    return response.data;
  },

  async updateProfile(profileData) {
    const response = await api.put('/users/me', profileData);
    return response.data;
  },

  async changePassword(currentPassword, newPassword) {
    const response = await api.put('/users/me/password', { currentPassword, newPassword });
    return response.data;
  },
};

export default userService;
