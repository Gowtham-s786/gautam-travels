import { Booking, Enquiry, Trip } from "./types";
import { trips as sampleTrips } from "./data";

const globalStore = globalThis as typeof globalThis & {
  __gomadlersBookings?: Booking[];
  __gomadlersEnquiries?: Enquiry[];
  __gomadlersTrips?: Trip[];
};

export const bookingStore = globalStore.__gomadlersBookings ?? (globalStore.__gomadlersBookings = []);
export const enquiryStore = globalStore.__gomadlersEnquiries ?? (globalStore.__gomadlersEnquiries = []);
export const tripStore = globalStore.__gomadlersTrips ?? (globalStore.__gomadlersTrips = sampleTrips.map((trip) => ({
  ...trip,
  departures: trip.departures.map((departure) => ({ ...departure })),
})));

export const createReference = () => "GM-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();

export const storeSummary = () => ({
  totalBookings: bookingStore.length,
  confirmedBookings: bookingStore.filter((booking) => booking.status === "confirmed").length,
  pendingBookings: bookingStore.filter((booking) => booking.status === "pending").length,
  revenue: bookingStore.reduce((sum, booking) => sum + booking.total, 0),
  newEnquiries: enquiryStore.filter((enquiry) => enquiry.status === "new").length,
});
