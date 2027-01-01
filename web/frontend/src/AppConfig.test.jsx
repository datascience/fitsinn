import React from "react";
import { fireEvent, render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AppConfig, { BACKEND_URL, useDataset } from "./AppConfig";
import Topbar from "./scenes/global/Topbar";

jest.mock("./components/Filter", () => () => null);
jest.mock("@uidotdev/usehooks", () => ({
  useSessionStorage: (key, initial) =>
    require("react").useState(() => JSON.parse(global.sessionStorage.getItem(key)) ?? initial),
}));

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
  sessionStorage.clear();
});

function Properties() {
  const { dataset, properties } = useDataset();
  return <div>{dataset} {properties.join(",")}</div>;
}

async function openApp(saved, names) {
  sessionStorage.setItem("dataset", JSON.stringify(saved));
  global.fetch = jest.fn(async (url, options) => {
    if (options?.method === "DELETE") {
      const target = new URL(url).searchParams.get("datasetName");
      names = names.filter(name => name !== target);
      return { ok: true };
    }
    return {
      ok: true,
      json: async () => url.endsWith("/datasets") ? names : [{ property: "FORMAT" }],
    };
  });
  render(
    <MemoryRouter>
      <AppConfig>
        <Topbar />
        <Properties />
      </AppConfig>
    </MemoryRouter>
  );
  await screen.findByText(/ FORMAT$/);
}

test("a stale selection never triggers requests for the deleted dataset", async () => {
  await openApp("current", ["new_collection"]);
  await screen.findByText("new_collection");
  expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([
    BACKEND_URL + "/datasets",
    BACKEND_URL + "/properties?datasetName=new_collection",
  ]);
});

test.each(["current", "other"])("deleting %s targets the confirmed row", async target => {
  await openApp("current", ["current", "other"]);
  fireEvent.mouseDown(await screen.findByText("current"));
  fireEvent.click(await screen.findByLabelText("Delete " + target));
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  const remaining = target === "current" ? "other" : "current";
  await screen.findByText(remaining + " FORMAT");
  if (screen.queryByRole("dialog")) {
    await waitForElementToBeRemoved(() => screen.queryByRole("dialog"));
  }
  expect(global.fetch).toHaveBeenCalledWith(
    BACKEND_URL + "/datasets?datasetName=" + target,
    { method: "DELETE" }
  );
});
