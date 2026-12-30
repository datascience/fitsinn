import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Stack } from "@mui/material";
import Header from "../../components/Header";
import Table from "../../components/Table";
import React, { useEffect, useState } from "react";
import RuleEditor from "../conflicts/RuleEditor";
import { byValue, displaySource, groupReports, request } from "../conflicts/api";
import { useDataset } from "../../AppConfig";
import { useSessionStorage } from "@uidotdev/usehooks";

const ObjectDetails = () => {
  const initialState = {
    sorting: {
      sortModel: [{ field: "property", sort: "asc" }],
    },
  };

  const [data, setData] = useState([]);
  const [pattern, setPattern] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [selectedObject] = useSessionStorage("selectedObject", "");
  const [filter] = useSessionStorage("filterString", "");
  const { dataset } = useDataset();

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    request(dataset, "/object", {
      method: "POST",
      params: { filepath: selectedObject },
      signal: controller.signal,
    })
      .then((rows) => {
        if (controller.signal.aborted) return;
        const groups = groupReports(rows);
        setData(
          rows.map((row, id) => ({
            ...row,
            id,
            conflict: byValue(groups[row.property]).length > 1,
          }))
        );
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [selectedObject, dataset, version]);

  const finish = (notice) => {
    setPattern(null);
    setMessage(notice);
    setVersion((v) => v + 1);
  };

  const columns = [
    {
      field: "property",
      headerName: "Property",
      flex: 0.5,
    },
    {
      field: "value",
      headerName: "Property Value",
      flex: 1,
    },
    {
      field: "valueType",
      headerName: "Value Type",
      flex: 0.5,
    },
    {
      field: "source",
      headerName: "Source Tool",
      renderCell: ({ value }) => displaySource(value),
      cellClassName: "name-column--cell",
      flex: 1,
    },
  ];

  const rowFunction = (params) => {
    return params.row.conflict ? "conflict" : "";
  };

  return (
    <Box m="20px">
      <Header title="Object Details" subtitle={"on: " + selectedObject}></Header>
      {message && (
        <Alert severity="success" onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" gap={1} flexWrap="wrap">
        {Object.entries(groupReports(data.filter((row) => row.conflict))).map(([property, reports]) => (
          <Button
            key={property}
            color="secondary"
            variant="outlined"
            onClick={() => setPattern({ property, reports, example: selectedObject })}
          >
            Review {property}
          </Button>
        ))}
      </Stack>
      {pattern && (
        <Dialog open fullWidth maxWidth="sm" onClose={() => setPattern(null)}>
          <DialogTitle>Review matching files</DialogTitle>
          <DialogContent>
            <RuleEditor pattern={pattern} filter={filter} onApplied={finish} onSaved={finish} />
            <Button sx={{ mt: 1 }} color="inherit" onClick={() => setPattern(null)}>
              Close
            </Button>
          </DialogContent>
        </Dialog>
      )}
      <Box height="75vh">
        <Table data={data} columns={columns} initialState={initialState} rowFunction={rowFunction} />
      </Box>
    </Box>
  );
};

export default ObjectDetails;
