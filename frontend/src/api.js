const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || "Something went wrong");
  }

  return payload.data;
}

export const api = {
  listEvents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return request(`/api/events${query.toString() ? `?${query}` : ""}`);
  },
  getEvent: (eventId) => request(`/api/events/${eventId}`),
  holdSeats: (eventId, seatIds) =>
    request(`/api/bookings/events/${eventId}/hold`, {
      method: "POST",
      body: JSON.stringify({ seatIds })
    }),
  createBooking: (eventId, payload) =>
    request(`/api/bookings/events/${eventId}/book`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  verifyTicket: (payload) =>
    request("/api/bookings/verify", {
      method: "POST",
      body: JSON.stringify({ payload })
    })
};
