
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

const API_BASE = "http://127.0.0.1:8000/api";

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
    count: "Explore event venues"
  }
};

// Each category has its own image
const fallbackImages = {
  1: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=700",
  2: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700",
  3: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=700"
};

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

  // Login states
  const [loginOpen, setLoginOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");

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

  const [bookings, setBookings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("serviqBookings")) || [];
    } catch {
      return [];
    }
  });

  const today = new Date().toLocaleDateString("en-CA");

  // Fetch categories and services from Django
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

            // IMPORTANT: Always choose image using category.
            // Ignore null or incorrect backend image values.
            image:
              fallbackImages[item.category] ||
              fallbackImages.barber,

            description: item.description,
            category: item.category,
            isAvailable: item.is_available
          }))
        );
      } catch (error) {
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

  const saveBookings = updatedBookings => {
    setBookings(updatedBookings);
    localStorage.setItem(
      "serviqBookings",
      JSON.stringify(updatedBookings)
    );
  };

  // Login / Signup demo
  const handleAuth = e => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (isSignup && !fullName.trim()) {
      setMessage("Please enter your name.");
      return;
    }

    setMessage(
      "Demo interface only. Authentication is not connected yet."
    );
  };

  const closeLogin = () => {
    setLoginOpen(false);
    setMessage("");
    setPassword("");
  };

  // Open booking popup
  const openBooking = service => {
    setSelectedService(service);
    setCustomerName("");
    setCustomerEmail("");
    setPhone("");
    setBookingDate("");
    setBookingTime("");
    setBookingMessage("");
    setBookingOpen(true);
  };

  // Save booking to Django database
  const confirmBooking = async e => {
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
            "Content-Type": "application/json"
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

      const result = await response.json();

      if (!response.ok) {
        const errorText = Object.values(result)
          .flat()
          .join(" ");

        throw new Error(
          errorText || "Booking could not be completed."
        );
      }

      const newBooking = {
        id: result.id,
        serviceName: result.service_name || selectedService.name,
        serviceType: selectedService.type,
        price: selectedService.price,
        customerName: result.customer_name,
        email: result.customer_email,
        phone: result.customer_phone,
        date: result.booking_date,
        time: result.booking_time,
        status: result.status || "pending"
      };

      saveBookings([...bookings, newBooking]);

      setBookingOpen(false);
      setSuccessMessage(
        "Your booking has been saved successfully!"
      );
      setMyBookingsOpen(true);

    } catch (error) {
      setBookingMessage(error.message);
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
            onClick={() => setMyBookingsOpen(true)}
          >
            <ClipboardList size={17}/> My Bookings
          </button>

          <button
            className="login-btn"
            onClick={() => setLoginOpen(true)}
          >
            <UserRound size={17}/> Login
          </button>

          <button
            className="menu-btn"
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
                    category.key === "barber"
                      ? "barber"
                      : category.name.slice(0, -1)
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
            <button className="login-close" onClick={closeLogin}>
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

              <button type="submit" className="login-submit">
                {isSignup ? "Create Account" : "Login"}
                <ArrowRight size={17}/>
              </button>
            </form>

            <div className="login-switch">
              {isSignup
                ? "Already have an account?"
                : "Don't have an account?"}

              <button onClick={() => {
                setIsSignup(!isSignup);
                setMessage("");
              }}>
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
                  onChange={e => setPhone(e.target.value)}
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
              onClick={() => setMyBookingsOpen(false)}
            >
              <X/>
            </button>

            <div className="booking-brand">SERVIQ<span>.</span></div>

            <h2>My Bookings</h2>
            <p className="booking-subtitle">
              Your bookings made from this browser.
            </p>

            {successMessage && (
              <div className="booking-success">
                <CheckCircle size={19}/>
                {successMessage}
              </div>
            )}

            {bookings.length === 0 ? (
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