import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
} from "@mui/material";
import React, { useState } from "react";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import Select from "@mui/material/Select";
import Filter from "../../components/Filter";
import { useDataset } from "../../AppConfig";
import AlertMessage from "../../components/AlertMessage";

const Topbar = () => {
  const { datasets, dataset, selectDataset, refreshDatasets, deleteDataset } = useDataset();
  const [datasetToDelete, setDatasetToDelete] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDeleteClick = (event, item) => {
    event.stopPropagation();
    setDeleteError("");
    setDatasetToDelete(item);
  };

  const handleCloseDialog = () => setDatasetToDelete("");

  const handleConfirmDelete = async () => {
    if (!datasetToDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteDataset(datasetToDelete);
    } catch (error) {
      setDeleteError("Could not delete the dataset.");
    } finally {
      setDeleting(false);
      handleCloseDialog();
    }
  };

  return (
    <>
      <Box m="20px" display="flex" justifyContent="space-between">
        <Box>
          <Filter />
        </Box>
        <Box>
          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Dataset</InputLabel>
            <Select
              label="Dataset"
              value={dataset}
              renderValue={(name) => name}
              onOpen={refreshDatasets}
              onChange={(event) => selectDataset(event.target.value)}
            >
              {datasets.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                  <IconButton
                    aria-label={`Delete ${item}`}
                    size="small"
                    onClick={(e) => handleDeleteClick(e, item)}
                    sx={{ ml: 1 }} // margin-left for spacing
                  >
                    {" "}
                    x{" "}
                  </IconButton>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      <Dialog open={Boolean(datasetToDelete)} onClose={handleCloseDialog}>
        <DialogTitle>Delete Dataset</DialogTitle>
        <DialogContent>
          Are you sure you want to delete the dataset: {datasetToDelete} ?
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      {deleteError && <AlertMessage message={deleteError} />}
    </>
  );
};

export default Topbar;
