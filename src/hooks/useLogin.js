import { useState } from "react";
import { api, saveSession } from "../services/api";
import { useNavigate, useLocation } from "react-router-dom";

export function useLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  // Cek apakah datang dari redirect 403 EMAIL_NOT_VERIFIED
  const unverifiedEmail = location.state?.email || "";

  const [view, setView] = useState("login"); // "login" | "forgot"
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (view === "forgot") {
      // Forgot password flow
      if (!formData.email) {
        setError("Masukkan email terlebih dahulu.");
        return;
      }
      setIsLoading(true);
      try {
        await api("/forgot-password", {
          method: "POST",
          body: { email: formData.email },
        });
        setIsModalOpen(true);
      } catch (err) {
        setError(err.message || "Gagal mengirim email reset.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Normal login flow
    setIsLoading(true);
    try {
      const res = await api("/login", {
        method: "POST",
        body: formData,
      });

      const data = res?.data ?? res;
      saveSession(data.token, data.user);
      navigate("/");
    } catch (err) {
      const status = err?.status;
      const body = err?.errors || err?.data || err || {};
      const code = body?.code || err?.code;

      if (status === 403 && code === "EMAIL_NOT_VERIFIED") {
        // Redirect ke VerifyOtp dengan email dari response
        navigate("/verify-otp", {
          state: { email: body.email || formData.email },
        });
        return;
      }

      if (status === 401) {
        setError("Email atau password salah.");
      } else if (status === 422) {
        setError(err.message || "Validasi gagal.");
      } else if (status === 429) {
        setError("Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.");
      } else {
        setError("Terjadi kesalahan. Coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Kalau ada email dari redirect 403, prefill
  if (unverifiedEmail && !formData.email && view === "login") {
    setFormData((prev) => ({ ...prev, email: unverifiedEmail }));
  }

  const isForgot = view === "forgot";

  // Kembalikan (return) semua data & fungsi yang dibutuhkan oleh JSX
  return {
    view,
    setView,
    isForgot,
    unverifiedEmail,
    formData,
    setFormData,
    isLoading,
    error,
    isModalOpen,
    setIsModalOpen,
    handleChange,
    handleSubmit,
  };
}
