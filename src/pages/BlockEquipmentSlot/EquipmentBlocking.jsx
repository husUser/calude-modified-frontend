import React, { useEffect, useState } from "react";
import { DataGrid } from "@mui/x-data-grid";
import Paper from "@mui/material/Paper";
import { axiosInstance } from "../../Utility/urlInstance.js";
import {
  MDBBtn,
  MDBContainer,
  MDBRow,
  MDBCol,
  MDBCard,
  MDBCardBody,
} from "mdb-react-ui-kit";
import { BeatLoader } from "react-spinners";
import classes from "./EquipmentBlocking.module.css";
import Button from "react-bootstrap/Button";
import { ToastContainer, toast } from "react-toastify";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal/ConfirmDeleteModal";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import { ALL_SLOTS } from "../../Utility/bookingSlots";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
function EquipmentBlocking() {
  const authHeader = useAuthHeader();
  const auth = useAuthUser();
  // Operators (role 1) can only block equipment assigned to them; admins can
  // also block "All equipment". The server enforces the same rules.
  // (the global Number is shadowed by a state variable below, so use unary +)
  const isOperator = +auth?.userRole === 1;
  const [equipments, setEquipments] = useState([]);
  const [equipmentId, setEquipmentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [handleError, setHandleError] = useState("");
  const [success, setHandleSuccess] = useState("");
  const [Message, setBlockingMessage] = useState("");
  const [Month, setBlockingMonth] = useState("");
  const [Number, setBlockingNumber] = useState("");
  const [blocking, setBlocking] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedBlockingId, setSelectedBlockingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState("");

  // "Block specific slots" form (admins and the equipment's own operator)
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [sEq, setSEq] = useState("");
  const [sMonth, setSMonth] = useState("");
  const [sDay, setSDay] = useState("");
  const [sFrom, setSFrom] = useState("");
  const [sTo, setSTo] = useState("");
  const [sReason, setSReason] = useState("");
  const [sLoading, setSLoading] = useState(false);
  const [sError, setSError] = useState("");
  const [sOk, setSOk] = useState("");
  const fromIdx = ALL_SLOTS.indexOf(sFrom);
  const toOptions = fromIdx < 0 ? ALL_SLOTS : ALL_SLOTS.slice(fromIdx);

  const slotText = (b) =>
    !b.slotStart
      ? "Whole day"
      : b.slotStart === b.slotEnd
        ? b.slotStart
        : `${b.slotStart} to ${b.slotEnd}`;

  const handleSlotSubmit = async (e) => {
    e.preventDefault();
    if (!sEq || !sMonth || !sDay || !sFrom || !sTo || !sReason.trim()) {
      setSError("Please fill in every field.");
      setSOk("");
      return;
    }
    setSLoading(true);
    setSError("");
    setSOk("");
    try {
      await axiosInstance.post(
        `/blocking/createBlocking`,
        {
          equipmentId: sEq,
          blockingMonth: sMonth,
          blockingNumber: sDay,
          slotStart: sFrom,
          slotEnd: sTo,
          blockingMessage: sReason.trim(),
        },
        { headers: { Authorization: authHeader } },
      );
      setSOk(`Blocked ${sFrom === sTo ? sFrom : `${sFrom} to ${sTo}`} on ${sDay} ${sMonth} for ${equipmentName(sEq)}.`);
      setSReason("");
      getAllBlocking();
    } catch (error) {
      setSError(error.response?.data?.errors?.[0] || "Failed blocking.");
    } finally {
      setSLoading(false);
    }
  };

  useEffect(() => {
    getAllBlocking();
    getEquipments();
    // eslint-disable-next-line
  }, []);

  const getEquipments = async () => {
    try {
      const res = await axiosInstance.get(`/equipments/getAllEquipmentDetails`);
      const all = res?.data?.data || [];
      setEquipments(
        isOperator ? all.filter((e) => e.operatorUserID === auth?.userId) : all,
      );
    } catch (error) {
      setEquipments([]);
    }
  };

  const equipmentName = (id) => {
    if (!id) return "All equipment";
    const found = equipments.find((e) => e.equipmentId === id);
    return found ? found.equipmentName : "Equipment";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number || !Month || !Message || (isOperator && !equipmentId)) {
      setHandleError("Please select all required inputs");
      setHandleSuccess(""); // Clear success message if error occurs
      return;
    }

    setLoading(true);
    try {
      // Reset previous messages before submitting
      setHandleError("");
      setHandleSuccess("");

      await axiosInstance.post(
        `/blocking/createBlocking`,
        {
          blockingNumber: Number,
          blockingMonth: Month,
          blockingMessage: Message,
          equipmentId: equipmentId || null,
        },
        { headers: { Authorization: authHeader } },
      );

      setHandleSuccess(
        `Blocked for ${equipmentName(equipmentId)}.`,
      );
      getAllBlocking();
    } catch (error) {
      setHandleError(error.response?.data?.errors?.[0] || "Failed blocking.");
    } finally {
      setLoading(false);
    }
  };

  const getAllBlocking = async () => {
    try {
      const res = await axiosInstance.get(`/blocking/getAllBlocking`);
      if (res?.data.data.length > 0) {
        setBlocking(res?.data.data);
      } else {
        setBlocking([]);
      }
    } catch (error) {
      setBlocking([]);
    }
  };

  let toDelete = async (blockingId) => {
    // let token = auth.token;
    try {
      setIsDeleting(true);
      await axiosInstance.delete(`/blocking/deleteBlocking/${blockingId}`, {
        headers: { Authorization: authHeader },
      });
      // await axiosInstance.delete(`equipments/deleteEquipmentDetails/${equipmentId}`, {
      //   headers: {
      //     Authorization: `Bearer ${token}`,
      //   },
      // });
      getAllBlocking();
    } catch (error) {
      toast.error(error.response?.data?.errors?.[0] || "Could not delete the block.");
      console.error("Error deleting blocking:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteClick = (blockingId) => {
    setSelectedBlockingId(blockingId);
    setDeleteModalOpen(true);
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setSelectedBlockingId(null);
  };

  const handleDeleteContinue = async () => {
    if (selectedBlockingId) {
      await toDelete(selectedBlockingId);
    }
    setDeleteModalOpen(false);
    setSelectedBlockingId(null);
  };

  // table section
  const columns = [
    {
      field: "slots",
      headerName: "Slots",
      flex: 1.5,
      minWidth: 190,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "equipmentName",
      headerName: "Equipment",
      flex: 1.5,
      minWidth: 170,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "blockingMonth",
      headerName: "Month selected",
      flex: 1,
      minWidth: 130,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "blockingNumber",
      headerName: "Day selected",
      flex: 1,
      minWidth: 130,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "blockingMessage",
      headerName: "Reason selected",
      flex: 1.5,
      minWidth: 200,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "action",
      headerName: "Action",
      flex: 1,
      minWidth: 150,
      align: "center",
      headerAlign: "center",
      renderCell: (params) => (
        <>
          <Button
            style={{ margin: "5px" }}
            onClick={() => handleDeleteClick(params?.row.id)}
            variant="danger"
          >
            Delete
          </Button>
          <ToastContainer />
        </>
      ),
    },
  ];
  const paginationModel = { page: 0, pageSize: 10 };
  return (
    <div className={classes.mainDash}>
      <MDBContainer fluid className="p-5 container">
        <MDBRow>
          <MDBCol md="6" className="text-center text-md-start">
            <h1 className="my-5 display-3 fw-bold text-white">
              Block <span className="text-warning">Equipment Booking</span>
            </h1>
            <h5 className="text-white">
              Pick the equipment, the day, the month and the reason. Only that
              equipment is blocked; other equipment stay open for booking.
            </h5>
          </MDBCol>

          <MDBCol md="6">
            <MDBCard>
              <MDBCardBody className="p-5">
                <form onSubmit={handleSubmit}>
                  <h2 className="mb-4">Select Details</h2>

                  {/* Equipment to block */}
                  <select
                    className="form-select mb-4"
                    value={equipmentId}
                    onChange={(e) => setEquipmentId(e.target.value)}
                    required={isOperator}
                    aria-label="Equipment to block"
                  >
                    {isOperator ? (
                      <option value="" disabled>
                        Select equipment
                      </option>
                    ) : (
                      <option value="">All equipment</option>
                    )}
                    {equipments.map((e) => (
                      <option key={e.equipmentId} value={e.equipmentId}>
                        {e.equipmentName}
                      </option>
                    ))}
                  </select>

                  {/* Reason for blocking */}
                  <select
                    className="form-select mb-4"
                    value={Message}
                    onChange={(e) => setBlockingMessage(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select reason for blocking
                    </option>
                    <option value="Public Holiday">Public Holiday</option>
                    <option value="Equipment Not Working">
                      Equipment Not Working
                    </option>
                    <option value="Professor Booking">Professor Booking</option>
                    <option value="External User">External User</option>
                  </select>

                  {/* Month selection */}
                  <select
                    className="form-select mb-4"
                    value={Month}
                    onChange={(e) => setBlockingMonth(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select Month
                    </option>
                    <option value="Jan">Jan</option>
                    <option value="Feb">Feb</option>
                    <option value="Mar">Mar</option>
                    <option value="Apr">Apr</option>
                    <option value="May">May</option>
                    <option value="Jun">Jun</option>
                    <option value="Jul">Jul</option>
                    <option value="Aug">Aug</option>
                    <option value="Sep">Sep</option>
                    <option value="Oct">Oct</option>
                    <option value="Nov">Nov</option>
                    <option value="Dec">Dec</option>
                  </select>

                  {/* Date selection */}
                  <select
                    className="form-select mb-4"
                    value={Number}
                    onChange={(e) => setBlockingNumber(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select Date
                    </option>
                    {[...Array(31)].map((_, index) => (
                      <option key={index} value={index + 1}>
                        {index + 1}
                      </option>
                    ))}
                  </select>

                  <MDBBtn
                    className="w-100 mb-4"
                    size="md"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? (
                      <BeatLoader size={8} color="#ffffff" />
                    ) : (
                      "Set Blocking"
                    )}
                  </MDBBtn>

                  {handleError && (
                    <p className="text-danger fw-bold">{handleError}</p>
                  )}
                  {success && <p className="text-success fw-bold">{success}</p>}
                </form>
              </MDBCardBody>
            </MDBCard>

            {/* Block specific slots of one equipment on one day */}
            <MDBCard className="mt-4">
              <MDBCardBody className="p-5">
                <form onSubmit={handleSlotSubmit}>
                  <h2 className="mb-2">Block specific slots</h2>
                  <p className="text-muted mb-4">
                    Close a range of time slots on one day for one equipment.
                    The reason you type shows in those cells of the booking
                    table.
                  </p>

                  <select className="form-select mb-4" value={sEq} onChange={(e) => setSEq(e.target.value)} aria-label="Equipment for slot block">
                    <option value="" disabled>Select equipment</option>
                    {equipments.map((e) => (
                      <option key={e.equipmentId} value={e.equipmentId}>{e.equipmentName}</option>
                    ))}
                  </select>

                  <select className="form-select mb-4" value={sMonth} onChange={(e) => setSMonth(e.target.value)} aria-label="Month for slot block">
                    <option value="" disabled>Select Month</option>
                    {MONTHS.map((m) => (<option key={m} value={m}>{m}</option>))}
                  </select>

                  <select className="form-select mb-4" value={sDay} onChange={(e) => setSDay(e.target.value)} aria-label="Day for slot block">
                    <option value="" disabled>Select Day</option>
                    {[...Array(31)].map((_, i) => (<option key={i} value={i + 1}>{i + 1}</option>))}
                  </select>

                  <select
                    className="form-select mb-4"
                    value={sFrom}
                    onChange={(e) => {
                      setSFrom(e.target.value);
                      // keep the end slot valid
                      if (sTo && ALL_SLOTS.indexOf(sTo) < ALL_SLOTS.indexOf(e.target.value)) setSTo("");
                    }}
                    aria-label="First slot to block"
                  >
                    <option value="" disabled>From slot</option>
                    {ALL_SLOTS.map((s) => (<option key={s} value={s}>{s}</option>))}
                  </select>

                  <select className="form-select mb-4" value={sTo} onChange={(e) => setSTo(e.target.value)} aria-label="Last slot to block">
                    <option value="" disabled>To slot</option>
                    {toOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
                  </select>

                  <input
                    type="text"
                    className="form-control mb-4"
                    value={sReason}
                    maxLength={60}
                    onChange={(e) => setSReason(e.target.value)}
                    placeholder="Reason shown in the table (max 60 characters)"
                    aria-label="Reason for slot block"
                  />

                  <MDBBtn className="w-100 mb-4" size="md" type="submit" disabled={sLoading}>
                    {sLoading ? <BeatLoader size={8} color="#ffffff" /> : "Block slots"}
                  </MDBBtn>

                  {sError && <p className="text-danger fw-bold">{sError}</p>}
                  {sOk && <p className="text-success fw-bold">{sOk}</p>}
                </form>
              </MDBCardBody>
            </MDBCard>
          </MDBCol>
        </MDBRow>
        <div className={`${classes.listContainer}`}>
          <h2
            className={`text-center text-decoration-underline m-4 ${classes.listTitle}`}
          >
            List of blockings
          </h2>
          {blocking?.length > 0 ? (
            <div className={classes.tableWrapper}>
              <Paper
                sx={{
                  width: "100%",
                  overflow: "hidden",
                }}
              >
                {/* Conditionally render the message for admin users */}
                {message && (
                  <div
                    style={{
                      color: "red",
                      fontWeight: "bold",
                      marginBottom: "10px",
                    }}
                  >
                    {message}
                  </div>
                )}
                <DataGrid
                  rows={blocking?.map((singleBlocking) => ({
                    id: singleBlocking.blockingId,
                    equipmentName: equipmentName(singleBlocking.equipmentId),
                    slots: slotText(singleBlocking),
                    blockingMonth: singleBlocking.blockingMonth,
                    blockingNumber: singleBlocking.blockingNumber,
                    blockingMessage: singleBlocking.blockingMessage,
                  }))}
                  columns={columns}
                  initialState={{ pagination: { paginationModel } }}
                  pageSizeOptions={[5, 10, 100]}
                  checkboxSelection={false}
                  loading={loading}
                  sx={{ border: 2 }}
                />
              </Paper>
            </div>
          ) : (
            // blocking?.map((singleBlocking, i) => (

            //   <div key={i} className={`${classes.equipment_row} text-white mb-3`}>

            //     <div className={`${classes.equipment_item} col-12 col-md-3`}>
            //       <strong> Blocked Month : </strong> {singleBlocking.blockingMonth}
            //     </div>
            //     <div className={`${classes.equipment_item} col-12 col-md-3`}>
            //       <strong>Blocked Day :</strong> {singleBlocking.blockingNumber}
            //     </div>
            //     <div className={`${classes.equipment_item} col-12 col-md-3 ${classes.guideline}`}>
            //       <strong>Blocked Message :</strong> {singleBlocking.blockingMessage}
            //     </div>
            //     <div>
            //       <Button className="m-4" onClick={() => toDelete(singleBlocking.blockingId)} variant="danger">
            //         Delete Blocking
            //       </Button>
            //     </div>
            //   <h1>-------------------------------------------------------------------------</h1>
            //   </div>
            // ))

            <h3 className="text-center text-white">
              No Blocking Detail Added so far.
            </h3>
          )}
        </div>
      </MDBContainer>
      <ConfirmDeleteModal
        open={deleteModalOpen}
        onCancel={handleDeleteCancel}
        onContinue={handleDeleteContinue}
        message="Are you sure you want to delete this item?"
        loading={isDeleting}
      />
    </div>
  );
}

export default EquipmentBlocking;
