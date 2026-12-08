import React, { useState, useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { api } from "./services/api";
import Home from "./pages/user/Home";
import SignUpUser from "./pages/user/SignUpUser";
import Login from "./pages/user/Login";
import UserProfile from "./pages/user/UserProfile";
import Reservasi from "./pages/user/Reservasi";
import Booking from "./pages/user/Booking";
// import PaymentQris from "./pages/user/PaymentGateway";
import BookingDetail from "./pages/user/BookingDetail";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ResetPassword from "./pages/user/ResetPassword";
import { servicesData } from "./data/servicesData";

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [userRole, setUserRole] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const [selectedService, setSelectedService] = useState(null);
  const [bookingInfo, setBookingInfo] = useState(null);
  const [services, setServices] = useState([]);
  const [activeReservationId, setActiveReservationId] = useState(null);

  // Helper agar panggilan onNavigate("nama-halaman") lama tetap jalan
  const handleNavigate = (page) => {
    if (page === "home") return navigate("/");
    if (page === "admin-dashboard") return navigate("/admin/dashboard");
    return navigate(`/${page}`);
  };

  // 1. Cek Sesi Login Otomatis
  useEffect(() => {
    const checkSession = () => {
      const token = localStorage.getItem("token");
      const userString = localStorage.getItem("user");

      if (token && userString) {
        try {
          const user = JSON.parse(userString);
          setUserRole(user.role);

          if (user.role === "admin") {
            if (!location.pathname.startsWith("/admin")) {
              navigate("/admin/dashboard", { replace: true });
            }
          } else {
            // Jika user sudah login tapi buka home/login/signup, arahkan ke reservasi
            if (["/", "/login", "/signup"].includes(location.pathname)) {
              navigate("/reservasi", { replace: true });
            }
          }
        } catch (error) {
          console.error("Sesi tidak valid:", error);
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUserRole(null);
          if (!location.pathname.includes("/reset-password")) {
            navigate("/", { replace: true });
          }
        }
      } else {
        setUserRole(null);
        // Cegah akses ke halaman admin atau profil jika belum login
        if (
          location.pathname.startsWith("/admin") ||
          location.pathname === "/profile"
        ) {
          navigate("/", { replace: true });
        }
      }

      setIsCheckingSession(false);
    };

    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Fetch Data Services
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await api("/services");
        if (response?.data) setServices(response.data);
      } catch (error) {
        console.error("Gagal memuat layanan:", error);
        setServices(servicesData);
      }
    };
    fetchServices();
  }, []);

  // Handler Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUserRole(null);
    navigate("/", { replace: true });
  };

  // Tampilan Loading saat Cek Sesi
  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <p className="text-[#E7B481] text-sm font-bold tracking-widest uppercase">
          Loading Studio...
        </p>
      </div>
    );
  }

  return (
    <Routes>
      {/* ================= RUTE USER ================= */}
      <Route
        path="/"
        element={
          <Home
            onNavigate={handleNavigate}
            onLogin={() => navigate("/login")}
          />
        }
      />

      <Route
        path="/login"
        element={
          <Login
            onBack={() => navigate("/")}
            onNavigateToSignUp={() => navigate("/signup")}
            onLoginSuccess={(role) => {
              setUserRole(role);
              if (role === "admin") {
                navigate("/admin/dashboard");
              } else {
                navigate("/reservasi");
              }
            }}
          />
        }
      />

      <Route
        path="/reset-password"
        element={
          <ResetPassword onDone={() => navigate("/login", { replace: true })} />
        }
      />

      <Route
        path="/signup"
        element={
          <SignUpUser
            onBack={() => navigate("/")}
            onNavigateToLogin={() => navigate("/login")}
            onSignUpSuccess={() => {
              setUserRole("user");
              navigate("/reservasi");
            }}
          />
        }
      />

      <Route
        path="/profile"
        element={
          <UserProfile
            onBack={() => navigate(-1)}
            onLogout={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              navigate("/login");
            }}
            onViewDetails={(item) => {
              setSelectedService({
                id: item.service_id ?? item.service?.id,
                name: item.service?.name || item.service_name || "Layanan",
                price: item.total_price ?? item.service?.price ?? 0,
                duration_minutes: item.service?.duration_minutes ?? 30,
              });
              setBookingInfo({
                date: item.booking_date,
                time: (item.booking_time || "").slice(0, 5),
                notes: item.notes || "",
              });
              setActiveReservationId(item.id);
              navigate("/booking-detail");
            }}
          />
        }
      />

      <Route
        path="/reservasi"
        element={
          <Reservasi
            services={services}
            onBack={() => navigate("/")}
            onNavigate={(page, serviceData) => {
              if (serviceData) setSelectedService(serviceData);
              handleNavigate(page);
            }}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/booking"
        element={
          <Booking
            onBack={() => navigate("/reservasi")}
            service={selectedService}
            onProceed={(data) => {
              setBookingInfo(data);
              navigate("/booking-detail");
            }}
          />
        }
      />

      <Route
        path="/booking-detail"
        element={
          <BookingDetail
            initialReservationId={activeReservationId}
            service={selectedService}
            bookingData={bookingInfo}
            onBack={() => {
              setActiveReservationId(null);
              navigate(-1);
            }}
            onConfirmSuccess={() => {
              setActiveReservationId(null);
              setSelectedService(null);
              setBookingInfo(null);
              navigate("/reservasi");
            }}
            onGoToHistory={() => {
              setActiveReservationId(null);
              setSelectedService(null);
              setBookingInfo(null);
              navigate("/Profile");
            }}
          />
        }
      />

      {/* ================= RUTE ADMIN ================= */}
      <Route
        path="/admin"
        element={<Navigate to="/admin/dashboard" replace />}
      />
      <Route
        path="/admin/:section"
        element={
          userRole === "admin" ? (
            <AdminDashboard
              services={services}
              setServices={setServices}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      {/* ================= FALLBACK URL ================= */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
