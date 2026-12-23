import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useSessionStorage } from "@uidotdev/usehooks";
import { useLocation } from "react-router-dom";
import AlertMessage from "./components/AlertMessage";

export const BACKEND_URL =
  "http://" +
  process.env.REACT_APP_REST_API_HOST +
  ":" +
  process.env.REACT_APP_REST_API_PORT;

const DatasetContext = createContext(null);
export const useDataset = () => useContext(DatasetContext);

const AppConfig = ({ children }) => {
  const [savedDataset, setDataset] = useSessionStorage("dataset", "");
  const [datasets, setDatasets] = useState(null);
  const [error, setError] = useState("");
  const request = useRef(null);

  const refreshDatasets = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch(BACKEND_URL + "/datasets", { signal: controller.signal });
      if (!response.ok) throw new Error("Failed to fetch datasets");
      const names = await response.json();
      if (!controller.signal.aborted) {
        setDatasets(names);
        setError("");
      }
    } catch (e) {
      if (!controller.signal.aborted) setError("Could not load datasets.");
    }
  }, []);

  useEffect(() => {
    refreshDatasets();
    return () => request.current?.abort();
  }, [refreshDatasets]);

  // A saved name may have been deleted, even while the browser was closed.
  const dataset = datasets?.includes(savedDataset) ? savedDataset
    : datasets?.includes("current") ? "current" : datasets?.[0];

  useEffect(() => {
    if (dataset && dataset !== savedDataset) setDataset(dataset);
  }, [dataset, savedDataset, setDataset]);

  const deleteDataset = async (name) => {
    const params = new URLSearchParams({ datasetName: name });
    const response = await fetch(BACKEND_URL + "/datasets?" + params, { method: "DELETE" });
    if (!response.ok) throw new Error("Failed to delete dataset");
    // Deleting the last dataset can create an empty one with the same name.
    if (dataset === name) setDatasets(null);
    await refreshDatasets();
  };

  if (!dataset) {
    if (datasets?.length === 0 || error) {
      return <div>{error || "No datasets available."} <button onClick={refreshDatasets}>Retry</button></div>;
    }
    return <div>Loading datasets…</div>;
  }

  return (
    <ActiveDataset
      key={dataset}
      dataset={dataset}
      datasets={datasets}
      selectDataset={setDataset}
      refreshDatasets={refreshDatasets}
      deleteDataset={deleteDataset}
    >
      {children}
      {error && <AlertMessage message={error} />}
    </ActiveDataset>
  );
};

// Keep properties and charts scoped to the selected dataset, including on fallback.
const ActiveDataset = ({ children, dataset, ...actions }) => {
  const [properties, setProperties] = useState([]);
  const [error, setError] = useState("");
  const { pathname } = useLocation();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ datasetName: dataset });
    const loadProperties = async () => {
      try {
        const response = await fetch(BACKEND_URL + "/properties?" + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Failed to fetch properties");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setProperties(data.map(prop => prop.property));
          setError("");
        }
      } catch (e) {
        if (!controller.signal.aborted) setError("Could not load dataset properties.");
      }
    };
    loadProperties();
    return () => controller.abort();
  }, [dataset, pathname]);

  return (
    <DatasetContext.Provider value={{ dataset, properties, ...actions }}>
      {children}
      {error && <AlertMessage message={error} />}
    </DatasetContext.Provider>
  );
};

export default AppConfig;
