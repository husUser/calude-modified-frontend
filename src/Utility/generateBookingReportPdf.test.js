import { buildBookingReportPdf } from "./generateBookingReportPdf";

let captured;
jest.mock("jspdf-autotable", () => ({ __esModule: true, default: (doc, opts) => { captured = opts; } }));

const base = { firstName: "A", lastName: "B", instituteId: "1", email: "a@x", mobileNumber: "9", professorFirstName: "P", professorLastName: "Q", professorEmail: "p@x", equipmentName: "E", operatorName: "O", bookedDate: "2026-12-03", displayBookingId: "123456" };
const widths = () => Object.values(captured.columnStyles).reduce((n, c) => n + c.cellWidth, 0);
const build = (records) => buildBookingReportPdf({ records, fromDate: "01/12/2026", toDate: "15/12/2026" });

test("normal reports are unchanged: 12 columns filling 281 mm", () => {
  build([{ ...base, sampleCount: null, litres: null }]);
  expect(captured.head[0]).toHaveLength(12);
  expect(widths()).toBe(281);
});
test("sample-batch reports add a Samples column and still fill the page", () => {
  build([{ ...base, sampleCount: 5, litres: null }]);
  expect(captured.head[0].slice(-1)).toEqual(["Samples"]);
  expect(widths()).toBe(281);
});
test("amount-based reports add a Litres column and still fill the page", () => {
  build([{ ...base, sampleCount: null, litres: 8 }]);
  expect(captured.head[0].slice(-1)).toEqual(["Litres"]);
  expect(captured.body[0].slice(-1)).toEqual(["8"]);
  expect(widths()).toBe(281);
});
test("a report with both adds both columns and still fills the page", () => {
  build([{ ...base, sampleCount: 5, litres: null }, { ...base, sampleCount: null, litres: 8 }]);
  expect(captured.head[0].slice(-2)).toEqual(["Samples", "Litres"]);
  expect(captured.body[0].slice(-2)).toEqual(["5", "-"]);
  expect(widths()).toBe(281);
});
