import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import AmountPanel from "./AmountPanel";

test("shows what is waiting and toggles the collected filter", () => {
  const toggle = jest.fn();
  const { rerender } = render(<AmountPanel equipmentNames={["MilliQ"]} pendingBookings={3} pendingLitres={17} hideCollected={false} onToggleHideCollected={toggle} />);
  expect(screen.getByTestId("to-collect").textContent).toBe("17 litres in 3 bookings waiting to be collected.");
  fireEvent.click(screen.getByText("Hide collected bookings"));
  expect(toggle).toHaveBeenCalledTimes(1);
  rerender(<AmountPanel equipmentNames={["MilliQ"]} pendingBookings={1} pendingLitres={1} hideCollected onToggleHideCollected={toggle} />);
  expect(screen.getByTestId("to-collect").textContent).toBe("1 litre in 1 booking waiting to be collected.");
  expect(screen.getByText("Show collected bookings")).toBeTruthy();
  rerender(<AmountPanel equipmentNames={["MilliQ"]} pendingBookings={0} pendingLitres={0} hideCollected={false} onToggleHideCollected={toggle} />);
  expect(screen.getByTestId("to-collect").textContent).toBe("Nothing waiting to be collected.");
});
