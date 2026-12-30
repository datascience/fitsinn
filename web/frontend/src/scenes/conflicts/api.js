import { BACKEND_URL } from "../../AppConfig";

export async function request(datasetName, path, { params, body, method, signal } = {}) {
  const query = new URLSearchParams({ datasetName, ...params });
  const response = await fetch(BACKEND_URL + path + "?" + query, {
    method: method || (body ? "POST" : "GET"),
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    if (
      [400, 409].includes(response.status) &&
      response.headers.get("content-type")?.startsWith("text/plain")
    ) {
      throw new Error(await response.text());
    }
    throw new Error("Could not complete the request. Check the dataset and try again.");
  }
  if (response.status !== 204) return response.json();
}

export function groupReports(rows) {
  const groups = {};
  for (const { property, source, value } of rows) {
    const reports = (groups[property] ??= []);
    if (!reports.some((r) => r.source === source && r.value === value)) reports.push({ source, value });
  }
  return groups;
}

export function byValue(reports) {
  const groups = new Map();
  for (const { source, value } of reports) {
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(source);
  }
  return [...groups];
}

export const displayValue = (value) => (value === "" ? "(empty value)" : value);
export const displaySource = (source) => (source?.trim() ? source : "Unknown source");
export const countLabel = (n, label) => n.toLocaleString() + " " + label + (n === 1 ? "" : "s");
