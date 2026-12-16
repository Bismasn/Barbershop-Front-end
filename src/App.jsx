import React, { useState, useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { api, clearSession } from "./services/api";
import Home from "./pages/user/Home";
import SignUpUser from "./pages/auth/SignUpUser";
import Login from "./pages/auth/Login";
import VerifyOtp from "./pages/auth/VerifyOtp";
import UserProfile from "./pages/user/UserProfile";
import Reservasi from "./pages/user/Reservasi";
import Booking from "./pages/user/Booking";
// import PaymentQris from "./pages/user/PaymentGateway";
import BookingDetail from "./pages/user/BookingDetail";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ResetPassword from "./pages/user/ResetPassword";
import { servicesData } from "./data/servicesData";

// Helper normalisasi role (bisa menerima string "Admin" maupun objek user)
const normalizeRole = (input) => {
  if (!input) return null;
  if (typeof input === "string") return input.toLowerCase();
  if (typeof input === "object" && input.role) {
    return String(input.role).toLowerCase();
  }
  return null;
};

// Baca role langsung dari localStorage agar tidak sempat null saat render pertama
const getStoredRole = () => {
  try {
    const token = localStorage.getItem("token");
    const userString = localStorage.getItem("user");
    if (!token || !userString) return null;
    return normalizeRole(JSON.parse(userString));
  } catch {
    return null;
  }
};

function RequireAuth({ children }) {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!token) {
      navigate("/login", { state: { from: location }, replace: true });
    }
  }, [token, navigate, location]);

  if (!token) return null;
  return children;
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [userRole, setUserRole] = useState(() => getStoredRole());
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [bookingInfo, setBookingInfo] = useState(null);
  const [services, setServices] = useState([]);
  const [activeReservationId, setActiveReservationId] = useState(null);
  const [upcomingVisit, setUpcomingVisit] = useState(() => {
    try {
      const saved = sessionStorage.getItem("upcoming_visit");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleNavigate = (page) => {
    if (page === "home") return navigate("/");
    if (page === "admin-dashboard") return navigate("/admin/dashboard");
    return navigate(`/${page}`);
  };

  // Sinkronkan sesi & arahkan otomatis setiap kali rute berubah
  useEffect(() => {
    const token = localStorage.getItem("token");
    const userString = localStorage.getItem("user");

    if (token && userString) {
      try {
        const user = JSON.parse(userString);
        const role = normalizeRole(user);
        setUserRole(role);

        if (role === "admin") {
          if (!location.pathname.startsWith("/admin")) {
            navigate("/admin/dashboard", { replace: true });
          }
        } else {
          if (["/login", "/signup", "/register"].includes(location.pathname)) {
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
      if (
        location.pathname.startsWith("/admin") ||
        location.pathname === "/profile"
      ) {
        navigate("/", { replace: true });
      }
    }

    setIsCheckingSession(false);
  }, [location.pathname, navigate]);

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

  const refreshUpcomingVisit = async () => {
    try {
      const response = await api("/my-reservations");
      const resData = response?.data?.data || response?.data || response;
      const list = Array.isArray(resData) ? resData : [];

      const upcomingList = list
        .filter((item) => {
          const st = (item.status || "").toLowerCase();
          if (st !== "confirmed" && st !== "pending") return false;

          const dateOnly = (item.booking_date || "").slice(0, 10);
          const timeOnly = (item.booking_time || "23:59").slice(0, 5);
          const when = new Date(`${dateOnly}T${timeOnly}`);

          return Number.isNaN(when.getTime()) || when >= new Date();
        })
        .sort((a, b) => {
          const dateA = new Date(
            `${(a.booking_date || "").slice(0, 10)}T${(a.booking_time || "00:00").slice(0, 5)}`,
          );
          const dateB = new Date(
            `${(b.booking_date || "").slice(0, 10)}T${(b.booking_time || "00:00").slice(0, 5)}`,
          );
          return dateA - dateB;
        });
      const nearest = upcomingList[0] || null;
      setUpcomingVisit(nearest);

      if (nearest) {
        sessionStorage.setItem("upcoming_visit", JSON.stringify(nearest));
      } else {
        sessionStorage.removeItem("upcoming_visit");
      }
    } catch (error) {
      console.error("Gagal memuat upcoming appointment:", error);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshUpcomingVisit();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    clearSession();
    sessionStorage.removeItem("upcoming_visit");
    setUpcomingVisit(null);
    setUserRole(null);
    navigate("/", { replace: true });
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <p className="text-[#E7B481] text-sm font-bold tracking-widest uppercase">
          Loading Studio...
        </p>
      </div>
    );
  }

  const currentRole = userRole || getStoredRole();
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  return (
    <Routes>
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
            onNavigateToSignUp={() => navigate("/register")}
            onLoginSuccess={(roleOrUser) => {
              const role = normalizeRole(roleOrUser) || getStoredRole();
              setUserRole(role);
              if (role === "admin") {
                navigate("/admin/dashboard", { replace: true });
              } else {
                refreshUpcomingVisit();
                navigate("/reservasi", { replace: true });
              }
            }}
          />
        }
      />
      <Route
        path="/register"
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
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route
        path="/reset-password"
        element={
          <ResetPassword onDone={() => navigate("/login", { replace: true })} />
        }
      />
      <Route
        path="/profile"
        element={
          <RequireAuth>
            <UserProfile
              onBack={() => navigate(-1)}
              onLogout={handleLogout}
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
          </RequireAuth>
        }
      />
      <Route
        path="/reservasi"
        element={
          <RequireAuth>
            <Reservasi
              onBack={() => navigate("/")}
              services={services}
              upcomingVisit={upcomingVisit}
              onViewDetails={() =>
                navigate("/profile", { state: { activeTab: "Upcoming" } })
              }
              onNavigate={(page, serviceData) => {
                if (serviceData) setSelectedService(serviceData);
                handleNavigate(page);
              }}
              onLogout={handleLogout}
            />
          </RequireAuth>
        }
      />
      <Route
        path="/booking"
        element={
          <RequireAuth>
            <Booking
              onBack={() => navigate("/reservasi")}
              service={selectedService}
              onProceed={(data) => {
                setBookingInfo(data);
                navigate("/booking-detail");
              }}
            />
          </RequireAuth>
        }
      />
      <Route
        path="/booking-detail"
        element={
          <RequireAuth>
            <BookingDetail
              initialReservationId={activeReservationId}
              service={selectedService}
              bookingData={bookingInfo}
              onBack={() => {
                navigate(-1);
                setActiveReservationId(null);
              }}
              onConfirmSuccess={() => {
                setActiveReservationId(null);
                setSelectedService(null);
                setBookingInfo(null);
                refreshUpcomingVisit();
                navigate("/reservasi");
              }}
              onGoToHistory={() => {
                setActiveReservationId(null);
                setSelectedService(null);
                setBookingInfo(null);
                navigate("/profile");
              }}
            />
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={<Navigate to="/admin/dashboard" replace />}
      />
      <Route
        path="/admin/:section"
        element={
          isAuthenticated && currentRole === "admin" ? (
            <AdminDashboard
              services={services}
              setServices={setServices}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to={isAuthenticated ? "/reservasi" : "/login"} replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
