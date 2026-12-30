import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDataset } from "../../AppConfig";
import { displayValue, request } from "./api";
import { Conditions } from "./RuleEditor";
import Preview from "./Preview";

export default function SavedRules({ saved, filter, onChange }) {
  const { dataset } = useDataset();
  const [selected, setSelected] = useState([]);
  const [preview, setPreview] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const remove = async () => {
    setBusy(true);
    try {
      await request(dataset, "/conflicts/rules/" + target.id, { method: "DELETE" });
      onChange(`Deleted “${target.rule.name}”.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!saved.length)
    return (
      <Alert severity="info">
        No saved rules yet. Choose a value under Open conflicts and select Save rule.
      </Alert>
    );
  return (
    <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography>Select up to 25 rules to apply together.</Typography>
        <Button
          color="secondary"
          variant="contained"
          disabled={!selected.length}
          onClick={() => setPreview(saved.filter((s) => selected.includes(s.id)).map((s) => s.rule))}
        >
          Preview selected ({selected.length})
        </Button>
      </Stack>
      {saved.map(({ id, rule }) => (
        <Box key={id} sx={{ borderTop: 1, borderColor: "divider", pt: 1 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <FormControlLabel
              label={
                <Typography variant="h5" fontWeight="bold">
                  {rule.name}
                </Typography>
              }
              control={
                <Checkbox
                  color="secondary"
                  checked={selected.includes(id)}
                  disabled={selected.length >= 25 && !selected.includes(id)}
                  onChange={(e) =>
                    setSelected(e.target.checked ? [...selected, id] : selected.filter((item) => item !== id))
                  }
                />
              }
            />
            <IconButton
              aria-label={"Delete " + rule.name}
              onClick={() => {
                setError("");
                setTarget({ id, rule });
              }}
            >
              <DeleteOutlineIcon />
            </IconButton>
          </Stack>
          <Stack spacing={1} pl={4}>
            {rule.description && <Typography color="text.secondary">{rule.description}</Typography>}
            <Typography>
              {rule.property} → <strong>{displayValue(rule.keep)}</strong>
            </Typography>
            <details>
              <summary style={{ cursor: "pointer" }}>Match conditions</summary>
              <Stack spacing={1} mt={1}>
                <Conditions conditions={rule.conditions} />
              </Stack>
            </details>
          </Stack>
        </Box>
      ))}
      {preview && (
        <Preview rules={preview} filter={filter} onClose={() => setPreview(null)} onApplied={onChange} />
      )}
      {target && (
        <Dialog open onClose={busy ? undefined : () => setTarget(null)}>
          <DialogTitle>Delete “{target.rule.name}”?</DialogTitle>
          <DialogContent>
            This removes the rule from {dataset}. Previously applied changes will remain.
            {error && <Alert severity="error">{error}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} color="inherit" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button disabled={busy} color="error" onClick={remove}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Stack>
  );
}
