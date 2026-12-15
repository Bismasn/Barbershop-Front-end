import { useState, useEffect, useRef } from "react";
import { api } from "../services/api";

export function useReservasi() {
  const scrollRef = useRef(null);
  const dragState = useRef({ isDown: false, startX: 0, scrollLeft: 0 });

  const [upcomingVisit, setUpcomingVisit] = useState(null);
  const [isLoadingVisit, setIsLoadingVisit] = useState(true);

  // Taruh di luar useEffect agar bisa diakses oleh return
  const fetchUpcomingVisit = async () => {
    try {
      setIsLoadingVisit(true);
      const res = await api("/my-reservations");
      const daftarReservasi = res?.data?.data || [];

      const reservasiAktif = daftarReservasi.find(
        (item) => item.status === "Pending" || item.status === "Confirmed",
      );

      setUpcomingVisit(reservasiAktif || null);
    } catch (error) {
      console.error("Gagal mengambil data reservasi aktif:", error);
    } finally {
      setIsLoadingVisit(false);
    }
  };

  useEffect(() => {
    fetchUpcomingVisit();
  }, []);

  const handleMouseDown = (e) => {
    if (!scrollRef.current) return;
    dragState.current.isDown = true;
    scrollRef.current.classList.add("cursor-grabbing");
    dragState.current.startX = e.pageX - scrollRef.current.offsetLeft;
    dragState.current.scrollLeft = scrollRef.current.scrollLeft;
  };

  const handleMouseLeave = () => {
    dragState.current.isDown = false;
    scrollRef.current?.classList.remove("cursor-grabbing");
  };

  const handleMouseUp = () => {
    dragState.current.isDown = false;
    scrollRef.current?.classList.remove("cursor-grabbing");
  };

  const handleMouseMove = (e) => {
    if (!dragState.current.isDown || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 2;
    scrollRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  };

  return {
    scrollRef,
    upcomingVisit,
    isLoadingVisit,
    fetchUpcomingVisit,
    handleMouseDown,
    handleMouseLeave,
    handleMouseUp,
    handleMouseMove,
  };
}
