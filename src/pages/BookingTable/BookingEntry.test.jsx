import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import BookingEntry from "./BookingEntry";

const mockGet = jest.fn();
let mockSearch = "?equipmentId=e1";
jest.mock("react-router-dom", () => ({ useLocation: () => ({ search: mockSearch }) }), { virtual: true });
jest.mock("../../Utility/urlInstance", () => ({ axiosInstance: { get: (...a) => mockGet(...a) } }));
jest.mock("./BookingTable", () => () => <div>SLOT TABLE</div>);
jest.mock("../AmountBooking/AmountBooking", () => ({ equipment }) => <div>AMOUNT FORM {equipment.equipmentName}</div>);
jest.mock("../SampleBooking/SampleBooking", () => ({ equipment }) => <div>SAMPLE FORM {equipment.equipmentName}</div>);

beforeEach(() => { mockGet.mockReset(); mockSearch = "?equipmentId=e1"; });

test("sample-batch equipment opens the sample form", async () => {
  mockGet.mockResolvedValue({ data: { data: { equipmentId: "e1", equipmentName: "CHNS", bookingType: "batch" } } });
  render(<BookingEntry />);
  expect(await screen.findByText("SAMPLE FORM CHNS")).toBeTruthy();
  expect(screen.queryByText("SLOT TABLE")).toBeNull();
});

test("amount-based equipment opens the litres form", async () => {
  mockGet.mockResolvedValue({ data: { data: { equipmentId: "e1", equipmentName: "MilliQ", bookingType: "amount" } } });
  render(<BookingEntry />);
  expect(await screen.findByText("AMOUNT FORM MilliQ")).toBeTruthy();
  expect(screen.queryByText("SLOT TABLE")).toBeNull();
});

test("normal equipment, old rows without a type, failed lookups and a missing id all open the slot table", async () => {
  for (const reply of [
    () => Promise.resolve({ data: { data: { equipmentId: "e1", bookingType: "normal" } } }),
    () => Promise.resolve({ data: { data: { equipmentId: "e1" } } }),
    () => Promise.reject(new Error("down")),
  ]) {
    mockGet.mockImplementation(reply);
    const { unmount } = render(<BookingEntry />);
    expect(await screen.findByText("SLOT TABLE")).toBeTruthy();
    unmount();
  }
  mockSearch = "";
  render(<BookingEntry />);
  expect(await screen.findByText("SLOT TABLE")).toBeTruthy();
  expect(mockGet).toHaveBeenCalledTimes(3);
});
