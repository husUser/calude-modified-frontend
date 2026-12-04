import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { axiosInstance } from "../../Utility/urlInstance";
import BookingTable from "./BookingTable";
import SampleBooking from "../SampleBooking/SampleBooking";
import AmountBooking from "../AmountBooking/AmountBooking";

// /bookingTable decides which booking screen to show. Sample-batch equipment
// (CHNS) gets the sample-count form, amount-based equipment (MilliQ water) the
// litres + date + slot form; everything else, including any failure to
// load the equipment, gets the normal slot table exactly as before.
function BookingEntry() {
  const location = useLocation();
  const equipmentId = new URLSearchParams(location.search).get("equipmentId");
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(!!equipmentId);

  useEffect(() => {
    if (!equipmentId) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    axiosInstance
      .get(`/equipments/getSingleEquipmentDetails/${equipmentId}`)
      .then((res) => {
        if (!cancelled) setEquipment(res?.data?.data || null);
      })
      .catch(() => {
        if (!cancelled) setEquipment(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [equipmentId]);

  if (loading) {
    return <p className="text-center text-white mt-5">Loading...</p>;
  }
  if (equipment?.bookingType === "batch") {
    return <SampleBooking equipment={equipment} />;
  }
  if (equipment?.bookingType === "amount") {
    return <AmountBooking equipment={equipment} />;
  }
  return <BookingTable />;
}

export default BookingEntry;
