import { Booking, Enquiry, Trip } from "./types";
import { trips as sampleTrips } from "./data";

const globalStore = globalThis as typeof globalThis & { __gomadlersBookings?: Booking[]; __gomadlersEnquiries?: Enquiry[]; __gomadlersTrips?: Trip[] };

export const bookingStore = globalStore.__gomadlersBookings ?? (globalStore.__gomadlersBookings = []);
export const enquiryStore = globalStore.__gomadlersEnquiries ?? (globalStore.__gomadlersEnquiries = []);
export const tripStore = globalStore.__gomadlersTrips ?? (globalStore.__gomadlersTrips = sampleTrips.map((trip) => ({ ...trip, departures: trip.departures.map((departure) => ({ ...departure })) })));

export const createReference = () => `GM-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export const storeSummary = () => ({
  totalBookings: bookingStore.length + 48,
  confirmedBookings: bookingStore.filter((b) => b.status === "confirmed").length + 42,
  pendingBookings: bookingStore.filter((b) => b.status === "pending").length + 6,
  revenue: bookingStore.reduce((sum, booking) => sum + booking.total, 0) + 482300,
  newEnquiries: enquiryStore.filter((e) => e.status === "new").length + 8,
});
