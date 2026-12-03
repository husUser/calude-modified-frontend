import React, { useEffect, useMemo, useRef, useState } from "react";
import classes from "./DashBoard.module.css";
import cheg from "../../assets/image/main.jpg";
import { useNavigate } from "react-router-dom";
import { axiosInstance } from "../../Utility/urlInstance.js";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import { FaBell, FaChevronDown, FaSearch, FaCheck } from "react-icons/fa";
import { toast } from "react-toastify";

// Shown search box in the dropdown only when the list is long enough to need it
const SEARCH_THRESHOLD = 6;

function DashBoard() {
  // State to store the selected equipment details
  const [selectedEquipment, setSelectedEquipment] = useState({
    id: "",
    name: "",
  });
  const [equipments, setEquipments] = useState([]);
  const [notification, setNotification] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const navigate = useNavigate(); // For navigation

  // Dropdown (combobox) state
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const pickerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);

  const authHeader = useAuthHeader();

  // Handle the selection of an equipment
  const handleSelect = (eventKey) => {
    // Find the selected equipment by its ID
    const selected = equipments.find(
      (equipment) => equipment.equipmentId === eventKey,
    );
    setSelectedEquipment({
      id: selected?.equipmentId || "",
      name: selected?.equipmentName || "",
    });
  };

  // Handle the continue button click
  const handleContinue = () => {
    if (selectedEquipment.id) {
      // Navigate to the next page with the selected equipment as a query parameter
      navigate(`/bookingTable?equipmentId=${selectedEquipment.id}`);
    } else {
      toast.warning("Please select an equipment before continuing.");
    }
  };

  // Fetch the equipment list from the backend and set it to state
  useEffect(() => {
    fetchEquipmentList();
    fetchNotifications();
  }, []);

  const fetchEquipmentList = async () => {
    try {
      const response = await axiosInstance.get(
        "/equipments/getAllEquipmentDetails",
      );
      setEquipments(response?.data.data || []);
    } catch (error) {
      console.error("Error fetching equipment details:", error);
    } finally {
      setLoaded(true);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axiosInstance.get(
        "/notification/getAllNotifications",
        {
          headers: { Authorization: authHeader },
        },
      );
      setNotification(response?.data.data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  // Filter equipments based on workingStatus (only show those with workingStatus true)
  const filteredEquipments = equipments.filter(
    (equipment) => equipment.workingStatus === true,
  );

  // Filter equipments that are not working (workingStatus: false)
  const notWorkingEquipments = equipments.filter(
    (equipment) => equipment.workingStatus === false,
  );

  // ---- dropdown helpers ----
  const showSearch = filteredEquipments.length >= SEARCH_THRESHOLD;
  const visibleOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? filteredEquipments.filter((e) =>
          (e.equipmentName || "").toLowerCase().includes(q),
        )
      : filteredEquipments;
  }, [filteredEquipments, query]);

  const openPicker = () => {
    setQuery("");
    const current = filteredEquipments.findIndex(
      (e) => e.equipmentId === selectedEquipment.id,
    );
    setActiveIndex(current >= 0 ? current : 0);
    setOpen(true);
  };

  const closePicker = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus && triggerRef.current) triggerRef.current.focus();
  };

  const chooseOption = (equipment) => {
    handleSelect(equipment.equipmentId);
    closePicker();
  };

  // close on outside click
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // focus the search box when the list opens
  useEffect(() => {
    if (open && showSearch && searchRef.current) searchRef.current.focus();
  }, [open, showSearch]);

  // keep the highlighted option in view while using the arrow keys
  useEffect(() => {
    if (!open || !pickerRef.current) return;
    const el = pickerRef.current.querySelector(`[data-index="${activeIndex}"]`);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const handleTriggerKeyDown = (e) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (!open) openPicker();
    }
  };

  const handleListKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, visibleOptions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (visibleOptions[activeIndex])
        chooseOption(visibleOptions[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePicker();
    } else if (e.key === "Tab") {
      closePicker(false);
    }
  };

  const hasNotices = Array.isArray(notification) && notification.length > 0;

  return (
    <div className={classes.mainDash}>
      {/* Notices: a slow ticker that pauses on hover/focus */}
      {hasNotices && (
        <div className={classes.notices} role="region" aria-label="Notices">
          <span className={classes.noticeTag}>
            <FaBell aria-hidden="true" /> Notices
          </span>
          <div className={classes.tickerViewport} tabIndex={0}>
            <div
              className={classes.tickerTrack}
              style={{
                animationDuration: `${Math.max(
                  20,
                  notification.reduce(
                    (n, note) => n + (note.notificationMessage || "").length,
                    0,
                  ) * 0.28,
                )}s`,
              }}
            >
              {[0, 1].map((copy) => (
                <span
                  className={classes.tickerGroup}
                  key={copy}
                  aria-hidden={copy === 1}
                >
                  {notification?.map((note, index) => (
                    <span
                      className={classes.tickerItem}
                      key={`${copy}-${note.notificationId || index}`}
                    >
                      <FaBell /> {note.notificationMessage}
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={classes.hero}>
        <div className={classes.heroText}>
          <h1 className={classes.title}>
            Welcome to the IA/FIST Lab Equipment Booking Portal
          </h1>
          <p className={classes.lede}>
            Choose an instrument to see its open slots.
          </p>

          {/* Instrument selector */}
          <div className={classes.panel}>
            <span className={classes.panelLabel} id="instrument-label">
              Instrument
            </span>

            <div className={classes.picker} ref={pickerRef}>
              <button
                type="button"
                id="instrument-trigger"
                ref={triggerRef}
                className={`${classes.trigger} ${
                  open ? classes.triggerOpen : ""
                }`}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls="instrument-list"
                aria-labelledby="instrument-label instrument-trigger"
                onClick={() => (open ? closePicker(false) : openPicker())}
                onKeyDown={handleTriggerKeyDown}
              >
                {selectedEquipment.id ? (
                  <span className={classes.triggerValue}>
                    <span className={classes.led} aria-hidden="true" />
                    {selectedEquipment.name}
                  </span>
                ) : (
                  <span className={classes.triggerPlaceholder}>
                    Choose an instrument
                  </span>
                )}
                <FaChevronDown className={classes.chevron} aria-hidden="true" />
              </button>

              {open && (
                <div className={classes.menu} onKeyDown={handleListKeyDown}>
                  {showSearch && (
                    <div className={classes.search}>
                      <FaSearch aria-hidden="true" />
                      <input
                        ref={searchRef}
                        type="text"
                        value={query}
                        placeholder="Search instruments"
                        aria-label="Search instruments"
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setActiveIndex(0);
                        }}
                      />
                    </div>
                  )}
                  <ul
                    id="instrument-list"
                    role="listbox"
                    aria-labelledby="instrument-label"
                    className={classes.options}
                    tabIndex={showSearch ? -1 : 0}
                    ref={(el) => {
                      if (el && !showSearch && open) el.focus();
                    }}
                  >
                    {visibleOptions.length === 0 ? (
                      <li className={classes.noOptions}>
                        {filteredEquipments.length === 0
                          ? "No instruments are available right now."
                          : "No instrument matches your search."}
                      </li>
                    ) : (
                      visibleOptions.map((equipment, i) => {
                        const selected =
                          equipment.equipmentId === selectedEquipment.id;
                        return (
                          <li
                            key={equipment.equipmentId}
                            role="option"
                            aria-selected={selected}
                            data-index={i}
                            className={`${classes.option} ${
                              i === activeIndex ? classes.optionActive : ""
                            }`}
                            onMouseEnter={() => setActiveIndex(i)}
                            onClick={() => chooseOption(equipment)}
                          >
                            <span className={classes.led} aria-hidden="true" />
                            <span className={classes.optionName}>
                              {equipment.equipmentName}
                            </span>
                            {selected && (
                              <FaCheck
                                className={classes.tick}
                                aria-label="Selected"
                              />
                            )}
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              className={classes.cta}
              onClick={handleContinue}
              disabled={!selectedEquipment.id}
              style={{ backgroundColor: "#0D6EFD", color: "#ffffff" }}
            >
              View available slots
            </button>

            {loaded && equipments.length > 0 && (
              <p className={classes.tally}>
                <span className={classes.tallyItem}>
                  <span className={classes.led} aria-hidden="true" />
                  {filteredEquipments.length} available
                </span>
                {notWorkingEquipments.length > 0 && (
                  <span className={classes.tallyItem}>
                    <span
                      className={`${classes.led} ${classes.ledOff}`}
                      aria-hidden="true"
                    />
                    {notWorkingEquipments.length} offline
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className={classes.heroImage}>
          <img
            src={cheg}
            alt="Engineer with a hard hat and plans in front of a chemical plant"
          />
        </div>
      </div>

      {notWorkingEquipments.length > 0 && (
        <section className={classes.offline} aria-labelledby="offline-title">
          <h2 className={classes.offlineTitle} id="offline-title">
            Not available for booking right now
          </h2>
          <ul className={classes.offlineList}>
            {notWorkingEquipments.map((equipment, i) => (
              <li
                className={classes.offlineRow}
                key={equipment.equipmentId || i}
              >
                <span
                  className={`${classes.led} ${classes.ledOff}`}
                  aria-hidden="true"
                />
                <span className={classes.offlineName}>
                  {equipment.equipmentName}
                </span>
                <span className={classes.offlineReason}>
                  {equipment.workingStatusMessage || "Not functioning"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default DashBoard;
