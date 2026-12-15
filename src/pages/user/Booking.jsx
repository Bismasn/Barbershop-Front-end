import React, { useState, useEffect, useMemo } from "react";
import { api } from "../../services/api";
import OrderSummaryCard from "../../components/card/OrderSummaryCard";
import { BackButton } from "../../components/ui/BackButton";

// Helper format YYYY-MM-DD sesuai waktu lokal (menghindari selisih jam UTC)
const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Cek apakah jam slot sudah lewat jika tanggal yang dipilih adalah hari ini
const isTimePassed = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return false;

  const now = new Date();
  const todayStr = formatLocalDate(now);

  if (dateStr !== todayStr) return false;

  const [hour, minute] = timeStr.split(":").map(Number);
  const slotTime = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    minute,
    0,
  );

  return slotTime <= now;
};

// Generate 12 hari ke depan mulai dari hari ini
const generateDates = () => {
  const dates = [];
  const today = new Date();

  for (let i = 0; i < 12; i++) {
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + i);

    const apiDate = formatLocalDate(nextDate);
    const dayName = nextDate.toLocaleDateString("en-US", { weekday: "short" });
    const dateNum = nextDate.toLocaleDateString("en-US", { day: "numeric" });
    const monthYear = nextDate.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });

    dates.push({
      apiDate,
      dayName,
      dateNum,
      monthYear,
    });
  }
  return dates;
};

function Booking({ onBack, onProceed, service = {} }) {
  const availableDates = useMemo(() => generateDates(), []);

  const [selectedDate, setSelectedDate] = useState(availableDates[0].apiDate);
  const [selectedTime, setSelectedTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [notes, setNotes] = useState("");

  // Fetch data jam dari API setiap kali tanggal berubah
  useEffect(() => {
    const fetchSlots = async () => {
      setIsLoadingSlots(true);
      try {
        const res = await api(`/slots?date=${selectedDate}`);
        setAvailableSlots(res.data || []);
      } catch (error) {
        console.error("Gagal mengambil jam", error);
        setAvailableSlots([]);
      } finally {
        setIsLoadingSlots(false);
      }
    };

    if (selectedDate) {
      fetchSlots();
      setSelectedTime(""); // Reset jam yang dipilih tiap ganti tanggal
    }
  }, [selectedDate]);

  const handleOrder = () => {
    if (!selectedTime || isTimePassed(selectedDate, selectedTime)) {
      alert("Silakan pilih jam yang masih tersedia terlebih dahulu!");
      return;
    }

    const bookingData = {
      date: selectedDate,
      time: selectedTime,
      notes: notes,
    };

    if (onProceed) {
      onProceed(bookingData);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans pb-10">
      {/* 1. HEADER (Logo & Tombol Kembali) */}
      <header className="flex items-center justify-between p-6 lg:px-12 lg:py-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#E7B481] rounded-md flex items-center justify-center text-black font-bold text-sm">
            BS
          </div>
          <span className="font-bold text-sm tracking-wider uppercase">
            Barbershop
          </span>
        </div>
        <BackButton onClick={onBack} className="w-auto" />
      </header>

      {/* 2. MAIN CONTENT LAYOUT */}
      <main className="px-6 lg:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* KOLOM KIRI: Informasi Layanan (Selected Service) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <OrderSummaryCard service={service} />
        </div>

        {/* KOLOM KANAN: Pemilihan Tanggal & Waktu */}
        <div className="lg:col-span-7">
          <div className="bg-[#1C1C1E] rounded-3xl p-6 md:p-8 border border-white/5 shadow-xl">
            <h3 className="text-xl md:text-2xl font-bold mb-2">
              Select Date and Time
            </h3>
            <p className="text-xs text-zinc-400 mb-8">
              Pilih tanggal dan jam yang tersedia untuk perawatanmu.
            </p>

            {/* KOMPONEN TANGGAL */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-8">
              {availableDates.map((item) => {
                const isSelected = selectedDate === item.apiDate;
                return (
                  <button
                    key={item.apiDate}
                    type="button"
                    onClick={() => setSelectedDate(item.apiDate)}
                    className={`py-4 rounded-2xl flex flex-col items-center justify-center transition-all border ${
                      isSelected
                        ? "bg-[#E7B481] text-black border-[#E7B481] shadow-lg scale-105"
                        : "bg-[#0F0F0F] text-zinc-400 border-white/5 hover:border-white/20"
                    }`}
                  >
                    <span className="text-[10px] font-medium mb-1">
                      {item.dayName}
                    </span>
                    <span className="text-xl font-bold mb-1">
                      {item.dateNum}
                    </span>
                    <span className="text-[9px]">{item.monthYear}</span>
                  </button>
                );
              })}
            </div>

            {/* KOMPONEN WAKTU */}
            <div className="mb-8">
              {isLoadingSlots ? (
                <p className="text-sm text-zinc-400 p-4 bg-[#0F0F0F] rounded-xl text-center">
                  Mencari jadwal kosong...
                </p>
              ) : availableSlots.length === 0 ? (
                <p className="text-sm text-zinc-400 p-4 bg-[#0F0F0F] rounded-xl text-center">
                  Tidak ada jadwal tersedia untuk tanggal ini.
                </p>
              ) : (
                <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                  {availableSlots.map((slot) => {
                    const isFull = !slot.available || slot.remaining <= 0;
                    const isPast = isTimePassed(selectedDate, slot.time);
                    const isDisabled = isFull || isPast;
                    const isSelected = selectedTime === slot.time;

                    // Potong detik dari backend (misal "09:00:00" -> "09:00")
                    const displayTime = slot.time.slice(0, 5);

                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`py-3.5 rounded-xl text-xs font-bold transition-all border ${
                          isDisabled
                            ? `bg-transparent border-white/5 text-zinc-700 cursor-not-allowed ${
                                isPast ? "line-through" : ""
                              }`
                            : isSelected
                              ? "bg-[#E7B481] text-black border-[#E7B481] shadow-md scale-105 cursor-pointer"
                              : "bg-transparent border-white/10 text-zinc-300 hover:border-white/30 cursor-pointer"
                        }`}
                      >
                        {displayTime}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* NOTES */}
            <div className="mb-8">
              <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">
                Catatan
              </h4>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Maks 100 kata"
                rows={2}
                maxLength={255}
                className="w-full bg-[#0F0F0F] rounded-xl p-4 text-xs text-white border border-white/5 focus:border-[#E7B481] outline-none transition-all resize-none placeholder:text-zinc-600"
              />
            </div>

            {/* TOMBOL CONTINUE */}
            <button
              type="button"
              onClick={handleOrder}
              className="w-full bg-[#E7B481] text-black font-bold text-sm py-4 rounded-xl hover:bg-[#D4A37A] transition-all cursor-pointer"
            >
              Continue
            </button>
            <p className="text-center text-[10px] text-zinc-500 mt-4 font-medium">
              Selected slot is available and ready for checkout.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Booking;
