import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FAQ from "./index";

function openHelp(url = "/faq") {
  render(<MemoryRouter initialEntries={[url]}><FAQ /></MemoryRouter>);
}

test("guide navigation keeps the example separate from the live screen", () => {
  openHelp();
  const nav = within(screen.getByRole("navigation", { name: "Help guides" }));
  expect(nav.getByRole("link", { name: "Dashboard" }).getAttribute("aria-current")).toBe("page");
  for (const [label, path] of [
    ["Upload Data", "/upload"], ["Digital Objects", "/objects"], ["Conflicts", "/conflicts"],
    ["Samples", "/samples"], ["Dashboard", "/"],
  ]) {
    fireEvent.click(nav.getByRole("link", { name: label }));
    const guide = within(screen.getByRole("article"));
    expect(guide.getByRole("link", { name: new RegExp("Open " + label, "i") }).getAttribute("href")).toBe(path);
    expect(guide.getAllByRole("button", { name: /Enlarge screenshot/ })).toHaveLength(
      guide.getAllByRole("listitem").length
    );
  }
});

test("a direct link opens the requested guide and its preview can be dismissed", async () => {
  openHelp("/faq?guide=conflicts");
  expect(screen.getByText(/affects every matching file/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Enlarge screenshot for Choose the value/ }));
  const dialog = within(screen.getByRole("dialog", { name: "Choose the value to keep" }));
  expect(dialog.getByRole("img", { name: /Markdown selected/ }).getAttribute("src")).toBe("/assets/help/rule.png");
  fireEvent.click(dialog.getByRole("button", { name: "Close screenshot" }));
  await screen.findByRole("article", { name: "Review and resolve conflicts" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("FAQ answers remain available for an unknown guide", () => {
  openHelp("/faq?guide=unknown");
  const question = screen.getByRole("button", { name: "What is content profiling?" });
  expect(question.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(question);
  expect(question.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByText(/describes a collection through its metadata/)).toBeTruthy();
});
