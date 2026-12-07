import React, { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  MDBBtn,
  MDBContainer,
  MDBRow,
  MDBCol,
  MDBCard,
  MDBCardBody,
} from "mdb-react-ui-kit";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import { toast } from "react-toastify";
import { axiosInstance } from "../../Utility/urlInstance.js";
import { buildBookingReportPdf } from "../../Utility/generateBookingReportPdf.js";
import classes from "./GenerateReport.module.css";

// 1 = operator, 3 = admin, 4 = super-admin (same role numbers used by the Header and the backend)
const REPORT_ROLES = [1, 3, 4];

const pad = (n) => String(n).padStart(2, "0");
// Built from local calendar parts (never toISOString) so the date can't shift by timezone.
const toISO = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDMY = (d) =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

function GenerateReport() {
  const auth = useAuthUser();
  const authHeader = useAuthHeader();

  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [loading, setLoading] = useState(false);
  // "" = all equipment (the original total report)
  const [equipmentName, setEquipmentName] = useState("");
  const [equipmentNames, setEquipmentNames] = useState([]);
  // "" = all agency funded (no funding filter)
  const [fundingAgencyId, setFundingAgencyId] = useState("");
  const [agencies, setAgencies] = useState([]);

  const isAllowed = REPORT_ROLES.includes(Number(auth?.userRole));

  // Operators (role 1) only see their own equipment, so their "total" is
  // all of their equipment.
  const isOperator = Number(auth?.userRole) === 1;

  // Equipment dropdown options, read live from the Equipment table through the
  // server (unique names, A-Z; operators get only their own). If this fails the
  // page still works for the total report.
  useEffect(() => {
    if (!isAllowed) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await axiosInstance.get("/report/getEquipmentOptions", {
          headers: { Authorization: authHeader },
        });
        if (!cancelled) setEquipmentNames(res?.data?.equipmentNames || []);
      } catch (err) {
        if (!cancelled) {
          toast.error("Could not load the equipment list. Total report still works.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAllowed, authHeader]);

  // Funding agency dropdown options. If this fails the other filters still work.
  useEffect(() => {
    if (!isAllowed) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await axiosInstance.get("/funding/getAll", {
          headers: { Authorization: authHeader },
        });
        if (!cancelled) setAgencies(res?.data?.agencies || []);
      } catch (err) {
        if (!cancelled) toast.error("Could not load the funding agency list.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAllowed, authHeader]);

  const agencyName =
    agencies.find((a) => a.fundingAgencyId === fundingAgencyId)?.agencyName ||
    "";

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (!fromDate || !toDate) {
      toast.error("Please select both From Date and To Date.");
      return;
    }
    if (fromDate > toDate) {
      toast.error("From Date cannot be later than To Date.");
      return;
    }

    setLoading(true);
    try {
      const response = await axiosInstance.get("/report/getBookingReport", {
        params: {
          fromDate: toISO(fromDate),
          toDate: toISO(toDate),
          ...(equipmentName ? { equipmentName } : {}),
          ...(fundingAgencyId ? { fundingAgencyId } : {}),
        },
        headers: { Authorization: authHeader },
      });

      const records = response?.data?.records || [];
      if (records.length === 0) {
        toast.warning(
          equipmentName || fundingAgencyId
            ? "No booking records found for the selected filters and date range."
            : "No booking records found for the selected date range.",
        );
        return;
      }

      // Let the loader paint before the (synchronous) PDF build starts.
      await new Promise((resolve) => setTimeout(resolve, 0));

      const doc = buildBookingReportPdf({
        records,
        fromDate: toDMY(fromDate),
        toDate: toDMY(toDate),
        equipmentName,
        fundingAgencyName: agencyName,
      });
      const equipmentPart = equipmentName
        ? `_${equipmentName.replace(/[^a-zA-Z0-9]+/g, "_")}`
        : "";
      const agencyPart = agencyName
        ? `_${agencyName.replace(/[^a-zA-Z0-9]+/g, "_")}`
        : "";
      doc.save(
        `Booking_Report${equipmentPart}${agencyPart}_${toISO(fromDate)}_to_${toISO(toDate)}.pdf`,
      );
      toast.success("Booking report generated.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "Failed to generate the report. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isAllowed) {
    return (
      <div className={classes.mainDash}>
        <MDBContainer fluid className="p-5 container">
          <div className={classes.deniedBox}>
            <h1 className="display-5 fw-bold text-white">Access denied</h1>
            <h5 className="text-white">
              Only Operator, Admin and Super Admin users can generate booking reports.
            </h5>
          </div>
        </MDBContainer>
      </div>
    );
  }

  return (
    <div className={classes.mainDash}>
      <MDBContainer fluid className="p-5 container">
        <MDBRow>
          <MDBCol md="6" className="text-center text-md-start">
            <h1 className="my-5 display-3 fw-bold text-white">
              Generate <span className="text-warning">Report</span>
            </h1>
            <h5 className="text-white">
              Select a date range (and optionally one equipment or one funding agency) and generate a
              PDF report of the bookings made in that period. The report is built from the permanent booking
              records, so bookings that were later cancelled or deleted are
              still included.
            </h5>
          </MDBCol>

          <MDBCol md="6">
            <MDBCard>
              <MDBCardBody className="p-5">
                <form onSubmit={handleGenerate} noValidate>
                  <h2 className="mb-4">Select Date Range</h2>

                  <div className={classes.fieldGroup}>
                    <label
                      htmlFor="report-equipment"
                      className={classes.fieldLabel}
                    >
                      Equipment
                    </label>
                    <select
                      id="report-equipment"
                      className="form-select"
                      value={equipmentName}
                      onChange={(e) => setEquipmentName(e.target.value)}
                      disabled={loading}
                    >
                      <option value="">
                        {isOperator
                          ? "All My Equipment (Total)"
                          : "All Equipment (Total)"}
                      </option>
                      {equipmentNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={classes.fieldGroup}>
                    <label
                      htmlFor="report-agency"
                      className={classes.fieldLabel}
                    >
                      Funding Agency
                    </label>
                    <select
                      id="report-agency"
                      className="form-select"
                      value={fundingAgencyId}
                      onChange={(e) => setFundingAgencyId(e.target.value)}
                      disabled={loading}
                    >
                      <option value="">All Agency Funded</option>
                      {agencies.map((a) => (
                        <option key={a.fundingAgencyId} value={a.fundingAgencyId}>
                          {a.agencyName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={classes.fieldGroup}>
                    <label
                      htmlFor="report-from-date"
                      className={classes.fieldLabel}
                    >
                      From Date
                    </label>
                    <DatePicker
                      id="report-from-date"
                      selected={fromDate}
                      onChange={(date) => setFromDate(date)}
                      selectsStart
                      startDate={fromDate}
                      endDate={toDate}
                      dateFormat="dd/MM/yyyy"
                      placeholderText="DD/MM/YYYY"
                      className="form-control"
                      wrapperClassName={classes.pickerWrapper}
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      autoComplete="off"
                      disabled={loading}
                    />
                  </div>

                  <div className={classes.fieldGroup}>
                    <label
                      htmlFor="report-to-date"
                      className={classes.fieldLabel}
                    >
                      To Date
                    </label>
                    <DatePicker
                      id="report-to-date"
                      selected={toDate}
                      onChange={(date) => setToDate(date)}
                      selectsEnd
                      startDate={fromDate}
                      endDate={toDate}
                      dateFormat="dd/MM/yyyy"
                      placeholderText="DD/MM/YYYY"
                      className="form-control"
                      wrapperClassName={classes.pickerWrapper}
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      autoComplete="off"
                      disabled={loading}
                    />
                  </div>

                  <MDBBtn
                    className="w-100 mb-2"
                    size="md"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Generating Report...
                      </>
                    ) : (
                      "Generate Report"
                    )}
                  </MDBBtn>
                </form>
              </MDBCardBody>
            </MDBCard>
          </MDBCol>
        </MDBRow>
      </MDBContainer>
    </div>
  );
}

export default GenerateReport;
