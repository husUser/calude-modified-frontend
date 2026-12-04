import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AmountBooking from "./AmountBooking";

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock("react-auth-kit/hooks/useAuthHeader", () => () => "Bearer t", { virtual: true });
jest.mock("../../components/Header/Header", () => () => null);
jest.mock("../../Utility/urlInstance.js", () => ({ axiosInstance: { get: (...a) => mockGet(...a), post: (...a) => mockPost(...a) } }));
global.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };

// Thursday 3 Dec 2026, 10:15 IST
const FIXED = Date.UTC(2026, 11, 3, 4, 45);
const mq = { equipmentId: "e1", equipmentName: "MilliQ", equipmentModel: "Merck", maxSamples: "10", operatorName: "Ravi", guidelines: "Bring your own can" };
let booked, blocks;
beforeEach(() => {
  jest.spyOn(Date, "now").mockReturnValue(FIXED);
  mockPost.mockReset(); mockNavigate.mockReset(); mockGet.mockReset();
  booked = []; blocks = [];
  mockGet.mockImplementation((url) => {
    if (url === "/booking/activePeriod") return Promise.resolve({ data: { startDate: "2026-12-02", endDate: "2026-12-15" } });
    if (url.startsWith("/booking/status/")) return Promise.resolve({ data: booked });
    if (url === "/blocking/getAllBlocking") return Promise.resolve({ data: { data: blocks } });
    return Promise.reject(new Error(url));
  });
});
afterEach(() => jest.restoreAllMocks());

const litres = (v) => fireEvent.change(screen.getByLabelText("Amount (litres)"), { target: { value: v } });
const pickDate = (v) => fireEvent.change(screen.getByLabelText("Date"), { target: { value: v } });
const pickSlot = (v) => fireEvent.change(screen.getByLabelText("Time slot"), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByText("Submit"));
const ready = async () => { render(<AmountBooking equipment={mq} />); await waitFor(() => expect(mockGet).toHaveBeenCalledWith("/blocking/getAllBlocking")); await waitFor(() => expect(mockGet).toHaveBeenCalledWith("/booking/activePeriod")); };

test("shows the litres box, a calendar date, a time-slot list and Submit; no table and no operator name", async () => {
  await ready();
  expect(screen.getByLabelText("Amount (litres)")).toBeTruthy();
  const date = screen.getByLabelText("Date");
  expect(date.type).toBe("date");
  expect(screen.getByLabelText("Time slot").tagName).toBe("SELECT");
  expect(screen.getByText("Submit")).toBeTruthy();
  expect(document.body.textContent).toMatch(/up to 10 litres/);
  expect(document.querySelector("table")).toBeNull();
  expect(document.body.textContent).not.toMatch(/Ravi|Operator:/);
  await waitFor(() => expect(date.min).toBe("2026-12-03")); // never before today
  expect(date.max).toBe("2026-12-15");
});

test("the slot list has the seven slots and is locked until a date is chosen", async () => {
  await ready();
  const select = screen.getByLabelText("Time slot");
  expect(select.disabled).toBe(true);
  pickDate("2026-12-04");
  expect(select.disabled).toBe(false);
  const opts = [...select.querySelectorAll("option")].map((o) => o.value).filter(Boolean);
  expect(opts).toEqual(["9AM-10AM", "10AM-11AM", "11AM-12PM", "12PM-1PM", "2PM-3PM", "3PM-4PM", "4PM-5PM"]);
});

