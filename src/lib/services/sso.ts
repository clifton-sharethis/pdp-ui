import { request } from "./request";

// const baseUrl = "http://localhost:7000/v2";
const baseUrl = "https://sso.sharethis.com/v2";

export const SSO = {
  async register({ email, password }: { email: string; password: string }) {
    return request<{ apa_token: string }>(`${baseUrl}/register`, {
      method: "POST",
      body: {
        email,
        password,
      },
    });
  },

  async login({ email, password }: { email: string; password: string }) {
    return request<{ apa_token: string }>(`${baseUrl}/login`, {
      method: "POST",
      body: {
        email,
        password,
      },
    });
  },

  async getRefreshToken() {
    return request(`${getApiUrl()}/token/refresh`, {
      method: "POST",
    });
  },

  async googleLogin({ token }: { token: string }) {
    return request<{ apa_token: string }>(`${baseUrl}/google/auth`, {
      method: "POST",
      body: {
        token,
      },
    });
  },

  async forgotPassword({ email }: { email: string }) {
    return request<void>(`${baseUrl}/forgot-password`, {
      method: "POST",
      body: {
        email,
        domain: window.location.origin,
      },
    });
  },

  async resetPassword({ password, code }: { password: string; code: string }) {
    return request<void>(`${baseUrl}/reset-password`, {
      method: "POST",
      body: {
        password,
        code,
      },
    });
  },

  async changePassword({
    previousPassword,
    password,
  }: {
    previousPassword: string;
    password: string;
  }) {
    return request<void>(`${baseUrl}/change-password`, {
      method: "POST",
      body: {
        previousPassword,
        password,
      },
    });
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  redirect(path: string, data?: { [x: string]: any }) {
    const url = new URL(window.location.href);
    const params = new URLSearchParams(url.search);
    if (data) {
      for (const key in data) {
        params.set(key, data[key]);
      }
    }

    window.location.href = `${baseUrl}${path}?${params.toString()}`;
  },

  async logout() {
    return request(`${getApiUrl()}/token/logout`, {
      method: "POST",
    });
  },
};

export const getApiUrl = () => {
  return import.meta.env.VITE_API_URL;
};
