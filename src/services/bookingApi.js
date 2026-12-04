import { apiFetch } from '../config/api';
import { customerRequest } from "../customer/customerApi";


async function apiRequest(endpoint, options = {}) {
  const response = await apiFetch(`${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      JSON.stringify(data)
    );
  }

  return data;
}

export async function getRoomTypes() {
  const data = await apiRequest("/api/rooms/types/");
  const rooms = Array.isArray(data) ? data : data?.results;
  if (!Array.isArray(rooms)) throw new Error("Unexpected accommodation response. Please contact our team.");
  return rooms;
}

export function checkAvailability(checkIn, checkOut, facilityCode) {
  const params = new URLSearchParams({
    check_in: checkIn,
    check_out: checkOut,
  });

  if (facilityCode) params.set('facility', facilityCode);
  return apiRequest(
    `/api/rooms/availability/?${params.toString()}`
  );
}

export function createReservation(reservation) {
  return customerRequest("/api/reservations/", {
    method: "POST",
    body: JSON.stringify(reservation),
  });
}
