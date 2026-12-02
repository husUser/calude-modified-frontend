import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SampleBooking from "./SampleBooking";

const mockPost = jest.fn();
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock("react-auth-kit/hooks/useAuthHeader", () => () => "Bearer t", { virtual: true });
jest.mock("../../components/Header/Header", () => () => null);
jest.mock("../../Utility/urlInstance.js", () => ({ axiosInstance: { post: (...a) => mockPost(...a) } }));

// jsdom has no IntersectionObserver, which MDB inputs use
global.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };

const chns = { equipmentId: "e1", equipmentName: "CHNS", equipmentModel: "Elementar", maxSamples: "20", operatorName: "Ravi", guidelines: "Dry samples only" };
beforeEach(() => { mockPost.mockReset(); mockNavigate.mockReset(); });
const enter = (v) => fireEvent.change(screen.getByLabelText("Number of samples"), { target: { value: v } });

test("shows a sample box and Submit, no booking table", () => {
  render(<SampleBooking equipment={chns} />);
  expect(screen.getByLabelText("Number of samples")).toBeTruthy();
  expect(screen.getByText("Submit")).toBeTruthy();
  expect(screen.getByText(/up to/).textContent).toMatch(/20/);
  expect(document.querySelector("table")).toBeNull();
});

test("more than the individual limit shows the quota message and sends nothing", () => {
  render(<SampleBooking equipment={chns} />);
  enter("21");
  fireEvent.click(screen.getByText("Submit"));
  expect(screen.getByRole("alert").textContent).toBe("The amount inserted exceeds the individual quota.");
  expect(mockPost).not.toHaveBeenCalled();
});

test("empty, zero and decimal values are rejected before any request", () => {
  render(<SampleBooking equipment={chns} />);
  for (const v of ["", "0", "2.5"]) {
    enter(v);
    fireEvent.click(screen.getByText("Submit"));
    expect(screen.getByRole("alert").textContent).toMatch(/whole number/);
  }
  expect(mockPost).not.toHaveBeenCalled();
});

test("success posts the count with the token and opens the confirmation (email + spam folder + dashboard)", async () => {
  mockPost.mockResolvedValue({ data: { displayBookingId: "482913", sampleCount: 12 } });
  render(<SampleBooking equipment={chns} />);
  enter("12");
  fireEvent.click(screen.getByText("Submit"));
  expect(await screen.findByText("Booking confirmed")).toBeTruthy();
  expect(mockPost.mock.calls[0][0]).toBe("/batch/sampleBooking");
  expect(mockPost.mock.calls[0][1]).toEqual({ equipmentId: "e1", sampleCount: 12 });
  expect(mockPost.mock.calls[0][2].headers.Authorization).toBe("Bearer t");
  const dialog = screen.getByRole("dialog");
  expect(dialog.textContent).toMatch(/482913/);
  expect(dialog.textContent).toMatch(/check your email/i);
  expect(dialog.textContent).toMatch(/spam folder/i);
  expect(dialog.textContent).toMatch(/dashboard/i);
  fireEvent.click(screen.getByText("Go to my bookings"));
  expect(mockNavigate).toHaveBeenCalledWith("/myBookings");
});

test("server messages are shown (faculty quota, once a month, paused)", async () => {
  mockPost.mockRejectedValue({ response: { data: { message: "Faculty quota exhausted (3 samples left this month)" } } });
  render(<SampleBooking equipment={chns} />);
  enter("5");
  fireEvent.click(screen.getByText("Submit"));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/Faculty quota exhausted/));
  expect(screen.queryByText("Booking confirmed")).toBeNull();
});
