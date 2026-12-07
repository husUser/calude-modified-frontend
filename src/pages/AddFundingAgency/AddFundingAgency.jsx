import React, { useEffect, useState } from "react";
import { axiosInstance } from "../../Utility/urlInstance.js";
import { DataGrid } from "@mui/x-data-grid";
import Paper from "@mui/material/Paper";
import {
  MDBBtn,
  MDBContainer,
  MDBRow,
  MDBCol,
  MDBCard,
  MDBCardBody,
  MDBInput,
} from "mdb-react-ui-kit";
import { BeatLoader } from "react-spinners";
import Button from "react-bootstrap/Button";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal/ConfirmDeleteModal";
import classes from "./AddFundingAgency.module.css";

const MAX_LEN = 90;

function AddFundingAgency() {
  const [agencyName, setAgencyName] = useState("");
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }
  const [isDeleting, setIsDeleting] = useState(false);

  const getAgencies = async () => {
    try {
      const res = await axiosInstance.get("/funding/getAll");
      setAgencies(res?.data?.agencies || []);
    } catch (error) {
      setAgencies([]);
    }
  };

  useEffect(() => {
    getAgencies();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = agencyName.trim();
    if (!name) {
      toast.error("Please enter the funding agency name.");
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.post("/funding/create", {
        agencyName: name,
      });
      toast.success(res?.data?.message || "Funding agency added successfully.");
      setAgencyName("");
      getAgencies();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Could not add the funding agency. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteContinue = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await axiosInstance.delete(
        `/funding/delete/${deleteTarget.id}`,
      );
      toast.success(res?.data?.message || "Funding agency deleted.");
      getAgencies();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Could not delete the funding agency. Please try again.",
      );
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { field: "agencyName", headerName: "Funding Agency", flex: 1, minWidth: 220 },
    {
      field: "action",
      headerName: "Action",
      sortable: false,
      width: 150,
      renderCell: (params) => (
        <Button
          style={{ margin: "5px" }}
          onClick={() =>
            setDeleteTarget({ id: params.row.id, name: params.row.agencyName })
          }
          variant="danger"
        >
          Delete
        </Button>
      ),
    },
  ];

  const paginationModel = { page: 0, pageSize: 10 };

  return (
    <div className={classes.mainDash}>
      <MDBContainer fluid className="p-5 container">
        <MDBRow>
          <MDBCol
            md="6"
            className="text-center text-md-start d-flex flex-column justify-content-center"
          >
            <h1 className="my-5 display-3 fw-bold ls-tight px-3 text-white">
              Add <br />
              <span className="text-warning">Funding Agency</span>
            </h1>
            <h5
              className="px-3"
              style={{ color: "#F5F5F5", textAlign: "justify" }}
            >
              Register the agencies that fund the equipment (for example
              DST-FIST). They then appear in the Funding Agency list when you
              add equipment, and as a filter when you generate a booking
              report. An agency that is still used by some equipment cannot be
              deleted.
            </h5>
          </MDBCol>

          <MDBCol md="6">
            <MDBCard>
              <MDBCardBody className="p-5">
                <form onSubmit={handleSubmit}>
                  <h2 className="mb-4">Insert Funding Agency</h2>
                  <MDBInput
                    wrapperClass="mb-4"
                    label="Funding agency name"
                    id="funding-agency-name"
                    type="text"
                    name="agencyName"
                    maxLength={MAX_LEN}
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                  />
                  <div
                    className={`${classes.counter} ${
                      agencyName.length >= MAX_LEN ? classes.counterFull : ""
                    }`}
                  >
                    {agencyName.length}/{MAX_LEN} characters
                  </div>
                  <MDBBtn
                    className="w-100 mb-2"
                    size="md"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? <BeatLoader /> : "Add Funding Agency"}
                  </MDBBtn>
                </form>
              </MDBCardBody>
            </MDBCard>
          </MDBCol>
        </MDBRow>

        <div className={classes.listContainer}>
          <h2
            className={`text-center text-decoration-underline m-4 ${classes.listTitle}`}
          >
            List of Funding Agencies
          </h2>
          {agencies.length > 0 ? (
            <Paper sx={{ width: "100%" }}>
              <DataGrid
                rows={agencies.map((a) => ({
                  id: a.fundingAgencyId,
                  agencyName: a.agencyName,
                }))}
                columns={columns}
                initialState={{ pagination: { paginationModel } }}
                pageSizeOptions={[5, 10]}
                checkboxSelection={false}
                autoHeight
                sx={{ border: 2 }}
              />
            </Paper>
          ) : (
            <h3 className="text-center text-white">
              No funding agency added so far.
            </h3>
          )}
        </div>
        <ToastContainer />
      </MDBContainer>
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onContinue={handleDeleteContinue}
        message={`Are you sure you want to delete "${deleteTarget?.name || ""}"?`}
        loading={isDeleting}
      />
    </div>
  );
}

export default AddFundingAgency;
