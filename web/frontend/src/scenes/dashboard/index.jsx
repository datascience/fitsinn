import { Box, Button, Typography, useTheme } from "@mui/material";
import Grid2 from "@mui/material/Unstable_Grid2";
import { useSessionStorage } from "@uidotdev/usehooks";
import React, { useEffect, useState } from "react";
import { BACKEND_URL, useDataset } from "../../AppConfig";
import Header from "../../components/Header";
import StatBox from "../../components/StatBox";
import { tokens } from "../../theme";
import Histogram from "./histogram";
import Stat from "./stat";
import {uniqueProperties} from "../../components/Filter";

const Dashboard = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);

  const [filter] = useSessionStorage("filterString", "");
  const { dataset, properties } = useDataset();
  const [globalStatistics, setGlobalStatistics] = useState({});
  const [conflictResolution, setConflictResolution] = useSessionStorage(
    "conflictResolution",
    {
      color: colors.blueAccent[700],
      text: "resolve",
    }
  );

  useEffect(() => {
    const controller = new AbortController();
    const fetchStatistics = async () => {
      const params = new URLSearchParams({ filter, datasetName: dataset });
      const response = await fetch(BACKEND_URL + "/statistics?" + params, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Failed to fetch statistics");
      const data = await response.json();
      if (!controller.signal.aborted) setGlobalStatistics(data);
    };
    fetchStatistics().catch(error => {
      if (!controller.signal.aborted) console.error(error);
    });
    return () => controller.abort();
  }, [filter, dataset]);

  const handleClick = () => {
    console.log("Conflict resolution started");
    const fetchPost = async () => {
      var requestOptions = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "follow",
      };
      await fetch(
        BACKEND_URL + "/resolveconflicts?" +
          new URLSearchParams({
            datasetName: dataset
          }),
        requestOptions
      );
      setConflictResolution({
        color: colors.blueAccent[700],
        text: "resolved",
      });
      console.log("Conflict resolution finished");
    };
    fetchPost();
    setConflictResolution({
      color: colors.blueAccent[300],
      text: "resolving",
    });
  };

  return (
    <Box m="20px">
      {/* HEADER */}
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Header title="Dashboard" subtitle="Collection Overview" />
      </Box>

      {/* GRID & CHARTS */}
      <Grid2 container spacing={1}>
        <Stat
          title="File Count"
          value={
            globalStatistics.totalCount == null ? 0 : globalStatistics.totalCount
          }
        />

        <Stat
          title="Total Size (MB)"
          value={
            globalStatistics.totalSize == null
              ? 0
              : (globalStatistics.totalSize / 1024 / 1024).toFixed(2)
          }
        />

        <Stat
          title="Average File Size (MB)"
          value={
            globalStatistics.avgSize == null
              ? 0
              : (globalStatistics.avgSize / 1024 / 1024).toFixed(2)
          }
        />

        <Stat
          title="Smallest File Size (MB)"
          value={
            globalStatistics.minSize == null
              ? 0
              : (globalStatistics.minSize / 1024 / 1024).toFixed(2)
          }
        />

        <Stat
          title="Biggest File Size (MB)"
          value={
            globalStatistics.maxSize == null
              ? 0
              : (globalStatistics.maxSize / 1024 / 1024).toFixed(2)
          }
        />

        <Grid2 item>
          <Box
            width={210}
            height={100}
            backgroundColor={colors.primary[400]}
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <StatBox
              subtitle="Conflct Rate (%)"
              title={
                globalStatistics.conflictRate == null
                  ? 0
                  : (globalStatistics.conflictRate * 100).toFixed(2)
              }
            />
            <Box
              sx={{
                ".MuiButton-root": {
                  color: colors.grey[100],
                  backgroundColor: colors.blueAccent[700],
                  fontSize: 12,
                  margin: "0px 20px 0px -20px",
                  width: 90,
                },
              }}
            >
              <Button onClick={handleClick}>
                <Typography variant="h5" fontWeight="600">
                  {conflictResolution.text}
                </Typography>
              </Button>
            </Box>
          </Box>
        </Grid2>
      </Grid2>
      <Grid2 container spacing={1}>
        {properties.filter(prop => !uniqueProperties.includes(prop)).map(prop => (
          <Histogram key={prop} property={prop} />
        ))}
      </Grid2>
    </Box>
  );
};

export default Dashboard;
