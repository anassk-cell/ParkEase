import { useCallback, useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  Activity, ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Building2, CarFront,
  Check, ChevronDown, CircleAlert, Clock3, LogIn, LogOut, MapPinned,
  Menu, Moon, ParkingCircle, Search, ShieldCheck, SlidersHorizontal, Sun, Users,
  Wifi, X, Zap,
} from "lucide-react";
import { apiRequest, getServiceUnavailableMessage } from "./api.js";
import "./App.css";

gsap.registerPlugin(ScrollTrigger);

const areas = [
  "All MMR areas", "Mumbai", "Thane", "Navi Mumbai", "Kalyan-Dombivli",
  "Bhiwandi", "Mira-Bhayandar", "Vasai-Virar", "Panvel", "Ulhasnagar",
  "Ambernath", "Badlapur",
];

const modules = [
  { number: "01", title: "Occupancy sensing", icon: Wifi, label: "IoT monitoring", description: "Track slot occupancy with connected sensors and provide facility teams with a clearer, current view." },
  { number: "02", title: "Automatic block planning", icon: SlidersHorizontal, label: "Facility planning", description: "Organize capacity into blocks so utilization, availability, and allocation are easier to manage." },
  { number: "03", title: "Intelligent allocation", icon: ParkingCircle, label: "Slot allocation", description: "Assign available spaces systematically, with server-side availability checks and booking records." },
  { number: "04", title: "ETA prediction", icon: Clock3, label: "Prediction service", description: "Connect a validated ETA model to help drivers plan their arrival—not an unverified live promise." },
  { number: "05", title: "Reservation workflow", icon: BadgeCheck, label: "Driver experience", description: "Give users a clear booking workflow backed by actual slot state and authenticated accounts." },
  { number: "06", title: "MMR safeguards", icon: ShieldCheck, label: "Geospatial validation", description: "Keep facility search, registration, and allocation inside the authoritative MMR boundary." },
];

const steps = [
  { icon: Wifi, title: "Sense occupancy", text: "Sensors report parking-space status to the management system." },
  { icon: SlidersHorizontal, title: "Plan the blocks", text: "Group spaces into useful blocks and understand facility capacity." },
  { icon: Search, title: "Find a facility", text: "Search and filter eligible parking within the MMR project boundary." },
  { icon: ArrowUpRight, title: "Allocate & arrive", text: "Reserve an available space and use a validated arrival-time service." },
];

function formatStatus(value) {
  if (value === "configured" || value === "connected") return "Ready";
  if (value === "not-configured") return "Needs setup";
  return value || "Unknown";
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("parkease-theme") || "light";
    } catch (error) {
      console.warn("Could not read the saved theme preference.", error);
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("parkease-theme", theme);
    } catch (error) {
      console.warn("Could not save the theme preference.", error);
    }
  }, [theme]);

  return (
    <button
      className="icon-button"
      type="button"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

function MmrMap({ health }) {
  const mapElement = useRef(null);
  const [mapState, setMapState] = useState({ status: "loading", message: "Checking regional map setup…" });
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    let active = true;
    let map;
    let overlay;

    async function initializeMap() {
      if (health?.services?.mmrBoundary !== "configured") {
        setMapState({
          status: "locked",
          message: "The map stays disabled until an authoritative MMR boundary file is configured. This prevents an approximate radius from being mistaken for the official region.",
        });
        return;
      }
      if (!key) {
        setMapState({ status: "locked", message: "Configure a restricted Google Maps JavaScript API key in VITE_GOOGLE_MAPS_API_KEY to enable the map." });
        return;
      }

      const region = await apiRequest("/geo/boundary");
      if (!active) return;
      const loader = new Loader({ apiKey: key, version: "weekly" });
      const google = await loader.load();
      if (!active || !mapElement.current) return;

      const bounds = new google.maps.LatLngBounds();
      const polygons = region.boundary.geometry.type === "Polygon"
        ? [region.boundary.geometry.coordinates]
        : region.boundary.geometry.coordinates;
      polygons.forEach((polygon) => polygon.forEach((ring) => ring.forEach(([lng, lat]) => bounds.extend({ lat, lng }))));
      const center = bounds.getCenter();
      map = new google.maps.Map(mapElement.current, {
        center,
        zoom: 10,
        minZoom: 8,
        maxZoom: 17,
        restriction: { latLngBounds: bounds, strictBounds: true },
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
        backgroundColor: "#eaf0ed",
      });
      overlay = polygons.map((polygon) => new google.maps.Polygon({
        paths: polygon.map((ring) => ring.map(([lng, lat]) => ({ lat, lng }))),
        map,
        strokeColor: "#159b68",
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: "#159b68",
        fillOpacity: 0.08,
        clickable: false,
      }));

      region.facilities.forEach((facility) => {
        const [lng, lat] = facility.coordinates;
        const marker = new google.maps.Marker({ map, position: { lat, lng }, title: facility.name });
        const infoContent = document.createElement("div");
        const title = document.createElement("strong");
        const area = document.createElement("div");
        const available = document.createElement("div");
        title.textContent = facility.name;
        area.textContent = facility.area;
        available.textContent = `${facility.availableSpaces} spaces reported available`;
        infoContent.append(title, area, available);
        const info = new google.maps.InfoWindow({
          content: infoContent,
        });
        marker.addListener("click", () => info.open({ map, anchor: marker }));
      });
      map.fitBounds(bounds, 28);
      setMapState({ status: "ready", message: "Map boundary and facility markers are served only after server-side MMR validation." });
    }

    initializeMap().catch((error) => {
      if (!active) return;
      setMapState({ status: "error", message: error.message || "The regional map could not be loaded." });
    });

    return () => {
      active = false;
      if (overlay) overlay.forEach((polygon) => polygon.setMap(null));
      if (map && window.google?.maps?.event) window.google.maps.event.clearInstanceListeners(map);
    };
  }, [health?.services?.mmrBoundary, key]);

  return (
    <div className={`map-shell map-${mapState.status}`}>
      {mapState.status === "ready" && <div className="google-map" ref={mapElement} aria-label="Parking facilities inside the verified MMR boundary" />}
      {mapState.status !== "ready" && (
        <div className="map-lockup">
          <div className="map-art" aria-hidden="true">
            <div className="map-grid" />
            <div className="map-road road-one" />
            <div className="map-road road-two" />
            <div className="map-boundary">MMR BOUNDARY REQUIRED</div>
          </div>
          <div className="map-message">
            <span className="map-lock-icon"><MapPinned size={18} /></span>
            <div><strong>{mapState.status === "loading" ? "Checking map services" : "Regional map is safely gated"}</strong><p>{mapState.message}</p></div>
          </div>
        </div>
      )}
      <div className="map-caption"><span><i className={`service-dot ${mapState.status === "ready" ? "is-ready" : ""}`} />Google Maps · MMR scope</span><span>{mapState.status === "ready" ? "Verified region" : "Setup required"}</span></div>
    </div>
  );
}

