import React, { useState, useEffect } from "react";
import { api } from "../../services/api";

export default function AdminHistory({ setIsMobileMenuOpen, stats }) {
  const [historyData, setHistoryData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const res = await api("/admin/reservations?per_page=200");
      const list = res?.data?.data || res?.data || [];

      // Riwayat = reservasi yang sudah dibayar
      setHistoryData(
        list.filter(
          (r) => r.payment_status === "Paid" || r.status === "Completed",
        ),
      );
    } catch (error) {
      console.error("Gagal memuat riwayat:", error.message);
      setHistoryData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <div className="space-y-6 w-full max-w-2xl mx-auto">
      <header className="flex items-center justify-between w-full mb-8">
        <div className="w-full flex justify-between items-center mb-6">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden w-11 h-11 bg-[#2A2A2A] rounded-full flex items-center justify-center border border-white/5"
          >
            <span className="material-symbols-outlined text-white">menu</span>
          </button>
          <div className="flex items-center gap-3 bg-[#1A1A1A] p-2 pr-5 rounded-full border border-white/5 ml-auto">
            <div className="w-10 h-10 bg-[#E7B481] rounded-full flex items-center justify-center text-black font-bold text-sm">
              AB
            </div>
            <div className="text-right">
              <p className="font-bold text-xs text-white">Admin Bisma</p>
              <p className="text-[10px] text-zinc-400">Manager</p>
            </div>
          </div>
        </div>
      </header>

      {/* 1. KARTU TOTAL PENJUALAN */}
      <div className="bg-[#1A1A1A] border border-white/5 rounded-3xl p-6">
        <div className="flex items-center justify-between text-zinc-400 mb-1">
          <span className="text-xs font-medium">Total Penjualan</span>
          <div className="w-9 h-9 rounded-xl bg-[#2A2A2A] flex items-center justify-center text-[#E7B481]">
            <span className="material-symbols-outlined !text-[20px]">
              account_balance_wallet
            </span>
          </div>
        </div>

        <h2 className="text-3xl font-extrabold text-white mb-4">
          Rp{" "}
          {Number(stats?.totalSales || 0).toLocaleString("id-ID", {
            maximumFractionDigits: 0,
          })}
        </h2>

        <button className="bg-[#22C55E] hover:bg-[#16A34A] text-black font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer">
          Export Data
        </button>
      </div>

      {/* 2. HEADER RIWAYAT */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="text-base font-bold text-white">Riwayat Reservasi</h3>
        <span className="text-xs text-zinc-400">
          {historyData.length} reservasi
        </span>
      </div>

      {/* 3. DAFTAR RIWAYAT */}
      {isLoading ? (
        <div className="text-center py-8 text-zinc-500">Memuat riwayat...</div>
      ) : historyData.length === 0 ? (
        <div className="text-center py-8 text-zinc-500 bg-[#1A1A1A] rounded-2xl border border-white/5">
          Belum ada reservasi yang dibayar.
        </div>
      ) : (
        <div className="space-y-3">
          {historyData.map((item) => (
            <div
              key={item.id}
              className="bg-[#1A1A1A] border border-white/5 rounded-2xl p-5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-base">
                  {item.customer_name || item.user?.name || "Customer"}
                </h4>
                <span className="bg-[#166534]/50 text-[#4ADE80] text-[11px] font-bold px-3 py-1 rounded-full border border-[#22C55E]/20">
                  {item.payment_status || "Paid"}
                </span>
              </div>

              <p className="text-xs text-zinc-400">
                {item.booking_date || item.date || "-"}
              </p>

              <p className="text-sm text-zinc-300 font-medium my-1">
                {item.service_name || item.service?.name || "Services"}
              </p>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-zinc-500">
                  {item.status === "Completed" ? "Selesai" : item.status}
                </span>
                <span className="bg-[#2A2A2A] text-zinc-300 text-xs px-4 py-1.5 rounded-xl">
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
