import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const auth = localStorage.getItem('labo-auth');
    if (auth) {
      try {
        const parsed = JSON.parse(auth);
        const token = parsed?.state?.token || parsed?.token;
        if (token) config.headers.Authorization = `Bearer ${token}`;
      } catch (e) {}
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    // Nếu gặp 401 và chưa thử refresh token
    if (error.response?.status === 401 && !originalRequest._retry && typeof window !== 'undefined') {
      originalRequest._retry = true;
      try {
        const authRaw = localStorage.getItem('labo-auth');
        if (authRaw) {
          const parsed = JSON.parse(authRaw);
          const refreshToken = parsed?.state?.refreshToken || parsed?.refreshToken;

          if (refreshToken) {
            const res = await axios.post(`${API_BASE}/auth/refresh`, {
              refresh_token: refreshToken,
            });

            const newAccessToken = res.data?.data?.access_token || res.data?.access_token;
            const newRefreshToken = res.data?.data?.refresh_token || res.data?.refresh_token;
            if (newAccessToken) {
              if (parsed.state) {
                parsed.state.token = newAccessToken;
                if (newRefreshToken) parsed.state.refreshToken = newRefreshToken;
              } else {
                parsed.token = newAccessToken;
                if (newRefreshToken) parsed.refreshToken = newRefreshToken;
              }
              localStorage.setItem('labo-auth', JSON.stringify(parsed));

              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
              return apiClient(originalRequest);
            }
          }
        }
      } catch (refreshErr) {
        // Refresh token cũng hết hạn -> logout
      }

      localStorage.removeItem('labo-auth');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  },
);
