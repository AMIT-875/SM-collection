import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import api from "../utils/axios";
import { parseStoredJSON } from "../utils/data";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => parseStoredJSON("sm_user", null));
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("phone");
  const [redirectTo, setRedirectTo] = useState("/");
  const navigate = useNavigate();

  const persistSession = (data) => {
    if (data.token) localStorage.setItem("sm_token", data.token);
    if (data.user) {
      localStorage.setItem("sm_user", JSON.stringify(data.user));
      setUser(data.user);
    }
    return data.user;
  };

  const clearSession = () => {
    localStorage.removeItem("sm_token");
    localStorage.removeItem("sm_user");
    setUser(null);
  };

  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      try {
        const token = localStorage.getItem("sm_token");
        if (token) {
          const { data } = await api.get("/auth/me");
          if (mounted) persistSession({ user: data.user, token });
          return;
        }
        const { data } = await api.post("/auth/refresh");
        if (mounted) persistSession(data);
      } catch {
        if (mounted) clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    };
    restore();
    return () => {
      mounted = false;
    };
  }, []);

  const openAuth = useCallback((options = {}) => {
    setAuthMode(options.mode || "phone");
    setRedirectTo(options.redirectTo || window.location.pathname || "/");
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const completeLogin = useCallback((nextUser, destination = redirectTo) => {
    setAuthOpen(false);
    const target = nextUser?.role === "admin" ? "/admin" : nextUser?.role === "staff" ? "/staff" : destination === "/" ? "/account" : destination || "/account";
    navigate(target, { replace: true });
  }, [navigate, redirectTo]);

  const login = async (credentials) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", credentials);
      persistSession(data);
      toast.success("Welcome back");
      return data.user;
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", payload);
      persistSession(data);
      toast.success("Account created");
      return data.user;
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      toast.success(data.message || "Reset link sent if the account exists");
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send reset link");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", payload);
      toast.success(data.message || "Password reset successful");
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Password reset failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (phone) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/otp/send", { phone });
      toast.success(data.message || "OTP sent");
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "OTP could not be sent");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/otp/verify", payload);
      persistSession(data);
      toast.success("Phone verified");
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "OTP verification failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async (credential) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/google", { credential });
      persistSession(data);
      toast.success("Signed in with Google");
      return data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Google login failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.put("/auth/profile", payload);
      persistSession({ user: data.user });
      toast.success("Details saved");
      return data.user;
    } catch (error) {
      toast.error(error.response?.data?.message || "Details could not be saved");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async (showToast = true) => {
    try {
      if (localStorage.getItem("sm_token")) await api.post("/auth/logout");
    } catch {
      // Local cleanup still wins if the session is already invalid.
    }
    clearSession();
    if (showToast) toast.success("Logged out");
  };

  const logoutAll = async () => {
    await api.post("/auth/logout-all");
    clearSession();
    toast.success("Logged out from all devices");
  };

  const updateUser = (patch) => {
    setUser((current) => {
      const next = { ...current, ...patch };
      if (next) localStorage.setItem("sm_user", JSON.stringify(next));
      return next;
    });
  };

  const value = useMemo(() => ({
    user,
    loading,
    authOpen,
    authMode,
    redirectTo,
    openAuth,
    closeAuth,
    completeLogin,
    login,
    register,
    forgotPassword,
    resetPassword,
    sendOtp,
    verifyOtp,
    googleLogin,
    saveProfile,
    logout,
    logoutAll,
    updateUser,
    isAdmin: user?.role === "admin",
    isStaff: user?.role === "staff"
  }), [user, loading, authOpen, authMode, redirectTo, openAuth, closeAuth, completeLogin]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
