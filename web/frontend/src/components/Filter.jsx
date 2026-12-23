import {Box, useTheme} from "@mui/material";
import {tokens} from "../theme";
import React from "react";
import {useDataset} from "../AppConfig";
import {QueryBuilderMaterial} from "@react-querybuilder/material";
import {formatQuery, parseCEL, QueryBuilder} from "react-querybuilder";
import "react-querybuilder/dist/query-builder.css";
import {useSessionStorage} from "@uidotdev/usehooks";

const operators = [
  { name: "=", label: "=" },
  { name: "!=", label: "!=" },
  { name: "<", label: "<" },
  { name: ">", label: ">" },
  { name: "<=", label: "<=" },
  { name: ">=", label: ">=" },
];

export const dateProperties = ["FSLASTMODIFIED", "CREATED", "LASTMODIFIED"];
export const uniqueProperties = ["FILENAME", "FILEPATH", "MD5CHECKSUM", "TITLE", "MESSAGE"];
const Filter = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);

  const [filterString, setFilterString] = useSessionStorage("filterString", "");
  const { properties } = useDataset();
  const fields = properties.map(name => ({
    name, label: name, ...(dateProperties.includes(name) && { inputType: "date" }),
  }));

  const updateFilter = (q) => {
    if (q === "") {
      return;
    }
    let stringQuery = formatQuery(q, "cel");
    console.log(stringQuery);
    if (stringQuery === "1 == 1" || stringQuery.endsWith('== ""')) {
      setFilterString("");
    } else {
      setFilterString(stringQuery);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        p: "2",
      }}
    >
      <Box
        sx={{
          ".ruleGroup": {
            "border-style": "none",
            backgroundColor: colors.primary[400],
            gap: "0",
            fontSize: 2,
          },
          ".MuiSelect-select, .MuiSelect-icon, .MuiInput-input": {
            color: colors.grey[100],
            fontSize: 12,
          },
          ".MuiButton-root": {
            color: colors.grey[100],
            backgroundColor: colors.blueAccent[700],
            fontSize: 12,
            p: 0,
            "min-width": 50,
          },
        }}
      >
        <QueryBuilderMaterial style={{ color: "green", ".rqb-spacing": 0.5 }}>
          <QueryBuilder
            fields={fields}
            operators={operators}
            query={filterString ? parseCEL(filterString) : ""}
            onQueryChange={updateFilter}
          />
        </QueryBuilderMaterial>
      </Box>
    </Box>
  );
};

export default Filter;
