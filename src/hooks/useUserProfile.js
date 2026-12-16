import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../services/api";

export function useUserProfile(onViewDetails) {
  const location = useLocation();

  const [userName, setUserName] = useState("User");
  const [userInitial, setUserInitial] = useState("U");

  const [reservations, setReservations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(
    location.state?.activeTab || "All bookings",
  );

  // 1. Fetch riwayat reservasi
  const fetchMyReservations = async () => {
    try {
      const response = await api("/my-reservations");
      const resData = response?.data?.data || response?.data || response;
      setReservations(Array.isArray(resData) ? resData : []);
    } catch (error) {
      console.error("Gagal mengambil riwayat pesanan:", error);
      setReservations([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        const name = parsedUser.name || "User";
        setUserName(name);
        setUserInitial(name.substring(0, 1).toUpperCase());
      } catch (error) {
        console.error("Gagal membaca data user");
      }
    }

    fetchMyReservations();
  }, []);

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }
  }, [location.state]);

  // 2. Handler Pembatalan Reservasi
  const handleCancelReservation = async (item) => {
    const reasonInput = window.prompt(
      "Alasan pembatalan (opsional, maks 255 karakter):",
      "",
    );
    if (reasonInput === null) return;
    const reason = reasonInput.trim().slice(0, 255);

    if (!window.confirm("Batalkan reservasi ini?")) return;

    try {
      const res = await api(`/my-reservations/${item.id}/cancel`, {
        method: "POST",
        body: reason ? { reason } : {},
      });
      const body = res?.data ?? res;
      const payload = body?.data ?? body;
      const pc = payload?.payment_cancellation;

      if (pc === "cancel_requested") {
        alert(
          "Reservasi dibatalkan dan notifikasi dikirim ke email kamu. QR lama gagal dibatalkan di Midtrans — JANGAN dibayar, akan kedaluwarsa sendiri.",
        );
      } else {
        alert(
          body?.message ||
            "Reservasi berhasil dibatalkan. Bukti pembatalan telah dikirim ke email kamu.",
        );
      }
      fetchMyReservations();
    } catch (error) {
      const status = error?.status;
      const message = error?.message || "Terjadi kesalahan.";

      if (status === 409) {
        alert(`${message}\n\nReservasi dimuat ulang sebagai sudah dibayar.`);
        fetchMyReservations();
        return;
      }
      if (status === 429) {
        alert("Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.");
        return;
      }
      alert(`Gagal membatalkan: ${message}`);
    }
  };

  // 3. Handler View details -> lempar objek reservasi ke App
  const handleViewDetails = (item) => {
    if (!onViewDetails) {
      console.warn("onViewDetails belum di-wire di App.jsx");
      return;
    }
    onViewDetails(item);
  };

  // Helper pemformatan
  const formatRupiah = (angka) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(angka || 0);
  };

  const formatTime = (timeStr) => {
    return timeStr ? timeStr.slice(0, 5) : "";
  };

  const reservationsList = Array.isArray(reservations) ? reservations : [];

  const isPastBooking = (item) => {
    const raw = `${item.booking_date || ""}T${(item.booking_time || "00:00").slice(0, 5)}`;
    const when = new Date(raw);
    return !Number.isNaN(when.getTime()) && when < new Date();
  };

  const viewStatus = (item) => {
    const st = item.status || "";
    if (st === "Pending" || st === "Cancelled" || st === "Canceled") return st;
    if (st === "Completed") return "Completed";
    if (st === "Confirmed") return isPastBooking(item) ? "Completed" : st;
    return st;
  };

  // Filter logika berdasarkan tab yang aktif
  const filteredBookings = reservationsList.filter((item) => {
    const status = viewStatus(item);
    if (activeTab === "All bookings") return true;
    if (activeTab === "Upcoming") {
      return (
        status === "Confirmed" || (status === "Pending" && !isPastBooking(item))
      );
    }
    if (activeTab === "Completed") return viewStatus(item) === "Completed";
    if (activeTab === "Pending") return viewStatus(item) === "Pending";
    if (activeTab === "Cancelled") return viewStatus(item) === "Cancelled";
    return true;
  });

  const tabs = [
    "All bookings",
    "Upcoming",
    "Completed",
    "Pending",
    "Cancelled",
  ];

  // Kembalikan semua state, data terfilter, handler, dan helper untuk JSX
  return {
    userName,
    userInitial,
    reservations,
    filteredBookings,
    isLoading,
    activeTab,
    setActiveTab,
    tabs,
    viewStatus,
    formatRupiah,
    formatTime,
    handleCancelReservation,
    handleViewDetails,
    fetchMyReservations,
  };
}
