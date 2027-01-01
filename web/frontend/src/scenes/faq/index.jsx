import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, ButtonBase, Dialog,
  DialogContent, DialogTitle, Divider, IconButton, Stack, Typography, useTheme,
} from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import Close from "@mui/icons-material/Close";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ZoomIn from "@mui/icons-material/ZoomIn";
import Header from "../../components/Header";
import { tokens } from "../../theme";
import { guides, questions } from "./guides";

function Screenshot({ step }) {
  const [open, setOpen] = useState(false);
  const src = `/assets/help/${step.image}.png`;
  return (
    <Box sx={{ textAlign: "center", minWidth: 0 }}>
      <ButtonBase
        onClick={() => setOpen(true)}
        aria-label={`Enlarge screenshot for ${step.title}`}
        aria-haspopup="dialog"
        sx={{
          display: "inline-flex", flexDirection: "column", gap: 1, maxWidth: "100%",
          borderRadius: 1, cursor: "zoom-in", color: "text.secondary",
          "&:hover": { color: "text.primary" },
          "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: 4 },
        }}
      >
        <Box component="img" src={src} alt={step.alt} loading="lazy"
          sx={{ maxWidth: "100%", maxHeight: step.thumbnailHeight || 290, borderRadius: 1, border: 1, borderColor: "divider" }}
        />
        <Stack component="span" direction="row" alignItems="center" gap={0.5} fontSize={13}>
          <ZoomIn fontSize="small" /> Enlarge
        </Stack>
      </ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="lg" aria-labelledby={`zoom-${step.image}`}>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 2, py: 1 }}>
          <span id={`zoom-${step.image}`}>{step.title}</span>
          <IconButton aria-label="Close screenshot" sx={{ ml: "auto" }} onClick={() => setOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0 }}>
          <Box component="img" src={src} alt={step.alt} sx={{ display: "block", maxWidth: "100%" }} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}

export default function FAQ() {
  const [params] = useSearchParams();
  const guide = guides.find(({ id }) => id === params.get("guide")) || guides[0];
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);
  const accent = colors.greenAccent[theme.palette.mode === "dark" ? 400 : 800];

  return (
    <Box m="20px" maxWidth={1120} sx={{ containerType: "inline-size" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" gap={1}>
        <Header title="Help" subtitle="Explore FITSInn with an example collection." />
        <Button href="#questions" color="inherit" endIcon={<ExpandMore />}>FAQ</Button>
      </Stack>
      <Stack component="nav" aria-label="Help guides" direction="row" flexWrap="wrap" gap={1} mb={2}>
        {guides.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            component={Link}
            to={`?guide=${id}`}
            aria-current={id === guide.id ? "page" : undefined}
            startIcon={<Icon />}
            color="inherit"
            sx={{
              textTransform: "none", fontSize: 15, px: 1.5, py: 1,
              "&[aria-current]": { color: accent, bgcolor: "action.selected", fontWeight: 700 },
            }}
          >
            {label}
          </Button>
        ))}
      </Stack>

      <Box component="article" key={guide.id} aria-labelledby="guide-title"
        sx={{ bgcolor: colors.primary[400], borderRadius: 2, px: { xs: 2, md: 3 } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} py={2}>
          <Typography id="guide-title" variant="h3" component="h2" fontWeight="bold">
            {guide.title}
          </Typography>
          <Button component={Link} to={guide.path} endIcon={<ArrowForward />} sx={{ color: accent }}>
            Open {guide.label}
          </Button>
        </Stack>
        <Divider />
        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {guide.steps.map((step, index) => (
            <Box key={step.image} component="li" sx={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              "& + li": { borderTop: 1, borderColor: "divider" },
              alignItems: "center", gap: 3, py: 3,
            }}>
              <Stack spacing={1.5}>
                <Stack direction="row" alignItems="center" gap={1.5}>
                  <Box component="span" aria-hidden="true" sx={{
                    display: "grid", placeItems: "center", width: 30, height: 30, flexShrink: 0,
                    borderRadius: "50%", bgcolor: colors.greenAccent[400], color: colors.primary[500],
                    fontSize: 16, fontWeight: "bold",
                  }}>
                    {index + 1}
                  </Box>
                  <Typography variant="h4" component="h3" fontWeight="bold">{step.title}</Typography>
                </Stack>
                <Typography fontSize={16} lineHeight={1.55}>{step.text}</Typography>
                <Typography fontSize={15} color="text.secondary">{step.note}</Typography>
              </Stack>
              <Screenshot step={step} />
            </Box>
          ))}
        </Box>
      </Box>

      <Typography id="questions" tabIndex={-1} variant="h3" component="h2" mt={4} mb={2} fontWeight="bold">
        Frequently asked questions
      </Typography>
      {questions.map(([question, answer], i) => (
        <Accordion key={question} disableGutters elevation={0} sx={{ bgcolor: colors.primary[400] }}>
          <AccordionSummary id={`question-${i}`} aria-controls={`answer-${i}`} expandIcon={<ExpandMore />}>
            <Typography variant="h5" color={accent}>{question}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Typography fontSize={15}>{answer}</Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
}
