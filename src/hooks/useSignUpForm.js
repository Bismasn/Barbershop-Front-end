import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, saveSession } from "../services/api";

export function useSignUpForm() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("login"); // "login" | "forgot"

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validasi wajib berakhiran @gmail.com (huruf besar/kecil tetap diterima)
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@(gmail|yahoo|outlook)\.com$/i;
    if (!gmailRegex.test(formData.email.trim())) {
      setError("Saat ini pendaftaran hanya mendukung alamat @gmail.com.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Password dan konfirmasi password tidak sama.");
      return;
    }
    if (formData.password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await api("/register", {
        method: "POST",
        body: {
          name: formData.name,
          email: formData.email.trim().toLocaleLowerCase(),
          phone: formData.phone,
          password: formData.password,
        },
      });

      const data = res?.data ?? res;

      if (data?.verification_required) {
        navigate("/verify-otp", { state: { email: formData.email } });
        return;
      }

      if (data?.token) {
        saveSession(data.token, data.user);
        navigate("/");
      }
    } catch (err) {
      const status = err?.status;
      const body = err?.errors || {};

      if (status === 422) {
        if (body.email) setError("Email sudah terdaftar.");
        else if (body.phone) setError("Nomor telepon sudah terdaftar.");
        else setError(err.message || "Validasi gagal. Periksa input Anda.");
      } else if (status === 429) {
        setError("Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.");
      } else {
        setError("Terjadi kesalahan. Coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Kembalikan (return) semua data & fungsi yang dibutuhkan oleh JSX
  return {
    formData,
    isLoading,
    setView,
    error,
    isModalOpen,
    handleChange,
    handleSubmit,
    navigate,
  };
}
