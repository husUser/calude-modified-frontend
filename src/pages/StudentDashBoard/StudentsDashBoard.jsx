import { DataGrid } from "@mui/x-data-grid";
import Paper from "@mui/material/Paper";
import { useEffect, useState } from "react";
import { axiosInstance } from "../../Utility/urlInstance";
import { useParams } from "react-router-dom";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import Button from "@mui/material/Button"; // Importing MUI Button

const formatBringBy = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return iso || "";
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(m[3])} ${names[Number(m[2]) - 1]} ${m[1]}`;
};

function StudentsDashBoard() {
  const [bookingHistory, setBookingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [disabledBookingIds, setDisabledBookingIds] = useState([]); // Track which bookings are completed
  const [hideCompleted, setHideCompleted] = useState(false); // Hide rows with "Results collected"
  const auth = useAuthUser();
  const userId = auth.userId;

  useEffect(() => {
    getUserBookings();
  }, []);

  const getUserBookings = async () => {
    try {
      const res = await axiosInstance.get(
        `/result/findAllBookingForStudent/${userId}`,
      );
      if (res?.status === 200) {
        if (res?.data.results.length === 0) {
          setMessage("No booking history found");
          setBookingHistory([]); // Set to empty array instead of string
        } else {
          setBookingHistory(res?.data.results);
        }
      } else {
        setMessage("Error fetching booking history");
        setBookingHistory([]); // Set to empty array in case of error
      }
    } catch (error) {
      setMessage(
        error?.response?.data?.errors[0] ||
          "no booking data to display" ||
          "Error getting user booking history",
      );
      setBookingHistory([]); // Set to empty array in case of error
    } finally {
      setLoading(false); // Ensure loading is set to false no matter what
    }
  };
  console.log(bookingHistory);
  // Function to handle booking completion
  const handleCompleteBooking = async (resultId, userId) => {
    try {
      // Call your update API here (the controller you provided above)
      const result = await axiosInstance.get(
        `/result/statusUpdateByStudent/${userId}/${resultId}`,
      );

      if (result.status === 200) {
        // Successfully updated status, disable the button for this bookingId
        setDisabledBookingIds((prev) => [...prev, resultId]);
        getUserBookings(); // Refresh booking history to reflect changes
      }
    } catch (error) {
      setError("Error completing booking");
      console.log(error);
    }
  };

  const columns = [
    { field: "EquipmentName", headerName: "Equipment name", width: 190 },
    { field: "bookedDate", headerName: "Date of booking", width: 120 },
    { field: "slotDate", headerName: "Slot Date", width: 120 },
    { field: "slotTime", headerName: "Slot Time", width: 120 },
    {
      field: "litres",
      headerName: "Litres",
      width: 90,
      valueFormatter: (value) => (value == null ? "-" : value),
    },
    { field: "displayBookingId", headerName: "Booking ID", width: 100 },
    {
      field: "operatorStatusConfirmation",
      headerName: "Operator Status Confirmation",
      width: 210,
    },
    {
      field: "studentConfirmation",
      headerName: "Student Confirmation",
      width: 180,
    },
    {
      field: "studentStatus",
      headerName: "Complete Booking",
      width: 210,
      renderCell: (params) => {
        const isCompleted =
          params.row.studentConfirmation === "Results collected";
        const isDisabled =
          disabledBookingIds.includes(params.row.id) || isCompleted;

        return (
          <Button
            variant="contained"
            color="primary"
            disabled={isDisabled}
            onClick={() => handleCompleteBooking(params.row.resultId, userId)}
          >
            {isCompleted ? "Completed" : "Complete Booking"}
          </Button>
        );
      },
    },
  ];

  // The Litres column only appears when the student has amount-based bookings (MilliQ water).
  const hasLitres = bookingHistory.some((b) => b.litres != null);
  const visibleColumns = columns.filter((c) => c.field !== "litres" || hasLitres);

  // Sample-batch bookings (CHNS) the operator has notified and not yet received.
  const bringSamples = bookingHistory.filter(
    (b) =>
      b.notifiedAt &&
      b.sampleCount != null &&
      b.operatorStatusConfirmation === "booking reserved",
  );

  return (
    <div>
      <h1 className="text-center mt-3 text-white">Student Booking History</h1>
      {bringSamples.map((b) => (
        <div
          key={b.resultId}
          role="alert"
          style={{
            width: "90%",
            margin: "12px auto",
            padding: "14px 18px",
            background: "#fff3cd",
            border: "2px solid #e0a800",
            borderRadius: "8px",
            color: "#533f03",
          }}
        >
          <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>Bring your samples</div>
          <div>
            {b.Equipment?.equipmentName}: hand over your <b>{b.sampleCount}</b> sample
            {b.sampleCount === 1 ? "" : "s"} to the operator
            {b.Equipment?.operatorName ? ` (${b.Equipment.operatorName}` : ""}
            {b.Equipment?.operatorName && b.Equipment?.operatorPhoneNumber
              ? `, ${b.Equipment.operatorPhoneNumber}`
              : ""}
            {b.Equipment?.operatorName ? ")" : ""} by <b>{formatBringBy(b.bringByDate)}</b>{" "}
            (Booking ID {b.displayBookingId}).
          </div>
        </div>
      ))}
      <div
        style={{
          width: "90%",
          margin: "0 auto",
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <Button
          variant="contained"
          color="primary"
          disabled={hideCompleted}
          onClick={() => setHideCompleted(true)}
        >
          Hide completed bookings
        </Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={!hideCompleted}
          onClick={() => setHideCompleted(false)}
        >
          Show All Hidden bookings
        </Button>
      </div>
      <Paper sx={{ height: "90%", width: "90%", margin: "2% auto" }}>
        {message && (
          <div
            style={{ color: "red", fontWeight: "bold", marginBottom: "10px" }}
          >
            {message}
          </div>
        )}
        {error && (
          <div
            style={{ color: "red", fontWeight: "bold", marginBottom: "10px" }}
          >
            {error}
          </div>
        )}

        <DataGrid
          rows={bookingHistory
            ?.filter(
              (booking) =>
                !hideCompleted ||
                booking.studentConfirmation !== "Results collected"
            )
            .map((booking) => ({
            id: booking.bookingId, // This will be used as row ID
            resultId: booking.resultId, // Add resultId here to be used in the button
            EquipmentName: booking.Equipment.equipmentName,
            bookedDate: booking.bookedDate,
            operatorStatusConfirmation: booking.operatorStatusConfirmation,
            studentConfirmation: booking.studentConfirmation,
            displayBookingId: booking.displayBookingId,
            slotDate: booking.slotDate,
            slotTime: booking.slotTime,
            litres: booking.litres,
          }))}
          columns={visibleColumns}
          pagination
          pageSize={10}
          rowsPerPageOptions={[5, 10]}
          loading={loading}
          sx={{ border: 2 }}
        />
      </Paper>
    </div>
  );
}

export default StudentsDashBoard;
