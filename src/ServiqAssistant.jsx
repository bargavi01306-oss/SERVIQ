
import { useState } from "react";
import { Bot, MessageCircle, X, Send } from "lucide-react";
import "./ServiqAssistant.css";

export default function ServiqAssistant({ services = [], categories = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! 👋 Welcome to SERVIQ. I'm your SERVIQ Assistant. Ask me about our services, categories, prices, locations or booking process!"
    }
  ]);

  const replyTo = (question) => {
    const q = question.toLowerCase();

    const serviceDetails = services.map((s) =>
      `${s.name} | ${s.type} | Price: ${s.price} | Location: ${s.location}`
    );

    if (/^(hi|hello|hey)\b/.test(q)) {
      return "Hello! 👋 Welcome to SERVIQ. How can I help you today?";
    }

    if (
      q.includes("what is serviq") ||
      q.includes("about serviq") ||
      q.includes("about website")
    ) {
      return "SERVIQ is an online service discovery and booking platform. It brings Barber Shops, Hotels and Function Halls together in one place. Users can explore services, check prices and locations, and submit bookings through the website.";
    }

    if (
      q.includes("category") ||
      q.includes("categories") ||
      q.includes("types of service")
    ) {
      const names = categories.map((c) => c.name);
      return names.length
        ? "SERVIQ currently offers these categories:\n\n" +
            names.map((name) => "• " + name).join("\n")
        : "SERVIQ has three main categories: Barber Shops, Hotels and Function Halls.";
    }

    if (
      q.includes("barber") ||
      q.includes("haircut") ||
      q.includes("grooming")
    ) {
      const found = services.filter((s) =>
        `${s.type || ""} ${s.name || ""}`.toLowerCase().includes("barber") ||
        (s.name || "").toLowerCase().includes("haircut")
      );

      return found.length
        ? "✂️ BARBER SERVICES\n\n" +
            found.map((s) =>
              `${s.name}\nPrice: ${s.price}\nLocation: ${s.location}`
            ).join("\n\n")
        : "Barber Shop is one of SERVIQ's categories. No matching barber service is currently loaded.";
    }

    if (
      q.includes("hotel") ||
      q.includes("room") ||
      q.includes("stay")
    ) {
      const found = services.filter((s) =>
        (s.type || "").toLowerCase().includes("hotel")
      );

      return found.length
        ? "🏨 HOTEL SERVICES\n\n" +
            found.map((s) =>
              `${s.name}\nPrice: ${s.price}\nLocation: ${s.location}`
            ).join("\n\n")
        : "Hotels are one of SERVIQ's categories. No hotel service is currently loaded.";
    }

    if (
      q.includes("function hall") ||
      q.includes("wedding") ||
      q.includes("event") ||
      q.includes("venue")
    ) {
      const found = services.filter((s) =>
        (s.type || "").toLowerCase().includes("function")
      );

      return found.length
        ? "🎉 FUNCTION HALL SERVICES\n\n" +
            found.map((s) =>
              `${s.name}\nPrice: ${s.price}\nLocation: ${s.location}`
            ).join("\n\n")
        : "Function Halls are one of SERVIQ's categories. No function hall service is currently loaded.";
    }

    if (
      q.includes("price") ||
      q.includes("cost") ||
      q.includes("rate") ||
      q.includes("how much")
    ) {
      return serviceDetails.length
        ? "💰 CURRENT SERVICE PRICES\n\n" + serviceDetails.join("\n\n")
        : "I cannot load the prices right now. Please check the server connection.";
    }

    if (
      q.includes("location") ||
      q.includes("where") ||
      q.includes("place")
    ) {
      const locations = [...new Set(
        services.map((s) => s.location).filter(Boolean)
      )];

      return locations.length
        ? "📍 AVAILABLE SERVICE LOCATIONS\n\n" + locations.join("\n")
        : "No service locations are currently available.";
    }

    if (
      q.includes("all services") ||
      q.includes("list services") ||
      q.includes("available services") ||
      q.includes("show services")
    ) {
      return serviceDetails.length
        ? "✨ SERVIQ SERVICES\n\n" + serviceDetails.join("\n\n")
        : "No services are currently loaded from the server.";
    }

    if (
      q.includes("book") ||
      q.includes("booking") ||
      q.includes("reservation") ||
      q.includes("reserve")
    ) {
      return "📅 HOW TO BOOK ON SERVIQ\n\n1. Create an account or log in.\n2. Explore Featured Services.\n3. Select your preferred service and click Book Now.\n4. Enter your name, email, 10-digit phone number, date and time.\n5. Click Confirm Booking.\n\nYour booking is securely saved to your SERVIQ account on the backend, and you can view it anytime under My Bookings.";
    }

    if (
      q.includes("login") ||
      q.includes("signup") ||
      q.includes("sign up") ||
      q.includes("account")
    ) {
      return "SERVIQ includes full account registration, login and logout powered by token authentication. Create an account or log in to book services and view your personal bookings under My Bookings.";
    }

    if (
      q.includes("feature") ||
      q.includes("features")
    ) {
      return "✨ SERVIQ FEATURES\n\n• Barber Shop, Hotel and Function Hall categories.\n• Search services by name, category or location.\n• View service prices and locations.\n• Secure account registration, login and logout.\n• Online booking saved to your account.\n• Personal My Bookings history.\n• SERVIQ Assistant.";
    }

    if (
      q.includes("contact") ||
      q.includes("support") ||
      q.includes("help")
    ) {
      return "I can help you understand SERVIQ, its categories, services, prices, locations and booking process. A separate contact-support feature is not currently available.";
    }

    return "I can help with SERVIQ website details! 😊 Try asking about categories, barber services, hotels, function halls, prices, locations or how to book.";
  };

  const sendMessage = (e) => {
    e.preventDefault();

    const question = input.trim();
    if (!question) return;

    const answer = replyTo(question);

    setMessages((previous) => [
      ...previous,
      { role: "user", text: question },
      { role: "assistant", text: answer }
    ]);

    setInput("");
  };

  return (
    <div className="serviq-chat-widget">
      {isOpen && (
        <div className="serviq-chat-window">
          <div className="serviq-chat-header">
            <div className="serviq-chat-avatar">
              <Bot size={23} />
            </div>

            <div className="serviq-chat-heading">
              <strong>SERVIQ Assistant</strong>
              <span><i /> Online</span>
            </div>

            <button
              className="serviq-chat-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              <X size={20} />
            </button>
          </div>

          <div className="serviq-chat-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`serviq-chat-message ${message.role}`}
              >
                {message.role === "assistant" && <Bot size={17} />}
                <p>{message.text}</p>
              </div>
            ))}
          </div>

          <form className="serviq-chat-input" onSubmit={sendMessage}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about SERVIQ..."
            />

            <button type="submit" disabled={!input.trim()}>
              <Send size={18} />
            </button>
          </form>

          <div className="serviq-chat-footer">
            SERVIQ Knowledge Assistant
          </div>
        </div>
      )}

      <button
        className="serviq-chat-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open SERVIQ Assistant"
      >
        {isOpen ? <X size={25} /> : <MessageCircle size={25} />}
      </button>
    </div>
  );
}
