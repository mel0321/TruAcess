import axios from 'axios';

const api = axios.create({
  baseURL: 'https://truacess-api-bgbsewhkfbbrbgf0.mexicocentral-01.azurewebsites.net/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('@TruAcess:token');
    const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;

    if (isFormData) {
      delete config.headers['Content-Type'];
    } else {
      config.headers['Content-Type'] = 'application/json';
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isPasswordConfirmation = error.config?.url === '/users/profile' && error.config.method === 'delete';
    if (error.response?.status === 401 && !isPasswordConfirmation) {
      localStorage.removeItem('@TruAcess:token');
      localStorage.removeItem('@TruAcess:user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;