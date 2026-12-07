import { apiFetch, apiRequestUrl, checkStaffSession } from '../config/api';
let csrfToken = null;
function getCookie(name) {
  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return decodeURIComponent(value.join("="));
    }
  }

  return null;
}

function upload(path, { method, headers, body, onProgress }) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, apiRequestUrl(path));
    request.withCredentials = true;
    request.timeout = 60000;
    Object.entries(headers).forEach(([key, value]) => request.setRequestHeader(key, value));
    request.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onerror = () => reject(new Error("The API could not be reached. Reopen the resource before retrying."));
    request.ontimeout = () => reject(new Error("The upload timed out. Reopen the resource before retrying."));
    request.onload = () => resolve(new Response(request.status === 204 ? null : request.responseText, { status: request.status }));
    request.send(body);
  });
}

export async function staffRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    ...(options.headers || {}),
  };

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers["X-CSRFToken"] = csrfToken || await initializeCsrf();
  }

  const { onProgress, download, ...fetchOptions } = options;
  const response = onProgress && options.body instanceof FormData
    ? await upload(path, { ...options, method, headers, onProgress })
    : await apiFetch(path, { ...fetchOptions, method, credentials: "include", headers }, 12000, path !== "/api/staff/csrf/");

  if (response.ok && download) return response.blob();
  if (response.status === 204) return null;
  const data = await response.json().catch(() => {
    if (response.ok) throw new Error("The API returned an invalid response. Please try again.");
    return {};
  });

  if (!response.ok) {
    if (!["/api/staff/me/", "/api/staff/login/"].includes(path)) await checkStaffSession(response.status);
    const detail = data.detail || (Object.keys(data).length ? Object.entries(data).map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(' ') : String(errors)}`).join(' · ') : null);

    const message =
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `Request failed (${response.status})`;

    const error = new Error(message);
    error.status = response.status;

    throw error;
  }

  return data;
}

async function initializeCsrf() {
  const data = await staffRequest("/api/staff/csrf/");

  csrfToken = data.csrfToken || getCookie("csrftoken");

  if (!csrfToken) {
    throw new Error(
      "Could not obtain CSRF token from Django."
    );
  }

  return csrfToken;
}
export const staffApi = {
  // Authentication
  csrf: initializeCsrf,

  login: async (username, password) => {
    await initializeCsrf();

    const data = await staffRequest("/api/staff/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });

    // Django rotates the CSRF secret after login.
    csrfToken = null;
    await initializeCsrf();

    return data;
  },

  me: signal => staffRequest("/api/staff/me/", { signal }),

  logout: async () => {
    await initializeCsrf();

    const data = await staffRequest("/api/staff/logout/", {
      method: "POST",
    });

    csrfToken = null;
    return data;
  },

  // Dashboard
  dashboard: signal =>
    staffRequest("/api/reservations/dashboard/", { signal }),

  // Reservation list
  reservations: (search = "", status = "") => {
    const params = new URLSearchParams();

    if (search) params.set("search", search);
    if (status) params.set("status", status);

    const query = params.toString();

    return staffRequest(
      `/api/staff/reservations/${query ? `?${query}` : ""}`
    );
  },

  // Room availability
  availableRooms: (id) =>
    staffRequest(
      `/api/staff/reservations/${id}/available-rooms/`
    ),

  // Confirm a reservation
  confirmReservation: async (id, roomId) => {
    await initializeCsrf();

    return staffRequest(
      `/api/staff/reservations/${id}/confirm/`,
      {
        method: "POST",
        body: JSON.stringify({
          room_id: Number(roomId),
        }),
      }
    );
  },

  // Check in, check out, or cancel
  reservationAction: async (id, action) => {
    const allowedActions = [
      "check-in",
      "check-out",
      "cancel",
      "delete",
      "invite-review",
    ];

    if (!allowedActions.includes(action)) {
      throw new Error("Invalid reservation action.");
    }

    await initializeCsrf();

    return staffRequest(
      `/api/staff/reservations/${id}/${action}/`,
      {
        method: "POST",
      }
    );
  },

  // Airbnb / short-stay management
  airbnbBookings: (status = "") => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);

    const query = params.toString();

    return staffRequest(
      `/api/shortstays/staff/bookings/${query ? `?${query}` : ""}`
    );
  },

  airbnbAction: async (id, action) => {
    const allowed = [
      "confirm",
      "cancel",
      "check-in",
      "check-out",
      "delete",
      "invite-review",
    ];

    if (!allowed.includes(action)) {
      throw new Error("Invalid Airbnb booking action.");
    }

    await initializeCsrf();

    return staffRequest(
      `/api/shortstays/staff/bookings/${id}/${action}/`,
      { method: "POST" }
    );
  },
  reconciliation: (facilityId) =>
  staffRequest(
    `/api/payments/facilities/${facilityId}/reconciliation/`
  ),

reconciliationRows: (facilityId, status = "pending") =>
  staffRequest(
    `/api/payments/facilities/${facilityId}/reconciliation/rows/?status=${encodeURIComponent(status)}`
  ),

reviewStatementRow: async (facilityId, rowId, decision, notes) => {
  await initializeCsrf();

  return staffRequest(
    `/api/payments/facilities/${facilityId}/reconciliation/rows/${rowId}/review/`,
    {
      method: "POST",
      body: JSON.stringify({ decision, notes }),
    }
  );
},

};
