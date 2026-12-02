import React from "react";
import { render, screen } from "@testing-library/react";
import StudentsDashBoard from "./StudentsDashBoard";

const mockGet = jest.fn();
jest.mock("react-auth-kit/hooks/useAuthUser", () => () => ({ userId: "u1" }), { virtual: true });
jest.mock("react-router-dom", () => ({ useParams: () => ({}) }), { virtual: true });
jest.mock("../../Utility/urlInstance", () => ({ axiosInstance: { get: (...a) => mockGet(...a) } }));
jest.mock("@mui/x-data-grid", () => ({ DataGrid: ({ rows }) => <div data-testid="grid">{rows.map((r) => <div key={r.id}>{r.EquipmentName}|{r.slotDate}|{r.slotTime}</div>)}</div> }));

const base = { bookedDate: "2026-12-02", operatorStatusConfirmation: "booking reserved", studentConfirmation: "Results not collected" };
const eq = { equipmentName: "CHNS", operatorName: "Ravi", operatorPhoneNumber: "98765" };
const rows = (list) => mockGet.mockResolvedValue({ status: 200, data: { results: list } });

test("notified CHNS booking shows the Bring your samples message with date and operator", async () => {
  rows([{ ...base, bookingId: "b1", resultId: "r1", Equipment: eq, displayBookingId: "111", sampleCount: 12, slotTime: "12 samples", slotDate: "2026-12-10", notifiedAt: "2026-12-02T10:00:00Z", bringByDate: "2026-12-10" }]);
  render(<StudentsDashBoard />);
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toMatch(/Bring your samples/);
  expect(alert.textContent).toMatch(/12 samples/);
  expect(alert.textContent).toMatch(/10 Dec 2026/);
  expect(alert.textContent).toMatch(/Ravi, 98765/);
  expect((await screen.findByTestId("grid")).textContent).toMatch(/CHNS\|2026-12-10\|12 samples/);
});

test("no message while still waiting for the batch, once the operator has received it, or for normal bookings", async () => {
  rows([
    { ...base, bookingId: "b1", resultId: "r1", Equipment: eq, displayBookingId: "1", sampleCount: 5, slotTime: "5 samples", slotDate: "Waiting for batch", notifiedAt: null },
    { ...base, bookingId: "b2", resultId: "r2", Equipment: eq, displayBookingId: "2", sampleCount: 5, slotTime: "5 samples", slotDate: "2026-12-10", notifiedAt: "2026-12-02T10:00:00Z", bringByDate: "2026-12-10", operatorStatusConfirmation: "in progress" },
    { ...base, bookingId: "b3", resultId: "r3", Equipment: { equipmentName: "FTIR" }, displayBookingId: "3", slotTime: "9AM-10AM", slotDate: "2026-12-04", sampleCount: null, notifiedAt: null },
  ]);
  render(<StudentsDashBoard />);
  expect((await screen.findByTestId("grid")).textContent).toMatch(/Waiting for batch/);
  expect(screen.queryByRole("alert")).toBeNull();
});
