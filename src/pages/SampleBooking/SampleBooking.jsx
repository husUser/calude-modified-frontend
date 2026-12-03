import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Button from "@mui/material/Button";
import { MDBBtn, MDBCard, MDBCardBody, MDBInput } from "mdb-react-ui-kit";
import Header from "../../components/Header/Header";
import { axiosInstance } from "../../Utility/urlInstance";

export const QUOTA_EXCEEDED_MESSAGE =
  "The amount inserted exceeds the individual quota.";

// Booking page for sample-batch equipment (CHNS): no slot table, only a
// number of samples. Limits are enforced by the server; the checks here only
// give faster feedback.
function SampleBooking({ equipment }) {
  const navigate = useNavigate();
  const authHeader = useAuthHeader();
  const [count, setCount] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null); // { displayBookingId, sampleCount }

  const perPerson = Number(equipment?.maxSamples) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const text = String(count).trim();
    if (!/^\d+$/.test(text) || Number(text) < 1) {
      setError("Please enter a whole number of samples (1 or more).");
      return;
    }
    if (perPerson && Number(text) > perPerson) {
      setError(QUOTA_EXCEEDED_MESSAGE);
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosInstance.post(
        "/batch/sampleBooking",
        { equipmentId: equipment.equipmentId, sampleCount: Number(text) },
        { headers: { Authorization: authHeader } },
      );
      setConfirmed({
        displayBookingId: res?.data?.displayBookingId,
        sampleCount: res?.data?.sampleCount ?? Number(text),
      });
      setCount("");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Could not submit the booking. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Header />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          padding: "32px 16px 48px",
        }}
      >
        <MDBCard style={{ width: "100%", maxWidth: "560px" }}>
          <MDBCardBody className="p-4">
            <h2 className="mb-1">{equipment.equipmentName}</h2>
            <p className="text-muted mb-3">
              {equipment.equipmentModel}
              {equipment.operatorName
                ? ` · Operator: ${equipment.operatorName}`
                : ""}
            </p>

            {equipment.guidelines && (
              <p style={{ whiteSpace: "pre-wrap" }}>{equipment.guidelines}</p>
            )}

            <p className="mb-4">
              This equipment runs when enough samples have gathered, so there is
              no time slot to choose. Enter how many samples you will bring. The
              operator will email you when it is time to hand them over.
              {perPerson ? (
                <>
                  {" "}
                  You can book up to <b>{perPerson}</b> samples in one booking.
                </>
              ) : null}
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <MDBInput
                id="sample-count"
                wrapperClass="mb-3"
                label="Number of samples"
                type="number"
                min="1"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                disabled={submitting}
              />
              {error && (
                <div
                  role="alert"
                  className="text-danger fw-bold mb-3"
                  style={{ fontSize: "0.95rem" }}
                >
                  {error}
                </div>
              )}
              <MDBBtn
                className="w-100"
                style={{ backgroundColor: "#0D6EFD", color: "#ffffff" }}
                color="success"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit"}
              </MDBBtn>
            </form>
          </MDBCardBody>
        </MDBCard>
      </div>

      <Dialog
        open={!!confirmed}
        PaperProps={{ style: { backgroundColor: "#565D8E", color: "#ffffff" } }}
      >
        <DialogTitle style={{ color: "#ffffff" }}>
          Booking confirmed
        </DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          <p>
            Your booking for <b>{confirmed?.sampleCount}</b> sample
            {confirmed?.sampleCount === 1 ? "" : "s"} on{" "}
            <b>{equipment.equipmentName}</b> is confirmed
            {confirmed?.displayBookingId
              ? ` (Booking ID ${confirmed.displayBookingId})`
              : ""}
            .
          </p>
          <p>
            Please check your email for the notification that tells you when to
            hand over your samples. <b>Also check your spam folder.</b>
          </p>
          <p style={{ marginBottom: 0 }}>
            You can also see it on your dashboard under My Bookings, where a
            "Bring your samples" message appears once the operator has notified
            you.
          </p>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            color="primary"
            onClick={() => navigate("/myBookings")}
          >
            Go to my bookings
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default SampleBooking;
