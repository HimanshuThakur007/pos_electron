import React, { //
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { MdWarning, MdExitToApp, MdDevices } from "react-icons/md";

interface AuthContextType {
  isAuthenticated: boolean;
  token: string | null;
  login: (token: string, userDetails: any) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  isServerOnline: boolean;
  isNetworkOnline: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerOnline, setIsServerOnline] = useState(navigator.onLine);
  const [isNetworkOnline, setIsNetworkOnline] = useState(navigator.onLine);
  const [terminationData, setTerminationData] = useState<any>(null);
  const deviceUidRef = useRef<string>("");
  const lastTokenRefreshRef = useRef<number>(Date.now());

  useEffect(() => {
    // Fetch device UID only once and hold it in a ref to avoid repetitive IPC calls
    if ((window as any).posApi && (window as any).posApi.getDeviceId) {
      (window as any).posApi
        .getDeviceId()
        .then((id: string) => {
          deviceUidRef.current = id;
        })
        .catch(console.error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const refreshToken = async () => {
      if (!token || !navigator.onLine) return;

      // console.log("Attempting to refresh token...");
      try {
        const apiBaseUrl =
          (window as any).posApi?.apiBaseUrl2 ||
          "https://api.market99pos.com/api";

        const response = await fetch(`${apiBaseUrl}/auth/refresh-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });

        const data = await response.json();
        // console.log("Token refresh response:", {
        //   status: response.status,
        //   data,
        // });

        if (response.ok && data.token) {
          // console.log("Token refreshed successfully. New token:", data.token);
          if (isMounted) {
            setToken(data.token);
            if ((window as any).posApi?.updateSessionToken) {
              // console.log("Updating session token in main process...");
              await (window as any).posApi.updateSessionToken(data.token);
            }
            lastTokenRefreshRef.current = Date.now();
          }
        } else {
          console.error("Token refresh failed:", data);
        }
      } catch (error) {
        console.error("Error during token refresh:", error);
      }
    };

    const checkConnection = async () => {
      const online = navigator.onLine;
      if (isMounted) setIsNetworkOnline(online);

      if (!online) {
        if (isMounted) setIsServerOnline(false);
        return;
      }
      try {
        // Refresh token every 25 minutes
        const TWENTY_FIVE_MINUTES = 25 * 60 * 1000;
        if (Date.now() - lastTokenRefreshRef.current > TWENTY_FIVE_MINUTES) {
          await refreshToken();
        }

        const apiBaseUrl =
          (window as any).posApi?.apiBaseUrl2 ||
          "https://api.market99pos.com/api";
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        // Fetch health directly via network.js (Electron IPC)
        const healthPromise: Promise<boolean> = (window as any).posApi?.checkServerOnline
          ? (window as any).posApi.checkServerOnline()
          : Promise.resolve(false);

        const requests: Promise<any>[] = [healthPromise];

        if (token) {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          };
          if (deviceUidRef.current) {
            headers["X-Device-UID"] = deviceUidRef.current;
          }
          requests.push(
            fetch(`${apiBaseUrl}/auth/ping`, {
              method: "GET",
              headers,
              signal: controller.signal,
            }),
          );
        }

        const results = await Promise.allSettled(requests);
        let isOnline = false;

        if (results[0].status === "fulfilled") {
          isOnline = Boolean(results[0].value);
        }

        if (
          results.length > 1 &&
          results[1].status === "fulfilled" &&
          results[1].value
        ) {
          const resPing = results[1].value;
          const pingData = await resPing.json().catch(() => null);

          if (pingData && isMounted) {
            if (pingData.ok !== true) {
              const payload = pingData?.data || pingData?.error || pingData;
              if (payload && payload.code === "SESSION_TERMINATED") {
                setTerminationData(payload);
              } else {
                setTerminationData({
                  code: "AUTH_ERROR",
                  message:
                    payload?.message ||
                    payload?.error ||
                    (typeof payload === "string"
                      ? payload
                      : "Your session has expired or is invalid. Please login again."),
                });
              }
            }
          }
        }

        clearTimeout(timeoutId);
        // Consider the server online if the app status is "ok"
        if (isMounted) setIsServerOnline(isOnline);
      } catch (error) {
        if (isMounted) setIsServerOnline(false);
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 10000); // Centralized 10s ping

    const handleOffline = () => {
      if (isMounted) {
        setIsNetworkOnline(false);
        setIsServerOnline(false);
      }
    };
    const handleOnline = () => {
      if (isMounted) setIsNetworkOnline(true);
      checkConnection();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [token]);

  const verifySession = useCallback(async () => {
    setIsLoading(true);
    try {
      // If the user explicitly logged out, skip auto-login so we stay on the login screen
      if (localStorage.getItem("explicit_logout") === "true") {
        setToken(null);
        setIsAuthenticated(false);
        return;
      }

      if ((window as any).posApi && (window as any).posApi.getSession) {
        const session = await (window as any).posApi.getSession();
        if (session && session.token) {
          setToken(session.token);
          setIsAuthenticated(true);
        } else {
          setToken(null);
          setIsAuthenticated(false);
        }
      }
    } catch (error) {
      console.error("Failed to verify session:", error);
      setToken(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (newToken: string, userDetails: any) => {
    localStorage.removeItem("explicit_logout"); // Remove flag on a fresh login
    if ((window as any).posApi && (window as any).posApi.setLoginDetails) {
      // Persist the full session details (including token) to the main process
      await (window as any).posApi.setLoginDetails({
        ...userDetails,
        token: newToken,
      });
      setToken(newToken);
      setIsAuthenticated(true);
    }
  };

  const logout = async () => {
    try {
      if ((window as any).posApi && token) {
        let deviceUid = "";
        if ((window as any).posApi?.getDeviceId) {
          deviceUid = await (window as any).posApi.getDeviceId();
        }
        let apiBaseUrl =
          (window as any).posApi.apiBaseUrl2 ||
          "https://api.market99pos.com/api";
        if (apiBaseUrl.endsWith("/")) {
          apiBaseUrl = apiBaseUrl.slice(0, -1);
        }

        await fetch(`${apiBaseUrl}/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Device-UID": deviceUid,
          },
          body: JSON.stringify({
            device_uid: deviceUid,
          }),
        });
        // const data = await response.json().catch(() => null);
        // console.log("Logout response:", {
        //   status: response.status,
        //   ok: response.ok,
        //   data,
        // });
      }
    } catch (e) {
      console.error("Central logout API failed:", e);
    }

    // We intentionally DO NOT clear the session in the backend so background sync
    // can continue uploading pending transactions using the valid cached token.
    // if ((window as any).posApi && (window as any).posApi.clearSession) {
    //   await (window as any).posApi.clearSession();
    // }

    localStorage.setItem("explicit_logout", "true");
    setTerminationData(null);
    setToken(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        token,
        login,
        logout,
        isLoading,
        isServerOnline,
        isNetworkOnline,
      }}
    >
      {children}

      {terminationData && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-red-50 p-6 border-b border-red-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="bg-red-100 p-3 rounded-full text-red-600">
                  <MdWarning size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    {terminationData.code === "SESSION_TERMINATED"
                      ? "Session Terminated"
                      : "Authentication Error"}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {terminationData.code === "SESSION_TERMINATED"
                      ? "Your access has been revoked remotely."
                      : "Your session is no longer valid."}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-800 text-sm font-medium bg-red-50/50 p-3 rounded-lg border border-red-100 text-center">
                {terminationData.message ||
                  "Your session has been terminated. Please login again."}
              </p>

              {terminationData.terminated && (
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3 text-gray-500 font-medium text-xs uppercase tracking-wider">
                    <MdDevices size={16} /> Termination Details
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Terminated By:</span>
                      <span className="font-semibold text-gray-900">
                        {terminationData.terminated.by_user_name || "Admin"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Time:</span>
                      <span className="font-semibold text-gray-900">
                        {terminationData.terminated.at
                          ? new Date(
                              terminationData.terminated.at,
                            ).toLocaleString()
                          : "Unknown"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Branch:</span>
                      <span className="font-semibold text-gray-900">
                        {terminationData.terminated.branch_code}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Terminal:</span>
                      <span className="font-semibold text-gray-900">
                        {terminationData.terminated.from_terminal}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => {
                  setTerminationData(null);
                  logout();
                }}
                className="px-5 py-3 bg-red-600 text-white font-bold hover:bg-red-700 rounded-xl shadow-lg hover:shadow-red-500/30 transition flex items-center justify-center gap-2"
              >
                <MdExitToApp size={20} />
                Acknowledge & Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
