import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { useDataset } from "../../AppConfig";
import { countLabel, displayValue, request } from "./api";

export default function Preview({ filter, rules, onClose, onApplied }) {
  const { dataset } = useDataset();
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    request(dataset, "/conflicts/preview", {
      params: { filter },
      body: rules,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setPreview(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [dataset, filter, rules]);

  const apply = async () => {
    setApplying(true);
    try {
      const result = await request(dataset, "/conflicts/apply", {
        params: { filter, revision: preview.revision },
        body: rules,
      });
      onApplied(
        `Resolved ${countLabel(result.conflicts, "conflict")} across ${countLabel(result.files, "file")}.`
      );
    } catch (e) {
      setError(e.message);
      setApplying(false);
    }
  };

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={applying ? undefined : onClose}>
      <DialogTitle>Review changes</DialogTitle>
      <DialogContent sx={{ overflowWrap: "anywhere" }}>
        <Stack spacing={2}>
          <Typography>
            Dataset <strong>{dataset}</strong> · {filter || "All files"}
          </Typography>
          {rules.map((rule) => (
            <Box key={rule.name}>
              {rule.name && <Typography fontWeight="bold">{rule.name}</Typography>}
              {rule.property} → <strong>{displayValue(rule.keep)}</strong>
            </Box>
          ))}
          {!preview && !error && <LinearProgress color="secondary" />}
          {preview && (
            <>
              <Typography variant="h4" fontWeight="bold">
                {countLabel(preview.conflicts, "conflict")} across {countLabel(preview.files, "file")}
              </Typography>
              {preview.files > 0 ? (
                <>
                  <Box>
                    <Typography color="text.secondary">
                      Matching files {preview.files > 5 && "(up to 5 shown)"}
                    </Typography>
                    {preview.examples.map((path) => (
                      <Typography key={path}>{path}</Typography>
                    ))}
                  </Box>
                  <Alert severity="info">
                    Only the chosen values will appear in file details and statistics. FITSInn keeps the
                    original characterisation results. Deleting a rule won’t undo this change.
                  </Alert>
                </>
              ) : (
                <Alert severity="info">No files match all conditions in the current selection.</Alert>
              )}
            </>
          )}
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" disabled={applying} onClick={onClose}>
          Cancel
        </Button>
        <Button
          color="secondary"
          variant="contained"
          disabled={!preview?.files || applying || !!error}
          onClick={apply}
        >
          {applying ? "Applying…" : "Apply changes"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
