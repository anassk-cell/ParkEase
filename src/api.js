export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    throw new ApiError(`Could not reach the ParkEase API: ${error.message}`, 0);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload.error || `The request failed (${response.status}).`, response.status, payload);
  }
  return payload;
}

export function getServiceUnavailableMessage(health) {
  if (!health) return "The ParkEase API has not reported its service status.";
  if (health.capabilities?.accountAndReservationWrites) return "";
  const missing = [];
  if (!health.capabilities?.accountAndReservationWrites) {
    if (health.mode === "demo") missing.push("demo mode is read-only");
    if (health.services?.database !== "connected") missing.push("MongoDB is not connected");
    if (health.services?.mmrBoundary !== "configured") missing.push("the official MMR boundary is not configured");
  }
  return `Reservations are disabled because ${missing.join(" and ")}.`;
}
