import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api, saveSession } from "../services/api";

export function useVerifyOtp(initialEmail) {
  const navigate = useNavigate();
  const location = useLocation();

  // Ambil email dari parameter atau dari state navigasi (navigate("/verify-otp", { state: { email } }))
  const resolvedEmail = initialEmail || location.state?.email || "";

  const [email, setEmail] = useState(resolvedEmail);
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(600);
  const [attemptsRemaining, setAttemptsRemaining] = useState(null);

  const inputRefs = useRef([]);

  // Countdown untuk OTP expiry (10 menit)
  useEffect(() => {
    if (otpExpiresIn <= 0) return;
    const timer = setInterval(() => {
      setOtpExpiresIn((prev) => {
        if (prev <= 1) {
          setError("Kode OTP sudah kedaluwarsa. Silakan minta kode baru.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpiresIn]);

  // Countdown untuk resend cooldown (60 detik)
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const handleVerify = async (otpOverride) => {
    // Cek Array.isArray agar aman jika dipanggil langsung dari onClick/onSubmit button
    const targetOtp = Array.isArray(otpOverride) ? otpOverride : otp;
    const code = targetOtp.join("");
    if (code.length !== 6) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await api("/email/verify-otp", {
        method: "POST",
        body: { email, otp: code },
      });

      const data = res?.data ?? res;
      saveSession(data.token, data.user);
      navigate("/");
    } catch (err) {
      const status = err?.status;
      const body = err?.errors || {};
      const errCode = body?.code || err?.message;

      if (errCode === "OTP_INVALID") {
        const remaining = body.attempts_remaining ?? null;
        setAttemptsRemaining(remaining);
        setError(
          `Kode OTP salah atau tidak berlaku.${
            remaining !== null ? ` Sisa ${remaining} kali.` : ""
          }`,
        );
        setOtp(Array(6).fill(""));
        inputRefs.current[0]?.focus();
      } else if (errCode === "OTP_EXPIRED") {
        setError("Kode OTP sudah kedaluwarsa. Silakan minta kode baru.");
      } else if (errCode === "OTP_ATTEMPTS_EXCEEDED") {
        setError("Terlalu banyak kode salah. Silakan minta kode baru.");
      } else if (status === 422) {
        setError(err.message || "Kode tidak valid.");
      } else {
        setError("Terjadi kesalahan. Coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(0, 1);
    setOtp(newOtp);
    setError("");

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    if (!value && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (newOtp.every((d) => d)) {
      handleVerify(newOtp);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pasted) return;

    const newOtp = [...otp];
    pasted.split("").forEach((digit, i) => {
      if (i < 6) newOtp[i] = digit;
    });
    setOtp(newOtp);
    setError("");

    if (pasted.length === 6) {
      handleVerify(newOtp);
    } else {
      inputRefs.current[pasted.length]?.focus();
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await api("/email/resend-otp", {
        method: "POST",
        body: { email },
      });

      const data = res?.data ?? res;
      setResendCooldown(data.resend_available_in || 60);
      setOtpExpiresIn(data.otp_expires_in || 600);
      setAttemptsRemaining(null);
      setOtp(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    } catch (err) {
      const body = err?.errors || {};
      if (body.code === "OTP_RESEND_COOLDOWN") {
        setResendCooldown(body.retry_after || 60);
        setError(`Tunggu ${body.retry_after} detik sebelum meminta kode baru.`);
      } else {
        setError(err.message || "Gagal mengirim ulang kode.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {
    email,
    setEmail,
    otp,
    isLoading,
    error,
    resendCooldown,
    otpExpiresIn,
    attemptsRemaining,
    inputRefs,
    formatTime,
    handleOtpChange,
    handleKeyDown,
    handlePaste,
    handleVerify,
    handleResend,
  };
}
