import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Button from "@mui/material/Button";
import {
  MDBBtn,
  MDBCard,
  MDBCardBody,
  MDBCol,
  MDBContainer,
  MDBInput,
  MDBRow,
} from "mdb-react-ui-kit";
import Header from "../../components/Header/Header";
import { axiosInstance } from "../../Utility/urlInstance";
import { ALL_SLOTS } from "../../Utility/bookingSlots";

export const QUOTA_EXCEEDED_MESSAGE =
  "The amount inserted exceeds the individual quota.";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Today's date in IST as YYYY-MM-DD, independent of the browser's timezone.
const todayIST = () =>
  new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Minutes after midnight (IST) right now.
const nowMinutesIST = () => {
  const d = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

// "9AM-10AM" -> minute of the day at which the slot ends.
const slotEndMinutes = (slot) => {
  const m = /^(\d{1,2})(AM|PM)$/i.exec(String(slot).split("-")[1] || "");
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[2].toUpperCase() === "PM" ? 12 : 0)) * 60;
};

const isWeekend = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return false;
  const day = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
  return day === 0 || day === 6;
};

const prettyDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
};

// Booking page for amount-based equipment (MilliQ water): litres, a date from
// the calendar and a time slot. The server enforces every rule; the checks
// here only give faster feedback and grey out slots that cannot be taken.
function AmountBooking({ equipment }) {
  const navigate = useNavigate();
  const authHeader = useAuthHeader();
  const [litres, setLitres] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [period, setPeriod] = useState(null);
  const [booked, setBooked] = useState([]); // [{slotDate, slotTime}]
  const [blocks, setBlocks] = useState([]);

  const perBooking = Number(equipment?.maxSamples) || null;

  const loadBooked = useCallback(async () => {
    try {
      const res = await axiosInstance.get(`/booking/status/${equipment.equipmentId}`);
      setBooked(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      setBooked([]);
    }
  }, [equipment.equipmentId]);

  useEffect(() => {
    axiosInstance
      .get("/booking/activePeriod")
      .then((res) => setPeriod(res?.data || null))
      .catch(() => setPeriod(null));
    axiosInstance
      .get("/blocking/getAllBlocking")
      .then((res) => {
        const bd = res?.data?.data ?? res?.data ?? [];
        setBlocks(Array.isArray(bd) ? bd : []);
      })
      .catch(() => setBlocks([]));
    loadBooked();
  }, [loadBooked]);

  const today = todayIST();
  const minDate = period?.startDate && period.startDate > today ? period.startDate : today;
  const maxDate = period?.endDate || undefined;

  // Why a slot cannot be chosen on the selected date ("" = it can).
  const slotProblem = useMemo(() => {
    const out = {};
    if (!date) return out;
    const [, mm, dd] = date.split("-");
    ALL_SLOTS.forEach((s, idx) => {
      if (booked.some((b) => String(b.slotDate).slice(0, 10) === date && b.slotTime === s)) {
        out[s] = "booked";
        return;
      }
      const hit = blocks.find(
        (bl) =>
          (!bl.equipmentId || bl.equipmentId === equipment.equipmentId) &&
          bl.blockingMonth === MONTHS[Number(mm) - 1] &&
          Number(bl.blockingNumber) === Number(dd) &&
          (!bl.slotStart ||
            (idx >= ALL_SLOTS.indexOf(bl.slotStart) && idx <= ALL_SLOTS.indexOf(bl.slotEnd))),
      );
      if (hit) {
        out[s] = "blocked";
        return;
      }
      if (date === today && nowMinutesIST() >= slotEndMinutes(s)) out[s] = "passed";
    });
    return out;
  }, [date, booked, blocks, today, equipment.equipmentId]);

  const dateNote = !date
    ? ""
    : isWeekend(date)
      ? "Saturday and Sunday are holidays. Please choose a weekday."
      : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const text = String(litres).trim();
    if (!/^\d+$/.test(text) || Number(text) < 1) {
      setError("Please enter the amount in litres as a whole number (1 or more).");
      return;
    }
    if (perBooking && Number(text) > perBooking) {
      setError(QUOTA_EXCEEDED_MESSAGE);
      return;
    }
    if (!date) {
      setError("Please choose a date from the calendar.");
      return;
    }
    if (dateNote) {
      setError(dateNote);
      return;
    }
    if (!slot) {
      setError("Please choose a time slot.");
      return;
    }
    if (slotProblem[slot]) {
      setError("That time slot is not available. Please choose another one.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosInstance.post(
        "/amount/booking",
        { equipmentId: equipment.equipmentId, litres: Number(text), slotDate: date, timeSlot: slot },
        { headers: { Authorization: authHeader } },
      );
      setConfirmed({
        displayBookingId: res?.data?.displayBookingId,
        litres: res?.data?.litres ?? Number(text),
        slotDate: res?.data?.slotDate ?? date,
        slotTime: res?.data?.slotTime ?? slot,
      });
      setLitres("");
      setDate("");
      setSlot("");
      loadBooked();
    } catch (err) {
      setError(
        err?.response?.data?.message || "Could not submit the booking. Please try again.",
      );
      loadBooked();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Header />
      <MDBContainer fluid className="p-4">
        <MDBRow>
          <MDBCol
            md="6"
            className="text-center text-md-start d-flex flex-column justify-content-center"
          >
            <h1 className="my-5 display-3 fw-bold ls-tight px-3 text-white">
              Book <br />
              <span className="text-warning">{equipment.equipmentName}</span>
            </h1>

            <h5 className="px-3" style={{ color: "#F5F5F5", textAlign: "justify" }}>
              {equipment.equipmentModel ? `${equipment.equipmentModel}. ` : ""}
              Enter how many litres you need, choose a date from the calendar and
              a time slot.
              {perBooking ? ` You can book up to ${perBooking} litres in one booking.` : ""}
            </h5>
            {equipment.guidelines && (
              <h5
                className="px-3 mt-3"
                style={{ color: "#F5F5F5", textAlign: "justify", whiteSpace: "pre-wrap" }}
              >
                {equipment.guidelines}
              </h5>
            )}
          </MDBCol>

          <MDBCol md="6" className="position-relative">
            <MDBCard>
              <MDBCardBody className="p-5">
                <div className="mx-auto" style={{ maxWidth: "340px" }}>
                  <form onSubmit={handleSubmit} noValidate>
                    <h2 className="mb-4">Insert Details</h2>
                    <MDBInput
                      id="amount-litres"
                      wrapperClass="mb-4"
                      label="Amount (litres)"
                      type="number"
                      min="1"
                      value={litres}
                      onChange={(e) => setLitres(e.target.value)}
                      disabled={submitting}
                    />
                    <label htmlFor="amount-date" className="form-label mb-1 text-muted">
                      Date
                    </label>
                    <input
                      id="amount-date"
                      className="form-control mb-4"
                      type="date"
                      min={minDate}
                      max={maxDate}
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        setSlot("");
                        setError("");
                      }}
                      disabled={submitting}
                    />
                    {dateNote && (
                      <div className="text-danger mb-3" style={{ marginTop: "-1rem", fontSize: "0.9rem" }}>
                        {dateNote}
                      </div>
                    )}
                    <label htmlFor="amount-slot" className="form-label mb-1 text-muted">
                      Time slot
                    </label>
                    <select
                      id="amount-slot"
                      className="form-select mb-4"
                      value={slot}
                      onChange={(e) => setSlot(e.target.value)}
                      disabled={submitting || !date || !!dateNote}
                    >
                      <option value="" disabled>
                        {date ? "Select time slot" : "Choose a date first"}
                      </option>
                      {ALL_SLOTS.map((s) => (
                        <option key={s} value={s} disabled={!!slotProblem[s]}>
                          {slotProblem[s] ? `${s} (${slotProblem[s]})` : s}
                        </option>
                      ))}
                    </select>
                    {error && (
                      <div
                        role="alert"
                        className="text-danger fw-bold mb-4"
                        style={{ fontSize: "0.95rem" }}
                      >
                        {error}
                      </div>
                    )}
                    <MDBBtn className="w-100 mb-4" size="md" type="submit" disabled={submitting}>
                      {submitting ? "Submitting..." : "Submit"}
                    </MDBBtn>
                  </form>
                </div>
              </MDBCardBody>
            </MDBCard>
          </MDBCol>
        </MDBRow>
      </MDBContainer>

      <Dialog
        open={!!confirmed}
        PaperProps={{ style: { backgroundColor: "#565D8E", color: "#ffffff" } }}
      >
        <DialogTitle style={{ color: "#ffffff" }}>Booking confirmed</DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          <p>
            Your booking for <b>{confirmed?.litres}</b> litre
            {confirmed?.litres === 1 ? "" : "s"} of <b>{equipment.equipmentName}</b> is
            confirmed
            {confirmed?.displayBookingId ? ` (Booking ID ${confirmed.displayBookingId})` : ""}.
          </p>
          <p>
            Please collect it on <b>{prettyDate(confirmed?.slotDate)}</b> during{" "}
            <b>{confirmed?.slotTime}</b>.
          </p>
          <p style={{ marginBottom: 0 }}>You can see this booking on your dashboard under My Bookings.</p>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" color="primary" onClick={() => navigate("/myBookings")}>
            Go to my bookings
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default AmountBooking;
