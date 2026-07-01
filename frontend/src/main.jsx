import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  Check,
  Clock3,
  Filter,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Timer,
  X
} from "lucide-react";
import { api } from "./api.js";
import "./styles.css";

function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(date));
}

function formatDay(date) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short"
  }).format(new Date(date));
}

function currency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function seatSummary(seats = []) {
  return seats.reduce(
    (summary, seat) => {
      summary[seat.status] = (summary[seat.status] || 0) + 1;
      summary.total += 1;
      return summary;
    },
    { available: 0, held: 0, booked: 0, total: 0 }
  );
}

function App() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ sports: [], cities: [] });
  const [query, setQuery] = useState("");
  const [sport, setSport] = useState("");
  const [city, setCity] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [hold, setHold] = useState(null);
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadEvents(next = {}) {
    setLoading(true);
    setMessage("");
    try {
      const payload = await api.listEvents({
        search: next.query ?? query,
        sport: next.sport ?? sport,
        city: next.city ?? city
      });
      setEvents(payload.events);
      setFilters(payload.filters);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function openEvent(eventId) {
    setMessage("");
    setBooking(null);
    setHold(null);
    setSelectedSeats([]);
    const event = await api.getEvent(eventId);
    setSelectedEvent(event);
  }

  function applyFilters(event) {
    event.preventDefault();
    loadEvents();
  }

  function clearFilters() {
    setQuery("");
    setSport("");
    setCity("");
    loadEvents({ query: "", sport: "", city: "" });
  }

  function toggleSeat(seat) {
    if (seat.status !== "available") return;
    setHold(null);
    setBooking(null);
    setSelectedSeats((current) => {
      if (current.some((item) => item.seatId === seat.seatId)) {
        return current.filter((item) => item.seatId !== seat.seatId);
      }
      if (current.length >= (selectedEvent?.ticketLimit || 8)) return current;
      return [...current, seat];
    });
  }

  async function holdSelectedSeats() {
    if (!selectedEvent || selectedSeats.length === 0) return;
    setMessage("");
    try {
      const nextHold = await api.holdSeats(
        selectedEvent._id,
        selectedSeats.map((seat) => seat.seatId)
      );
      setHold(nextHold);
      const refreshed = await api.getEvent(selectedEvent._id);
      setSelectedEvent(refreshed);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function confirmBooking(event) {
    event.preventDefault();
    if (!hold) return;
    setMessage("");

    try {
      const created = await api.createBooking(selectedEvent._id, {
        holdToken: hold.holdToken,
        seatIds: selectedSeats.map((seat) => seat.seatId),
        customer: form
      });
      setBooking(created);
      setHold(null);
      const refreshed = await api.getEvent(selectedEvent._id);
      setSelectedEvent(refreshed);
      await loadEvents();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const total = useMemo(() => selectedSeats.reduce((sum, seat) => sum + seat.price, 0), [selectedSeats]);
  const groupedSeats = useMemo(() => {
    if (!selectedEvent) return {};
    return selectedEvent.seats.reduce((groups, seat) => {
      groups[seat.section] ||= [];
      groups[seat.section].push(seat);
      return groups;
    }, {});
  }, [selectedEvent]);
  const availability = useMemo(() => seatSummary(selectedEvent?.seats), [selectedEvent]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Ticket size={26} />
          <div>
            <h1>Sports Tickets</h1>
            <p>Book match and event seats</p>
          </div>
        </div>

        <form className="filters" onSubmit={applyFilters}>
          <label className="search-box">
            <Search size={18} />
            <input value={query} placeholder="Search events, teams, venues" onChange={(event) => setQuery(event.target.value)} />
          </label>

          <div className="filter-row">
            <label>
              <Filter size={16} />
              <select value={sport} onChange={(event) => setSport(event.target.value)}>
                <option value="">All sports</option>
                {filters.sports.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <MapPin size={16} />
              <select value={city} onChange={(event) => setCity(event.target.value)}>
                <option value="">All cities</option>
                {filters.cities.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="action-row">
            <button className="primary compact" type="submit">
              <Search size={16} /> Search
            </button>
            <button className="secondary compact" type="button" onClick={clearFilters}>
              <RefreshCw size={16} /> Reset
            </button>
          </div>
        </form>

        {loading ? <p className="muted">Loading events...</p> : null}
        {!loading && events.length === 0 ? <p className="muted">No events found. Seed the database or change filters.</p> : null}

        <div className="event-list">
          {events.map((event) => (
            <button
              className={`event-card ${selectedEvent?._id === event._id ? "active" : ""}`}
              key={event._id}
              onClick={() => openEvent(event._id)}
            >
              <img src={event.imageUrl} alt="" />
              <div className="event-meta">
                <span>{event.sport}</span>
                <small>{formatDay(event.startsAt)}</small>
              </div>
              <strong>{event.title}</strong>
              <small>
                <MapPin size={14} /> {event.city}
              </small>
            </button>
          ))}
        </div>
      </aside>

      <section className="content">
        {message ? <div className="alert">{message}</div> : null}

        {!selectedEvent ? (
          <div className="empty-state">
            <Ticket size={48} />
            <h2>Select an event to start booking</h2>
            <p>Use search and filters to find imported sports events.</p>
          </div>
        ) : (
          <>
            <header className="event-header">
              <img src={selectedEvent.imageUrl} alt="" />
              <div>
                <span>{selectedEvent.league || selectedEvent.sport}</span>
                <h2>{selectedEvent.title}</h2>
                <p>
                  <CalendarDays size={18} /> {formatDate(selectedEvent.startsAt)}
                </p>
                <p>
                  <MapPin size={18} /> {selectedEvent.venue}, {selectedEvent.city}
                </p>
                <div className="stats-row">
                  <span><ShieldCheck size={16} /> {availability.available} available</span>
                  <span><Clock3 size={16} /> Sale ends {formatDate(selectedEvent.salesEndAt || selectedEvent.startsAt)}</span>
                </div>
              </div>
            </header>

            <div className="booking-grid">
              <section className="seat-map" aria-label="Seat map">
                <div className="stage">FIELD / COURT</div>
                {Object.entries(groupedSeats).map(([section, seats]) => (
                  <div className="seat-section" key={section}>
                    <div className="section-title">
                      <h3>{section}</h3>
                      <span>From {currency(Math.min(...seats.map((seat) => seat.price)))}</span>
                    </div>
                    <div className="seats">
                      {seats.map((seat) => {
                        const selected = selectedSeats.some((item) => item.seatId === seat.seatId);
                        return (
                          <button
                            className={`seat ${seat.status} ${selected ? "selected" : ""}`}
                            key={seat.seatId}
                            onClick={() => toggleSeat(seat)}
                            title={`${seat.seatId} - ${currency(seat.price)}`}
                          >
                            {seat.number}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="legend">
                  <span><i className="available-dot" /> Available</span>
                  <span><i className="selected-dot" /> Selected</span>
                  <span><i className="held-dot" /> Held</span>
                  <span><i className="booked-dot" /> Booked</span>
                </div>
              </section>

              <aside className="checkout">
                <h3>Checkout</h3>
                <div className="summary">
                  <p>{selectedSeats.length} seat(s)</p>
                  <strong>{currency(total)}</strong>
                </div>
                <div className="selected-list">
                  {selectedSeats.length ? (
                    selectedSeats.map((seat) => (
                      <span key={seat.seatId}>{seat.seatId} - {currency(seat.price)}</span>
                    ))
                  ) : (
                    <p className="muted">Choose seats from the map.</p>
                  )}
                </div>

                {!hold ? (
                  <button className="primary" onClick={holdSelectedSeats} disabled={!selectedSeats.length}>
                    <Timer size={18} /> Hold seats
                  </button>
                ) : (
                  <form onSubmit={confirmBooking}>
                    <div className="hold-status">
                      <Check size={18} /> Held until {formatDate(hold.holdExpiresAt)}
                    </div>
                    <input
                      required
                      placeholder="Full name"
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email"
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                    />
                    <input
                      required
                      placeholder="Phone"
                      value={form.phone}
                      onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    />
                    <button className="primary" type="submit">
                      <QrCode size={18} /> Confirm booking
                    </button>
                  </form>
                )}

                {booking ? (
                  <div className="ticket-panel">
                    <button className="close-ticket" onClick={() => setBooking(null)} aria-label="Close ticket">
                      <X size={16} />
                    </button>
                    <h3>Ticket confirmed</h3>
                    <strong>{booking.bookingCode}</strong>
                    <img src={booking.qrCodeDataUrl} alt="Ticket QR code" />
                    <p>{booking.customer.name}</p>
                  </div>
                ) : null}
              </aside>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
