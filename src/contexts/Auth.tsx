import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { z } from "zod";

import { API, TokenData } from "@/lib/services/api";
import { getApiUrl } from "@/lib/services/request";
import { SSO } from "@/lib/services/sso";
import { resetAllStores } from "@/lib/zustand-wrappers";
import { dataSourceSchema } from "@/models/Conversation";
import { User } from "@/models/User";
import { useUserStore } from "@/stores/use-user-store";

export function selectDataSource(
  tokenData: TokenData | undefined
): z.infer<typeof dataSourceSchema> | null {
  if (!tokenData?.current_organization) return null;

  if (tokenData.current_organization?.default_data_source) {
    return tokenData.current_organization.default_data_source;
  }

  return tokenData.current_organization?.data_sources?.[0] || null;
}

interface AuthContext {
  // No need for that
  isAuthenticated: () => boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<User>;
  googleLogin: () => void;
  appleLogin: () => void;
  logout: () => void;
  handleSuccessfulAuth: (email: string) => Promise<User | undefined>;
  data?: TokenData;
}

const AuthContext = createContext<AuthContext>({
  isAuthenticated: () => false,
  login: async () => Promise.resolve({} as User),
  register: async () => Promise.resolve({} as User),
  googleLogin: async () => {},
  appleLogin: async () => {},
  logout: () => {},
  handleSuccessfulAuth: async () => Promise.resolve(undefined),
  data: undefined,
});

type AuthStep =
  // When user has no basic info (name)
  | "/register/info"
  // When user has pending invitations
  | "/pending-invitations"
  // When user has no invitations and organizations or declines pending invitation and has no organization
  | "/free-trial"
  // When user has organization and no pending invitations
  | "/conversations"
  // When user trial has expired and he has no organization
  | "/trial-expired";

export async function getNextAuthStep(user: User): Promise<AuthStep> {
  if (!user.name || user.name === "") {
    return "/register/info";
  }

  const invitations = await API.getPendingInvitations();

  if (invitations.length > 0) {
    return "/pending-invitations";
  }

  if (!user.currentOrganization?._id) {
    if (user.freeTrialExpired) {
      return "/trial-expired";
    }

    return "/free-trial";
  }

  return "/conversations";
}

export const authEvents = new EventTarget();

export const AUTH_EVENTS = {
  TOKEN_UPDATED: "tokenUpdated",
  APA_USER_TOKEN_UPDATED: "apaUserTokenUpdated",
  LOGOUT: "logout",
} as const;

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setUser } = useUserStore();

  const { data: apaToken } = useQuery({
    queryKey: ["apa_token"],
    queryFn: async () => {
      const token = await API.getSelf(true);
      if (token) {
        return token;
      }
      return null;
    },
  });

  const { data: apaUserToken } = useQuery({
    queryKey: ["apa_user_token"],
    queryFn: () => API.getApiToken(true),
  });

  const logout = useCallback(async () => {
    navigate("/login");
    await SSO.logout();
    resetAllStores();
    queryClient.clear();
  }, [navigate, queryClient]);

  const isAuthenticated = () => {
    return apaToken !== null;
  };

  const handleSuccessfulAuth = useCallback(
    async (email: string): Promise<User> => {
      try {
        // Create user on apa backend, if it already exists, do nothing and proceed
        const response = await API.createUser({
          email: email.toLowerCase(),
          name: "",
        });

        queryClient.invalidateQueries({ queryKey: ["apa_user_token"] });

        setUser(response);
        return response;
      } catch (error: unknown) {
        if (error instanceof Error && error.message === "User already exists") {
          const user = await API.getSelf();
          setUser(user);
          return user;
        }

        queryClient.setQueryData(["apa_user_token"], undefined); //TODO: httponly check this null
        throw new Error(error as string);
      }
    },
    [queryClient, setUser]
  );

  const login = async (email: string, password: string) => {
    await SSO.login({ email: email.toLowerCase(), password });
    const data = await handleSuccessfulAuth(email);
    return data;
  };

  const register = async (email: string, password: string) => {
    await SSO.register({
      email: email.toLowerCase(),
      password,
    });
    const data = await handleSuccessfulAuth(email);
    return data;
  };

  const googleLogin = async () => {
    SSO.redirect("/google/connect", {
      redirect: `${getApiUrl()}/oauth/${encodeURIComponent(`${window.location.origin}/oauth`)}`,
    });
  };

  const appleLogin = async () => {
    SSO.redirect("/apple/connect", {
      redirect: `${getApiUrl()}/oauth/${encodeURIComponent(window.location.href)}`,
    });
  };

  useEffect(
    function registerTokenRefreshEventListeners() {
      const updateToken = () => {
        queryClient.invalidateQueries({ queryKey: ["apa_user_token"] });
      };

      const handleLogout = () => logout();

      authEvents.addEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
      authEvents.addEventListener(
        AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
        updateToken
      );
      authEvents.addEventListener(AUTH_EVENTS.LOGOUT, handleLogout);

      return () => {
        authEvents.removeEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
        authEvents.removeEventListener(
          AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
          updateToken
        );
        authEvents.removeEventListener(AUTH_EVENTS.LOGOUT, handleLogout);
      };
    },
    [queryClient, logout]
  );

  const contextValue: AuthContext = {
    isAuthenticated,
    login,
    register,
    googleLogin,
    appleLogin,
    logout,
    handleSuccessfulAuth,
    data: apaUserToken,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
