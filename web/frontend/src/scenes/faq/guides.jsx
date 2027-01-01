import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import FileUploadOutlined from "@mui/icons-material/FileUploadOutlined";
import FormatListBulletedOutlined from "@mui/icons-material/FormatListBulletedOutlined";
import ManageSearchOutlined from "@mui/icons-material/ManageSearchOutlined";
import RuleOutlined from "@mui/icons-material/RuleOutlined";

export const guides = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: DashboardOutlined,
    path: "/",
    title: "Explore and filter a collection",
    steps: [
      {
        title: "Choose a dataset",
        text: <>
          Open <strong>Dataset</strong> at the top right and select a collection. Check the file count,
          total size and conflict rate. The charts below show how often each property value occurs.
        </>,
        note: "The example collection has 120 files. A conflict rate of 2.5% means three files have at least one disagreement.",
        image: "dashboard",
        alt: "Dashboard for archive_demo showing 120 files and a 2.50% conflict rate",
      },
      {
        title: "Filter from a chart",
        text: <>
          Select a bar to add its value to the filter. To find files whose format is disputed,
          select the bar beside <strong>CONFLICT</strong> in the <strong>FORMAT</strong> chart.
        </>,
        note: "Open Digital Objects to see the matching files, or Conflicts to compare the tools’ results.",
        image: "format",
        alt: "FORMAT chart with a CONFLICT bar for three files",
      },
      {
        title: "Refine or clear the filter",
        text: <>
          Choose <strong>+Rule</strong> to add a property, operator and value. Use <strong>AND</strong> to
          require every condition or <strong>OR</strong> to accept any of them. <strong>+Group</strong> nests
          conditions under a separate AND or OR.
        </>,
        note: "The filter follows you between pages. Use the × on a filter row to remove it. Remove every row to see the whole dataset.",
        image: "filter",
        alt: "Filter builder with FORMAT equal to CONFLICT and an X at the end of the row",
      },
    ],
  },
  {
    id: "upload",
    label: "Upload Data",
    icon: FileUploadOutlined,
    path: "/upload",
    title: "Add files to a dataset",
    steps: [
      {
        title: "Set the destination and add files",
        text: <>
          Check <strong>Target Dataset</strong> before choosing files. Keep the current name to add to that
          collection, or enter a new name such as <strong>archive_demo</strong> to start a separate collection.
        </>,
        note: "Drop files into the upload area or choose browse files. Check the queue, start the upload and wait for it to finish.",
        image: "upload",
        alt: "Upload Data with archive_demo in Target Dataset and the browse files drop area",
      },
      {
        title: "Check the results",
        text: <>
          Open <strong>Dataset</strong> at the top right to refresh the list. Select the destination by
          name, then open <strong>Digital Objects</strong> to look for your files. Clear any active filter
          if files appear to be missing.
        </>,
        note: "Select the name to switch datasets. The × beside it opens a deletion prompt.",
        image: "dataset",
        thumbnailHeight: 160,
        alt: "Dataset menu listing archive_demo, photos and documents, with a separate delete control for each",
      },
    ],
  },
  {
    id: "objects",
    label: "Digital Objects",
    icon: FormatListBulletedOutlined,
    path: "/objects",
    title: "Inspect an individual file",
    steps: [
      {
        title: "Find the file",
        text: <>
          Select a row in <strong>Digital Objects</strong> to open its details. The <strong>Property Count</strong> column
          shows how many properties FITSInn has recorded for that file.
        </>,
        note: "Use the File Path column to sort the list. The example follows field-notes.md.",
        image: "objects",
        alt: "Digital Objects table listing field-notes.md with four properties",
      },
      {
        title: "Compare values and sources",
        text: <>
          Read across each row from <strong>Property</strong> to <strong>Source Tool</strong>.
          Highlighted rows show a disagreement. Here DROID identified Markdown while Jhove and Tika identified plain text.
        </>,
        note: "Select Review FORMAT to explore a rule. The preview can include other files with the same combination of sources and values.",
        image: "details",
        alt: "Object Details with three highlighted FORMAT results and a Review FORMAT button",
      },
    ],
  },
  {
    id: "conflicts",
    label: "Conflicts",
    icon: RuleOutlined,
    path: "/conflicts",
    title: "Review and resolve conflicts",
    steps: [
      {
        title: "Choose a group",
        text: <>
          Open <strong>Conflicts</strong> or select <strong>Review</strong> on the Dashboard.
          Under <strong>Open conflicts</strong>, use the Property menu to narrow the list.
          Select a group to see which tools supplied each value.
        </>,
        note: "Each box contains one value. The file count covers files with the same property and exactly the same source-value pairs.",
        image: "group",
        alt: "A FORMAT conflict group for three files with Markdown and Plain text in separate boxes",
      },
      {
        title: "Choose the value to keep",
        text: <>
          Select a value. All tools that supplied it stay visible. To narrow the match,
          tick additional properties under <strong>Match conditions</strong>. Each one must match the
          example file’s full set of sources and values.
        </>,
        note: "In this example, keeping Markdown retains DROID’s result. Leaving the boxes unchecked matches on FORMAT alone.",
        image: "rule",
        alt: "Markdown selected above Plain text, with optional CHARSET, MIMETYPE and SIZE conditions",
      },
      {
        title: "Check how many files will change",
        text: <>
          Select <strong>Preview changes</strong>. Check the dataset, filter, chosen value, counts and
          up to five example paths. Even from Object Details, <strong>Apply changes</strong> affects every matching file.
          Choose <strong>Cancel</strong> to adjust the rule.
        </>,
        note: "FITSInn keeps the original characterisation results. Applied exclusions affect file details and statistics. Deleting a saved rule does not undo them.",
        image: "preview",
        alt: "Review changes dialog showing three conflicts across three files, with Cancel and Apply changes",
      },
      {
        title: "Reuse a decision",
        text: <>
          To keep a rule for later, choose <strong>Save rule</strong> in the editor and give it a name.
          Saving alone leaves files unchanged. Under <strong>Saved rules</strong>, expand Match conditions,
          select up to 25 rules and choose <strong>Preview selected</strong>.
        </>,
        note: "Rules belong to the dataset. The filter active when you run them determines which files are eligible. Resolve contradictory choices before applying.",
        image: "saved",
        alt: "Saved rules with Keep Markdown for notes selected and its match conditions expanded",
      },
    ],
  },
  {
    id: "samples",
    label: "Samples",
    icon: ManageSearchOutlined,
    path: "/samples",
    title: "Inspect a sample of the collection",
    steps: [
      {
        title: "Start with a representative file",
        text: <>
          Set a filter if you want to examine part of the collection, then open <strong>Samples</strong>.
          FITSInn chooses one file per distinct combination of <strong>FORMAT</strong>, <strong>MIMETYPE</strong> and <strong>FORMAT_VERSION</strong>.
        </>,
        note: "Select a row to inspect the file. Files missing one of these properties can be absent from Samples. Use Digital Objects for the full list.",
        image: "samples",
        alt: "Samples table with example files including map-scan.tif and yearbook.pdf",
      },
    ],
  },
];

export const questions = [
  ["What is FITSInn?", "FITSInn helps you explore digital collections. It stores characterisation results so you can compare files, find unusual formats and review disagreements between tools."],
  ["What is content profiling?", "Content profiling describes a collection through its metadata. For example, you can count the different image formats in an archive and inspect a sample of each."],
  ["What is a characterisation tool?", "A characterisation tool extracts properties such as file format, MIME type and size. FITS combines results from tools such as DROID, Apache Tika and Jhove into an XML file."],
  ["Why do I see Unknown source?", "Some characterisation results have no tool name. FITSInn labels them Unknown source and keeps their original source value for exact rule matching."],
  ["Why did a rule match fewer files than expected?", "Check the selected dataset and active filter. A rule requires the same sources and values for every selected property. An extra tool, a missing result or a previous exclusion can change the match."],
];
