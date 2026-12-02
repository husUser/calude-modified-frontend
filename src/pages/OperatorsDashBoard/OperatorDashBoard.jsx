import { DataGrid } from '@mui/x-data-grid';
import Paper from '@mui/material/Paper';
import { useEffect, useState } from 'react';
import { axiosInstance } from '../../Utility/urlInstance';
import { useParams, Link } from 'react-router-dom';  
import useAuthUser from 'react-auth-kit/hooks/useAuthUser';
import useAuthHeader from 'react-auth-kit/hooks/useAuthHeader';
import { toast } from 'react-toastify';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import BatchPanel from '../../components/BatchPanel/BatchPanel';

function OperatorDashBoard() {
  const [bookingHistory, setBookingHistory] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); 
  const [message, setMessage] = useState(""); 
  const [messageType, setMessageType] = useState("");  
  const [openDialog, setOpenDialog] = useState(false);  
  const [selectedResultId, setSelectedResultId] = useState(null);  
  const [rowIndex, setRowIndex] = useState(null);  
  const [bookingIdFilter, setBookingIdFilter] = useState("");  // Step 1: Add filter state
  const [deleteTarget, setDeleteTarget] = useState(null);  // resultId of the booking awaiting delete confirmation
  const [deleting, setDeleting] = useState(false);
  const [batchEquipments, setBatchEquipments] = useState([]);  // this operator's sample-batch equipment (CHNS)
  const [hideNotified, setHideNotified] = useState(false);
  const auth = useAuthUser();
  const authHeader = useAuthHeader();
  const userId = auth.userId;

  useEffect(() => {
    getUserBookings();
    getBatchEquipments();
  }, []);

  // Sample-batch equipment assigned to this operator get their own panel.
  const getBatchEquipments = async () => {
    try {
      const res = await axiosInstance.get('/equipments/getAllEquipmentDetails');
      const all = res?.data?.data || [];
      setBatchEquipments(
        all.filter(e => e.bookingType === 'batch' && e.operatorUserID === userId),
      );
    } catch (error) {
      setBatchEquipments([]);
    }
  };
