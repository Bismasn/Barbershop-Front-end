import React, { useState, useEffect } from "react";
import InputField from "../../components/ui/InputField";
import { api } from "../../services/api";

function ManageServices({ services = [], setServices, onOpenMobileMenu }) {
  const [subView, setSubView] = useState("main"); // "main" | "form"
  const [editingId, setEditingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form states
  const [nameInput, setNameInput] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [durationInput, setDurationInput] = useState("");
  const [iconInput, setIconInput] = useState("content_cut");
  const [badgeInput, setBadgeInput] = useState("");

  const iconOptions = [
    { label: "Gunting", value: "content_cut" },
    { label: "Spa / Teratai", value: "spa" },
    { label: "Tetes Air / Cuci", value: "water_drop" },
    { label: "Wajah / Perawatan", value: "face" },
    { label: "Sikat / Kuas", value: "brush" },
    { label: "Rambut / Styling", value: "styler" },
    { label: "Tangan / Kuku", value: "clean_hands" },
    { label: "Kilau / Premium", value: "auto_awesome" },
  ];

  // Ambil daftar layanan terbaru dari database
  const fetchServices = async () => {
    try {
      const response = await api("/services");
      const list = response?.data?.data || response?.data || response;
      setServices(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error("Gagal ambil data dari DB:", error);
    }
  };

  useEffect(() => {
    fetchServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatRupiah = (val) => {
    if (typeof val === "string" && val.includes("Rp")) return val;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const resetForm = () => {
    setNameInput("");
    setPriceInput("");
    setDurationInput("");
    setIconInput("content_cut");
    setBadgeInput("");
  };

  const handleOpenAddForm = () => {
    setEditingId(null);
    resetForm();
    setSubView("form");
  };

  const handleOpenEditForm = (service) => {
    setEditingId(service.id);
    setNameInput(service.name || "");
    setPriceInput(
      service.price ? String(service.price).replace(/[^0-9]/g, "") : "",
    );
    const rawDuration = service.duration_minutes ?? service.duration ?? "";
    setDurationInput(String(rawDuration).replace(/[^0-9]/g, ""));
    setIconInput(service.icon || "content_cut");
    setBadgeInput(service.badge || "");
    setSubView("form");
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!nameInput.trim() || !priceInput) {
      alert("Nama servis dan harga wajib diisi.");
      return;
    }

    const payload = {
      name: nameInput.trim(),
      price: Number(priceInput),
      duration_minutes: Number(durationInput) || 45,
      icon: iconInput,
      badge: badgeInput.trim() || null,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        // Ubah ke /admin/services/${editingId} (ganti "PUT" ke "PATCH" jika route backend pakai PATCH)
        await api(`/admin/services/${editingId}`, {
          method: "PUT",
          body: payload,
        });
      } else {
        // Ubah ke /admin/services
        await api("/admin/services", {
          method: "POST",
          body: payload,
        });
      }

      await fetchServices();
      resetForm();
      setSubView("main");
    } catch (error) {
      console.error("Gagal menyimpan layanan:", error);
      alert(error?.message || "Gagal menyimpan data ke database.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteService = async () => {
    if (!editingId) return;
    if (!window.confirm("Yakin ingin menghapus layanan ini?")) return;

    setIsSaving(true);
    try {
      // Ubah ke /admin/services/${editingId}
      await api(`/admin/services/${editingId}`, { method: "DELETE" });
      setServices((prev) => prev.filter((s) => s.id !== editingId));
      setSubView("main");
    } catch (error) {
      console.error("Gagal menghapus layanan:", error);
      alert(error?.message || "Gagal menghapus data dari database.");
    } finally {
      setIsSaving(false);
    }
  };

  const serviceList = Array.isArray(services) ? services : [];

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        {subView === "form" ? (
          <button
            type="button"
            onClick={() => setSubView("main")}
            className="w-10 h-10 bg-[#2A2A2A] rounded-full flex items-center justify-center border border-white/5 text-zinc-300 hover:text-white cursor-pointer"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden w-12 h-12 bg-[#2A2A2A] rounded-full flex items-center justify-center border border-white/5"
          >
            <span className="material-symbols-outlined text-white">menu</span>
          </button>
        )}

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

      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        {subView === "main"
          ? "Manajemen Servis"
          : editingId
            ? "Edit Services"
            : "Tambah Services"}
      </h1>

      {/* TAMPILAN UTAMA (LIST SERVIS & MENU) */}
      {subView === "main" && (
        <div className="space-y-6">
          {serviceList.map((item) => (
            <div
              key={item.id}
              className="bg-[#242424] p-4 rounded-2xl border border-white/5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-white text-sm truncate">
                    {item.name}
                  </h3>
                  {item.badge && (
                    <span className="shrink-0 whitespace-nowrap text-[9px] leading-none bg-[#E7B481] text-black px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                      {item.badge}
                    </span>
                  )}
                </div>

                <p className="text-xs text-zinc-400 mt-1">
                  {item.duration_minutes
                    ? `${item.duration_minutes} min`
                    : item.duration || "45 min"}
                </p>
                <p className="text-xs font-bold text-[#E7B481] mt-1">
                  {formatRupiah(item.price)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenEditForm(item)}
                className="shrink-0 bg-zinc-700/50 hover:bg-zinc-700 text-zinc-300 px-4 py-1.5 rounded-lg text-xs font-bold transition-all border border-white/10 cursor-pointer"
              >
                Edit
              </button>
            </div>
          ))}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleOpenAddForm}
              className="w-full bg-[#1A1A1A] p-5 rounded-2xl border border-white/5 flex justify-between items-center hover:border-white/20 transition-all text-left cursor-pointer"
            >
              <div>
                <h3 className="font-bold text-white text-sm">
                  Tambah Layanan Baru
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Buat servis atau paket kombo baru
                </p>
              </div>
              <span className="material-symbols-outlined text-zinc-400">
                add
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TAMPILAN FORM (TAMBAH / EDIT) */}
      {subView === "form" && (
        <form
          onSubmit={handleSaveService}
          className="bg-[#1A1A1A] p-5 rounded-3xl border border-white/5 space-y-4"
        >
          <InputField
            label="Nama Servis / Paket Kombo"
            name="name"
            placeholder="Contoh: Paket Kombo (Cut + Spa)"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            required
            disabled={isSaving}
          />

          <InputField
            label="Harga (Rp)"
            name="price"
            type="number"
            placeholder="Contoh: 85000"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            required
            disabled={isSaving}
          />

          <InputField
            label="Durasi Waktu (Menit)"
            name="duration"
            type="number"
            placeholder="Contoh: 45"
            value={durationInput}
            onChange={(e) => setDurationInput(e.target.value)}
            disabled={isSaving}
          />

          <div>
            <label className="block text-[11px] font-semibold text-[#E7B481] uppercase tracking-wider mb-2">
              Ikon
            </label>
            <div className="grid grid-cols-4 gap-2">
              {iconOptions.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  disabled={isSaving}
                  onClick={() => setIconInput(opt.value)}
                  className={`flex flex-col items-center gap-1 py-3 rounded-xl border transition-all cursor-pointer ${
                    iconInput === opt.value
                      ? "border-[#E7B481] bg-[#E7B481]/10 text-[#E7B481]"
                      : "border-white/5 bg-[#2A2A2A] text-zinc-400 hover:border-white/20"
                  }`}
                >
                  <span className="material-symbols-outlined">{opt.value}</span>
                  <span className="text-[10px] leading-tight text-center">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <InputField
            label="Badge (Opsional)"
            name="badge"
            placeholder="Contoh: Best Seller"
            value={badgeInput}
            onChange={(e) => setBadgeInput(e.target.value)}
            disabled={isSaving}
          />

          <div className="flex gap-3 pt-2">
            {editingId && (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleDeleteService}
                className="bg-red-500/10 text-red-500 font-bold py-3.5 px-5 rounded-2xl hover:bg-red-500/20 transition-all text-sm border border-red-500/20 cursor-pointer disabled:opacity-50"
              >
                Hapus
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 bg-[#E7B481] text-black font-bold py-3.5 rounded-2xl hover:bg-[#d4a270] transition-all text-sm cursor-pointer disabled:opacity-50"
            >
              {isSaving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : "+ Tambah Paket"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default ManageServices;
