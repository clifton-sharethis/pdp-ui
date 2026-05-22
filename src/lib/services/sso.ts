import { request } from "./request";

console.log("SSO URL:", import.meta.env.VITE_SSO_URL);
const baseUrl = import.meta.env.VITE_SSO_URL || "https://sso.sharethis.com/v2";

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

  async getRefreshToken({ jwt }: { jwt: string }) {
    return request<{ apa_token: string }>(`${baseUrl}/refresh-token`, {
      method: "POST",
      body: {
        token: jwt,
      },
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
};
