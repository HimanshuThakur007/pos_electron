import { useCallback } from "react";
import { useAuth } from "../core/context/AuthContext";

export function useApi() {
  const { token, logout } = useAuth();
  // console.log("useApi initialized with token:", token);
  const apiFetch = useCallback(
    async (
      endpoint: string,
      options: RequestInit = {},
      customToken?: string,
    ) => {
      const headers = new Headers(options.headers || {});
      const effectiveToken = customToken || token;

      if (effectiveToken) {
        headers.set("Authorization", `Bearer ${effectiveToken}`);
      }
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      headers.set("Accept", "application/json");

      if (endpoint === "login" || endpoint.endsWith("/login")) {
        if (!headers.has("X-Client-Type")) {
          headers.set("X-Client-Type", "desktop");
        }
        if (!headers.has("X-Client-Key")) {
          headers.set(
            "X-Client-Key",
            "e6f94f81aef60f7230addc820a4218fa50796074a8224d2ad1d9e0b90c8cb5c8",
          );
        }
        if (options.body && typeof options.body === "string") {
          try {
            const parsedBody = JSON.parse(options.body);
            if (!parsedBody["terminal_fingerprint"]) {
              const deviceId = await (window as any).posApi?.getDeviceId?.();
              if (deviceId) {
                parsedBody["terminal_fingerprint"] = deviceId;
                options.body = JSON.stringify(parsedBody);
              }
            }
          } catch {
            // Ignore if body is not valid JSON
          }
        }
      }

      try {
        const rawBaseUrl =
          (window as any).posApi?.apiBaseUrl2 ||
          (window as any).posApi?.apiBaseUrl ||
          "https://api.market99pos.com/api";
        const cleanBaseUrl = rawBaseUrl.endsWith("/")
          ? rawBaseUrl.slice(0, -1)
          : rawBaseUrl;
        const cleanEndpoint = endpoint.startsWith("/")
          ? endpoint.slice(1)
          : endpoint;
        const response = await fetch(`${cleanBaseUrl}/${cleanEndpoint}`, {
          ...options,
          headers,
        });

        if (response.status === 401 && !customToken) {
          // Unauthorized, likely expired token.
          // For an offline-first POS, we DO NOT force logout here.
          // This allows the user to stay on the page and continue offline billing.
          return {
            error: "Server session expired. Local billing remains active.",
          };
        }

        const responseData = await response.json().catch(() => ({})); // Handle empty/non-json responses

        if (!response.ok) {
          return {
            error:
              responseData.message || `HTTP error! status: ${response.status}`,
            status: response.status,
            data: responseData,
          };
        }

        return { data: responseData, status: response.status };
      } catch (error: any) {
        return {
          error: error.message || "Network request failed",
          status: 500,
        };
      }
    },
    [token, logout],
  );

  const get = useCallback(
    <T>(
      endpoint: string,
      params?: any,
      customToken?: string,
      headers?: HeadersInit,
    ): Promise<{ data?: T; error?: string; status?: number }> => {
      let url = endpoint;
      if (params && typeof params === "object") {
        const queryParams = new URLSearchParams();
        Object.keys(params).forEach((key) => {
          if (params[key] !== undefined && params[key] !== null) {
            queryParams.append(key, String(params[key]));
          }
        });
        const queryString = queryParams.toString();
        if (queryString) {
          url += (url.includes("?") ? "&" : "?") + queryString;
        }
      }
      return apiFetch(url, { method: "GET", headers }, customToken);
    },
    [apiFetch],
  );

  const post = useCallback(
    <T>(
      endpoint: string,
      body: any,
      customToken?: string,
      headers?: HeadersInit,
    ): Promise<{ data?: T; error?: string; status?: number }> => {
      return apiFetch(
        endpoint,
        {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        },
        customToken,
      );
    },
    [apiFetch],
  );

  const put = useCallback(
    <T>(
      endpoint: string,
      body: any,
      customToken?: string,
      headers?: HeadersInit,
    ): Promise<{ data?: T; error?: string; status?: number }> => {
      return apiFetch(
        endpoint,
        {
          method: "PUT",
          headers,
          body: JSON.stringify(body),
        },
        customToken,
      );
    },
    [apiFetch],
  );

  return { get, post, put };
}
