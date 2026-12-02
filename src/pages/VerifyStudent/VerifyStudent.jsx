import React, { useState } from "react";
import { axiosInstance } from "../../Utility/urlInstance.js";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import {
  MDBBtn,
  MDBContainer,
  MDBRow,
  MDBCol,
  MDBCard,
  MDBCardBody,
} from "mdb-react-ui-kit";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import { BeatLoader } from "react-spinners";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Super admin only: verify an account by email when the guide cannot confirm it.
// The server checks the role again, so hiding this page is not the only guard.
function VerifyStudent() {
  const authHeader = useAuthHeader();
  const auth = useAuthUser();
  const isSuperAdmin = +auth?.userRole === 4;

  const [email, setEmail] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const cleanEmail = email.trim();
  const valid = EMAIL_RE.test(cleanEmail);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!valid) {
      setError("Enter a valid email address.");
      return;
    }
    setConfirmOpen(true); // ask for confirmation, showing the email
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.post(
        "/user/verifyStudentByEmail",
        { email: cleanEmail },
        { headers: { Authorization: authHeader } },
      );
      setSuccess(res?.data?.message || "Verified.");
      setEmail("");
    } catch (err) {
      setError(err.response?.data?.errors?.[0] || "Could not verify this user.");
    } finally {
      setLoading(false);
      setConfirmOpen(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <MDBContainer fluid className="p-5 container">
        <h2 className="text-white text-center mt-5">
          Only a super admin can verify users.
        </h2>
      </MDBContainer>
    );
  }

  return (
    <MDBContainer fluid className="p-4 container">
      <MDBRow>
        <MDBCol md="6" className="text-center text-md-start">
          <h1 className="my-5 display-3 fw-bold text-white">
            Verify <span className="text-warning">Student</span>
          </h1>
          <h5 className="text-white">
            Use this only when the guide cannot confirm a student and there is
            a valid reason. Enter the account's email and verify it.
          </h5>
        </MDBCol>

        <MDBCol md="6">
          <MDBCard>
            <MDBCardBody className="p-5">
              <form onSubmit={handleSubmit} noValidate>
                <h2 className="mb-4">Enter email</h2>
                <input
                  type="email"
                  className="form-control mb-4"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@institute.ac.in"
                  aria-label="Email of the account to verify"
                  autoComplete="off"
                />
                <MDBBtn
                  className="w-100 mb-4"
                  size="md"
                  type="submit"
                  disabled={!valid || loading}
                >
                  Verify
                </MDBBtn>
                {error && <p className="text-danger fw-bold">{error}</p>}
                {success && <p className="text-success fw-bold">{success}</p>}
              </form>
            </MDBCardBody>
          </MDBCard>
        </MDBCol>
      </MDBRow>

      <Dialog
        open={confirmOpen}
        onClose={loading ? undefined : () => setConfirmOpen(false)}
        PaperProps={{ style: { backgroundColor: "#517894", color: "#ffffff" } }}
      >
        <DialogTitle style={{ color: "#ffffff" }}>Confirm verification</DialogTitle>
        <DialogContent style={{ color: "#ffffff" }}>
          <p style={{ marginBottom: 8 }}>You are about to verify this account:</p>
          <p style={{ fontWeight: 700, fontSize: "1.1rem", wordBreak: "break-all" }}>
            {cleanEmail}
          </p>
          <p style={{ marginBottom: 0 }}>
            The user will be able to log in without the guide's confirmation.
          </p>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={loading}
            style={{ color: "#ffffff" }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={loading}
            variant="contained"
            color="warning"
          >
            {loading ? <BeatLoader size={8} color="#ffffff" /> : "Verify"}
          </Button>
        </DialogActions>
      </Dialog>
    </MDBContainer>
  );
}

export default VerifyStudent;
