import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import SuccessModal from "../../components/modal/SuccessModal";
import { BackButton } from "../../components/ui/BackButton";

const PAID_STATUS = ["settlement", "capture"];
const DEAD_STATUS = ["expire", "cancel", "deny", "failure"];

const DRAFT_KEY = "bs_booking_draft";
const readDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
  } catch {
    return null;
  }
};

function BookingDetail({
  onBack,
  onConfirmSuccess,
  onGoToHistory,
  service,
  bookingData,
  initialReservationId,
}) {
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // --- state QRIS ---
  const [reservationId, setReservationId] = useState(
    initialReservationId ?? null,
  );
  const [payment, setPayment] = useState(null);
  const [reservation, setReservation] = useState(null);
  const [isResumed, setIsResumed] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [now, setNow] = useState(Date.now());

  const skipLoadRef = useRef(false);
  const pollTickRef = useRef(0);

  // ponytail: draft di sessionStorage, biar F5 nggak bikin form kosong -> 422.
  // Ceiling: hilang kalau tab ditutup. Upgrade ke /booking-detail/:serviceId kalau perlu shareable.
  const [draft] = useState(readDraft);
  service = service ?? draft?.service ?? null;
  bookingData = bookingData ?? draft?.bookingData ?? null;
  const isMissing =
    !initialReservationId &&
    (!service?.id || !bookingData?.date || !bookingData?.time);

  useEffect(() => {
    if (service?.id && bookingData?.date && bookingData?.time) {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ service, bookingData }),
      );
    }
  }, [service, bookingData]);

  const user = JSON.parse(localStorage.getItem("user") || "{}") || {
    name: "Bisma",
  };

  const rawPrice = service?.price || 25000;
  const totalPrice = rawPrice;

  // --- status turunan dari backend ---
  const txStatus = payment?.transaction_status;
  const isPaid =
    payment?.is_paid === true ||
    PAID_STATUS.includes(txStatus) ||
    reservation?.payment_status === "Paid";
  const isExpired =
    !isPaid && (payment?.is_expired === true || DEAD_STATUS.includes(txStatus));
  const hasPayment = Boolean(payment);
  const isCancelled =
    reservation?.status === "Cancelled" || reservation?.status === "Canceled";

  // 0. Guard: kalau sudah ada reservasi pending untuk service+tanggal yang sama,
  //    jangan bikin reservasi baru - pakai yang lama (cegah double booking).
  useEffect(() => {
    let alive = true;
    const checkExisting = async () => {
      // Datang dari riwayat: id reservasi sudah pasti, nggak perlu nebak.
      if (initialReservationId) {
        setIsChecking(false);
        return;
      }
      if (!service?.id || !bookingData?.date) {
        setIsChecking(false);
        return;
      }
      try {
        const res = await api("/reservations", {
          params: {
            service_id: service.id,
            booking_date: bookingData.date,
            payment_status: "Pending",
            per_page: 5,
          },
        });
        const body = res?.data ?? res;
        const list = body?.data ?? body ?? [];
        const mine = Array.isArray(list)
          ? list.find((r) => r.user_id === user?.id)
          : null;
        if (alive && mine?.id) {
          setReservationId(mine.id);
          setIsResumed(true);
        }
      } catch (e) {
        console.error("Cek reservasi existing gagal:", e.message);
      } finally {
        if (alive) setIsChecking(false);
      }
    };
    checkExisting();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service?.id, bookingData?.date, initialReservationId]);

  // 1. Reservasi sudah diketahui -> tarik QRIS terakhir yang tersimpan di backend.
  useEffect(() => {
    if (!reservationId) return;
    if (skipLoadRef.current) {
      skipLoadRef.current = false;
      return;
    }
    let alive = true;
    (async () => {
      try {
        const res = await api(`/reservations/${reservationId}/payments/qris`);
        const data = res?.data ?? res;
        if (!alive) return;
        if (data?.payment) {
          setPayment(data.payment);
          setReservation(data.reservation ?? null);
          setNow(Date.now());
        }
      } catch (e) {
        if (alive) setErrorMsg("Gagal memuat QRIS. Coba refresh halaman.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [reservationId]);

  // 2. Polling tiap 4 detik. Tiap 6x (~24s) pakai ?refresh=1 supaya backend
  //    ikut menanyakan Midtrans (penyelamat kalau webhook lokal belum jalan).
  useEffect(() => {
    if (!reservationId || !hasPayment || isPaid || isExpired || isCancelled)
      return;
    const timer = setInterval(async () => {
      pollTickRef.current += 1;
      const useRefresh = pollTickRef.current % 6 === 0;
      try {
        const res = await api(
          `/reservations/${reservationId}/payments/qris${useRefresh ? "?refresh=1" : ""}`,
        );
        const data = res?.data ?? res;
        if (data?.payment) setPayment(data.payment);
        if (data?.reservation) setReservation(data.reservation);
      } catch (e) {
        // diam: error polling sesaat bukan alasan ngeganggu user
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [reservationId, hasPayment, isPaid, isExpired, isCancelled]);

  // 3. Detak lokal untuk countdown ke expiry_time.
  useEffect(() => {
    if (!payment?.expiry_time) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [payment?.expiry_time]);

  const timeLeft = payment?.expiry_time
    ? Math.max(
        0,
        Math.floor((new Date(payment.expiry_time).getTime() - now) / 1000),
      )
    : 900;

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const formatRupiah = (number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    })
      .format(number)
      .replace("IDR", "Rp ");

  const getInitials = (name) => {
    if (!name) return "BS";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  const basePayload = {
    service_id: service?.id,
    booking_date: bookingData?.date,
    booking_time: bookingData?.time,
    notes: bookingData?.notes || "",
  };

  // POST /payments/qris (bikin reservasi dulu kalau belum ada).
  const startQris = async () => {
    if (isCancelled) {
      setErrorMsg("Reservasi ini sudah dibatalkan. Buat reservasi baru.");
      return;
    }
    if (isMissing) {
      setErrorMsg(
        "Data booking hilang. Balik ke daftar layanan dan pilih jadwal lagi.",
      );
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      let id = reservationId;
      if (!id) {
        const res = await api("/reservations", {
          method: "POST",
          body: { ...basePayload, payment_method: "QRIS" },
        });
        const body = res?.data ?? res;
        id =
          body?.id ??
          body?.data?.id ??
          body?.reservation?.id ??
          body?.data?.reservation?.id;
        if (!id) throw new Error("Reservasi dibuat tapi ID tidak ditemukan.");
        skipLoadRef.current = true;
        setReservationId(id);
        setIsResumed(false);
      }

      const qres = await api(`/reservations/${id}/payments/qris`, {
        method: "POST",
      });
      const data = qres?.data ?? qres;
      if (!data?.payment) throw new Error("Respons QRIS kosong dari server.");

      setPayment(data.payment);
      setReservation(data.reservation ?? null);
      setNow(Date.now());
      pollTickRef.current = 0;
    } catch (e) {
      const msg = e?.message || "Gagal membuat QRIS.";
      if (/lunas|paid/i.test(msg)) {
        setErrorMsg("Reservasi ini sudah lunas. Buka riwayat untuk melihat.");
      } else if (/konfigurasi|503/i.test(msg)) {
        setErrorMsg("Pembayaran QRIS belum dikonfigurasi di server.");
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCashOrder = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      await api("/reservations", {
        method: "POST",
        body: { ...basePayload, payment_method: "CASH" },
      });
      setIsModalOpen(true);
    } catch (e) {
      setErrorMsg(e?.message || "Gagal menyimpan booking.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = () => {
    if (paymentMethod === "CASH") return handleCashOrder();
    if (isPaid) return onConfirmSuccess ? onConfirmSuccess() : undefined;
    return startQris();
  };

  const handleSelectPaymentMethod = (method) => {
    setPaymentMethod(method);
    setErrorMsg("");
  };

  const modalSummaryData = {
    customerName: user?.name || "Pelanggan",
    serviceName: service?.name || "Hair Wash and massage",
    price: formatRupiah(totalPrice),
    duration: `${service?.duration_minutes || 30} min`,
    date: bookingData?.date || "25 Oct 2026",
    time: bookingData?.time || "09:00",
  };

  const buttonLabel = () => {
    if (isLoading) return "Processing...";
    if (isCancelled) return "Reservasi dibatalkan";
    if (paymentMethod === "CASH") return "Confirm payment";
    if (isPaid) return "Lihat Reservasi";
    if (isExpired) return "Buat QR Baru";
    if (hasPayment) return "Menunggu pembayaran...";
    return "Confirm payment";
  };

  const buttonDisabled =
    isLoading ||
    isCancelled ||
    (paymentMethod === "QRIS" && hasPayment && !isPaid && !isExpired);

  const statusLabel = () => {
    if (isCancelled) return "Cancelled";
    if (paymentMethod === "CASH") return "Ready";
    if (isPaid) return "Paid";
    if (isExpired) return "Expired";
    if (hasPayment) return "Waiting";
    return "Ready";
  };

  return (
    <>
      {isChecking && (
        <div className="min-h-screen bg-[#111113] text-white flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#E7B481] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!isChecking && isMissing && (
        <div className="min-h-screen bg-[#111113] text-white flex items-center justify-center p-6">
          <div className="bg-[#18181b] border border-zinc-800/80 rounded-2xl p-6 max-w-sm w-full flex flex-col gap-4 text-center items-center">
            <div className="w-14 h-14 rounded-full bg-amber-500/15 flex items-center justify-center">
              <span className="material-symbols-outlined text-amber-400 !text-2xl">
                restart_alt
              </span>
            </div>
            <div>
              <h2 className="font-bold text-base text-white">
                Data booking tidak ditemukan
              </h2>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                Halaman ke-refresh atau dibuka langsung, jadi layanan dan
                jadwalnya hilang. Pilih layanan lagi, ya.
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="w-full bg-[#E7B481] text-black font-bold py-3 rounded-xl text-xs hover:bg-[#d4a270] cursor-pointer"
            >
              Pilih layanan
            </button>
          </div>
        </div>
      )}

      {!isChecking && !isMissing && (
        <div className="min-h-screen bg-[#111113] text-white font-sans p-4 px-6 md:p-8 flex flex-col justify-between">
          <div className="w-full max-w-5xl mx-auto flex flex-col gap-6">
            {/* TOP BAR / HEADER */}
            <div className="w-full flex items-center justify-between pb-2 border-b border-zinc-800/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#E7B481] rounded-lg flex items-center justify-center text-black font-extrabold text-xs tracking-wider">
                  BS
                </div>
                <span className="font-extrabold text-base tracking-wider text-white uppercase">
                  BARBERSHOP
                </span>
              </div>
              <BackButton onClick={onBack} className="w-auto" />
            </div>

            {isResumed && (
              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-xl px-4 py-2.5">
                Kamu punya reservasi pending untuk layanan &amp; tanggal ini.
                QRIS-nya dilanjutkan di bawah - tidak membuat reservasi baru.
              </div>
            )}

            {errorMsg && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg("")}
                  className="text-red-300/70 hover:text-red-200 cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>
            )}

            {/* KONTEN UTAMA 2 KOLOM */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* KOLOM KIRI: ORDER SUMMARY */}
              <div className="bg-[#18181b] border border-zinc-800/80 rounded-2xl p-5 flex flex-col gap-5">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Order summary
                  </h2>
                  <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                    Review the selected service, customer, and appointment
                    details before payment.
                  </p>
                </div>

                {/* CUSTOMER CARD */}
                <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-2 uppercase tracking-wider">
                    Customer
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#E7B481] text-black font-bold flex items-center justify-center text-xs">
                      {getInitials(user.name)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">
                        {user.name}
                      </h4>
                      <p className="text-xs text-zinc-400">Existing customer</p>
                    </div>
                  </div>
                </div>

                {/* SELECTED SERVICE CARD */}
                <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-2 uppercase tracking-wider">
                    Selected service
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#E7B481] text-black font-bold flex items-center justify-center text-xs">
                      {getInitials(service?.name || "Hair Wash")}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">
                        {service?.name || "Hair Wash and massage"}
                      </h4>
                      <p className="text-xs text-zinc-400">
                        {formatRupiah(totalPrice)} •{" "}
                        {service?.duration_minutes || 30} min
                      </p>
                    </div>
                  </div>
                </div>

                {/* APPOINTMENT CARD */}
                <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-2 uppercase tracking-wider">
                    Appointment
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#E7B481] text-black font-bold flex items-center justify-center text-xs">
                      {bookingData?.date
                        ? bookingData.date.split("-")[2] || "25"
                        : "25"}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">
                        {bookingData?.date || "25 Oct 2026"} •{" "}
                        {bookingData?.time || "09:00"}
                      </h4>
                      <p className="text-xs text-zinc-400">Scheduled booking</p>
                    </div>
                  </div>
                </div>

                {/* CUSTOMER NOTE CARD */}
                {bookingData?.notes && (
                  <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                    <span className="text-[10px] text-zinc-500 font-semibold block mb-2 uppercase tracking-wider">
                      Customer Note
                    </span>
                    <p className="text-sm text-zinc-300 leading-relaxed italic">
                      "{bookingData.notes}"
                    </p>
                  </div>
                )}

                {/* TOTAL PRICE ROW */}
                <div className="flex items-center justify-between pt-2">
                  <span className="font-bold text-sm text-white">Total</span>
                  <span className="font-extrabold text-base text-white">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                {/* PAYMENT NOTE */}
                <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-1 uppercase tracking-wider">
                    Payment note
                  </span>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Datang 10 menit sebelum jadwal reservasi. Tunjukkan bukti
                    pembayaran saat tiba di barbershop.
                  </p>
                </div>
              </div>

              {/* KOLOM KANAN: PAYMENT */}
              <div className="bg-[#18181b] border border-zinc-800/80 rounded-2xl p-5 flex flex-col gap-5">
                <div>
                  <h2 className="text-lg font-bold text-white">Payment</h2>
                  <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                    Select QRIS and confirm the transaction for {user.name}'s
                    appointment.
                  </p>
                </div>

                {/* TOGGLE METODE PEMBAYARAN */}
                <div>
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-2 uppercase tracking-wider">
                    Payment method
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectPaymentMethod("QRIS")}
                      disabled={hasPayment || isLoading}
                      className={`px-5 py-2 rounded-lg font-bold text-xs transition-all ${
                        paymentMethod === "QRIS"
                          ? "bg-[#E7B481] text-black"
                          : "bg-[#27272a] text-zinc-400 hover:text-white"
                      } ${
                        hasPayment || isLoading
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                    >
                      QRIS
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPaymentMethod("CASH")}
                      disabled={hasPayment || isLoading}
                      className={`px-5 py-2 rounded-lg font-bold text-xs transition-all ${
                        paymentMethod === "CASH"
                          ? "bg-[#E7B481] text-black"
                          : "bg-[#27272a] text-zinc-400 hover:text-white"
                      } ${
                        hasPayment || isLoading
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                    >
                      Cash
                    </button>
                  </div>
                </div>

                {/* PAYMENT CONTENT CONTAINER */}
                {paymentMethod === "QRIS" ? (
                  <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-4 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">
                        QRIS payment
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          isPaid
                            ? "text-emerald-400 bg-emerald-500/10"
                            : isExpired
                              ? "text-red-400 bg-red-500/10"
                              : "text-amber-500 bg-amber-500/10"
                        }`}
                      >
                        {statusLabel()}
                      </span>
                    </div>

                    {/* 1. Belum ada QR */}
                    {!hasPayment && !isPaid && (
                      <div className="flex flex-col items-center py-6 gap-2 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#27272a] flex items-center justify-center">
                          <span className="material-symbols-outlined text-[#E7B481] !text-2xl">
                            qr_code_2
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed max-w-[240px]">
                          QR dibuat otomatis setelah kamu menekan{" "}
                          <span className="text-zinc-200 font-semibold">
                            Confirm payment
                          </span>
                          . Masa berlaku 15 menit. Nota akan dikirim ke email
                          setelah pembayaran berhasil.
                        </p>
                      </div>
                    )}

                    {/* 2. Sudah lunas */}
                    {isPaid && (
                      <div className="flex flex-col items-center py-6 gap-2 text-center">
                        <div className="w-14 h-14 rounded-full bg-emerald-500/15 flex items-center justify-center">
                          <span className="material-symbols-outlined text-emerald-400 !text-2xl">
                            check
                          </span>
                        </div>
                        <p className="text-sm font-bold text-emerald-400">
                          Pembayaran diterima
                        </p>
                        <p className="text-xs text-zinc-300 max-w-[240px]">
                          Pembayaran berhasil, nota sudah dikirim ke email kamu.
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono">
                          {payment?.order_id || "-"}
                        </p>
                      </div>
                    )}

                    {/* Dibatalkan */}
                    {isCancelled && (
                      <div className="flex flex-col items-center py-6 gap-2 text-center">
                        <div className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center">
                          <span className="material-symbols-outlined text-red-400 !text-2xl">
                            block
                          </span>
                        </div>
                        <p className="text-sm font-bold text-red-400">
                          Reservasi dibatalkan
                        </p>
                        {reservation?.cancellation_reason && (
                          <p className="text-[11px] text-zinc-400 max-w-[240px]">
                            Alasan: {reservation.cancellation_reason}
                          </p>
                        )}
                        <p className="text-[11px] text-zinc-500 max-w-[240px]">
                          QR lama tidak bisa dipakai. Buat reservasi baru dari
                          daftar layanan.
                        </p>
                      </div>
                    )}

                    {/* QR aktif */}
                    {hasPayment && !isPaid && !isExpired && !isCancelled && (
                      <div className="flex flex-col items-center py-2">
                        <div className="bg-white p-3 rounded-2xl shadow-lg border-2 border-zinc-200">
                          {payment?.qr_url ? (
                            <img
                              src={payment.qr_url}
                              alt="QRIS Barbershop"
                              className="w-44 h-44 object-contain"
                            />
                          ) : (
                            <div className="w-44 h-44 flex items-center justify-center text-[10px] text-zinc-500 text-center px-2">
                              qr_url tidak ada di respons backend.
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-3 text-center">
                          Scan pakai aplikasi e-wallet atau m-banking.
                        </p>

                        <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-400 font-medium">
                          <span className="material-symbols-outlined !text-sm">
                            timer
                          </span>
                          <span>Batas waktu: {formatTime(timeLeft)}</span>
                        </div>

                        {payment?.qr_url && (
                          <a
                            href={payment.qr_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 text-[11px] text-[#E7B481] hover:underline font-semibold"
                          >
                            Download QRIS
                          </a>
                        )}

                        <p className="text-[10px] text-zinc-500 mt-2 font-mono">
                          {payment?.order_id}
                        </p>
                      </div>
                    )}

                    {/* Kedaluwarsa */}
                    {isExpired && (
                      <div className="flex flex-col items-center py-6 gap-2 text-center">
                        <div className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center">
                          <span className="material-symbols-outlined text-red-400 !text-2xl">
                            timer_off
                          </span>
                        </div>
                        <p className="text-sm font-bold text-red-400">
                          QR kedaluwarsa
                        </p>
                        <p className="text-[11px] text-zinc-400 max-w-[220px]">
                          Klik "Buat QR Baru" untuk membuat kode pembayaran
                          baru.
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 text-xs">
                      <span className="text-zinc-400">Amount</span>
                      <span className="font-bold text-white">
                        {formatRupiah(payment?.amount ?? totalPrice)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-4 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">
                        Bayar di tempat
                      </span>
                      <span className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">
                        Ready
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs py-2">
                      <span className="text-zinc-400">Amount</span>
                      <span className="font-bold text-white">
                        {formatRupiah(totalPrice)}
                      </span>
                    </div>
                  </div>
                )}

                {/* CONFIRMATION CARD */}
                <div className="bg-[#111113] border border-zinc-800/60 rounded-xl p-3.5">
                  <span className="text-[10px] text-zinc-500 font-semibold block mb-1 uppercase tracking-wider">
                    {paymentMethod === "QRIS"
                      ? "CONFIRMATION"
                      : "PAYMENT METHOD"}
                  </span>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {paymentMethod === "QRIS"
                      ? isPaid
                        ? "Pembayaran berhasil, nota sudah dikirim ke email kamu. Reservasi otomatis berstatus Confirmed."
                        : "Scan QRIS lalu tunggu konfirmasi otomatis. Nota akan dikirim ke email setelah pembayaran berhasil."
                      : "Bayar di kasir Barbershop saat waktu booking tiba. Nota akan langsung dikirim ke email kamu setelah konfirmasi."}
                  </p>
                </div>

                {/* CONFIRM BUTTON */}
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={buttonDisabled}
                  className={`w-full font-bold py-3.5 rounded-xl transition-all text-xs tracking-wide shadow-md ${
                    buttonDisabled
                      ? "bg-[#E7B481]/50 text-black/50 cursor-wait"
                      : "bg-[#E7B481] text-black hover:bg-[#d4a270] active:scale-[0.99] cursor-pointer"
                  }`}
                >
                  {buttonLabel()}
                </button>

                <button
                  type="button"
                  onClick={onGoToHistory}
                  className="w-full text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  Lihat riwayat reservasi
                </button>
              </div>
            </div>
          </div>

          {/* SUCCESS MODAL (khusus CASH) */}
          <SuccessModal
            isOpen={isModalOpen}
            data={modalSummaryData}
            onDashboard={() => {
              setIsModalOpen(false);
              if (onConfirmSuccess) {
                onConfirmSuccess();
              } else if (onBack) {
                onBack();
              }
            }}
            onHistory={() => {
              setIsModalOpen(false);
              if (onGoToHistory) onGoToHistory();
              else navigate("/riwayat");
            }}
          />
        </div>
      )}
    </>
  );
}

export default BookingDetail;
