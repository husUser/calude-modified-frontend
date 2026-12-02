// The fixed list of bookable time slots, in display order. Keep in sync with
// ALL_SLOTS in the backend (utils/bookingSlots.js).
export const ALL_SLOTS = [
  "9AM-10AM",
  "10AM-11AM",
  "11AM-12PM",
  "12PM-1PM",
  "2PM-3PM",
  "3PM-4PM",
  "4PM-5PM",
];

// Slot selection used by the equipment forms:
//   { count: "full" | "1".."6", slots: [ "9AM-10AM", ... ] }
// "full" means every slot is bookable (stored as null on the backend).
export const FULL_SELECTION = { count: "full", slots: [] };

export const selectionFromSlots = (slots) =>
  Array.isArray(slots) && slots.length > 0
    ? { count: String(slots.length), slots: [...slots] }
    : { count: "full", slots: [] };

// true when "full", or when every chosen row has a time picked
export const isSelectionComplete = (sel) =>
  sel.count === "full" ||
  (sel.slots.length === Number(sel.count) && sel.slots.every(Boolean));

// null = full display, otherwise the array of slots (sent to the backend)
export const selectionToSlots = (sel) =>
  sel.count === "full" ? null : [...sel.slots];

export const describeSlots = (slots) =>
  Array.isArray(slots) && slots.length > 0
    ? slots.join(", ")
    : "Full display (all slots)";
