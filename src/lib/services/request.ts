import cookies from "js-cookie";

import { authEvents, AUTH_EVENTS } from "@/contexts/Auth";

import { customCamelizeKeys, customDecamelizeKeys } from "./humps";
import { SSO } from "./sso";
import deleteUndefinedProps from "../deleteUndefinedProps";

const errorMessageMapping: { [x: string]: string } = {
  "an account with this email already exists":
    "An account with this email already exists",
  "Login error. Please check your email/password and try again.":
    "Login error. Please check your email/password and try again",
  "user already exists": "User already exists",
  "Too many reset attempts. Please wait one hour and try again":
    "Too many reset attempts. Please wait one hour and try again",
  "Too many reset attempts. Please wait 24 hours and try again":
    "Too many reset attempts. Please wait 24 hours and try again",
  "Error resetting password.": "This user does not exist.",
  "Your account is locked. Please try again tomorrow.":
    "Your account is locked. Please try again tomorrow.",
  "This reset code has expired.": "This reset code has expired.",
  "Too many failed reset attempts.": "Too many failed reset attempts.",
  "Previous password is required": "Previous password is required",
  "Previous password is incorrect": "Previous password is incorrect",
  // This happens when mongo is trying to cast an invalid ObjectId
  "input must be a 24 character hex string, 12 byte Uint8Array, or an integer":
    "Not found",
  "passwords must be at least 8 characters long, contain a number, a lowercase letter, an uppercase letter, and a special character (!, @, #, $, %, ^, &, *)":
    "WEAK_PASSWORD",
  "Not found": "Not found",
  "please provide a country before submitting your audience":
    "Please provide a country before submitting your audience",
  "Your organization has reached the maximum number of datasets.":
    "Your organization has reached the maximum number of datasets.",
};

let tokenRefreshPromise: Promise<void> | null = null;

async function refreshToken(): Promise<void> {
  if (!tokenRefreshPromise) {
    // eslint-disable-next-line no-async-promise-executor
    tokenRefreshPromise = new Promise(async (resolve, reject) => {
      try {
        const response = await SSO.getRefreshToken({
          jwt: cookies.get("apa_token")!,
        });
        cookies.set("apa_token", response.apa_token, { secure: true });

        await getUserToken();

        resolve();
      } catch (error) {
        reject(error);
      } finally {
        tokenRefreshPromise = null;
      }
    });
  }

  return tokenRefreshPromise;
}

export async function getUserToken() {
  const { token: userToken } = await request<{ token: string }>(
    `${getApiUrl()}/token`,
    {
      method: "GET",
      headers: { apa_user_token: undefined },
    }
  );
  cookies.set("apa_user_token", userToken, { secure: true });
  authEvents.dispatchEvent(new Event(AUTH_EVENTS.APA_USER_TOKEN_UPDATED));
  return userToken;
}

export interface ConfigInit
  extends Pick<RequestInit, "method" | "credentials"> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body?: any;
  transformPayload?: boolean;
  headers?: Record<string, string | undefined>;
  skipTransformPaths?: string[];
}

const getConfig = ({
  method,
  body,
  headers = {},
  credentials = "include",
  skipTransformPaths = [],
}: ConfigInit): RequestInit => {
  const token = cookies.get("apa_token");
  const userToken = cookies.get("apa_user_token");

  const isFormData = body instanceof FormData;

  const config = {
    method,
    headers: deleteUndefinedProps({
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userToken ? { apa_user_token: userToken } : {}),
      ...headers,
    }),
    body: isFormData
      ? body
      : typeof body === "object"
        ? JSON.stringify(customDecamelizeKeys(body, skipTransformPaths))
        : body,
    credentials,
  };

  return config;
};

