import { Box } from "@mui/material";
import Header from "../../components/Header";
import Upload from "../../components/Upload";
import TextField from "@mui/material/TextField";
import React, { useState } from "react";
import { useDataset } from "../../AppConfig";

const UploadForm = () => {
  const { dataset } = useDataset();
  const [newDataset, setNewDataset] = useState(dataset);

  const handleTextInputChange = (event) => {
    setNewDataset(event.target.value);
  };

  return (
    <Box m="20px">
      <Header
        title="Add Your Data"
        subtitle="Choose a target dataset, then add your files."
      ></Header>

      <Box marginBottom="20px" display="flex" justifyContent="left">
        <TextField
          id="outlined-basic"
          label="Target Dataset"
          value={newDataset}
          onChange={handleTextInputChange}
        />
      </Box>

      <Box height="75vh">
        <Upload dataset={newDataset} />
      </Box>
    </Box>
  );
};

export default UploadForm;
