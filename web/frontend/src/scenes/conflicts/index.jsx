import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  ListItemButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import { useSessionStorage } from "@uidotdev/usehooks";
import { useDataset } from "../../AppConfig";
import Header from "../../components/Header";
import { tokens } from "../../theme";
import { byValue, countLabel, displayValue, request } from "./api";
import RuleEditor from "./RuleEditor";
import SavedRules from "./SavedRules";

const PAGE_SIZE = 25;

function OpenConflicts({ patterns, filter, page, setPage, onChange }) {
  const [index, setIndex] = useState(0);
  const current = patterns[index];
  return (
    <Box display="grid" gridTemplateColumns={{ xs: "1fr", md: "minmax(240px, 2fr) minmax(0, 3fr)" }} gap={3}>
      <Box minWidth={0}>
        <Typography color="text.secondary" mb={1}>
          Conflicts grouped by property, source and value
        </Typography>
        <Stack spacing={1} sx={{ maxHeight: { xs: 250, md: "60vh" }, overflow: "auto" }}>
          {patterns.map(({ property, reports, count }, i) => (
            <ListItemButton
              key={i}
              selected={i === index}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              sx={{
                p: 2,
                flex: "none",
                display: "block",
                border: 1,
                borderRadius: 1,
                borderColor: i === index ? "secondary.main" : "divider",
                "&.Mui-selected": { bgcolor: "action.selected" },
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={1}
              >
                <Typography fontWeight="bold">{property}</Typography>
                <Chip size="small" label={countLabel(count, "file")} />
              </Stack>
              <Stack direction="row" flexWrap="wrap" alignItems="flex-start" gap={0.75} mt={1}>
                {byValue(reports).map(([value]) => (
                  <Typography
                    key={value}
                    component="span"
                    sx={{
                      px: 1,
                      py: 0.25,
                      border: 1,
                      borderColor: "action.disabled",
                      borderRadius: 1,
                      bgcolor: "background.default",
                      overflowWrap: "anywhere",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {displayValue(value)}
                  </Typography>
                ))}
              </Stack>
            </ListItemButton>
          ))}
        </Stack>
        {(page > 0 || patterns.length === PAGE_SIZE) && (
          <Stack direction="row" alignItems="center" justifyContent="space-between" mt={1}>
            <Button color="inherit" disabled={!page} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            Page {page + 1}
            <Button color="inherit" disabled={patterns.length < PAGE_SIZE} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </Stack>
        )}
      </Box>
      {current ? (
        <RuleEditor key={index} pattern={current} filter={filter} onSaved={onChange} onApplied={onChange} />
      ) : (
        <Box>
          <Alert severity="info">{page ? "No more groups." : "No conflicts in this selection."}</Alert>
        </Box>
      )}
    </Box>
  );
}

function Review({ filter }) {
  const { dataset, properties } = useDataset();
  const colors = tokens(useTheme().palette.mode);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [property, setProperty] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    request(dataset, tab ? "/conflicts/rules" : "/conflicts", {
      signal: controller.signal,
      params: tab ? {} : { filter, property, offset: page * PAGE_SIZE },
    })
      .then((rows) => {
        if (!controller.signal.aborted) setData(rows);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [dataset, filter, tab, property, page, version]);

  const refresh = (notice = "") => {
    setMessage(notice);
    setPage(0);
    setVersion((v) => v + 1);
  };

  return (
    <Box m="20px" maxWidth={1200}>
      <Header
        title="Conflicts"
        subtitle={`Review tool disagreements in ${dataset}${filter ? " · Filter applied" : ""}`}
      />
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={1}
        mb={2}
      >
        <Tabs
          value={tab}
          onChange={(_, next) => {
            setData(null);
            setTab(next);
            setMessage("");
          }}
          textColor="inherit"
          indicatorColor="secondary"
          aria-label="Conflict resolution"
        >
          <Tab label="Open conflicts" />
          <Tab label="Saved rules" />
        </Tabs>
        {!tab && (
          <TextField
            select
            size="small"
            label="Property"
            color="secondary"
            value={property}
            sx={{ minWidth: 200 }}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            onChange={(e) => {
              setData(null);
              setProperty(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">All properties</MenuItem>
            {properties.map((key) => (
              <MenuItem key={key} value={key}>
                {key}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>
      {message && (
        <Alert severity="success" onClose={() => setMessage("")} sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}
      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => refresh()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      {!data && !error && <LinearProgress color="secondary" />}
      {data && (
        <Box sx={{ bgcolor: colors.primary[400], p: { xs: 1.5, md: 3 }, borderRadius: 1 }}>
          {tab ? (
            <SavedRules saved={data} filter={filter} onChange={refresh} />
          ) : (
            <OpenConflicts patterns={data} page={page} setPage={setPage} filter={filter} onChange={refresh} />
          )}
        </Box>
      )}
    </Box>
  );
}

export default function Conflicts() {
  const [filter] = useSessionStorage("filterString", "");
  return <Review key={filter} filter={filter} />;
}
