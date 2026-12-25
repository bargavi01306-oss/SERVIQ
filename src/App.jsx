
import { useEffect, useState } from "react";
import {
  Search, Menu, X, MapPin, ArrowRight,
  Scissors, Hotel, PartyPopper,
  CalendarDays, ShieldCheck, Headphones,
  Sparkles, UserRound, Lock, Mail, Eye,
  EyeOff, Clock, ClipboardList, CheckCircle
} from "lucide-react";

import "./App.css";
import ServiqAssistant from "./ServiqAssistant";
import "./ServiqEffects.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

async function parseApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  const text = await response.text().catch(() => "");
  return text ? { detail: text } : null;
}

function getApiErrorMessage(data, response, fallback) {
  if (data && typeof data === "object") {
    const messages = Object.values(data)
      .flat()
      .filter((val) => typeof val === "string" && val.trim());
    if (messages.length > 0 && !messages[0].trim().startsWith("<!")) {
      return messages.join(" ");
    }
  }
  if (response.status >= 500) {
    return "Server error. Please try again later.";
  }
  return fallback;
}

const categoryDetails = {
  barber: {
    name: "Barber Shops",
    icon: Scissors,
    description: "Find your perfect style",
    count: "Explore barber services"
  },
  hotel: {
    name: "Hotels",
    icon: Hotel,
    description: "Stay comfortable, anywhere",
    count: "Explore hotel services"
  },
  function_hall: {
    name: "Function Halls",
    icon: PartyPopper,
    description: "Make every event special",
    count: "Explore function halls"
  }
};

const fallbackImages = {
  barber: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700",
  hotel: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700",
  function_hall: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=700",
  1: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700",
  2: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700",
  3: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=700"
};

function getServiceImage(item) {
  if (item.image && typeof item.image === "string" && item.image.trim()) {
    return item.image.trim();
  }
  const typeLabel = (item.category_name || "").toLowerCase();
  if (typeLabel.includes("barber")) return fallbackImages.barber;
  if (typeLabel.includes("hotel")) return fallbackImages.hotel;
  if (typeLabel.includes("function")) return fallbackImages.function_hall;
  return fallbackImages[item.category] || fallbackImages.barber;
}

function formatPrice(price) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

