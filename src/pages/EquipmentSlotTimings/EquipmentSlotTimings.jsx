import React, { useEffect, useState } from "react";
import { DataGrid } from "@mui/x-data-grid";
import Paper from "@mui/material/Paper";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import { MDBContainer } from "mdb-react-ui-kit";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import { toast } from "react-toastify";
import { axiosInstance } from "../../Utility/urlInstance.js";
import {
  describeSlots,
  isSelectionComplete,
  selectionFromSlots,
  selectionToSlots,
} from "../../Utility/bookingSlots.js";
import SlotSelector from "../../components/SlotSelector/SlotSelector.jsx";
import classes from "./EquipmentSlotTimings.module.css";

const dialogPaper = { style: { backgroundColor: "#517894", color: "#ffffff" } };

// Slot-timing dashboard. An operator sees the equipment assigned to them and
// which booking rows are currently open; admins see every equipment. Changing
// the timings needs a confirmation. The server re-checks that the caller is
// the assigned operator (or an admin), so hiding rows here is only a convenience.
function EquipmentSlotTimings() {
  const auth = useAuthUser();
  const authHeader = useAuthHeader();
  const role = Number(auth?.userRole);
  const isOperator = role === 1;

  const [equipments, setEquipments] = useState([]);
  const [pageLoading, setPageLoading] = useState(false);

  const [editing, setEditing] = useState(null); // equipment row being edited
  const [selection, setSelection] = useState(selectionFromSlots(null));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getEquipmentList();
  }, []);

  const getEquipmentList = async () => {
    setPageLoading(true);
    try {
      const res = await axiosInstance.get(`/equipments/getAllEquipmentDetails`);
      const all = res?.data?.data || [];
      setEquipments(
        isOperator ? all.filter((e) => e.operatorUserID === auth?.userId) : all,
      );
    } catch (error) {
      console.error("Error fetching equipment details:", error);
      setEquipments([]);
    } finally {
      setPageLoading(false);
    }
  };

  const openEditor = (equipment) => {
    setEditing(equipment);
    setSelection(selectionFromSlots(equipment.bookingSlots));
  };

  const closeEditor = () => {
    if (submitting) return;
    setConfirmOpen(false);
    setEditing(null);
  };

  const handleReview = () => {
    if (!isSelectionComplete(selection)) {
      toast.warning("Please select a time for every row.");
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!editing) return;
    setSubmitting(true);
    try {
      const response = await axiosInstance.patch(
        `/equipments/updateBookingSlots`,
        {
          equipmentId: editing.equipmentId,
          bookingSlots: selectionToSlots(selection),
        },
        { headers: { Authorization: authHeader } },
      );
      toast.success(response?.data?.message || "Slot timings updated.");
      setConfirmOpen(false);
      setEditing(null);
      await getEquipmentList();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to update slot timings. Please try again.",
      );
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { field: "equipmentName", headerName: "Equipment Name", width: 200 },
    {
      field: "slots",
      headerName: "Open Booking Rows",
      flex: 1,
      minWidth: 280,
      sortable: false,
    },
    {
      field: "action",
      headerName: "Change Timing",
      width: 180,
      sortable: false,
      renderCell: (params) => (
        <Button
          size="small"
          variant="contained"
          onClick={() => openEditor(params.row.equipment)}
        >
          Change Timing
        </Button>
      ),
    },
  ];

  const paginationModel = { page: 0, pageSize: 10 };

  return (
    <div style={{ width: "100%" }}>
      <MDBContainer fluid className="p-0 container">
        <div className={classes.listContainer}>
          <h2
            className={`text-center text-white text-decoration-underline m-4 ${classes.listTitle}`}
          >
            Equipment Slot Timings
          </h2>
          <p className={classes.hint}>
            Choose which time rows appear in the booking table of each
            equipment. Existing bookings are not affected.
          </p>

          {equipments.length > 0 ? (
            <Paper sx={{ width: "100%" }}>
              <DataGrid
                rows={equipments.map((equipment) => ({
                  id: equipment.equipmentId,
                  equipmentName: equipment.equipmentName,
                  slots: describeSlots(equipment.bookingSlots),
                  equipment,
                }))}
                columns={columns}
                initialState={{ pagination: { paginationModel } }}
                pageSizeOptions={[5, 10]}
                checkboxSelection={false}
                loading={pageLoading}
                rowHeight={64}
                autoHeight
                sx={{ border: 2 }}
              />
            </Paper>
          ) : (
            <h3 className="text-center text-white">
              {isOperator
                ? "No equipment is assigned to you."
                : "No Equipment Detail uploaded so far."}
            </h3>
          )}
        </div>
      </MDBContainer>

      {/* Step 1: pick the new timings */}
      <Dialog
        open={!!editing && !confirmOpen}
        onClose={closeEditor}
        PaperProps={dialogPaper}
      >
        <DialogTitle style={{ color: "#ffffff" }}>
          Change timing{editing ? ` - ${editing.equipmentName}` : ""}
        </DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          <div className={classes.modalBody}>
            <SlotSelector value={selection} onChange={setSelection} />
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditor} style={{ color: "#ffffff" }}>
            Cancel
          </Button>
          <Button
            onClick={handleReview}
            variant="contained"
            color="primary"
            disabled={!isSelectionComplete(selection)}
          >
            Update
          </Button>
        </DialogActions>
      </Dialog>

      {/* Step 2: confirmation */}
      <Dialog
        open={confirmOpen}
        onClose={submitting ? undefined : () => setConfirmOpen(false)}
        PaperProps={dialogPaper}
      >
        <DialogTitle style={{ color: "#ffffff" }}>Are you sure?</DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          {editing
            ? `The booking rows of ${editing.equipmentName} will change from "${describeSlots(
                editing.bookingSlots,
              )}" to "${describeSlots(
                selectionToSlots(selection),
              )}". Existing bookings are not affected.`
            : ""}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={submitting}
            style={{ color: "#ffffff" }}
          >
            Back
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={submitting}
            variant="contained"
            color="primary"
          >
            {submitting ? "Updating..." : "Continue"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default EquipmentSlotTimings;
