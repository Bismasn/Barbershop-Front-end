import React from "react";
import InputField from "../../components/ui/InputField";
import { BackButton } from "../../components/ui/BackButton";
import ActionModal from "../../components/modal/ActionModal";
import { useSignUpForm } from "../../hooks/useSignUpForm";

export default function SignUpUser({ onBack, onNavigateToLogin }) {
  const {
    formData,
    isLoading,
    error,
    isModalOpen,
    handleChange,
    handleSubmit,
    navigate,
  } = useSignUpForm();

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans flex flex-col justify-between p-6 md:p-10 w-full">
      <div className="max-w-6xl mx-auto w-full flex flex-col justify-between min-h-[90vh] z-50">
        {/* Top Navigation */}
        <div className="w-full relative z-50 flex items-center justify-between">
          {/* <BackButton onClick={() => (onBack ? onBack() : navigate(-1))} /> */}
          <BackButton onClick={() => (onBack ? onBack() : navigate(-1))} />
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-[#F2C299] rounded-lg flex items-center justify-center font-black text-[#121212] text-xs sm:text-sm">
              BS
            </div>
            <span className="font-extrabold text-xs sm:text-sm tracking-wider text-white">
              BARBERSHOP
            </span>
          </div>
        </div>

        {/* Logo Mobile - Hanya tampil di layar HP (< md) */}
        <div className="md:hidden flex flex-col items-center text-center mt-6 mb-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#F2C299] rounded-2xl flex items-center justify-center text-[#121212] shadow-xl mb-3">
            <span className="font-black text-3xl sm:text-4xl tracking-wider">
              BS
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-wider text-white">
            BARBERSHOP
          </h2>
        </div>

        {/* Konten Utama: 1 Kolom di HP, 2 Kolom Seimbang di Tablet/Desktop */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-10 lg:gap-16 xl:gap-24 my-auto py-4 sm:py-8">
          {/* KIRI: Area Formulir */}
          <div className="w-full flex justify-center md:justify-start">
            <div className="w-full max-w-md lg:max-w-lg xl:max-w-xl bg-[#1A1A1A] p-5 sm:p-7 md:p-8 xl:p-10 rounded-2xl sm:rounded-3xl border border-white/5 shadow-2xl">
              <h1 className="text-xl sm:text-2xl xl:text-3xl font-bold mb-1.5 sm:mb-2">
                Daftar Akun
              </h1>
              <p className="text-xs sm:text-sm xl:text-base text-zinc-400 mb-5 sm:mb-6 leading-relaxed">
                Buat akun untuk memesan kursi favoritmu, menyimpan layanan, dan
                mengikuti status booking dengan lebih mudah.
              </p>

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs sm:text-sm rounded-xl">
                  {error}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-3.5 sm:space-y-4"
              >
                <InputField
                  label="Username / Nama"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Masukkan username atau nama"
                  required
                  disabled={isLoading}
                />

                <InputField
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Contoh@gmail.com"
                  required
                  disabled={isLoading}
                />

                <InputField
                  label="Nomor Telepon"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Masukkan nomor telepon"
                  required
                  disabled={isLoading}
                />

                <InputField
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Buat password yang kuat"
                  required
                  disabled={isLoading}
                  minLength={8}
                />

                <div className="pb-1 sm:pb-2">
                  <InputField
                    label="Konfirmasi Password"
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Ulangi password"
                    required
                    disabled={isLoading}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full text-black font-bold text-xs sm:text-sm xl:text-base py-3 sm:py-3.5 xl:py-4 rounded-xl transition-all ${
                    isLoading
                      ? "bg-[#E5B58C]/50 cursor-wait"
                      : "bg-[#E5B58C] hover:bg-[#D4A37A] cursor-pointer"
                  }`}
                >
                  {isLoading ? "Mendaftarkan..." : "Daftar sekarang"}
                </button>
              </form>

              <div className="mt-5 text-center text-xs sm:text-sm text-zinc-400">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() =>
                    onNavigateToLogin ? onNavigateToLogin() : navigate("/login")
                  }
                  className="text-[#E5B58C] font-semibold hover:underline cursor-pointer"
                >
                  Masuk
                </button>
              </div>

              <ActionModal
                isOpen={isModalOpen}
                title="Daftar Berhasil"
                description="Selamat Datang Di Barbershop Kami!"
                buttonText="Kembali ke Login"
                onClick={() => navigate("/login")}
              />
            </div>
          </div>

          {/* KANAN: Logo & Branding (Otomatis menyesuaikan ukuran layar) */}
          <div className="hidden md:flex flex-col items-center justify-center text-center">
            <div className="w-[clamp(11rem,20vw,21rem)] aspect-square bg-[#F2C299] rounded-[2rem] lg:rounded-[2.75rem] flex items-center justify-center text-[#121212] shadow-2xl mb-6">
              <span className="font-black text-[clamp(3.75rem,7vw,7.5rem)] leading-none tracking-wider">
                BS
              </span>
            </div>
            <h2 className="text-2xl lg:text-3xl xl:text-4xl font-extrabold text-white tracking-wider mb-2">
              BARBERSHOP
            </h2>
            <p className="text-sm lg:text-base xl:text-lg text-zinc-400 max-w-xs lg:max-w-sm leading-relaxed">
              Selamat Datang!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
