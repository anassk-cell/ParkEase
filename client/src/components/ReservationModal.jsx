import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { X, Car, Clock, CalendarCheck, AlertCircle } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ReservationModal({ slot, facility, onClose, onSuccess }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const reduced = useReducedMotion();

  const [defaultStart] = useState(() => new Date(Date.now() + 5 * 60 * 1000).toISOString().slice(0, 16));
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || 'MH-02-EV-4821');
  const [startTime, setStartTime] = useState(defaultStart);
  const [durationHours, setDurationHours] = useState(2);
  const [bookingType, setBookingType] = useState(slot?.slotType === 'rental' ? 'rental-pass' : 'hourly');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!slot || !facility) return null;

  const hourlyRate = slot.hourlyRateOverride ?? facility.hourlyRate ?? 60;
  const totalAmount = (hourlyRate * Number(durationHours || 1)).toFixed(2);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!vehicleNumber.trim()) {
      setError('Please enter a valid vehicle plate number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/reservations', {
        facilityId: facility._id,
        slotId: slot._id,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        startTime,
        durationHours: Number(durationHours),
        bookingType,
        notes,
      });
      showToast(`Confirmed booking ${res.data.data.bookingReference} for slot ${slot.slotCode}.`);
      onSuccess?.(res.data.data);
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to complete reservation.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12345A]/55 backdrop-blur-xs p-4">
      <motion.div
        initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#12345A] px-6 py-4 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              {facility.subRegion} • Confirm Slot Reservation
            </p>
            <h2 className="font-display text-lg font-bold">
              {facility.name} • Slot {slot.slotCode}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservation modal"
            className="rounded-lg p-2 text-slate-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F5F8FC] p-3.5 text-sm">
            <div>
              <p className="text-xs text-slate-500">Slot Type</p>
              <p className="font-semibold capitalize text-[#12345A]">{slot.slotType}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Hourly Rate</p>
              <p className="font-semibold text-[#159B68] tabular-nums">₹{hourlyRate.toFixed(0)} / hr</p>
            </div>
          </div>

          <div>
            <label htmlFor="resv-plate" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Vehicle Registration Number
            </label>
            <div className="relative">
              <Car className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="resv-plate"
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. MH-02-EV-4821"
                required
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm uppercase focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="resv-start" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Arrival Date & Time
              </label>
              <div className="relative">
                <CalendarCheck className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="resv-start"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="resv-dur" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Duration (Hours)
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <select
                  id="resv-dur"
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                >
                  {[1, 2, 3, 4, 6, 8, 12, 24].map((h) => (
                    <option key={h} value={h}>
                      {h} {h === 1 ? 'hour' : 'hours'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'hourly', label: 'Standard Hourly' },
              { id: 'rental-pass', label: 'Flex Rental Pass' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBookingType(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  bookingType === opt.id
                    ? 'border-[#12345A] bg-[#12345A] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="resv-notes" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Notes (Optional)
            </label>
            <input
              id="resv-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="EV charging needed, roof clearance, etc."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">Estimated Total</span>
            <span className="font-display text-xl font-bold text-[#12345A] tabular-nums">₹{totalAmount}</span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#159B68] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#118257] disabled:opacity-60"
            >
              {submitting ? 'Reserving…' : 'Confirm Reservation'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
