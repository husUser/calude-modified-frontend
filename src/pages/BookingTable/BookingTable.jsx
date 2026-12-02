import React, { useEffect, useMemo, useState } from "react";
import { useTable } from "react-table";
import { axiosInstance } from "../../Utility/urlInstance";
import "./BookingTable.css";
import { MDBBtn } from "mdb-react-ui-kit";
import { useLocation } from "react-router-dom";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import Header from "../../components/Header/Header";
import { toast } from "react-toastify";
import Tooltip from "@mui/material/Tooltip";
import { ALL_SLOTS } from "../../Utility/bookingSlots";

function BookingTable() {
  // Maps keyed by `${time}-${yyyy-mm-dd}` -> status text (e.g. "Booked")
  const [bookedSlots, setBookedSlots] = useState({});
  const [bookedDetails, setBookedDetails] = useState({});
  const [bookedCells, setBookedCells] = useState({});
  const [bookings, setBookings] = useState([]);
  const [blockingData, setBlockingData] = useState([]);
  const [lastSunday, setLastSunday] = useState(null);
  // The active two-week period, as computed by the backend (the single
  // source of truth). The frontend no longer derives this itself.
  const [periodInfo, setPeriodInfo] = useState(null);

  const auth = useAuthUser();
  const userID = auth?.userId;

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const equipmentId = queryParams.get("equipmentId");

  // Which time rows this equipment opens for booking. null = all rows (full
  // display, also the fallback if the equipment can't be loaded).
  const [allowedSlots, setAllowedSlots] = useState(null);
  const [slotsLoaded, setSlotsLoaded] = useState(false);

  useEffect(() => {
    if (!equipmentId) return;
    const loadSlots = async () => {
      try {
        const res = await axiosInstance.get(
          `/equipments/getSingleEquipmentDetails/${equipmentId}`,
        );
        const slots = res?.data?.data?.bookingSlots;
        setAllowedSlots(Array.isArray(slots) && slots.length > 0 ? slots : null);
      } catch (error) {
        console.error("Error fetching equipment slot timings:", error);
        setAllowedSlots(null);
      } finally {
        setSlotsLoaded(true);
      }
    };
    loadSlots();
  }, [equipmentId]);

  useEffect(() => {
    if (equipmentId) {
      fetchBookingStatus();
      fetchBlockingStatus();
    }
  }, [equipmentId]);

  useEffect(() => {
    fetchActivePeriod();
  }, []);

  // Fetch the currently active two-week booking period from the backend
  // (GET /booking/activePeriod). This is recomputed by the backend from
  // the current instant every time it's called, so refreshing the page
  // never changes which period is "current" mid-window, and the exact
  // same rule the backend enforces on booking creation is what's shown here.
  const fetchActivePeriod = async () => {
    try {
      const response = await axiosInstance.get(`/booking/activePeriod`);
      setPeriodInfo(response?.data || null);
    } catch (error) {
      console.error("Error fetching active booking period:", error);
      setPeriodInfo(null);
    }
  };

  // Build the 14 displayed dates directly from the backend's ISO date
  // list ('YYYY-MM-DD'), rather than computing "this week's Monday" from
  // the browser's own clock/timezone.
  const daysOfWeek = useMemo(() => {
    if (!periodInfo?.dates) return [];
    return periodInfo.dates.map((iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      const day = new Date(y, m - 1, d);
      day.setHours(0, 0, 0, 0);
      return day;
    });
  }, [periodInfo]);

  useEffect(() => {
    if (daysOfWeek.length > 0) {
      const lastDay = daysOfWeek[13];
      const lastDayName = lastDay.toLocaleDateString("en-US", {
        weekday: "long",
      });
      if (lastDayName === "Sunday") {
        const formattedDate = lastDay.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
        });
        setLastSunday(formattedDate);
      }
    }
  }, [daysOfWeek]);

  // -------------------------
  // Helpers: parse date/time
  // -------------------------

  // canonical ISO date key using LOCAL date parts: yyyy-mm-dd (no UTC)
  const toIsoKey = (dateObj) => {
    if (!dateObj) return null;
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  // Parse backend slotDate robustly and return a Date object at LOCAL midnight (or null)
  const parseSlotDateToDate = (slotDateStr) => {
    if (!slotDateStr) return null;

    const s = String(slotDateStr).trim();

    // dd/mm/yyyy
    const dmY = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmY) {
      const day = parseInt(dmY[1], 10);
      const month = parseInt(dmY[2], 10) - 1;
      const year = parseInt(dmY[3], 10);
      const d = new Date(year, month, day);
      d.setHours(0, 0, 0, 0);
      return d;
    }

    // yyyy-mm-dd (explicit parse to local midnight)
    const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const year = parseInt(isoMatch[1], 10);
      const month = parseInt(isoMatch[2], 10) - 1;
      const day = parseInt(isoMatch[3], 10);
      const d = new Date(year, month, day);
      d.setHours(0, 0, 0, 0);
      return d;
    }

    // fallback to Date parse (last resort) and normalise to local midnight
    const fallback = new Date(s);
    if (!Number.isNaN(fallback.getTime())) {
      fallback.setHours(0, 0, 0, 0);
      return fallback;
    }

    return null;
  };

  // parse a single time token like "9AM" or "09:30PM" => minutes since midnight
  const parseTimeTokenToMinutes = (token) => {
    if (!token) return 0;
    const t = token.trim().toUpperCase();
    // match hour(:min)? + AM/PM
    const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
    if (!m) {
      // fallback: try numeric hour only
      const h = parseInt(t, 10);
      if (!isNaN(h)) return h * 60;
      return 0;
    }
    let hour = parseInt(m[1], 10);
    const mins = m[2] ? parseInt(m[2], 10) : 0;
    const mod = m[3].toUpperCase();
    if (mod === "PM" && hour !== 12) hour += 12;
    if (mod === "AM" && hour === 12) hour = 0;
    return hour * 60 + mins;
  };

  // IST is UTC+5:30 with no DST — mirrors utils/bookingPeriod.js on the
  // backend, so "today"/"past slot" checks agree with the server
  // regardless of the visiting browser's own local timezone.
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const getISTNowParts = () => {
    const shifted = new Date(Date.now() + IST_OFFSET_MS);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth(),
      date: shifted.getUTCDate(),
      hours: shifted.getUTCHours(),
      minutes: shifted.getUTCMinutes(),
    };
  };

  // check whether time slot (e.g. "9AM-10AM") on a given dayDate is already in the past
  const isPastTimeSlot = (timeRange, dayDate) => {
    if (!dayDate) return false;
    const nowIST = getISTNowParts();
    const todayStart = new Date(nowIST.year, nowIST.month, nowIST.date);
    todayStart.setHours(0, 0, 0, 0);
    if (dayDate < todayStart) return true;

    // if same day, compare end time vs now (IST)
    const [startToken = "", endToken = ""] = timeRange.split("-");
    const endMinutes = parseTimeTokenToMinutes(endToken);
    const currentMinutes = nowIST.hours * 60 + nowIST.minutes;

    return (
      dayDate.getTime() === todayStart.getTime() && currentMinutes >= endMinutes
    );
  };

  // -------------------------
  // Fetch booked slots
  // -------------------------
  const fetchBookingStatus = async () => {
    if (!equipmentId) return;
    try {
      const response = await axiosInstance.get(
        `/booking/status/${equipmentId}`,
      );
      const bookingsFromServer = response?.data || [];

      // bookingsFromServer expected to be array of objects with slotDate & slotTime & bookingStatus
      const slotsMap = {};
      const detailsMap = {};

      bookingsFromServer.forEach((b) => {
        const { slotDate, slotTime, bookingStatus } = b;
        const dateObj = parseSlotDateToDate(slotDate);
        if (!dateObj) return;
        const dateKey = toIsoKey(dateObj); // yyyy-mm-dd local
        const key = `${slotTime}-${dateKey}`;
        // Normalize status text for display
        const statusText =
          typeof bookingStatus === "string"
            ? bookingStatus // if backend already sends 'Booked' or similar
            : "Booked";
        slotsMap[key] = statusText || "Booked";

        // Tooltip details for this booked cell (booking person + booking ID)
        detailsMap[key] = {
          firstName: b?.User?.firstName || "",
          lastName: b?.User?.lastName || "",
          displayBookingId: b?.displayBookingId || b?.bookingId || "",
        };
      });

      setBookedSlots(slotsMap);
      setBookedDetails(detailsMap);
    } catch (error) {
      console.error("Error fetching booking status:", error);
      setBookedSlots({});
      setBookedDetails({});
    }
  };

  // -------------------------
  // Fetch blocking (manual blocks)
  // -------------------------
  const fetchBlockingStatus = async () => {
    try {
      const response = await axiosInstance.get(`/blocking/getAllBlocking`);
      const bd = response?.data?.data ?? response?.data ?? [];
      // ensure array
      if (Array.isArray(bd)) {
        setBlockingData(bd);
      } else {
        setBlockingData([]);
      }
    } catch (error) {
      // if API returns "No blocking records found." handle gracefully
      const msg = error?.response?.data?.errors?.[0];
      if (msg === "No blocking records found.") {
        setBlockingData([]);
      } else {
        console.error("Error fetching blockingData:", error);
        setBlockingData([]);
      }
    }
  };

  // -------------------------
  // Click / Submit handlers
  // -------------------------
  const handleCellClick = (time, dayIndex) => {
    const dayDate = daysOfWeek[dayIndex];
    if (!dayDate) return;
    const isoDate = toIsoKey(dayDate);
    const cellKey = `${time}-${isoDate}`;

    if (bookedSlots[cellKey]) return;

    if (bookedCells[cellKey]) {
      // Already selected -> clicking again unselects it
      setBookedCells((prev) => {
        const next = { ...prev };
        delete next[cellKey];
        return next;
      });

      setBookings((prev) =>
        prev.filter((b) => !(b.timeSlot === time && b.slotDate === isoDate)),
      );
      return;
    }

    setBookedCells((prev) => ({
      ...prev,
      [cellKey]: true,
    }));

    setBookings((prev) => [
      ...prev,
      {
        timeSlot: time,
        slotDate: isoDate, // use ISO date for submission (local yyyy-mm-dd)
        bookingDate: toIsoKey(new Date()), // local today yyyy-mm-dd
      },
    ]);
  };

  // const handleSubmit = async () => {
  //   if (!equipmentId) {
  //     alert("Problem with selecting equipment. Please try again.");
  //     return;
  //   }

  //   if (bookings.length === 0) {
  //     alert("No bookings selected!");
  //     return;
  //   }

  //   const payload = {
  //     equipmentId,
  //     bookingsCount: bookings.length,
  //     bookings,
  //     userID,
  //   };

  //   try {
  //     const response = await axiosInstance.post("/booking/equipmentBookings", payload);
  //     alert(response?.data?.message || "Bookings submitted successfully");

  //     // Clear local selections (bookedCells & bookings)
  //     setBookings([]);
  //     setBookedCells({});

  //     // refresh server status so booked slots show as booked
  //     await fetchBookingStatus();
  //   } catch (error) {
  //     console.error("Error submitting booking:", error);
  //     alert("Error submitting booking.");
  //   }
  // };
  const handleSubmit = async () => {
    if (!equipmentId) {
      toast.error("Problem with selecting equipment. Please try again.");
      return;
    }

    if (bookings.length === 0) {
      toast.warning("No bookings selected!");
      return;
    }

    const payload = {
      equipmentId,
      bookingsCount: bookings.length,
      bookings,
      userID,
    };

    try {
      const response = await axiosInstance.post(
        "/booking/equipmentBookings",
        payload,
      );
      toast.success(
        response?.data?.message || "Bookings submitted successfully!",
      );

      // Reset local state
      setBookings([]);
      setBookedCells({});
      await fetchBookingStatus();
    } catch (error) {
      console.log(error);
      console.log(
        error?.response.data.message ||
          "Error submitting booking please try again",
      );
      toast.error(
        error?.response.data.message ||
          "Error submitting booking please try again",
      );
    }
  };
  // -------------------------
  // Table columns & data
  // -------------------------
  // Rows shown: the equipment's open slots, plus any other row that still has
  // a booking in the displayed days (so an existing booking never disappears
  // if the operator later changes the timings). Nothing is shown until the
  // equipment's timings are known, to avoid a flash of the full table.
  const visibleSlots = useMemo(() => {
    if (equipmentId && !slotsLoaded) return [];
    if (!allowedSlots) return ALL_SLOTS;
    const dayKeys = daysOfWeek.map((d) => toIsoKey(d));
    return ALL_SLOTS.filter(
      (slot) =>
        allowedSlots.includes(slot) ||
        dayKeys.some((key) => bookedSlots[`${slot}-${key}`]),
    );
  }, [equipmentId, slotsLoaded, allowedSlots, daysOfWeek, bookedSlots]);

  const data = useMemo(
    () =>
      visibleSlots
        .map((slot) => ({ Time: slot }))
        .map((row) => ({
          ...row,
          ...Object.fromEntries(
            Array(14)
              .fill(null)
              .map((_, i) => [`Day${i}`, "Book"]),
          ),
        })),
    [visibleSlots],
  );

  const columns = useMemo(() => {
    return [
      { Header: "Time", accessor: "Time" },
      ...daysOfWeek.map((date, index) => ({
        Header: date.toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }),
        accessor: `Day${index}`,
      })),
    ];
  }, [daysOfWeek]);

  const { getTableProps, getTableBodyProps, headerGroups, rows, prepareRow } =
    useTable({
      columns,
      data,
    });

  // -------------------------
  // Render
  // -------------------------
  return (
    <div className="">
      <Header />
      <div className="container">
        <div className="tableScroll">
          <table {...getTableProps()}>
            <thead>
              {headerGroups.map((headerGroup) => (
                <tr {...headerGroup.getHeaderGroupProps()}>
                  {headerGroup.headers.map((column) => (
                    <th {...column.getHeaderProps()}>
                      {column.render("Header")}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody {...getTableBodyProps()}>
              {rows.map((row) => {
                prepareRow(row);
                return (
                  <tr {...row.getRowProps()}>
                    {row.cells.map((cell, cellIndex) => {
                      const time = row.values.Time;
                      const dayIndex = cellIndex - 1;
                      const isTimeColumn = cell.column.id === "Time";
                      const dayDate = daysOfWeek[dayIndex];
                      const isoDate = dayDate ? toIsoKey(dayDate) : null;
                      const cellKey = isoDate
                        ? `${time}-${isoDate}`
                        : `col-${cellIndex}-${time}`;

                      // Check booked (from server) and local selected booked
                      const serverBookingStatus = isoDate
                        ? bookedSlots[cellKey]
                        : undefined;
                      const isServerBooked = !!serverBookingStatus;
                      const isLocallySelected = !!bookedCells[cellKey];

                      // Determine if the day is blocked by blockingData
                      let isBlockedByBlocking = false;
                      let blockingMessage = null;
                      if (Array.isArray(blockingData) && dayDate) {
                        // try to find a blocking record that matches the day (supporting expected schema)
                        const currentYear = dayDate.getFullYear();
                        const matched = blockingData.find((block) => {
                          // A block can be for one equipment only. Blocks with
                          // no equipment (older ones) apply to all equipment.
                          if (block.equipmentId && block.equipmentId !== equipmentId) {
                            return false;
                          }
                          // A slot block only covers its range of time rows;
                          // a block without a range covers the whole day.
                          if (block.slotStart) {
                            const at = ALL_SLOTS.indexOf(time);
                            if (
                              at < ALL_SLOTS.indexOf(block.slotStart) ||
                              at > ALL_SLOTS.indexOf(block.slotEnd)
                            ) {
                              return false;
                            }
                          }
                          // if backend provides blockingDate or a composite blockingMonth & blockingNumber
                          if (block.blockingDate) {
                            const bdDate =
                              parseSlotDateToDate(block.blockingDate) ||
                              new Date(block.blockingDate);
                            if (!Number.isNaN(bdDate.getTime())) {
                              bdDate.setHours(0, 0, 0, 0);
                              return toIsoKey(bdDate) === isoDate;
                            }
                          }
                          if (block.blockingMonth && block.blockingNumber) {
                            const blockedDateString = `${block.blockingNumber} ${block.blockingMonth} ${currentYear}`;
                            const bd = new Date(blockedDateString);
                            if (!Number.isNaN(bd.getTime())) {
                              bd.setHours(0, 0, 0, 0);
                              return toIsoKey(bd) === isoDate;
                            }
                          }
                          return false;
                        });

                        if (matched) {
                          isBlockedByBlocking = true;
                          blockingMessage =
                            matched.blockingMessage || "Blocked";
                        }
                      }

                      // Row not open for booking on this equipment (an existing
                      // booking in it is still shown as Booked)
                      const isSlotClosed =
                        !!allowedSlots && !allowedSlots.includes(time);

                      // Build cell style & text
                      let cellStyle = {};
                      let cellText = cell.value;

                      if (isTimeColumn) {
                        cellStyle = {
                          backgroundColor: "#0A7075",
                          color: "white",
                        };
                      } else if (dayDate) {
                        const dayOfWeek = dayDate.getDay();

                        // weekend -> Holiday
                        if (dayOfWeek === 6 || dayOfWeek === 0) {
                          cellStyle = {
                            backgroundColor: "#54162B",
                            color: "white",
                            cursor: "not-allowed",
                          };
                          cellText = "Holiday";
                        }
                        // blocking days (manual block)
                        else if (isBlockedByBlocking) {
                          cellStyle = {
                            backgroundColor: "lightcoral",
                            color: "white",
                            cursor: "not-allowed",
                          };
                          cellText = blockingMessage || "Blocked";
                        }
                        // slot not offered by this equipment
                        else if (isSlotClosed && !isServerBooked) {
                          cellStyle = {
                            backgroundColor: "#7a7f87",
                            color: "white",
                            cursor: "not-allowed",
                          };
                          cellText = "Not available";
                        }
                        // past time slots
                        else if (
                          isPastTimeSlot(time, dayDate) &&
                          !isServerBooked &&
                          !isLocallySelected
                        ) {
                          cellStyle = {
                            backgroundColor: "black",
                            color: "white",
                            cursor: "not-allowed",
                          };
                          cellText = "Closed without booking";
                        }
                        // server-booked slots (already booked in DB) -> show Booked
                        else if (isServerBooked) {
                          cellStyle = {
                            backgroundColor: "lightcoral",
                            color: "white",
                            cursor: "not-allowed",
                          };
                          cellText = serverBookingStatus || "Booked";
                        }
                        // locally selected (user clicked but not yet submitted)
                        else if (isLocallySelected) {
                          cellStyle = {
                            backgroundColor: "#6aa2d6",
                            color: "white",
                            cursor: "pointer",
                          }; // highlight selection
                          cellText = "Selected";
                        } else {
                          // default available "Book"
                          cellStyle = {};
                          cellText = "Book";
                        }
                      }

                      const clickable =
                        !isTimeColumn &&
                        !isServerBooked &&
                        !isBlockedByBlocking &&
                        cellText !== "Holiday" &&
                        cellText !== "Not available" &&
                        cellText !== "Closed without booking";

                      const tdElement = (
                        <td
                          {...cell.getCellProps()}
                          key={cellKey}
                          style={cellStyle}
                          onClick={() => {
                            if (!isTimeColumn && clickable) {
                              handleCellClick(time, dayIndex);
                            }
                          }}
                        >
                          {cellText}
                        </td>
                      );

                      // Only booked cells get a tooltip; every other cell
                      // state (Holiday/Blocked/Closed/Selected/Book) is
                      // returned completely unchanged, unwrapped.
                      if (isServerBooked) {
                        const details = bookedDetails[cellKey];
                        const fullName = details
                          ? `${details.firstName} ${details.lastName}`.trim()
                          : "";
                        const tooltipTitle = (
                          <>
                            {fullName && <div>{fullName}</div>}
                            {details?.displayBookingId && (
                              <div>Booking ID: {details.displayBookingId}</div>
                            )}
                            {!fullName && !details?.displayBookingId && (
                              <div>Booked</div>
                            )}
                          </>
                        );

                        return (
                          <Tooltip
                            key={cellKey}
                            title={tooltipTitle}
                            arrow
                            placement="top"
                            enterDelay={100}
                            leaveDelay={0}
                            disableInteractive
                          >
                            {tdElement}
                          </Tooltip>
                        );
                      }

                      return tdElement;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <MDBBtn className="m-2" color="success" onClick={handleSubmit}>
          Continue
        </MDBBtn>
      </div>
    </div>
  );
}

export default BookingTable;
