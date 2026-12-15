import React from "react";
import { useVerifyOtp } from "../../hooks/useVerifyOtp";
import InputField from "../../components/ui/InputField";
import { BackButton } from "../../components/ui/BackButton";

export default function VerifyOtp({ onBack, initialEmail }) {
  const {
    email,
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
  } = useVerifyOtp(initialEmail);

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col text-white font-sans">
      <header className="w-full flex items-center justify-between p-6 lg:px-12 lg:py-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#E7B481] rounded-md flex items-center justify-center text-black font-bold text-sm">
            BS
          </div>
          <span className="font-bold text-sm tracking-wider uppercase">
            Barbershop
          </span>
        </div>
        <BackButton onClick={() => navigate(-1)} className="w-auto" />
      </header>

      <main className="flex-1 flex items-center justify-center px-6 lg:px-12">
        <div className="w-full max-w-md mx-auto">
          <div className="bg-[#1C1C1E] rounded-3xl p-6 md:p-8 border border-white/5 shadow-xl">
            <h1 className="text-2xl font-bold mb-2 text-center">
              Verifikasi Email
            </h1>
            <p className="text-sm text-zinc-400 mb-6 text-center leading-relaxed">
              Kami telah mengirim kode OTP 6 digit ke <br />
              <span className="font-medium text-white">{email}</span>
              <br />
              Silakan cek inbox (dan folder spam) Anda.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-xl">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerify();
              }}
              className="space-y-6"
            >
              <div className="flex justify-center gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <InputField
                    key={i}
                    ref={(el) => (inputRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={otp[i]}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    autoComplete="one-time-code"
                    disabled={isLoading}
                    aria-label={`Digit ke-${i + 1}`}
                    className="!w-10 !h-12 !px-0 text-center text-xl font-bold"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={isLoading || otp.some((d) => !d)}
                className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all ${
                  isLoading || otp.some((d) => !d)
                    ? "bg-[#E7B481]/50 text-black/50 cursor-wait"
                    : "bg-[#E7B481] text-black hover:bg-[#D4A37A] cursor-pointer"
                }`}
              >
                {isLoading ? "Memverifikasi..." : "Verifikasi"}
              </button>

              <div className="text-center text-xs text-zinc-400">
                <p>
                  Kode berlaku selama{" "}
                  <span className="font-mono text-white">
                    {formatTime(otpExpiresIn)}
                  </span>
                </p>
                {attemptsRemaining !== null && attemptsRemaining >= 0 && (
                  <p className="mt-1 text-amber-400">
                    Sisa percobaan: {attemptsRemaining}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleResend}
                disabled={isLoading || resendCooldown > 0}
                className="w-full text-xs font-semibold text-zinc-400 hover:text-[#E7B481] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {resendCooldown > 0
                  ? `Kirim ulang kode (${resendCooldown}s)`
                  : "Kirim ulang kode"}
              </button>

              <p className="mt-4 text-center text-xs text-zinc-500">
                Tidak menerima email? Periksa folder spam atau pastikan alamat
                email benar.
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
