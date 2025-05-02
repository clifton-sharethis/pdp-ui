import { useQuery, useQueryClient } from "@tanstack/react-query";
import cookies from "js-cookie";
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useTransition,
} from "react";
import { useNavigate } from "react-router";
import { z } from "zod";

import { API } from "@/lib/services/api";
import { getUserToken } from "@/lib/services/request";
import { SSO } from "@/lib/services/sso";
import { resetAllStores } from "@/lib/zustand-wrappers";
import { dataSourceSchema } from "@/models/Conversation";
import { User } from "@/models/User";

const tokenDataSchema = z
  .object({
    email: z.string().optional(),
    current_organization: z
      .object({
        _id: z.string().optional(),
        name: z.string().optional(),
        role: z.string().optional(),
        features: z
          .array(
            z
              .object({
                name: z.string().optional(),
                type: z.string().optional(),
              })
              .optional()
          )
          .default([]),
        data_sources: z.array(dataSourceSchema).default([]),
        default_data_source: dataSourceSchema,
      })
      .optional(),
    organizations: z
      .array(
        z
          .object({
            _id: z.string().optional(),
            name: z.string().optional(),
            role: z.string().optional(),
          })
          .optional()
      )
      .default([]),
  })
  .passthrough();

type TokenData = z.infer<typeof tokenDataSchema>;

export function selectDataSource(
  tokenData: TokenData | undefined
): z.infer<typeof dataSourceSchema> | null {
  if (!tokenData?.current_organization) return null;

  if (tokenData.current_organization?.default_data_source) {
    return tokenData.current_organization.default_data_source;
  }

  return tokenData.current_organization?.data_sources?.[0] || null;
}

const getTokenData = (token?: string) => {
  if (!token) return undefined;

  const base64Url = token.split(".")[1]; // Get the payload part
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/"); // Replace URL-safe characters
  const payload = JSON.parse(window.atob(base64)); // Decode base64 and parse JSON

  const parsedData = tokenDataSchema.safeParse(payload);

  if (!parsedData.success) {
    console.error(parsedData.error);
  }

  return parsedData.success ? parsedData.data : undefined;
};

interface AuthContext {
  // No need for that
  isAuthenticated: () => boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<User>;
  googleLogin: () => void;
  appleLogin: () => void;
  handleOauthCallback: (token: string) => Promise<User>;
  logout: () => void;
  data?: TokenData;
}

const AuthContext = createContext<AuthContext>({
  isAuthenticated: () => false,
  login: async () => Promise.resolve({} as User),
  register: async () => Promise.resolve({} as User),
  handleOauthCallback: async () => Promise.resolve({} as User),
  googleLogin: async () => {},
  appleLogin: async () => {},
  logout: () => {},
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
  const { data: token } = useQuery({
    queryKey: ["apa_token"],
    queryFn: () => cookies.get("apa_token") || "",
  });
  const { data: apaUserToken } = useQuery({
    queryKey: ["apa_user_token"],
    queryFn: () => cookies.get("apa_user_token") || "",
  });

  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const updateToken = () => {
      const cookieToken = cookies.get("apa_token");
      const userToken = cookies.get("apa_user_token");
      if (cookieToken) {
        queryClient.setQueryData(["apa_token"], cookieToken);
      }
      if (userToken) {
        queryClient.setQueryData(["apa_user_token"], userToken);
      }
    };

    authEvents.addEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
    authEvents.addEventListener(
      AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
      updateToken
    );

    updateToken();

    return () => {
      authEvents.removeEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
      authEvents.removeEventListener(
        AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
        updateToken
      );
    };
  }, [queryClient]);

  useEffect(() => {
    const updateToken = () => {
      const cookieToken = cookies.get("apa_token");
      const userToken = cookies.get("apa_user_token");
      if (cookieToken) {
        queryClient.setQueryData(["apa_token"], cookieToken);
      }
      if (userToken) {
        queryClient.setQueryData(["apa_user_token"], userToken);
      }
    };

    authEvents.addEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
    authEvents.addEventListener(
      AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
      updateToken
    );

    updateToken();

    return () => {
      authEvents.removeEventListener(AUTH_EVENTS.TOKEN_UPDATED, updateToken);
      authEvents.removeEventListener(
        AUTH_EVENTS.APA_USER_TOKEN_UPDATED,
        updateToken
      );
    };
  }, [queryClient]);

  const isAuthenticated = () => {
    return !!token;
  };

  const setAuth = (newToken: string) => {
    queryClient.setQueryData(["apa_token"], newToken);
    cookies.set("apa_token", newToken);
  };

  const handleSuccessfulAuth = async (email: string): Promise<User> => {
    try {
      // Create user on apa backend, if it already exists, do nothing and proceed
      const response = await API.createUser({
        email: email.toLowerCase(),
        name: "",
      });

      const userToken = await getUserToken();
      queryClient.setQueryData(["apa_user_token"], userToken);

      return response;
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "User already exists") {
        const user = await API.getSelf();

        // keep this logic after you obtain a valid user to avoid impacting previous endpoints
        const userToken = await getUserToken();
        queryClient.setQueryData(["apa_user_token"], userToken);

        return user;
      }

      // In case this fails, we don't want to keep the token in the cookies, since the user is not created on the backend
      setAuth("");
      throw new Error(error as string);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await SSO.login({ email: email.toLowerCase(), password });
    setAuth(response.apa_token);
    const data = await handleSuccessfulAuth(email);
    return data;
  };

  const register = async (email: string, password: string) => {
    const response = await SSO.register({
      email: email.toLowerCase(),
      password,
    });
    setAuth(response.apa_token);
    const data = await handleSuccessfulAuth(email);
    return data;
  };

  const logout = useCallback(async () => {
    startTransition(() => {
      cookies.remove("apa_token");
      cookies.remove("apa_user_token");
      cookies.remove("source_path");
      navigate("/login");
    });

    const interval = setInterval(() => {
      if (isPending) return;
      resetAllStores();
      queryClient.clear();
      clearInterval(interval);
    }, 300);
  }, [navigate, isPending, queryClient]);

  useEffect(() => {
    const handleLogout = () => logout();
    authEvents.addEventListener(AUTH_EVENTS.LOGOUT, handleLogout);

    return () => {
      authEvents.removeEventListener(AUTH_EVENTS.LOGOUT, handleLogout);
    };
  }, [logout]);

  const googleLogin = async () => {
    SSO.redirect("/google/connect", {
      redirect: `${window.location.origin}/oauth`,
    });
  };

  const appleLogin = async () => {
    SSO.redirect("/apple/connect", {
      redirect: `${window.location.origin}/oauth`,
    });
  };

  const handleOauthCallback = async (token: string) => {
    const base64Url = token.split(".")[1]; // Get the payload part
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/"); // Replace URL-safe characters
    const payload = JSON.parse(window.atob(base64)); // Decode base64 and parse JSON
    const email = payload.email; // Assuming the email field exists in the payload

    setAuth(token);
    return await handleSuccessfulAuth(email || "");
  };

  const data = getTokenData(apaUserToken);

  const contextValue = {
    isAuthenticated,
    login,
    register,
    googleLogin,
    appleLogin,
    handleOauthCallback,
    logout,
    data,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
