import React from "react";
import { ALL_SLOTS } from "../../Utility/bookingSlots.js";

// Controlled picker for "how many booking rows does this equipment show, and
// at which times". `value` is { count: "full" | "1".."6", slots: [] }.
// Used by both Add Equipment and the slot-timing dashboard.
function SlotSelector({ value, onChange, disabled = false, selectClassName = "form-select mb-4" }) {
  const handleCountChange = (e) => {
    const count = e.target.value;
    if (count === "full") {
      onChange({ count: "full", slots: [] });
      return;
    }
    const n = Number(count);
    // keep what was already chosen where possible, pad / trim to n rows
    const slots = Array.from({ length: n }, (_, i) => value.slots[i] || "");
    onChange({ count, slots });
  };

  const handleSlotChange = (index, slot) => {
    const slots = [...value.slots];
    slots[index] = slot;
    onChange({ ...value, slots });
  };

  return (
    <>
      <select
        className={selectClassName}
        value={value.count}
        onChange={handleCountChange}
        disabled={disabled}
        aria-label="Number of booking rows"
      >
        <option value="full">Full display (all time slots)</option>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <option key={n} value={String(n)}>
            {n} {n === 1 ? "row" : "rows"} per day
          </option>
        ))}
      </select>

      {value.count !== "full" &&
        value.slots.map((slot, index) => (
          <select
            key={index}
            className={selectClassName}
            value={slot}
            onChange={(e) => handleSlotChange(index, e.target.value)}
            disabled={disabled}
            aria-label={`Time for row ${index + 1}`}
          >
            <option value="" disabled>
              {`Select time for row ${index + 1}`}
            </option>
            {ALL_SLOTS.filter(
              (s) => s === slot || !value.slots.includes(s),
            ).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        ))}
    </>
  );
}

export default SlotSelector;
