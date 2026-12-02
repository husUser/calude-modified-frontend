import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import BatchPanel from "./BatchPanel";

const mockGet = jest.fn();
const mockPost = jest.fn();
jest.mock("../../Utility/urlInstance.js", () => ({ axiosInstance: { get: (...a) => mockGet(...a), post: (...a) => mockPost(...a) } }));
jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() } }));

const eq = { equipmentId: "e1", equipmentName: "CHNS" };
const idle = (o = {}) => ({ waitingSamples: 70, waitingBookings: 4, notifiedBookings: 0, retryable: 0, job: null, lastRuns: [], ...o });
let status;
beforeEach(() => {
  mockGet.mockReset(); mockPost.mockReset(); status = idle();
  mockGet.mockImplementation((url) => {
    if (url.startsWith("/batch/status")) return Promise.resolve({ data: status });
    if (url.startsWith("/batch/preview")) return Promise.resolve({ data: { reached: true, bookings: 3, samples: 50, waitingSamples: 70 } });
    return Promise.reject(new Error(url));
  });
});
const setup = (props = {}) => render(<BatchPanel equipment={eq} authHeader="Bearer t" onDataChanged={jest.fn()} hideNotified={false} onToggleHideNotified={jest.fn()} pollMs={20} {...props} />);
const threshold = (v) => fireEvent.change(screen.getByLabelText("Samples needed for this run"), { target: { value: v } });

test("shows the waiting sample total at the top right and a disabled button until a threshold is typed", async () => {
  setup();
  await waitFor(() => expect(screen.getByTestId("waiting-samples").textContent).toBe("70"));
  const btn = screen.getByText("Send notification");
  expect(btn.disabled).toBe(true);
  threshold("50");
  expect(btn.disabled).toBe(false);
});

test("confirmation modal explains the pause, needs a bring-by date, then starts the run", async () => {
  mockPost.mockResolvedValue({ data: { total: 3 } });
  setup();
  await screen.findByText("70");
  threshold("50");
  fireEvent.click(screen.getByText("Send notification"));
  const dlg = await screen.findByRole("dialog");
  expect(dlg.textContent).toMatch(/3 bookings/);
  expect(dlg.textContent).toMatch(/50 samples/);
  expect(dlg.textContent).toMatch(/paused automatically/);
  fireEvent.click(within(dlg).getByText("Send emails"));
  expect(within(dlg).getByRole("alert").textContent).toMatch(/Choose the date/);
  expect(mockPost).not.toHaveBeenCalled();
  fireEvent.change(within(dlg).getByLabelText("Bring samples by"), { target: { value: "2099-01-05" } });
  fireEvent.click(within(dlg).getByText("Send emails"));
  await waitFor(() => expect(mockPost).toHaveBeenCalled());
  expect(mockPost.mock.calls[0][0]).toBe("/batch/notify");
  expect(mockPost.mock.calls[0][1]).toEqual({ equipmentId: "e1", threshold: 50, bringByDate: "2099-01-05" });
  expect(mockPost.mock.calls[0][2].headers.Authorization).toBe("Bearer t");
});

test("a past bring-by date is refused in the modal", async () => {
  setup();
  await screen.findByText("70");
  threshold("50");
  fireEvent.click(screen.getByText("Send notification"));
  const dlg = await screen.findByRole("dialog");
  fireEvent.change(within(dlg).getByLabelText("Bring samples by"), { target: { value: "2001-01-05" } });
  fireEvent.click(within(dlg).getByText("Send emails"));
  expect(within(dlg).getByRole("alert").textContent).toMatch(/today or later/);
  expect(mockPost).not.toHaveBeenCalled();
});

test("not enough samples: message under the box, no modal", async () => {
  mockGet.mockImplementation((url) => url.startsWith("/batch/status") ? Promise.resolve({ data: status }) : Promise.resolve({ data: { reached: false, waitingSamples: 70 } }));
  setup();
  await screen.findByText("70");
  threshold("100");
  fireEvent.click(screen.getByText("Send notification"));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/Only 70 samples are waiting/));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("while a run is going the button reads Processing..., progress shows, then the list is refreshed when it ends", async () => {
  const onDataChanged = jest.fn();
  status = idle({ job: { state: "running", total: 3, sent: 1, failed: 0, skipped: 0 } });
  setup({ onDataChanged });
  await screen.findByRole("status");
  expect(screen.getByText("Processing...", { selector: "button" }).disabled).toBe(true);
  expect(screen.getByRole("status").textContent).toMatch(/1 of 3/);
  expect(screen.getByRole("status").textContent).toMatch(/New bookings are paused/);
  status = idle({ waitingSamples: 20, notifiedBookings: 3, job: { state: "done", total: 3, sent: 3, failed: 0, skipped: 0 } });
  await waitFor(() => expect(onDataChanged).toHaveBeenCalled());
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.getByText("Send notification")).toBeTruthy();
});

test("failed emails offer Retry; hide-notified toggle label follows the prop", async () => {
  status = idle({ retryable: 2 });
  const toggle = jest.fn();
  setup({ onToggleHideNotified: toggle, hideNotified: true });
  expect(await screen.findByText("Retry failed (2)")).toBeTruthy();
  fireEvent.click(screen.getByText("Show notified bookings"));
  expect(toggle).toHaveBeenCalled();
});
