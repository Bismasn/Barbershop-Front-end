import React from "react";
import { BackButton } from "../../components/ui/BackButton";
import { PromoBanner } from "../../components/ui/PromoBanner";
import ServiceCard from "../../components/card/ServiceCard";
import StylistCard from "../../components/card/StylistCard";
import { useReservasi } from "../../hooks/useReservasi";
import UpComingVisitCard from "../../components/card/UpComingVisitCard";

function Reservasi({
  onBack,
  services,
  onNavigate,
  upcomingVisit,
  onViewDetails,
}) {
  const {
    scrollRef,
    handleMouseDown,
    handleMouseLeave,
    handleMouseUp,
    handleMouseMove,
  } = useReservasi();

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-sans p-4 px-6 md:p-6 flex justify-center overflow-x-hidden overflow-y-auto">
      <div className="w-full max-w-6xl mx-auto flex flex-col ">
        {/* 1. HEADER (Logo & Tombol Kembali) */}
        <header className="w-full flex items-center justify-between p-2 lg:px-1 lg:py-5 max-w-7xl mx-auto pb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#E7B481] rounded-md flex items-center justify-center text-black font-bold text-sm">
              BS
            </div>
            <span className="font-bold text-sm tracking-wider uppercase">
              Barbershop
            </span>
          </div>
          <div className="flex items-center gap-1 md:gap-3">
            {/* Tombol Kembali */}
            <BackButton onClick={onBack} className="w-auto" />
            {/* Tombol Profile */}
            <button
              onClick={() => onNavigate("profile")}
              className="bg-[#E7B481] text-black font-bold text-sm w-10 h-10 md:w-auto md:px-6 md:py-2.5 rounded-xl hover:bg-[#D4A37A] transition-all flex items-center justify-center"
              title="Profile"
            >
              {/* Ikon untuk Mobile */}
              <span className="material-symbols-outlined md:hidden text-lg">
                person
              </span>
              {/* Teks untuk Desktop */}
              <span className="hidden md:block">Profile</span>
            </button>
          </div>
        </header>
        {/* PROMO BANNER */}
        <PromoBanner
          tag="LIMITED OFFER"
          title="20% OFF for your next premium cut"
          description="Nikmati diskon 20% untuk layanan potong rambut pilihan."
          icon="local_fire_department"
        />

        {/* 2. LAYOUT GRID RESPONSIF */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* KOLOM KIRI: Promo Banner & Services */}
          <div className="flex flex-col gap-6">
            <h3 className="font-bold text-lg">Services</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services && services.length > 0 ? (
                services.map((item) => (
                  <ServiceCard
                    key={item.id}
                    service={item}
                    onSelect={(svc) => onNavigate("booking", svc)}
                  />
                ))
              ) : (
                <p className="text-zinc-400 text-sm col-span-full">
                  Belum ada layanan tersedia.
                </p>
              )}
            </div>
          </div>

          {/* KOLOM KANAN: Top Stylists & Upcoming Appointment */}
          <div className="flex flex-col gap-8 w-full overflow-hidden">
            {/* TOP STYLISTS SECTION */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Top stylists</h3>
                <button className="text-xs text-[#E7B481] hover:underline">
                  View all
                </button>
              </div>

              {/* Flex row agar kartu menyamping & bisa discroll horizontal jika layar kecil */}
              <div
                ref={scrollRef}
                onMouseDown={handleMouseDown}
                onMouseLeave={handleMouseLeave}
                onMouseUp={handleMouseUp}
                onMouseMove={handleMouseMove}
                className="flex gap-4 overflow-x-auto pb-2 cursor-grab [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              >
                <div className="min-w-[220px]">
                  <StylistCard
                    initials="AM"
                    name="Ava Morgan"
                    role="Senior stylist"
                    rating="4.9"
                  />
                </div>
                <div className="min-w-[220px]">
                  <StylistCard
                    initials="JS"
                    name="Jordan Stone"
                    role="Color specialist"
                    rating="4.8"
                  />
                </div>
                <div className="min-w-[220px]">
                  <StylistCard
                    initials="LC"
                    name="Lena Cruz"
                    role="Nail artist"
                    rating="4.7"
                  />
                </div>
              </div>
            </div>
            {/* UPCOMING APPOINTMENT CARD SECTION */}
            {/* Panggil komponen dan masukkan data dinamis jika ada */}
            <UpComingVisitCard
              booking={upcomingVisit}
              onViewDetails={onViewDetails}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reservasi;
