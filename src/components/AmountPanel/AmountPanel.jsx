import React from "react";
import Button from "@mui/material/Button";

// Shown at the top of the operator dashboard for operators who look after
// amount-based equipment (MilliQ water). Shows what is still to be collected
// and the toggle that hides the bookings already marked "collected".
function AmountPanel({ equipmentNames, pendingBookings, pendingLitres, hideCollected, onToggleHideCollected }) {
  return (
    <section
      aria-label="Amount-based bookings"
      style={{
        width: "80%",
        margin: "1rem auto",
        background: "#ffffff",
        borderRadius: "8px",
        padding: "16px 20px",
        border: "2px solid #0A7075",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "16px",
        flexWrap: "wrap",
      }}
    >
      <div>
        <h5 style={{ margin: 0 }}>{equipmentNames.join(", ")}</h5>
        <div data-testid="to-collect" style={{ color: "#444" }}>
          {pendingBookings === 0
            ? "Nothing waiting to be collected."
            : `${pendingLitres} litre${pendingLitres === 1 ? "" : "s"} in ${pendingBookings} booking${pendingBookings === 1 ? "" : "s"} waiting to be collected.`}
        </div>
      </div>
      <Button variant="outlined" onClick={onToggleHideCollected}>
        {hideCollected ? "Show collected bookings" : "Hide collected bookings"}
      </Button>
    </section>
  );
}

export default AmountPanel;