async function handleError<T>(
  response: Response,
  config: RequestInit,
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  requestFn: Function
): Promise<T | undefined> {
  const path = response.url;

  if (response.status === 504) {
    throw new Error("The server took too long to respond. Please try again.");
  }

  let data: Record<string, string> = {};
  try {
    data = await response.json();
  } catch {
    // Non-JSON body
  }

  if (response.status === 401) {
    if (data.message === "Token expired") {
      try {
        await refreshToken();
        const newToken = cookies.get("apa_token");
        const newUserToken = cookies.get("apa_user_token");
        authEvents.dispatchEvent(new Event(AUTH_EVENTS.TOKEN_UPDATED));

        const updatedConfig = {
          ...config,
          headers: {
            ...config.headers,
            Authorization: `Bearer ${newToken}`,
            ...(newUserToken ? { apa_user_token: newUserToken } : {}),
          },
        };

        return requestFn(path, updatedConfig); // Retry the request
      } catch {
        authEvents.dispatchEvent(new Event(AUTH_EVENTS.LOGOUT));
        return;
      }
    } else {
      authEvents.dispatchEvent(new Event(AUTH_EVENTS.LOGOUT));
      return;
    }
  } else {
    throw new Error(
      errorMessageMapping[data.message] ||
        data.message ||
        "Something went wrong, please try again."
    );
  }
}

export async function request<T>(
  path: string,
  options: ConfigInit
): Promise<T> {
  const config = getConfig(options);
  let response: Response;
  try {
    response = await fetch(`${path}`, config);
  } catch {
    throw new Error(
      "Network error. Please check your connection and try again."
    );
  }

  if (!response.ok) {
    const errorHandled = await handleError<T>(response, config, request);

    if (errorHandled) {
      return errorHandled;
    }
  }

  const data = await response.json();
  const transformedData =
    options.transformPayload === false
      ? data
      : customCamelizeKeys(data, options.skipTransformPaths || []);

  return transformedData as Promise<T>;
}

export async function requestBlob(
  path: string,
  options: ConfigInit
): Promise<{
  blob: Blob;
  filename?: string | null;
  contentType?: string | null;
}> {
  const config = getConfig(options);
  const response = await fetch(`${path}`, config);

  if (!response.ok) {
    const errorHandled = await handleError<void>(response, config, request);
    if (errorHandled) {
      // If handleError performed a retry, we cannot reuse the same response.
      // Call recursively once more to fetch the blob with refreshed credentials.
      return requestBlob(path, options);
    }
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition");
  const match = disposition && /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match ? match[1] : null;
  const contentType = response.headers.get("Content-Type");

  return { blob, filename, contentType };
}

export interface StreamCallbacks {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onData: (data: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onEnd: (data: any) => void;
}

export async function streamRequest(
  path: string,
  options: ConfigInit,
  { onData, onEnd }: StreamCallbacks
): Promise<void> {
  const config = getConfig(options);
  const response = await fetch(`${path}`, config);

  if (!response.ok) {
    const errorHandled = await handleError<void>(response, config, () =>
      streamRequest(path, options, { onData, onEnd })
    );

    if (errorHandled) {
      return errorHandled;
    }
  }

  if (!response.body) {
    throw new Error("Something went wrong, please try again later.");
  }

  const stream = response.body;
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let boundary;

    // While there's a division between two JSON objects, continue parsing chunks
    while ((boundary = buffer.indexOf("}{")) !== -1) {
      const chunk = buffer.slice(0, boundary + 1);
      buffer = buffer.slice(boundary + 1);
      if (chunk) {
        try {
          const parsedChunk = JSON.parse(chunk);
          onData(
            customCamelizeKeys(parsedChunk, options.skipTransformPaths || [])
          );
        } catch {
          throw new Error("Something went wrong, please try again later.");
        }
      }
    }
  }

  if (buffer.trim()) {
    try {
      const parsedChunk = JSON.parse(buffer);
      onEnd(customCamelizeKeys(parsedChunk, options.skipTransformPaths || []));
    } catch {
      throw new Error("Something went wrong, please try again later.");
    }
  }
}

export const getApiUrl = () => {
  return import.meta.env.VITE_API_URL;
};
