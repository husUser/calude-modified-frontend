import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import { axiosInstance } from "../../Utility/urlInstance";

const prettyDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return iso || "";
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(m[3])} ${names[Number(m[2]) - 1]} ${m[1]}`;
};

const prettyDateTime = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

const todayLocal = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const dialogPaper = { style: { backgroundColor: "#565D8E", color: "#ffffff" } };

// Operator panel for one sample-batch equipment (CHNS): the waiting sample
// count (top right), the threshold box, "Send notification" with a
// confirmation, a processing state while emails go out, retry for failures,
// and the recent notification history.
function BatchPanel({
  equipment,
  authHeader,
  onDataChanged,
  hideNotified,
  onToggleHideNotified,
  pollMs = 1500,
}) {
  const headers = { Authorization: authHeader };
  const [status, setStatus] = useState(null);
  const [threshold, setThreshold] = useState("");
  const [inlineError, setInlineError] = useState("");
  const [confirm, setConfirm] = useState(null); // { mode: 'new'|'retry', preview? }
  const [bringBy, setBringBy] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [starting, setStarting] = useState(false);
  const wasRunning = useRef(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await axiosInstance.get(
        `/batch/status/${equipment.equipmentId}`,
        { headers },
      );
      setStatus(res.data);
      return res.data;
    } catch (err) {
      return null;
    }
  }, [equipment.equipmentId, authHeader]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const running = status?.job?.state === "running";

  // While a run is going, keep asking the server how far it got.
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(loadStatus, pollMs);
    return () => clearInterval(id);
  }, [running, loadStatus, pollMs]);

  // When a run finishes, refresh the bookings table and tell the operator.
  useEffect(() => {
    if (running) {
      wasRunning.current = true;
      return;
    }
    if (wasRunning.current && status?.job?.state === "done") {
      wasRunning.current = false;
      if (onDataChanged) onDataChanged();
      const { sent, failed } = status.job;
      if (failed > 0) {
        toast.warning(`${sent} notified, ${failed} email(s) failed. Use "Retry failed".`);
      } else {
        toast.success(`All ${sent} students were notified.`);
      }
    }
  }, [running, status, onDataChanged]);

  const openNew = async () => {
    setInlineError("");
    try {
      const res = await axiosInstance.get(
        `/batch/preview/${equipment.equipmentId}`,
        { headers, params: { threshold: threshold.trim() } },
      );
      if (!res.data.reached) {
        setInlineError(
          `Only ${res.data.waitingSamples} samples are waiting, which is fewer than ${threshold.trim()}.`,
        );
        return;
      }
      setBringBy("");
      setDialogError("");
      setConfirm({ mode: "new", preview: res.data });
    } catch (err) {
      setInlineError(err?.response?.data?.message || "Could not prepare the notification.");
    }
  };

  const openRetry = () => {
    setBringBy("");
    setDialogError("");
    setConfirm({ mode: "retry" });
  };

  const send = async () => {
    if (!bringBy) {
      setDialogError("Choose the date by which the samples must be brought.");
      return;
    }
    if (bringBy < todayLocal()) {
      setDialogError("The bring-by date must be today or later.");
      return;
    }
    setStarting(true);
    setDialogError("");
    try {
      await axiosInstance.post(
        "/batch/notify",
        confirm.mode === "retry"
          ? { equipmentId: equipment.equipmentId, retry: true, bringByDate: bringBy }
          : {
              equipmentId: equipment.equipmentId,
              threshold: Number(threshold),
              bringByDate: bringBy,
            },
        { headers },
      );
      setConfirm(null);
      setThreshold("");
      await loadStatus();
    } catch (err) {
      setDialogError(err?.response?.data?.message || "Could not start the notification.");
    } finally {
      setStarting(false);
    }
  };

  const job = status?.job;
  const progress = job ? job.sent + job.failed + (job.skipped || 0) : 0;
  const busy = running || starting;
  const thresholdOk = /^\d+$/.test(threshold.trim()) && Number(threshold) > 0;

  return (
    <section
      aria-label={`${equipment.equipmentName} batch`}
      style={{
        width: "80%",
        margin: "1rem auto",
        background: "#ffffff",
        borderRadius: "8px",
        padding: "16px 20px",
        border: "2px solid #0A7075",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h4 style={{ margin: 0 }}>{equipment.equipmentName} sample batch</h4>
          <small className="text-muted">
            Samples are collected first come, first served.
          </small>
        </div>
        <div style={{ textAlign: "right" }} aria-live="polite">
          <div style={{ fontSize: "0.85rem", color: "#555" }}>Waiting samples</div>
          <div
            data-testid="waiting-samples"
            style={{ fontSize: "2rem", fontWeight: 700, color: "#0A7075", lineHeight: 1 }}
          >
            {status ? status.waitingSamples : "-"}
          </div>
          {status && (
            <small className="text-muted">
              {status.waitingBookings} booking{status.waitingBookings === 1 ? "" : "s"} waiting,{" "}
              {status.notifiedBookings} notified
            </small>
          )}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          flexWrap: "wrap",
          marginTop: "12px",
        }}
      >
        <TextField
          size="small"
          label="Samples needed for this run"
          type="number"
          value={threshold}
          onChange={(e) => {
            setThreshold(e.target.value);
            setInlineError("");
          }}
          disabled={busy}
          inputProps={{ min: 1 }}
          sx={{ width: "230px" }}
        />
        <Button
          variant="contained"
          color="success"
          onClick={openNew}
          disabled={busy || !thresholdOk}
        >
          {busy ? "Processing..." : "Send notification"}
        </Button>
        {!busy && status?.retryable > 0 && (
          <Button variant="outlined" color="warning" onClick={openRetry}>
            Retry failed ({status.retryable})
          </Button>
        )}
        <Button variant="outlined" onClick={onToggleHideNotified}>
          {hideNotified ? "Show notified bookings" : "Hide notified bookings"}
        </Button>
      </div>

      {inlineError && (
        <div role="alert" style={{ color: "#b00020", fontWeight: 600, marginTop: "8px" }}>
          {inlineError}
        </div>
      )}

      {running && (
        <div role="status" style={{ marginTop: "10px", fontWeight: 600 }}>
          Processing... {progress} of {job.total} emails done. New bookings are paused. Please keep
          this page open.
        </div>
      )}

      {status?.lastRuns?.length > 0 && (
        <details style={{ marginTop: "10px" }}>
          <summary>Recent notifications</summary>
          <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.9rem" }}>
            {status.lastRuns.map((r) => (
              <li key={r.id}>
                {prettyDateTime(r.startedAt)} · {r.sentCount} of {r.selectedBookings} sent
                {r.failedCount ? `, ${r.failedCount} failed` : ""} · bring by{" "}
                {prettyDate(r.bringByDate)} · by {r.triggeredByName || "operator"} ({r.status})
              </li>
            ))}
          </ul>
        </details>
      )}

      <Dialog open={!!confirm} onClose={() => !starting && setConfirm(null)} PaperProps={dialogPaper}>
        <DialogTitle style={{ color: "#ffffff" }}>
          {confirm?.mode === "retry" ? "Retry failed emails?" : "Send notification?"}
        </DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          {confirm?.mode === "new" && (
            <p>
              <b>{confirm.preview.bookings}</b> booking{confirm.preview.bookings === 1 ? "" : "s"} (
              <b>{confirm.preview.samples}</b> samples) will be emailed, in the order they were made.
            </p>
          )}
          {confirm?.mode === "retry" && (
            <p>The emails that failed last time will be sent again.</p>
          )}
          <p>
            While the emails are being sent, new bookings for {equipment.equipmentName} are paused
            automatically, so nobody can book at the same time. Please keep this page open until it
            finishes.
          </p>
          <TextField
            label="Bring samples by"
            type="date"
            value={bringBy}
            onChange={(e) => setBringBy(e.target.value)}
            InputLabelProps={{ shrink: true, style: { color: "#ffffff" } }}
            inputProps={{ min: todayLocal() }}
            sx={{
              background: "#ffffff",
              borderRadius: "4px",
              "& label": { background: "#565D8E", padding: "0 4px", borderRadius: "4px" },
            }}
            disabled={starting}
          />
          {dialogError && (
            <div role="alert" style={{ color: "#ffd0d0", fontWeight: 700, marginTop: "10px" }}>
              {dialogError}
            </div>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)} disabled={starting} style={{ color: "#ffffff" }}>
            Cancel
          </Button>
          <Button onClick={send} disabled={starting} variant="contained" color="success">
            {starting ? "Processing..." : "Send emails"}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}

export default BatchPanel;
