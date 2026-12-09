export const CATEGORIES = [
  "Haircut & Styling",
  "Hair Coloring",
  "Hair Treatment",
  "Facial & Skincare",
  "Makeup",
  "Manicure & Pedicure",
  "Spa & Massage",
] as const;

export const TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
] as const;

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// "Today" in the salon's timezone, as YYYY-MM-DD
export const todayInSalonTz = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