function AuthDialog({ open, onClose, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const result = await apiRequest(`/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      onSuccess(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close icon-button" type="button" aria-label="Close" onClick={onClose}><X size={18} /></button>
        <span className="mono eyebrow">ParkEase account</span>
        <h2 id="auth-title">{mode === "login" ? "Welcome back." : "Create your account."}</h2>
        <p>Accounts are available when the production database is connected. Demo browsing never requires sign-in.</p>
        <form className="form-stack" onSubmit={submit}>
          {mode === "register" && <label>Your name<input name="name" autoComplete="name" minLength="2" maxLength="80" required placeholder="Full name" /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
          <label>Password<input name="password" type="password" minLength="10" autoComplete={mode === "login" ? "current-password" : "new-password"} required placeholder="At least 10 characters" /></label>
          {error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
          <button className="button button-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={16} /></button>
        </form>
        <button className="text-button" type="button" onClick={() => { setError(""); setMode((current) => current === "login" ? "register" : "login"); }}>
          {mode === "login" ? "New to ParkEase? Create an account" : "Already have an account? Sign in"}
        </button>
      </section>
    </div>
  );
}

function BookingDialog({ facility, onClose, onBooked }) {
  const [detail, setDetail] = useState(null);
  const [slot, setSlot] = useState("");
  const [durationHours, setDurationHours] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/facilities/${encodeURIComponent(facility.id)}`)
      .then(({ facility: result }) => {
        if (!active) return;
        setDetail(result);
        setSlot(result.availableSlotNumbers?.[0] || "");
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [facility.id]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiRequest("/bookings", {
        method: "POST",
        body: JSON.stringify({ facilityId: facility.id, slotNumber: slot, durationHours: Number(durationHours) }),
      });
      onBooked();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <button className="modal-close icon-button" type="button" aria-label="Close" onClick={onClose}><X size={18} /></button>
        <span className="mono eyebrow">Reservation · {facility.area}</span>
        <h2 id="booking-title">{facility.name}</h2>
        <p>Only facilities validated inside the configured official MMR boundary can be booked.</p>
        {detail ? (
          <form className="form-stack" onSubmit={submit}>
            <label>Available parking slot<select value={slot} onChange={(event) => setSlot(event.target.value)} required>
              {(detail.availableSlotNumbers || []).map((number) => <option key={number} value={number}>{number}</option>)}
            </select></label>
            <label>Reservation length<select value={durationHours} onChange={(event) => setDurationHours(event.target.value)}>
              {[1, 2, 3, 4, 6, 8, 12].map((hours) => <option key={hours} value={hours}>{hours} hour{hours > 1 ? "s" : ""}</option>)}
            </select></label>
            {!slot && <p className="form-error"><CircleAlert size={15} />No slots are currently available.</p>}
            {error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
            <button className="button button-full" disabled={busy || !slot}>{busy ? "Confirming…" : "Confirm reservation"}<ArrowRight size={16} /></button>
          </form>
        ) : error ? <p className="form-error"><CircleAlert size={15} />{error}</p> : <div className="loading-inline"><span className="spinner" />Loading verified availability…</div>}
      </section>
    </div>
  );
}

function FacilityCard({ facility, onReserve, reservationDisabled }) {
  const fill = facility.totalSpaces ? Math.round((facility.availableSpaces / facility.totalSpaces) * 100) : 0;
  return (
    <article className="facility-card">
      <div className="facility-card-top"><span className="facility-symbol"><ParkingCircle size={18} /></span><span className={`data-badge ${facility.dataMode === "LIVE" ? "live" : ""}`}>{facility.dataMode === "LIVE" ? "LIVE DATA" : "DEMO DATA"}</span></div>
      <div className="facility-info"><h3>{facility.name}</h3><span>{facility.address} · {facility.area}</span></div>
      <div className="space-number"><strong>{facility.availableSpaces}</strong><span> / {facility.totalSpaces} spaces available</span></div>
      <div className="capacity-track"><span style={{ width: `${fill}%` }} /></div>
      <div className="facility-card-bottom"><span>{facility.dataMode === "LIVE" ? "Sensor status verified" : "Illustrative availability"}</span>
        <button className="button button-small" type="button" disabled={reservationDisabled || !facility.bookable} title={reservationDisabled ? "Enable MongoDB and configure the official MMR boundary to allow reservations." : undefined} onClick={() => onReserve(facility)}>
          {reservationDisabled || !facility.bookable ? "Demo only" : "Reserve"}<ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  );
}

function OperatorPanel({ user, onFacilityCreated }) {
  const [facilities, setFacilities] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [busySlot, setBusySlot] = useState("");

  const loadMine = useCallback(async () => {
    try {
      const result = await apiRequest("/facilities/mine");
      setFacilities(result.facilities);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => { loadMine(); }, [loadMine]);

  async function createFacility(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const values = new FormData(event.currentTarget);
    try {
      const result = await apiRequest("/facilities", {
        method: "POST",
        body: JSON.stringify({
          name: values.get("name"),
          area: values.get("area"),
          address: values.get("address"),
          coordinates: [Number(values.get("longitude")), Number(values.get("latitude"))],
          blocks: [{ name: values.get("block"), spaces: Number(values.get("spaces")) }],
        }),
      });
      setMessage(`${result.facility.name} was added inside the validated region.`);
      formElement.reset();
      await loadMine();
      onFacilityCreated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateSlot(facility, slot) {
    const key = `${facility.id}:${slot.number}`;
    setBusySlot(key);
    setError("");
    try {
      await apiRequest(`/facilities/${facility.id}/slots/${encodeURIComponent(slot.number)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: slot.status === "occupied" ? "available" : "occupied" }),
      });
      await loadMine();
      onFacilityCreated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusySlot("");
    }
  }

  return (
    <section className="operator-panel">
      <div className="section-heading"><span className="mono eyebrow">{user.role} workspace</span><h2>Facility operations</h2><p>Register a facility only after backend MMR boundary validation is configured.</p></div>
      <div className="operator-grid">
        <form className="operator-form" onSubmit={createFacility}>
          <h3>Register a facility</h3>
          <label>Facility name<input name="name" minLength="2" maxLength="100" required /></label>
          <label>MMR area<select name="area" required>{areas.slice(1).map((area) => <option key={area}>{area}</option>)}</select></label>
          <label>Street address<input name="address" minLength="4" maxLength="200" required /></label>
          <div className="coordinate-grid"><label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" required /></label><label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" required /></label></div>
          <div className="coordinate-grid"><label>Block name<input name="block" maxLength="30" defaultValue="A" required /></label><label>Spaces<input name="spaces" type="number" min="1" max="100" defaultValue="12" required /></label></div>
          {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
          {message && <p className="form-success"><Check size={15} />{message}</p>}
          <button className="button button-full" disabled={busy}>{busy ? "Validating…" : "Validate & register"}<ArrowRight size={16} /></button>
        </form>
        <div className="operator-facilities"><h3>Your facilities</h3>{facilities.length ? facilities.map((facility) => (
          <details className="operator-facility-detail" key={facility.id}>
            <summary className="operator-facility"><Building2 size={17} /><div><strong>{facility.name}</strong><span>{facility.area} · {facility.availableSpaces}/{facility.totalSpaces} available</span></div><ChevronDown size={15} /></summary>
            <div className="operator-slots">{(facility.slots || []).map((slot) => {
              const key = `${facility.id}:${slot.number}`;
              return <button className={`slot-chip slot-${slot.status}`} type="button" key={key} disabled={slot.status === "reserved" || busySlot === key} title={slot.status === "reserved" ? "A reserved slot cannot be changed." : "Toggle the operator-reported occupancy status."} onClick={() => updateSlot(facility, slot)}>{slot.number}<small>{slot.status}</small></button>;
            })}</div>
          </details>
        )) : <p className="empty-state">No registered facilities yet.</p>}</div>
      </div>
    </section>
  );
}

function AdminPanel() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [busyUser, setBusyUser] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [overviewResult, usersResult] = await Promise.all([
        apiRequest("/admin/overview"),
        apiRequest("/admin/users"),
      ]);
      setOverview(overviewResult);
      setUsers(usersResult.users);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function updateRole(user, role) {
    setBusyUser(user._id);
    setError("");
    try {
      await apiRequest(`/admin/users/${user._id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyUser("");
    }
  }

  return (
    <section className="operator-panel admin-panel">
      <div className="section-heading"><span className="mono eyebrow">Administrator workspace</span><h2>Platform overview</h2><p>Manage user access and review system readiness.</p></div>
      {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      {overview && <div className="admin-stats"><div><strong>{overview.users}</strong><span>Users</span></div><div><strong>{overview.facilities}</strong><span>Facilities</span></div><div><strong>{overview.confirmedBookings}</strong><span>Bookings</span></div><div><strong>{overview.boundaryReady ? "Ready" : "Blocked"}</strong><span>MMR boundary</span></div></div>}
      <h3>Account roles</h3>
      <div className="admin-users">{users.map((user) => <div className="admin-user" key={user._id}><div><strong>{user.name}</strong><span>{user.email}</span></div><span className="role-pill">{user.role}</span>{user.role !== "admin" && <button className="button button-small" disabled={busyUser === user._id} onClick={() => updateRole(user, user.role === "operator" ? "user" : "operator")}>{user.role === "operator" ? "Remove operator" : "Make operator"}</button>}</div>)}</div>
    </section>
  );
}

function BookingsPanel({ user, bookings, loading, error, onCancel }) {
  return (
    <section className="bookings-panel">
      <div className="section-heading"><span className="mono eyebrow">Driver workspace · {user.name}</span><h2>Your reservations</h2><p>Booking history is loaded from your signed-in account.</p></div>
      {error && <p className="form-error"><CircleAlert size={15} />{error}</p>}
      {loading ? <div className="loading-inline"><span className="spinner" />Loading bookings…</div> : bookings.length ? (
        <div className="booking-list">{bookings.map((booking) => <article className="booking-row" key={booking._id}><div className="booking-icon"><CarFront size={19} /></div><div><strong>{booking.facilityId?.name || "Parking facility"}</strong><span>{booking.facilityId?.area} · {booking.block} / {booking.slotNumber}</span></div><div className="booking-date"><strong>{new Date(booking.startsAt).toLocaleDateString()}</strong><span>{booking.status}</span></div>{booking.status === "confirmed" && <button className="text-button cancel-button" type="button" onClick={() => onCancel(booking._id)}>Cancel</button>}</article>)}</div>
      ) : <p className="empty-state">No reservations yet. Search for a facility to get started when booking services are configured.</p>}
    </section>
  );
}

export default function App() {
  const introRef = useRef(null);
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [facilityError, setFacilityError] = useState("");
  const [area, setArea] = useState("all");
  const [query, setQuery] = useState("");
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [bookingFacility, setBookingFacility] = useState(null);
  const [pendingFacility, setPendingFacility] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");
  const [eta, setEta] = useState(null);
  const [etaError, setEtaError] = useState("");
  const [etaBusy, setEtaBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const facilityRequestId = useRef(0);

  const refreshFacilities = useCallback(async (nextArea = area, nextQuery = query) => {
    const requestId = ++facilityRequestId.current;
    setFacilitiesLoading(true);
    const params = new URLSearchParams();
    if (nextArea !== "all") params.set("area", nextArea);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    try {
      const result = await apiRequest(`/facilities${params.size ? `?${params}` : ""}`);
      if (requestId === facilityRequestId.current) {
        setFacilities(result.facilities);
        setFacilityError("");
      }
    } catch (error) {
      if (requestId === facilityRequestId.current) setFacilityError(error.message);
    } finally {
      if (requestId === facilityRequestId.current) setFacilitiesLoading(false);
    }
  }, [area, query]);

  const refreshBookings = useCallback(async () => {
    if (!user) return;
    setBookingsLoading(true);
    setBookingsError("");
    try {
      const result = await apiRequest("/bookings/mine");
      setBookings(result.bookings);
    } catch (error) {
      setBookingsError(error.message);
    } finally {
      setBookingsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    apiRequest("/health").then((result) => {
      if (!active) return;
      setHealth(result);
      setHealthError("");
    }).catch((error) => {
      if (active) setHealthError(error.message);
    });
    apiRequest("/auth/me").then((result) => {
      if (active) setUser(result.user);
    }).catch((error) => {
      if (active && error.status !== 401) setHealthError(error.message);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => refreshFacilities(), 180);
    return () => window.clearTimeout(timer);
  }, [refreshFacilities]);
  useEffect(() => { if (user) refreshBookings(); else setBookings([]); }, [user, refreshBookings]);

  useEffect(() => {
    if (!introRef.current) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      introRef.current.classList.add("intro-static");
      return undefined;
    }
    let smoothScroller = null;
    let lenisTick = null;
    let handleResize;
    const context = gsap.context(() => {
      const intro = introRef.current;
      const visiblePath = intro.querySelector("#ip");
      let pathLength = visiblePath.getTotalLength();
      const lineProgress = { value: 0 };
      const applyLine = () => { visiblePath.style.strokeDashoffset = String(pathLength * (1 - lineProgress.value)); };
      const buildPath = () => {
        const width = intro.clientWidth;
        const height = intro.clientHeight;
        const segments = [[.61, -.06], [.55, .15, .29, .10, .28, .24], [.26, .38, .62, .36, .62, .22], [.62, .08, .34, .14, .30, .30], [.28, .46, .96, .40, .94, .56], [.92, .72, .10, .60, .12, .78], [.14, .92, .50, .88, .50, 1.06]];
        let d = `M${segments[0][0] * width} ${segments[0][1] * height}`;
        for (let index = 1; index < segments.length; index += 1) {
          const point = segments[index];
          d += ` C${point[0] * width} ${point[1] * height},${point[2] * width} ${point[3] * height},${point[4] * width} ${point[5] * height}`;
        }
        intro.querySelector("svg").setAttribute("viewBox", `0 0 ${width} ${height}`);
        const stroke = Math.max(7, width * .008);
        intro.querySelectorAll("path").forEach((path) => { path.style.strokeWidth = `${stroke}px`; path.setAttribute("d", d); });
        pathLength = visiblePath.getTotalLength();
        visiblePath.style.strokeDasharray = String(pathLength);
        applyLine();
      };
      buildPath();
      handleResize = () => {
        buildPath();
        ScrollTrigger.refresh();
      };
      window.addEventListener("resize", handleResize);
      gsap.set([".intro-copy-two", ".intro-copy-three", ".intro-finale"], { autoAlpha: 0 });
      gsap.set(".intro-band", { yPercent: 100 });
      gsap.timeline({
        scrollTrigger: { trigger: intro, start: "top top", end: "+=4300", scrub: .6, pin: true, anticipatePin: 1 },
      }).to(lineProgress, { value: 1, duration: 8, ease: "none", onUpdate: applyLine }, 0)
        .to(".intro-copy-one", { autoAlpha: 0, filter: "blur(14px)", y: -45, duration: .8, ease: "none" }, 1.4)
        .fromTo(".intro-copy-two .intro-line", { autoAlpha: 0, y: 45, filter: "blur(14px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: .22, duration: .7, ease: "none" }, 2)
        .to(".intro-copy-two", { autoAlpha: 0, filter: "blur(14px)", y: -40, duration: .8, ease: "none" }, 4)
        .fromTo(".intro-copy-three", { autoAlpha: 0, y: 35, filter: "blur(14px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: .8, ease: "none" }, 4.35)
        .to(".intro-copy-three", { autoAlpha: 0, duration: .6, ease: "none" }, 6.1)
        .fromTo(".intro-finale", { autoAlpha: 0, y: 35, scale: .96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: "none" }, 6.7)
        .to(".intro-band", { yPercent: 0, duration: 1, ease: "none" }, 7)
        .to({}, { duration: 1 });
      gsap.from(".stat-block", { y: 30, opacity: 0, duration: .7, stagger: .15, scrollTrigger: { trigger: ".stats-row", start: "top 80%" } });
      gsap.from(".feature-card", { y: 24, opacity: 0, duration: .65, stagger: .09, scrollTrigger: { trigger: ".feature-grid", start: "top 82%" } });
      gsap.utils.toArray(".reveal").forEach((element) => {
        gsap.fromTo(element, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 88%", once: true } });
      });
      gsap.utils.toArray("[data-count]").forEach((element) => {
        const counter = { value: 0 };
        const total = Number(element.dataset.count);
        ScrollTrigger.create({
          trigger: element, start: "top 85%", once: true,
          onEnter: () => gsap.to(counter, { value: total, duration: 1.4, ease: "power2.out", onUpdate: () => { element.textContent = Math.round(counter.value); } }),
        });
      });
      if (typeof Lenis !== "undefined") {
        smoothScroller = new Lenis();
        lenisTick = (time) => smoothScroller.raf(time * 1000);
        smoothScroller.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(lenisTick);
        gsap.ticker.lagSmoothing(0);
      }
    });
    return () => {
      window.removeEventListener("resize", handleResize);
      if (lenisTick) gsap.ticker.remove(lenisTick);
      if (smoothScroller) smoothScroller.destroy();
      context.revert();
    };
  }, []);

  async function handleEta(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setEtaBusy(true);
    setEtaError("");
    setEta(null);
    try {
      const result = await apiRequest("/eta/estimate", {
        method: "POST",
        body: JSON.stringify({ distanceKm: Number(form.get("distanceKm")), traffic: form.get("traffic") }),
      });
      setEta(result);
    } catch (error) {
      setEtaError(error.message);
    } finally {
      setEtaBusy(false);
    }
  }

  async function handleReserve(facility) {
    if (!health?.capabilities?.accountAndReservationWrites) {
      setNotice(getServiceUnavailableMessage(health));
      return;
    }
    if (!user) {
      setPendingFacility(facility);
      setAuthOpen(true);
      return;
    }
    setBookingFacility(facility);
  }

  function handleAuthSuccess(nextUser) {
    setUser(nextUser);
    setAuthOpen(false);
    setNotice("");
    if (pendingFacility) {
      setBookingFacility(pendingFacility);
      setPendingFacility(null);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      setUser(null);
      setBookings([]);
      setNotice("You have signed out.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function cancelBooking(id) {
    try {
      await apiRequest(`/bookings/${id}`, { method: "DELETE" });
      await refreshBookings();
      setNotice("Reservation cancelled.");
    } catch (error) {
      setBookingsError(error.message);
    }
  }

  const reservationDisabled = !health?.capabilities?.accountAndReservationWrites;
  const siteStatus = healthError
    ? "API connection needs attention"
    : health?.mode === "demo" ? "Demo mode · read only" : health ? "ParkEase services online" : "Checking services";

  return (
    <main className="app-shell" id="top">
      <header className="site-nav">
        <a className="brand" href="#top" aria-label="ParkEase home"><span className="brand-symbol">P</span><span>Park<span>Ease</span></span></a>
        <nav className={`nav-links ${mobileMenuOpen ? "open" : ""}`} aria-label="Main navigation">
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
          <a href="#how" onClick={() => setMobileMenuOpen(false)}>How it works</a>
          <a href="#facilities" onClick={() => setMobileMenuOpen(false)}>Find parking</a>
          <a href="#region" onClick={() => setMobileMenuOpen(false)}>MMR scope</a>
          {user?.role === "operator" && <a href="#operator" onClick={() => setMobileMenuOpen(false)}>Operator</a>}
          {user?.role === "admin" && <a href="#admin" onClick={() => setMobileMenuOpen(false)}>Admin</a>}
          {user && <a href="#account" onClick={() => setMobileMenuOpen(false)}>My bookings</a>}
        </nav>
        <div className="nav-actions">
          <span className={`api-status ${healthError ? "status-error" : ""}`}><i />{siteStatus}</span>
          <ThemeToggle />
          {user ? <button className="button button-quiet" onClick={handleLogout}><LogOut size={15} />Sign out</button> : <button className="button button-quiet" onClick={() => setAuthOpen(true)}><LogIn size={15} />Sign in</button>}
          <button className="icon-button menu-button" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}</button>
        </div>
      </header>

      {healthError && <div className="system-notice error-notice"><CircleAlert size={16} />{healthError}. Start the API with <code>npm run dev</code>.</div>}
      {notice && <div className="system-notice"><CircleAlert size={16} /><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={15} /></button></div>}

      <section className="intro" id="intro" ref={introRef}>
        <svg className="intro-svg" aria-hidden="true"><path id="ig" className="intro-path-ghost" /><path id="ip" className="intro-path-progress" /></svg>
        <div className="intro-layer intro-copy-one"><p>Finding parking should not feel like another commute.</p></div>
        <div className="intro-layer intro-copy-two"><p><span className="intro-line">Know the space.</span><span className="intro-line">Plan the block.</span><span className="intro-line">Move smarter.</span></p></div>
        <div className="intro-layer intro-copy-three"><p>Built around MMR.</p></div>
        <div className="intro-layer intro-finale">
          <span className="intro-mark"><ParkingCircle size={26} /></span>
          <h1>PARKEASE</h1>
          <a className="button" href="#facilities">Explore parking <ArrowDown size={16} /></a>
        </div>
        <div className="intro-band"><span>Park smart</span><span>Live easy · Mumbai Metropolitan Region</span><span>IoT · Planning · Allocation</span></div>
        <div className="intro-scroll"><span>Scroll to explore</span><ArrowDown size={14} /></div>
      </section>

      <section className="built-section" id="about">
        <div className="built-copy">
          <span className="mono eyebrow">ParkEase · Smart parking management</span>
          <h2><span className="text-muted">A smarter way to</span><br /><span className="accent">FIND PARKING</span><br />in the city.</h2>
          <p>One connected concept bringing drivers, parking operators, and infrastructure together—focused on the Mumbai Metropolitan Region.</p>
          <i className="decor-block block-one" /><i className="decor-block block-two" />
        </div>
        <div className="stats-row">
          <div className="stat-block"><strong data-count="1">0</strong><span>Regional scope · MMR</span></div>
          <div className="stat-block"><strong data-count="3">0</strong><span>Demo facilities</span></div>
          <div className="stat-block"><strong data-count="6">0</strong><span>Core modules</span></div>
        </div>
      </section>

      <div className="marquee"><div>PARK SMART <i>✦</i> LIVE EASY <i>✦</i> MMR FIRST <i>✦</i> PARK SMART <i>✦</i> LIVE EASY <i>✦</i> MMR FIRST <i>✦</i></div></div>
      <div className="marquee reverse"><div>SENSE <i>✦</i> PLAN <i>✦</i> ALLOCATE <i>✦</i> ARRIVE <i>✦</i> SENSE <i>✦</i> PLAN <i>✦</i> ALLOCATE <i>✦</i> ARRIVE <i>✦</i></div></div>

      <section className="how-section" id="how">
        <div className="section-heading reveal">
          <span className="mono eyebrow">The ParkEase system</span>
          <h2>Parking, organized<br /><span className="accent">from the ground up.</span></h2>
          <p>The complete journey connects occupancy monitoring to a more organized arrival. Live sensor and booking services activate only when the backend is configured.</p>
        </div>
        <div className="feature-grid">{modules.map(({ number, title, icon: Icon, label, description }, index) => (
          <article className={`feature-card feature-card-${index + 1}`} key={number}>
            <div className="feature-card-top"><span className="mono">{number} / MODULE</span><Icon size={20} strokeWidth={1.7} /></div>
            <div className="feature-card-icon"><Icon size={21} /></div>
            <h3>{title}</h3><p>{description}</p><span className="module-label">{label}</span>
          </article>
        ))}</div>
      </section>

      <section className="workflow-section">
        <div className="section-heading reveal">
          <span className="mono eyebrow">A connected workflow</span>
          <h2>From the first sensor<br />to <span className="accent">the final space.</span></h2>
        </div>
        <div className="workflow-grid">{steps.map(({ icon: Icon, title, text }, index) => (
          <article className="workflow-step" key={title}>
            <span className="step-count">0{index + 1}</span><span className="step-icon"><Icon size={19} /></span>
            <h3>{title}</h3><p>{text}</p>{index < steps.length - 1 && <ArrowRight className="step-arrow" size={18} />}
          </article>
        ))}</div>
      </section>

      <section className="region-section" id="region">
        <div className="region-grid">
          <div className="region-copy reveal">
            <span className="mono eyebrow">Geographic scope · Mumbai Metropolitan Region</span>
            <h2>MMR first.<br /><span className="accent">By design.</span></h2>
            <p>Every facility, search result, and allocation must be checked against a verified regional boundary—on the frontend and again by the backend.</p>
            <div className="area-grid">{areas.slice(1).map((place) => <span className="area-chip" key={place}><i><Check size={12} /></i>{place}</span>)}</div>
            <div className="boundary-status"><ShieldCheck size={17} /><span><strong>Boundary service:</strong> {formatStatus(health?.services?.mmrBoundary)}</span></div>
          </div>
          <div className="region-visual reveal"><MmrMap health={health} /></div>
        </div>
      </section>

      <section className="facilities-section" id="facilities">
        <div className="section-heading reveal">
          <span className="mono eyebrow">Parking discovery · MMR</span>
          <h2>Find a place to <span className="accent">start.</span></h2>
          <p>Search facilities by MMR area. Demo entries are clearly labelled; production results require server-side boundary validation.</p>
        </div>
        <div className="facility-toolbar">
          <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search facility or area…" aria-label="Search facilities" /></label>
          <label className="filter-field"><SlidersHorizontal size={16} /><select value={area} onChange={(event) => setArea(event.target.value === "All MMR areas" ? "all" : event.target.value)} aria-label="Filter by MMR area">{areas.map((item) => <option key={item} value={item}>{item}</option>)}</select><ChevronDown size={15} /></label>
          <span className="facility-count">{facilitiesLoading ? "Loading…" : `${facilities.length} facilities`}</span>
        </div>
        {facilityError && <div className="inline-error"><CircleAlert size={16} />{facilityError}</div>}
        <div className="facility-grid">
          {facilities.map((facility) => <FacilityCard key={facility.id} facility={facility} onReserve={handleReserve} reservationDisabled={reservationDisabled} />)}
          {!facilityError && facilitiesLoading && facilities.length === 0 && <div className="empty-state loading-inline facility-loading"><span className="spinner" />Loading facilities…</div>}
          {!facilityError && !facilitiesLoading && facilities.length === 0 && <div className="empty-state">No facilities match that search. Adjust the area or search term.</div>}
        </div>
        {health?.mode === "demo" && <div className="demo-banner"><Activity size={17} /><span><strong>DEMO DATA</strong> · Sensor counts and facilities are illustrative. Reservations and account writes remain disabled until production services and the official boundary are configured.</span></div>}
      </section>

      <section className="eta-section" id="eta">
        <div className="eta-copy reveal">
          <span className="mono eyebrow">Arrival time · interactive estimate</span>
          <h2>Make room<br />for <span className="accent">what’s next.</span></h2>
          <p>Try the backend ETA demo. It uses a clearly labelled illustrative formula—not live routes, traffic feeds, or the previously evaluated regression model.</p>
          <div className="model-note"><Zap size={16} /><span>Model integration is kept separate so the validated Python prediction API can be connected later.</span></div>
          <div className="model-metrics"><span><strong>MAE ≈ 0.105</strong><small>Previously recorded evaluation</small></span><span><strong>R² ≈ 0.9998</strong><small>Not a live performance guarantee</small></span></div>
        </div>
        <form className="eta-card reveal" onSubmit={handleEta}>
          <div className="eta-card-head"><span className="mono">QUICK ETA · DEMO</span><Clock3 size={18} /></div>
          <label>Distance<select name="distanceKm" defaultValue="5"><option value="2">2 km</option><option value="5">5 km</option><option value="8">8 km</option><option value="12">12 km</option></select></label>
          <label>Traffic scenario<select name="traffic" defaultValue="moderate"><option value="light">Light · demo</option><option value="moderate">Moderate · demo</option><option value="heavy">Heavy · demo</option></select></label>
          <button className="button button-full" disabled={etaBusy}>{etaBusy ? "Calculating…" : "Calculate sample ETA"}<ArrowRight size={16} /></button>
          {etaError && <p className="form-error"><CircleAlert size={15} />{etaError}</p>}
          {eta && <div className="eta-result"><strong>~{eta.minutes} min</strong><span>{eta.notice}</span></div>}
          {!eta && !etaError && <p className="eta-help">Choose a distance and traffic scenario to get an illustrative estimate.</p>}
        </form>
      </section>

      {user && user.role === "user" && <div id="account"><BookingsPanel user={user} bookings={bookings} loading={bookingsLoading} error={bookingsError} onCancel={cancelBooking} /></div>}
      {user && (user.role === "operator" || user.role === "admin") && <div id="operator"><OperatorPanel user={user} onFacilityCreated={() => refreshFacilities()} /></div>}
      {user?.role === "admin" && <div id="admin"><AdminPanel /></div>}

      <section className="cta-section">
        <div className="cta-orbit" aria-hidden="true" />
        <div className="cta-content"><span className="mono">PARKEASE · PARK SMART. LIVE EASY.</span><h2>A better parking<br />experience starts <span>here.</span></h2><p>Explore the system, review MMR coverage, and see how smarter facility planning can simplify the everyday drive.</p><a className="button button-light" href="#facilities">Explore facilities<ArrowUpRight size={16} /></a></div>
        <div className="cta-stats"><div><Building2 size={18} /><span>Facility<br />management</span></div><div><Users size={18} /><span>Driver-first<br />experience</span></div><div><ShieldCheck size={18} /><span>MMR-scoped<br />by design</span></div></div>
      </section>

      <footer className="site-footer">
        <a className="brand" href="#top"><span className="brand-symbol">P</span><span>Park<span>Ease</span></span></a>
        <p>Park Smart. Live Easy. · SIH 2026 · Group 6 · PS 26027</p>
        <span className="mono">M.H. Saboo Siddik College of Engineering · Mumbai</span>
        <small>Concept prototype. Demo availability and ETA are illustrative. Live sensors, real bookings, map display, and MMR boundary enforcement require the documented integrations to be configured.</small>
      </footer>

      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); setPendingFacility(null); }} onSuccess={handleAuthSuccess} />
      {bookingFacility && user && <BookingDialog facility={bookingFacility} onClose={() => setBookingFacility(null)} onBooked={() => { refreshFacilities(); refreshBookings(); setNotice("Your reservation was confirmed."); }} />}
    </main>
  );
}
