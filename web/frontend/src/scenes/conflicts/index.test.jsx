import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import Conflicts from "./index";

jest.mock("../../AppConfig", () => ({
  BACKEND_URL: "http://localhost",
  useDataset: () => ({ dataset: "archive", properties: ["FORMAT", "SIZE"] }),
}));
jest.mock("@uidotdev/usehooks", () => ({ useSessionStorage: () => ['SIZE == "900"'] }));

const originalFetch = global.fetch;
const reports = [
  { source: "Droid", value: "Markdown" },
  { source: "Jhove", value: "Text" },
  { source: "Tika", value: "Text" },
];
const size = { source: "FITS", value: "900" };
const pattern = { property: "FORMAT", reports, count: 2, example: "a & b.md" };
const preview = { conflicts: 1, files: 1, examples: [pattern.example], revision: "v1" };
let calls;
let responses;

beforeEach(() => {
  calls = [];
  responses = {
    "/conflicts": [pattern],
    "/object": [{ ...size, property: "SIZE" }],
    "/conflicts/preview": preview,
    "/conflicts/apply": preview,
  };
  global.fetch = jest.fn(async (url, options) => {
    const { pathname, searchParams } = new URL(url);
    calls.push({
      pathname,
      params: Object.fromEntries(searchParams),
      body: options.body && JSON.parse(options.body),
    });
    return { ok: true, json: async () => responses[pathname] };
  });
});

afterEach(() => {
  global.fetch = originalFetch;
});

test("shows each distinct MIME type separately in the conflict list", async () => {
  const mimeReports = [
    { source: "Droid", value: "image/x-nikon-nef" },
    { source: "Jhove", value: "image/tiff" },
    { source: "Tika", value: "image/tiff" },
  ];
  responses["/conflicts"] = [{ ...pattern, property: "MIMETYPE", reports: mimeReports }];
  render(<Conflicts />);
  await screen.findByRole("checkbox", { name: /SIZE/ });
  const card = within(screen.getByRole("button", { name: /MIMETYPE/ }));
  expect(card.getByText("image/x-nikon-nef")).toBeTruthy();
  expect(card.getByText("image/tiff")).toBeTruthy();
});

test("labels blank sources without changing the reports sent for matching", async () => {
  const target = [{ source: "", value: "Markdown" }, reports[1]];
  const extra = { source: "  ", value: "900" };
  responses["/conflicts"] = [{ ...pattern, reports: target }];
  responses["/object"] = [{ ...extra, property: "SIZE" }];
  render(<Conflicts />);
  fireEvent.click(await screen.findByRole("radio", { name: /Markdown Unknown source/ }));
  fireEvent.click(await screen.findByRole("checkbox", { name: /SIZE.*Unknown source/ }));
  fireEvent.click(screen.getByRole("button", { name: /Preview changes/i }));
  await screen.findByText("1 conflict across 1 file");
  expect(calls.at(-1).body[0].conditions).toEqual({ FORMAT: target, SIZE: [extra] });
});

test("reviews all agreeing tools, includes extra conditions and requires confirmation", async () => {
  render(<Conflicts />);
  const button = await screen.findByRole("button", { name: /Preview changes/i });
  expect(button.disabled).toBe(true);
  expect(screen.getAllByRole("radio")).toHaveLength(2);
  fireEvent.click(screen.getByRole("radio", { name: /Text Jhove Tika/ }));
  fireEvent.click(await screen.findByRole("checkbox", { name: /SIZE/ }));
  fireEvent.click(button);
  await screen.findByText("1 conflict across 1 file");
  const rule = {
    property: "FORMAT",
    keep: "Text",
    conditions: { FORMAT: reports, SIZE: [size] },
    name: "",
    description: "",
  };
  const params = { datasetName: "archive", filter: 'SIZE == "900"' };
  expect(calls.at(-1)).toEqual({ pathname: "/conflicts/preview", params, body: [rule] });
  responses["/conflicts"] = [];
  fireEvent.click(screen.getByRole("button", { name: /Apply changes/i }));
  await screen.findByText(/Resolved 1 conflict/);
  expect(calls).toContainEqual({
    pathname: "/conflicts/apply",
    params: { ...params, revision: "v1" },
    body: [rule],
  });
  await screen.findByText("No conflicts in this selection.");
  expect(calls.filter((c) => c.pathname === "/conflicts")).toHaveLength(2);
});

test("saved rules with no matches cannot be applied", async () => {
  responses["/conflicts/rules"] = [
    {
      id: "1",
      rule: {
        name: "Keep text",
        property: "FORMAT",
        keep: "Text",
        conditions: { FORMAT: reports },
      },
    },
  ];
  responses["/conflicts/preview"] = { ...preview, files: 0, conflicts: 0, examples: [] };
  render(<Conflicts />);
  await screen.findByText("FITS", { exact: false });
  fireEvent.click(screen.getByRole("tab", { name: /Saved rules/i }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "Keep text" }));
  fireEvent.click(screen.getByRole("button", { name: /Preview selected/i }));
  await screen.findByText(/No files match/);
  expect(screen.getByRole("button", { name: /Apply changes/i }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
  expect(calls.some((c) => c.pathname === "/conflicts/apply")).toBe(false);
});