function App() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Backend data
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // Authentication
  const [loginOpen, setLoginOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem("serviqToken") || ""
  );

  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("serviqUser")) || null;
    } catch {
      return null;
    }
  });

  // Booking states
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // My bookings
  const [myBookingsOpen, setMyBookingsOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

  // Load categories and services
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setApiError("");

        const [categoryResponse, serviceResponse] = await Promise.all([
          fetch(`${API_BASE}/categories/`),
          fetch(`${API_BASE}/services/`)
        ]);

        if (!categoryResponse.ok || !serviceResponse.ok) {
          throw new Error("Unable to load data from server.");
        }

        const categoryData = await categoryResponse.json();
        const serviceData = await serviceResponse.json();

        setCategories(
          categoryData
            .map(item => ({
              ...categoryDetails[item.name],
              id: item.id,
              key: item.name
            }))
            .filter(item => item.name)
        );

        setServices(
          serviceData.map(item => ({
            id: item.id,
            name: item.name,
            type: item.category_name,
            location: item.location,
            price: formatPrice(item.price),
            image: getServiceImage(item),
            description: item.description,
            category: item.category,
            isAvailable: item.is_available
          }))
        );
      } catch {
        setApiError(
          "Could not connect to the server. Please check whether Django is running."
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const filteredServices = services.filter(service =>
    `${service.name} ${service.type} ${service.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Save authentication details
  const saveAuthentication = (data) => {
    localStorage.setItem("serviqToken", data.token);
    localStorage.setItem("serviqUser", JSON.stringify(data.user));

    setAuthToken(data.token);
    setAuthUser(data.user);
  };

  const clearAuthentication = () => {
    localStorage.removeItem("serviqToken");
    localStorage.removeItem("serviqUser");

    setAuthToken("");
    setAuthUser(null);
    setBookings([]);
    setBookingOpen(false);
    setMyBookingsOpen(false);
  };

  // Login and Signup API
  const handleAuth = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (isSignup && !fullName.trim()) {
      setMessage("Please enter your name.");
      return;
    }

    try {
      setAuthLoading(true);
      setMessage("");

      const endpoint = isSignup
        ? `${API_BASE}/auth/register/`
        : `${API_BASE}/auth/login/`;

      const payload = isSignup
        ? {
            full_name: fullName.trim(),
            email: email.trim().toLowerCase(),
            password
          }
        : {
            email: email.trim().toLowerCase(),
            password
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(result, response, "Authentication failed.")
        );
      }

      if (!result || !result.token || !result.user) {
        throw new Error("Invalid response received from server.");
      }

      saveAuthentication(result);

      setLoginOpen(false);
      setMessage("");
      setEmail("");
      setPassword("");
      setFullName("");
      setIsSignup(false);
      setSuccessMessage(
        isSignup
          ? "Your account has been created successfully!"
          : "Login successful. Welcome to SERVIQ!"
      );

    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Could not connect to the server. Please check your connection."
          : error.message || "Authentication failed."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout API
  const handleLogout = async () => {
    try {
      if (authToken) {
        await fetch(`${API_BASE}/auth/logout/`, {
          method: "POST",
          headers: {
            Authorization: `Token ${authToken}`
          }
        });
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      clearAuthentication();
      setSuccessMessage("");
      setMessage("");
      setLoginOpen(false);
    }
  };

  const closeLogin = () => {
    setLoginOpen(false);
    setMessage("");
    setPassword("");
  };

  // Fetch only logged-in user's bookings
  const loadMyBookings = async () => {
    if (!authToken) {
      setLoginOpen(true);
      setIsSignup(false);
      setMessage("Please login to view your bookings.");
      return;
    }

    try {
      setMyBookingsOpen(true);
      setBookingsLoading(true);
      setBookingsError("");

      const response = await fetch(`${API_BASE}/bookings/`, {
        headers: {
          Authorization: `Token ${authToken}`
        }
      });

      const result = await parseApiResponse(response);

      if (response.status === 401) {
        clearAuthentication();
        setLoginOpen(true);
        setIsSignup(false);
        setMessage("Your session has expired. Please login again.");
        return;
      }

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(result, response, "Unable to load your bookings.")
        );
      }

      if (!Array.isArray(result)) {
        throw new Error("Invalid bookings data received from server.");
      }

      const mappedBookings = result.map(booking => {
        const service = services.find(
          item => item.id === booking.service
        );

        return {
          id: booking.id,
          serviceName:
            booking.service_name ||
            service?.name ||
            "Service",
          serviceType:
            booking.service_type ||
            service?.type ||
            "SERVIQ Service",
          price:
            booking.service_price !== undefined && booking.service_price !== null
              ? formatPrice(booking.service_price)
              : service?.price || "",
          customerName: booking.customer_name,
          email: booking.customer_email,
          phone: booking.customer_phone,
          date: booking.booking_date,
          time: booking.booking_time,
          status: booking.status
        };
      });

      setBookings(mappedBookings);

    } catch (error) {
      setBookingsError(
        error.message === "Failed to fetch"
          ? "Could not connect to the server. Please try again."
          : error.message || "Unable to load your bookings."
      );
    } finally {
      setBookingsLoading(false);
    }
  };

  // Open booking popup
  const openBooking = (service) => {
    if (!authToken) {
      setLoginOpen(true);
      setIsSignup(false);
      setMessage("Please login before booking a service.");
      return;
    }

    setSelectedService(service);
    setCustomerName(authUser?.full_name || "");
    setCustomerEmail(authUser?.email || "");
    setPhone("");
    setBookingDate("");
    setBookingTime("");
    setBookingMessage("");
    setBookingOpen(true);
  };

  // Create authenticated booking
  const confirmBooking = async (e) => {
    e.preventDefault();

    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !phone.trim() ||
      !bookingDate ||
      !bookingTime
    ) {
      setBookingMessage("Please complete all booking details.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      setBookingMessage("Enter a valid 10-digit phone number.");
      return;
    }

    if (bookingDate < today) {
      setBookingMessage("Please select today or a future date.");
      return;
    }

    try {
      setBookingLoading(true);
      setBookingMessage("");

      const response = await fetch(
        `${API_BASE}/bookings/create/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${authToken}`
          },
          body: JSON.stringify({
            service: selectedService.id,
            customer_name: customerName.trim(),
            customer_email: customerEmail.trim(),
            customer_phone: phone.trim(),
            booking_date: bookingDate,
            booking_time: bookingTime,
            number_of_people: 1,
            special_request: ""
          })
        }
      );

      const result = await parseApiResponse(response);

      if (response.status === 401) {
        setBookingOpen(false);
        clearAuthentication();
        setLoginOpen(true);
        setIsSignup(false);
        setMessage("Your session has expired. Please login again.");
        return;
      }

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(result, response, "Booking could not be completed.")
        );
      }

      setBookingOpen(false);
      setSuccessMessage("Your booking has been saved successfully!");

      await loadMyBookings();

    } catch (error) {
      setBookingMessage(
        error.message === "Failed to fetch"
          ? "Could not connect to the server. Please try again."
          : error.message || "Booking could not be completed."
      );
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="app">
      <div
        className="serviq-animated-background"
        aria-hidden="true"
      />

      {/* NAVIGATION */}
      <nav className="navbar">
        <a href="#home" className="logo">
          SERVIQ<span>.</span>
        </a>

        <div className={`nav-links ${menuOpen ? "show" : ""}`}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#categories" onClick={() => setMenuOpen(false)}>Categories</a>
          <a href="#services" onClick={() => setMenuOpen(false)}>Explore</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
        </div>

        <div className="nav-actions">
          <button
            className="login-btn"
            onClick={loadMyBookings}
          >
            <ClipboardList size={17}/> My Bookings
          </button>

          {authUser ? (
            <button
              className="login-btn"
              onClick={handleLogout}
            >
              <UserRound size={17}/>
              Logout
            </button>
          ) : (
            <button
              className="login-btn"
              onClick={() => {
                setIsSignup(false);
                setMessage("");
                setLoginOpen(true);
              }}
            >
              <UserRound size={17}/> Login
            </button>
          )}

          <button
            className="menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X/> : <Menu/>}
          </button>
        </div>
      </nav>

      <main>
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <Sparkles size={15}/> YOUR WORLD, SIMPLIFIED
            </div>

            <h1>
              Everything you need.<br/>
              <span>Just one booking.</span>
            </h1>

            <p>
              Discover trusted barber shops, comfortable hotels and
              beautiful function halls — all in one place.
            </p>

            <div className="search-box">
              <Search size={21}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    document.getElementById("services").scrollIntoView({
                      behavior: "smooth"
                    });
                  }
                }}
                placeholder="Search services, hotels, venues..."
              />
              <button
                onClick={() =>
                  document.getElementById("services").scrollIntoView({
                    behavior: "smooth"
                  })
                }
              >
                Search <ArrowRight size={17}/>
              </button>
            </div>

            <div className="hero-note">
              <ShieldCheck size={17}/>
              Simple booking. Better experiences.
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000"
              alt="Premium modern interior"
            />

            <div className="floating-card">
              <div className="floating-icon">
                <CalendarDays/>
              </div>
              <div>
                <strong>Easy Booking</strong>
                <small>Everything in one place</small>
              </div>
            </div>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="categories section" id="categories">
          <div className="section-heading">
            <div>
              <span className="section-label">EXPLORE SERVICES</span>
              <h2>What are you looking for?</h2>
              <p>Find the right service for every occasion.</p>
            </div>
          </div>

          <div className="category-grid">
            {categories.map(category => {
              const Icon = category.icon;

              return (
                <a
                  className="category-card"
                  href="#services"
                  key={category.id}
                  onClick={() => setSearch(
                    category.key === "function_hall"
                      ? "function"
                      : category.key
                  )}
                >
                  <div className="category-icon">
                    <Icon size={28}/>
                  </div>

                  <h3>{category.name}</h3>
                  <p>{category.description}</p>

                  <div className="category-bottom">
                    <span>{category.count}</span>
                    <ArrowRight size={19}/>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* SERVICES */}
        <section className="services section" id="services">
          <div className="section-heading">
            <div>
              <span className="section-label">HANDPICKED FOR YOU</span>
              <h2>Featured services</h2>
              <p>Explore some of our popular destinations.</p>
            </div>

            <span className="result-count">
              {filteredServices.length} results
            </span>
          </div>

          {loading ? (
            <p className="no-results">Loading services...</p>
          ) : apiError ? (
            <p className="no-results">{apiError}</p>
          ) : (
            <div className="service-grid">
              {filteredServices.length > 0 ? (
                filteredServices.map(service => (
                  <article className="service-card" key={service.id}>
                    <div className="service-image">
                      <img
                        src={service.image}
                        alt={service.name}
                      />
                      <span className="service-type">
                        {service.type}
                      </span>
                    </div>

                    <div className="service-info">
                      <h3>{service.name}</h3>

                      <p>
                        <MapPin size={15}/>
                        {service.location}
                      </p>

                      <div className="service-footer">
                        <div>
                          <small>Starting from</small>
                          <strong>{service.price}</strong>
                        </div>

                        <button onClick={() => openBooking(service)}>
                          Book Now <ArrowRight size={15}/>
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <p className="no-results">
                  No services found. Try another search.
                </p>
              )}
            </div>
          )}
        </section>

        {/* ABOUT */}
        <section className="why-section" id="about">
          <div>
            <span className="section-label">WHY SERVIQ?</span>
            <h2>One platform.<br/>Endless possibilities.</h2>
            <p>
              We make discovering and booking everyday services easier,
              faster and more convenient.
            </p>
          </div>

          <div className="why-features">
            <div>
              <ShieldCheck/>
              <strong>Trusted Choices</strong>
              <span>Discover service options in one place.</span>
            </div>

            <div>
              <CalendarDays/>
              <strong>Easy Reservations</strong>
              <span>Book your preferred service easily.</span>
            </div>

            <div>
              <Headphones/>
              <strong>Simple Experience</strong>
              <span>A convenient booking journey.</span>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#home" className="logo">
          SERVIQ<span>.</span>
        </a>
        <p>One Platform. Every Service.</p>
        <small>© 2026 SERVIQ. All rights reserved.</small>
      </footer>

      {/* LOGIN / SIGNUP MODAL */}
      {loginOpen && (
        <div className="login-overlay" onClick={closeLogin}>
          <div
            className="login-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="login-close"
              aria-label="Close login modal"
              onClick={closeLogin}
            >
              <X size={21}/>
            </button>

            <div className="login-brand">SERVIQ<span>.</span></div>
            <div className="login-icon">
              <UserRound size={27}/>
            </div>

            <h2>{isSignup ? "Create Account" : "Welcome Back!"}</h2>

            <p className="login-subtitle">
              {isSignup
                ? "Join SERVIQ and simplify your bookings."
                : "Login to continue your SERVIQ experience."}
            </p>

            <form onSubmit={handleAuth}>
              {isSignup && (
                <div className="login-field">
                  <label>Full Name</label>
                  <div className="login-input-wrap">
                    <UserRound size={18}/>
                    <input
                      type="text"
                      placeholder="Enter your name"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="login-field">
                <label>Email Address</label>
                <div className="login-input-wrap">
                  <Mail size={18}/>
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="login-field">
                <label>Password</label>
                <div className="login-input-wrap">
                  <Lock size={18}/>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword
                      ? <EyeOff size={18}/>
                      : <Eye size={18}/>
                    }
                  </button>
                </div>
              </div>

              {message && (
                <p className="login-message">{message}</p>
              )}

              <button
                type="submit"
                className="login-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Please wait..."
                  : isSignup
                    ? "Create Account"
                    : "Login"
                }
                {!authLoading && <ArrowRight size={17}/>}
              </button>
            </form>

            <div className="login-switch">
              {isSignup
                ? "Already have an account?"
                : "Don't have an account?"}

              <button
                onClick={() => {
                  setIsSignup(!isSignup);
                  setMessage("");
                }}
              >
                {isSignup ? "Login" : "Sign Up"}
              </button>
            </div>

            <p className="login-terms">
              By continuing, you agree to SERVIQ's Terms & Privacy Policy.
            </p>
          </div>
        </div>
      )}

      {/* BOOKING MODAL */}
      {bookingOpen && selectedService && (
        <div
          className="booking-overlay"
          onClick={() => !bookingLoading && setBookingOpen(false)}
        >
          <div
            className="booking-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="booking-close"
              aria-label="Close booking modal"
              onClick={() => setBookingOpen(false)}
              disabled={bookingLoading}
            >
              <X/>
            </button>

            <div className="booking-brand">SERVIQ<span>.</span></div>

            <div className="booking-heading-icon">
              <CalendarDays size={27}/>
            </div>

            <h2>Book Your Service</h2>
            <p className="booking-subtitle">
              Complete your details to confirm your reservation.
            </p>

            <div className="selected-service">
              <strong>{selectedService.name}</strong>
              <span>{selectedService.type}</span>
              <b>{selectedService.price}</b>
            </div>

            <form onSubmit={confirmBooking}>
              <div className="booking-field">
                <label>Customer Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="booking-field">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={customerEmail}
                  onChange={e => setCustomerEmail(e.target.value)}
                  required
                />
              </div>

              <div className="booking-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  maxLength={10}
                  required
                />
              </div>

              <div className="booking-field">
                <label>Booking Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  min={today}
                  onChange={e => setBookingDate(e.target.value)}
                  required
                />
              </div>

              <div className="booking-field">
                <label>Booking Time</label>
                <input
                  type="time"
                  value={bookingTime}
                  onChange={e => setBookingTime(e.target.value)}
                  required
                />
              </div>

              {bookingMessage && (
                <p className="booking-error">{bookingMessage}</p>
              )}

              <button
                type="submit"
                className="booking-submit"
                disabled={bookingLoading}
              >
                {bookingLoading
                  ? "Saving Booking..."
                  : "Confirm Booking"
                }
                {!bookingLoading && <ArrowRight size={17}/>}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MY BOOKINGS MODAL */}
      {myBookingsOpen && (
        <div
          className="booking-overlay"
          onClick={() => setMyBookingsOpen(false)}
        >
          <div
            className="my-bookings-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="booking-close"
              aria-label="Close my bookings modal"
              onClick={() => setMyBookingsOpen(false)}
            >
              <X/>
            </button>

            <div className="booking-brand">SERVIQ<span>.</span></div>

            <h2>My Bookings</h2>
            <p className="booking-subtitle">
              Your personal bookings from your SERVIQ account.
            </p>

            {successMessage && (
              <div className="booking-success">
                <CheckCircle size={19}/>
                {successMessage}
              </div>
            )}

            {bookingsLoading ? (
              <p className="no-results">Loading your bookings...</p>
            ) : bookingsError ? (
              <p className="booking-error">{bookingsError}</p>
            ) : bookings.length === 0 ? (
              <div className="empty-bookings">
                <ClipboardList size={42}/>
                <h3>No bookings yet</h3>
                <p>Your bookings will appear here after confirmation.</p>
              </div>
            ) : (
              <div className="booking-list">
                {bookings.slice().reverse().map((booking, index) => (
                  <div
                    className="booking-item"
                    key={booking.id || index}
                  >
                    <div className="booking-item-top">
                      <div>
                        <h3>{booking.serviceName}</h3>
                        <span>{booking.serviceType}</span>
                      </div>

                      <span className="booking-status">
                        {booking.status}
                      </span>
                    </div>

                    <div className="booking-details">
                      <p>
                        <UserRound size={15}/>
                        {booking.customerName}
                      </p>
                      <p>
                        <Mail size={15}/>
                        {booking.email || "Email not available"}
                      </p>
                      <p>
                        <Clock size={15}/>
                        {booking.time}
                      </p>
                      <p>
                        <CalendarDays size={15}/>
                        {booking.date}
                      </p>
                      <p>
                        <MapPin size={15}/>
                        {booking.phone}
                      </p>
                    </div>

                    <div className="booking-item-bottom">
                      <strong>{booking.price}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              className="booking-submit"
              onClick={() => {
                setMyBookingsOpen(false);
                setSuccessMessage("");
                document.getElementById("services").scrollIntoView({
                  behavior: "smooth"
                });
              }}
            >
              Explore Services <ArrowRight size={17}/>
            </button>
          </div>
        </div>
      )}

      {/* SERVIQ AI ASSISTANT */}
      <ServiqAssistant
        services={services}
        categories={categories}
      />
    </div>
  );
}

export default App;