test("booked, blocked and already-passed slots are greyed out", async () => {
  booked = [{ slotDate: "2026-12-04", slotTime: "9AM-10AM" }];
  blocks = [{ equipmentId: null, blockingMonth: "Dec", blockingNumber: "7", blockingMessage: "Public Holiday" }, { equipmentId: "e1", blockingMonth: "Dec", blockingNumber: "4", slotStart: "2PM-3PM", slotEnd: "3PM-4PM" }];
  await ready();
  await waitFor(() => expect(mockGet).toHaveBeenCalledWith("/booking/status/e1"));
  pickDate("2026-12-04");
  const opt = (v) => [...screen.getByLabelText("Time slot").querySelectorAll("option")].find((o) => o.value === v);
  await waitFor(() => expect(opt("9AM-10AM").disabled).toBe(true));
  expect(opt("9AM-10AM").textContent).toMatch(/booked/);
  expect(opt("2PM-3PM").disabled && opt("3PM-4PM").disabled).toBe(true);
  expect(opt("2PM-3PM").textContent).toMatch(/blocked/);
  expect(opt("10AM-11AM").disabled).toBe(false);
  pickDate("2026-12-07"); // whole-day block
  await waitFor(() => expect(opt("10AM-11AM").disabled).toBe(true));
  pickDate("2026-12-03"); // today, 10:15 IST: 9-10 is over, 10-11 is still open
  await waitFor(() => expect(opt("9AM-10AM").textContent).toMatch(/passed/));
  expect(opt("10AM-11AM").disabled).toBe(false);
});

test("a Saturday or Sunday is refused with a clear message", async () => {
  await ready();
  pickDate("2026-12-05");
  expect(screen.getByText(/Saturday and Sunday are holidays/)).toBeTruthy();
  expect(screen.getByLabelText("Time slot").disabled).toBe(true);
  litres("5");
  submit();
  expect(screen.getByRole("alert").textContent).toMatch(/holidays/);
  expect(mockPost).not.toHaveBeenCalled();
});

test("checks before sending: litres, limit, date, slot", async () => {
  await ready();
  for (const v of ["", "0", "2.5"]) { litres(v); submit(); expect(screen.getByRole("alert").textContent).toMatch(/whole number/); }
  litres("11"); submit();
  expect(screen.getByRole("alert").textContent).toBe("The amount inserted exceeds the individual quota.");
  litres("5"); submit();
  expect(screen.getByRole("alert").textContent).toMatch(/choose a date/);
  pickDate("2026-12-04"); submit();
  expect(screen.getByRole("alert").textContent).toMatch(/choose a time slot/);
  expect(mockPost).not.toHaveBeenCalled();
});

test("success posts litres, date and slot with the token and opens the confirmation", async () => {
  mockPost.mockResolvedValue({ data: { displayBookingId: "482913", litres: 5, slotDate: "2026-12-04", slotTime: "10AM-11AM" } });
  await ready();
  litres("5"); pickDate("2026-12-04"); pickSlot("10AM-11AM"); submit();
  expect(await screen.findByText("Booking confirmed")).toBeTruthy();
  expect(mockPost.mock.calls[0][0]).toBe("/amount/booking");
  expect(mockPost.mock.calls[0][1]).toEqual({ equipmentId: "e1", litres: 5, slotDate: "2026-12-04", timeSlot: "10AM-11AM" });
  expect(mockPost.mock.calls[0][2].headers.Authorization).toBe("Bearer t");
  const dialog = screen.getByRole("dialog");
  expect(dialog.textContent).toMatch(/482913/);
  expect(dialog.textContent).toMatch(/4 Dec 2026/);
  expect(dialog.textContent).toMatch(/10AM-11AM/);
  fireEvent.click(screen.getByText("Go to my bookings"));
  expect(mockNavigate).toHaveBeenCalledWith("/myBookings");
});

test("a server refusal (slot taken, faculty quota) is shown as it is", async () => {
  mockPost.mockRejectedValue({ response: { data: { message: "Faculty quota exhausted (3 litres left in this booking period)" } } });
  await ready();
  litres("5"); pickDate("2026-12-04"); pickSlot("9AM-10AM"); submit();
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/Faculty quota exhausted \(3 litres left/));
  expect(screen.queryByText("Booking confirmed")).toBeNull();
});