console.log(userId)
  const getUserBookings = async () => {
    try {
      const res = await axiosInstance.get(`/result/findAllBookingForOperator/${userId}`, {
        headers: { Authorization: authHeader },
      });
      if (res?.status === 200) {
        if (res?.data.results.length === 0) {
          setMessage("No booking history found");
          setMessageType("error");  
          setBookingHistory([]); 
        } else {
          console.log(res)
          // Filter out rows where visible is false here
          const filteredBookings = res?.data.results.filter(booking => booking.visible !== false);
          setBookingHistory(filteredBookings);
          setFilteredBookings(filteredBookings);  // Store all bookings in filteredBookings
        }
      } else {
        setMessage("Error fetching booking history");
        setMessageType("error");  
        setBookingHistory([]); 
      }
    } catch (error) {
      console.log(error);
      setMessage(error?.response?.data?.errors[0] || "No booking history to display");
      setMessageType("error");
      setBookingHistory([]); 
    } finally {
      setLoading(false);
    }
  };

  const handleDontShow = (resultId, index) => {
    setSelectedResultId(resultId);  
    setRowIndex(index);  
    setOpenDialog(true);  
  };

  const handleDialogClose = () => {
    setOpenDialog(false);  
  };

  const handleConfirmDontShow = async () => {
    try {
      setMessage(""); // Clear any previous message
      setMessageType("");

      const res = await axiosInstance.post('/result/updateResultVisibility', {
        resultId: selectedResultId,
        visible: false
      });

      if (res.status === 200) {
        getUserBookings();
        setMessageType('success'); 
        // Update the booking history, marking the updated row as invisible
        setBookingHistory(prevBookingHistory => 
          prevBookingHistory.map((booking, index) => 
            index === rowIndex ? { ...booking, visible: false } : booking
          )
        );
      } else {
        setMessage('Failed to update visibility');
        setMessageType('error');  
      }
    } catch (error) {
      setMessage('Error updating visibility');
      setMessageType('error');
    } finally {
      setOpenDialog(false);  
    }
  };

  // Delete Booking: open the confirmation modal for one specific booking
  const handleDeleteBookingClick = (resultId) => {
    setDeleteTarget(resultId);
  };

  const handleDeleteDialogClose = () => {
    if (deleting) return;
    setDeleteTarget(null);
  };

  // Only runs after the operator confirms in the modal
  const handleConfirmDeleteBooking = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await axiosInstance.delete(
        `/result/cancelBookingByOperator/${deleteTarget}`,
        { headers: { Authorization: authHeader } },
      );

      if (res.status === 200) {
        // Remove the row straight away; getUserBookings() does not clear the
        // list when the operator has no bookings left, so rely on this too.
        setBookingHistory(prev => prev.filter(b => b.resultId !== deleteTarget));
        setFilteredBookings(prev => prev.filter(b => b.resultId !== deleteTarget));
        toast.success('Booking deleted successfully.');
        getUserBookings();
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.errors?.[0] ||
          'Failed to delete the booking. Please try again.',
      );
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  // Step 2: Add function to handle filter change
  const handleFilterChange = (event) => {
    const filterValue = event.target.value;
    setBookingIdFilter(filterValue);

    // Filter the bookings based on the displayBookingId
    if (filterValue === "") {
      setFilteredBookings(bookingHistory);
    } else {
      const filtered = bookingHistory.filter(booking =>
        booking.displayBookingId.toLowerCase().includes(filterValue.toLowerCase())
      );
      setFilteredBookings(filtered);
    }
  };

  const columns = [
    { field: 'firstName', headerName: 'Student Name', width: 190 },
    { field: 'instituteId', headerName: 'Student Ins. Id', width: 120 },
    { field: 'email', headerName: 'Student Email', width: 230 },
    { field: 'mobileNumber', headerName: 'Contact Number', width: 140 },
    { field: 'EquipmentName', headerName: 'Equipment name', width: 130 },
    { field: 'bookedDate', headerName: 'Date of booking', width: 120 },
    { field: 'slotDate', headerName: 'Slot Date', width: 140 },
    { field: 'slotTime', headerName: 'Slot Time', width: 100 },
    { field: 'sampleCount', headerName: 'Samples', width: 90, valueFormatter: (value) => (value == null ? '-' : value) },
    { field: 'displayBookingId', headerName: 'Booking ID', width: 90 },
    { field: 'studentConfirmation', headerName: 'Student Confirmation', width: 180 },
    { field: 'operatorStatusConfirmation', headerName: 'Operator Status Confirmation', width: 210 },
    {
      field: 'studentStatus',
      headerName: 'Update Result Status',
      width: 200,
      renderCell: (params) => {
        return (
          <Link 
            to={`/operatorUpdates/${params.row.resultId}`}
          >
            <Button
              variant="contained"
              color="primary"
            >
              Update Result Status
            </Button>
          </Link>
        );
      }
    },
    {
      field: 'dontShow',
      headerName: 'Don\'t Show',
      width: 150,
      renderCell: (params) => {
        return (
          <Button
            variant="contained"
            color="error"
            onClick={() => handleDontShow(params.row.resultId, params.row.id)} 
            disabled={params.row.visible === false}  
          >
            Don't Show
          </Button>
        );
      }
    },
    {
      field: 'deleteBooking',
      headerName: 'Delete Booking',
      width: 170,
      renderCell: (params) => {
        return (
          <Button
            variant="outlined"
            color="error"
            onClick={() => handleDeleteBookingClick(params.row.resultId)}
          >
            Delete Booking
          </Button>
        );
      }
    }
  ];

  // Sample-batch (CHNS) columns only appear for operators who have such bookings.
  const hasBatch = batchEquipments.length > 0 || bookingHistory.some(b => b.sampleCount != null);
  const notifiedColumn = {
    field: 'notifiedAt',
    headerName: 'Notified',
    width: 120,
    renderCell: (params) => {
      if (!params.row.isBatch) return '-';
      return params.row.notifiedAt
        ? <span style={{ color: '#1b7f3b', fontWeight: 700 }}>&#10003; Notified</span>
        : <span style={{ color: '#a15c00' }}>Waiting</span>;
    }
  };
  const visibleColumns = hasBatch
    ? [columns[0], notifiedColumn, ...columns.slice(1)]
    : columns.filter(c => c.field !== 'sampleCount');

  return (
    <div>
      <h1 className='text-center mt-3 text-white'>Equipment Slot Booking History</h1>


      {batchEquipments.map(eq => (
        <BatchPanel
          key={eq.equipmentId}
          equipment={eq}
          authHeader={authHeader}
          onDataChanged={getUserBookings}
          hideNotified={hideNotified}
          onToggleHideNotified={() => setHideNotified(h => !h)}
        />
      ))}

      <TextField
        placeholder="Search by Booking ID"
        variant="outlined"
        value={bookingIdFilter}
        onChange={handleFilterChange}
        sx={{ margin: '1rem 1rem', width: '25%', border:'black 1px solid', color:'white' }}
      />



      <Paper sx={{ height: '90%', width: '80%', margin: '2% auto' }}>
        {message && (
          <div
            style={{
              color: messageType === 'success' ? 'green' : 'red',
              fontWeight: 'bold',
              marginBottom: '10px'
            }}
          >
            {message}
          </div>
        )}

        <DataGrid
          rows={filteredBookings
            .filter(booking => !(hideNotified && booking.notifiedAt))
            .map(booking => ({
            id: booking.bookingId, 
            resultId: booking.resultId, 
            firstName: booking.User.firstName,
            instituteId: booking.User.instituteId,
            email: booking.User.email,
            mobileNumber: booking.User.mobileNumber,
            EquipmentName: booking.Equipment.equipmentName,
            bookedDate: booking.bookedDate,
            operatorStatusConfirmation: booking.operatorStatusConfirmation,
            studentConfirmation: booking.studentConfirmation,
            displayBookingId: booking.displayBookingId,
            slotDate: booking.slotDate,
            slotTime: booking.slotTime,
            sampleCount: booking.sampleCount,
            notifiedAt: booking.notifiedAt,
            isBatch: booking.sampleCount != null,
          }))}
          columns={visibleColumns}
          pagination
          pageSize={10}
          rowsPerPageOptions={[5, 10]}
          loading={loading}
          sx={{ border: 2 }}
        />
      </Paper>

      {/* Confirmation Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleDialogClose}
        PaperProps={{
          style: {
            backgroundColor: '#565D8E',
            color: '#ffffff',
          },
        }}
      >
        <DialogTitle style={{ color: '#ffffff' }}>
          Are you sure, you will not be able to see it again?
        </DialogTitle>
        <DialogActions>
          <Button onClick={handleDialogClose} style={{ color: '#ffffff' }}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDontShow} variant="contained" color="error">
            Continue
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Booking confirmation */}
      <Dialog
        open={!!deleteTarget}
        onClose={handleDeleteDialogClose}
        PaperProps={{
          style: {
            backgroundColor: '#565D8E',
            color: '#ffffff',
          },
        }}
      >
        <DialogTitle style={{ color: '#ffffff' }}>Are you sure?</DialogTitle>
        <DialogContent style={{ color: '#ffffff' }}>
          This booking will be permanently deleted and the slot will become
          available again.
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleDeleteDialogClose}
            disabled={deleting}
            style={{ color: '#ffffff' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDeleteBooking}
            disabled={deleting}
            variant="contained"
            color="error"
          >
            {deleting ? 'Deleting...' : 'Yes'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default OperatorDashBoard;
