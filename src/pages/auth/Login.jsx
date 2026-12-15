import React, { useState } from "react";
import InputField from "../../components/ui/InputField";
import { BackButton } from "../../components/ui/BackButton";
import ButtonConfirm from "../../components/ui/ButtonConfirm";
import ActionModal from "../../components/modal/ActionModal";
import { useLogin } from "../../hooks/useLogin";

export default function Login({ onBack, onNavigateToSignUp }) {
  const {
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
  } = useLogin();

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-sans flex flex-col justify-between p-6 md:p-10 w-full">
      <div className="max-w-6xl mx-auto w-full flex flex-col justify-between min-h-[90vh] z-50">
        {/* Top Navigation */}
        <div className="w-full relative z-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#F2C299] rounded-lg flex items-center justify-center font-black text-[#121212] text-xs">
              BS
            </div>
            <span className="font-extrabold text-sm tracking-wider text-white">
              BARBERSHOP
            </span>
          </div>
          <BackButton
            onClick={view === "forgot" ? () => setView("login") : onBack}
          />
        </div>
        <div className="flex flex-col md:flex-row items-center justify-center my-auto w-full gap-12 lg:gap-20 py-8">
          {/* Left Brand Panel - Matching Figma Desktop Login */}
          <div className="w-full md:w-1/2 flex flex-col items-center text-center">
            <div className="w-28 h-28 md:w-36 md:h-36 bg-[#F2C299] rounded-3xl flex flex-col items-center justify-center text-[#121212] shadow-2xl p-4 mb-6">
              <span className="font-black text-4xl md:text-5xl tracking-widest">
                BS
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-wider mb-2">
              BARBERSHOP
            </h1>
            <p className="text-xs md:text-sm text-zinc-400 max-w-sm leading-relaxed">
              {view === "login"
                ? "Masuk untuk mengatur reservasi dan menikmati perawatan pilihanmu."
                : "Masukkan alamat email yang terkait dengan akunmu untuk mengirim link reset."}
            </p>
          </div>
          <div className="flex-1 flex flex-col justify-center w-full max-w-md mx-auto">
            <div className="bg-[#1A1A1A] p-6 md:p-8 rounded-3xl border border-white/5 shadow-2xl">
              <h1 className="text-2xl font-bold mb-1">
                {isForgot ? "Reset Password" : "Masuk"}
              </h1>
              <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
                {isForgot
                  ? "Masukkan email akun Anda, kami akan mengirimkan tautan reset password."
                  : "Masuk ke akun Anda untuk memesan dan mengelola reservasi."}
              </p>

              {unverifiedEmail && !isForgot && (
                <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-xl">
                  Email belum diverifikasi. Kode OTP baru telah dikirim ke{" "}
                  <br />
                  <span className="font-mono">{unverifiedEmail}</span>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-xl">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <InputField
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@barbershop.com"
                  disabled={isLoading}
                  required
                />

                {!isForgot && (
                  <InputField
                    label="Password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    disabled={isLoading}
                    required
                  />
                )}

                {view === "login" && (
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => setView("forgot")}
                      className="text-xs text-[#E5B58C] hover:underline cursor-pointer font-medium"
                    >
                      Lupa password?
                    </button>
                  </div>
                )}

                <ButtonConfirm type="submit" className="">
                  {isForgot ? "Send Reset Link" : "Masuk"}
                </ButtonConfirm>
              </form>
              <div className="w-full text-center mt-6 pt-4 border-t border-white/5">
                {view === "login" ? (
                  <p className="text-zinc-400 text-xs">
                    Belum punya akun?{" "}
                    <button
                      type="button"
                      onClick={() => onNavigateToSignUp()}
                      className="text-[#E5B58C] font-bold hover:underline cursor-pointer ml-1"
                    >
                      Daftar
                    </button>
                  </p>
                ) : (
                  <p className="text-zinc-400 text-xs">
                    Ingat password?{" "}
                    <button
                      type="button"
                      onClick={() => setView("login")}
                      className="text-[#E5B58C] font-bold hover:underline cursor-pointer ml-1"
                    >
                      Kembali ke login
                    </button>
                  </p>
                )}
              </div>

              {/* Modal sukses forgot password */}
              <ActionModal
                isOpen={isModalOpen}
                icon="mark_email_read" // Jika ActionModal-mu mendukung prop ikon
                title="Email Terkirim"
                description="Kami telah mengirimkan instruksi pemulihan kata sandi ke email Anda."
                buttonText="Kembali ke Login"
                onClick={() => {
                  setIsModalOpen(false); // Tutup modal
                  setView("login"); // Kembalikan form ke tampilan login
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
