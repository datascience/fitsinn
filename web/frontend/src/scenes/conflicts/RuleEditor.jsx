import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  LinearProgress,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useDataset } from "../../AppConfig";
import { byValue, displaySource, displayValue, groupReports, request } from "./api";
import Preview from "./Preview";

export function Conditions({ conditions }) {
  return Object.entries(conditions).map(([property, reports]) => (
    <Box key={property} sx={{ overflowWrap: "anywhere" }}>
      <Typography fontWeight="bold">{property}</Typography>
      {byValue(reports).map(([value, sources]) => (
        <Typography key={value}>
          {displayValue(value)} · {sources.map(displaySource).join(", ")}
        </Typography>
      ))}
    </Box>
  ));
}

export default function RuleEditor({ pattern, filter, onSaved, onApplied }) {
  const { dataset } = useDataset();
  const { property, reports, example } = pattern;
  const [keep, setKeep] = useState(null);
  const [context, setContext] = useState(null);
  const [conditions, setConditions] = useState({ [property]: reports });
  const [loadingError, setLoadingError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [previewRules, setPreviewRules] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    request(dataset, "/object", {
      method: "POST",
      params: { filepath: example },
      signal: controller.signal,
    })
      .then((rows) => {
        if (!controller.signal.aborted) {
          const groups = groupReports(rows);
          delete groups[property];
          setContext(groups);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setLoadingError(e.message);
      });
    return () => controller.abort();
  }, [dataset, example, property]);

  const rule = { property, keep, conditions, name: name.trim(), description };
  const save = async () => {
    setSaving(true);
    setSaveError("");
    try {
      await request(dataset, "/conflicts/rules", { body: rule });
      setSaveOpen(false);
      onSaved(`Saved “${rule.name}”. No files changed.`);
    } catch (e) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key) => {
    const next = { ...conditions };
    if (next[key]) delete next[key];
    else next[key] = context[key];
    setConditions(next);
  };
  return (
    <Stack spacing={2.5} sx={{ overflowWrap: "anywhere" }}>
      <Box>
        <Typography variant="h3" fontWeight="bold">
          {property}
        </Typography>
        <Typography color="text.secondary">
          Choose the value to keep. All tools reporting that value will stay visible.
        </Typography>
      </Box>
      <RadioGroup aria-label="Value to keep" value={keep} onChange={(e) => setKeep(e.target.value)}>
        {byValue(reports).map(([value, sources]) => (
          <FormControlLabel
            key={value}
            value={value}
            control={<Radio color="secondary" />}
            sx={{
              border: 1,
              borderRadius: 1,
              m: 0,
              mb: 1,
              p: 1,
              minWidth: 0,
              borderColor: keep === value ? "secondary.main" : "divider",
              bgcolor: keep === value ? "action.selected" : "background.default",
            }}
            label={
              <Box>
                <Typography variant="h5" fontWeight="bold">
                  {displayValue(value)}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.75} mt={0.75}>
                  {sources.map((source) => (
                    <Chip key={source} size="small" label={displaySource(source)} />
                  ))}
                </Stack>
              </Box>
            }
          />
        ))}
      </RadioGroup>
      <Divider />
      <Box>
        <Typography variant="h5" fontWeight="bold">
          Match conditions
        </Typography>
        <Typography>
          Match the exact tools and values above for {property}. Select more properties from this example to
          narrow the match.
        </Typography>
        <Typography color="text.secondary" my={1}>
          {example}
        </Typography>
        {loadingError && <Alert severity="warning">{loadingError}</Alert>}
        {!context && !loadingError && <LinearProgress color="secondary" />}
        {context && (
          <Stack sx={{ maxHeight: 220, overflowY: "auto" }}>
            {Object.keys(context)
              .sort()
              .map((key) => (
                <FormControlLabel
                  key={key}
                  sx={{ m: 0, py: 0.5 }}
                  control={
                    <Checkbox color="secondary" checked={!!conditions[key]} onChange={() => toggle(key)} />
                  }
                  label={<Conditions conditions={{ [key]: context[key] }} />}
                />
              ))}
            {!Object.keys(context).length && <Typography>No additional properties available.</Typography>}
          </Stack>
        )}
      </Box>
      <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="flex-end">
        <Button color="inherit" disabled={keep === null} onClick={() => setSaveOpen(true)}>
          Save rule
        </Button>
        <Button
          color="secondary"
          variant="contained"
          disabled={keep === null}
          onClick={() => setPreviewRules([rule])}
        >
          Preview changes
        </Button>
      </Stack>
      {previewRules && (
        <Preview
          rules={previewRules}
          filter={filter}
          onClose={() => setPreviewRules(null)}
          onApplied={onApplied}
        />
      )}
      <Dialog open={saveOpen} onClose={saving ? undefined : () => setSaveOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Save rule</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Typography>
              Keep <strong>{displayValue(keep)}</strong> for {property} when all selected conditions match.
              Run this rule from Saved rules in {dataset}. The active filter is only used when running it.
            </Typography>
            <TextField
              autoFocus
              required
              color="secondary"
              label="Rule name"
              value={name}
              inputProps={{ maxLength: 100 }}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              multiline
              minRows={2}
              color="secondary"
              label="Description"
              value={description}
              inputProps={{ maxLength: 500 }}
              onChange={(e) => setDescription(e.target.value)}
            />
            {saveError && <Alert severity="error">{saveError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" disabled={saving} onClick={() => setSaveOpen(false)}>
            Cancel
          </Button>
          <Button color="secondary" variant="contained" disabled={saving || !name.trim()} onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
