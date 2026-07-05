import React, { useMemo, useState } from "react";
import {
  Box, Button, Card, CardContent, Chip, Divider, Drawer,
  IconButton, MenuItem, Stack, Switch, Table, TableBody,
  TableCell, TableHead, TableRow, TextField,
  Typography,
} from "@mui/material";
import SettingsSuggestIcon from "@mui/icons-material/SettingsSuggest";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import RateReviewIcon from "@mui/icons-material/RateReview";
import NewspaperIcon from "@mui/icons-material/Newspaper";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import PsychologyIcon from "@mui/icons-material/Psychology";
import TuneIcon from "@mui/icons-material/Tune";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PageHeader from "../components/PageHeader";

type SourceStatus = "ACTIVE" | "PAUSED" | "ERROR";
type SourceType = "Collection" | "Analysis" | "Enrichment";

// Per-engine config shapes
type WebsiteConfig = {
  timeout: number;
  pages: string[];
};
type LinkedInConfig = {
  maxProfiles: number;
  timeout: number;
  pages: string[];
};
type ReviewsConfig = { maxComments: number };
type NewsConfig = { maxArticles: number; apiKey: string; provider: "gnews" | "pappers" | "yahoo" };
type FinanceConfig = { apiKey: string; provider: "pappers" | "yahoo" };
type NlpConfig = { maxInputs: number; prompt: string };

type EngineConfig =
  | { kind: "website"; cfg: WebsiteConfig }
  | { kind: "linkedin"; cfg: LinkedInConfig }
  | { kind: "reviews"; cfg: ReviewsConfig }
  | { kind: "news"; cfg: NewsConfig }
  | { kind: "finance"; cfg: FinanceConfig }
  | { kind: "nlp"; cfg: NlpConfig }
  | { kind: "other" };

type SourceEngine = {
  id: string;
  name: string;
  description: string;
  type: SourceType;
  status: SourceStatus;
  priority: "High" | "Medium" | "Low";
  lastSync: string;
  coverage: number;
  enabled: boolean;
  config: EngineConfig;
};

const DEFAULT_NLP_PROMPT = `You are an AI issue detection agent for a Confoline Sales Intelligence platform. Your mission:
Analyze only the articles, reviews, user comments and NLP signals provided.
Detect only issues related to software quality, performance, monitoring, incidents, availability, support, tickets, testing or observability.`;

const WEBSITE_PAGES = ["about", "team", "products", "clients", "contact", "partners", "services", "home"];
const LINKEDIN_PAGES = ["about", "services", "people", "home"];

const statusMeta: Record<SourceStatus, { label: string; color: "success" | "warning" | "error"; icon: React.ReactNode }> = {
  ACTIVE: { label: "Active", color: "success", icon: <CheckCircleIcon fontSize="small" /> },
  PAUSED: { label: "Paused", color: "warning", icon: <VisibilityIcon fontSize="small" /> },
  ERROR: { label: "Error", color: "error", icon: <ErrorOutlineIcon fontSize="small" /> },
};

function sourceIcon(id: string) {
  if (id === "s1") return <TravelExploreIcon />;
  if (id === "s2") return <LinkedInIcon />;
  if (id === "s3") return <RateReviewIcon />;
  if (id === "s4") return <NewspaperIcon />;
  if (id === "s5") return <AccountBalanceIcon />;
  if (id === "s6") return <PsychologyIcon />;
  return <SettingsSuggestIcon />;
}

const iconBg: Record<string, { bg: string; color: string }> = {
  s1: { bg: "#EEF2FF", color: "#4F46E5" },
  s2: { bg: "#EFF6FF", color: "#0A66C2" },
  s3: { bg: "#FFF7ED", color: "#EA580C" },
  s4: { bg: "#F0FDF4", color: "#15803D" },
  s5: { bg: "#FDF4FF", color: "#9333EA" },
  s6: { bg: "#FEF3C7", color: "#B45309" },
};

export default function AdminSources() {
  const [sources, setSources] = useState<SourceEngine[]>([
    { id: "s1", name: "Website Scraper", description: "Collection of public pages, services, clients, partners and detected technologies.", type: "Collection", status: "ACTIVE", priority: "High", lastSync: "Today, 09:12", coverage: 92, enabled: true, config: { kind: "website", cfg: { timeout: 3000, pages: ["about", "team", "products", "clients", "contact", "partners"] } } },
    { id: "s2", name: "LinkedIn Collector", description: "Collects company information and public members when session is available.", type: "Enrichment", status: "PAUSED", priority: "High", lastSync: "Yesterday, 18:30", coverage: 61, enabled: false, config: { kind: "linkedin", cfg: { maxProfiles: 12, timeout: 200, pages: ["about", "services", "people", "home"] } } },
    { id: "s3", name: "Reviews Analyzer", description: "Retrieves and analyzes customer reviews to detect issues, irritants and weak signals.", type: "Analysis", status: "ACTIVE", priority: "Medium", lastSync: "Today, 08:55", coverage: 78, enabled: true, config: { kind: "reviews", cfg: { maxComments: 10 } } },
    { id: "s4", name: "News Collector", description: "Monitors articles and news to identify timing, growth, crisis or strategic signals.", type: "Collection", status: "ACTIVE", priority: "Medium", lastSync: "Today, 08:41", coverage: 84, enabled: true, config: { kind: "news", cfg: { maxArticles: 15, apiKey: "gnews-api-key-xxx", provider: "gnews" } } },
    { id: "s5", name: "Finance Enrichment", description: "Enriches companies with public financial data and capacity indicators.", type: "Enrichment", status: "ACTIVE", priority: "Medium", lastSync: "Today, 07:50", coverage: 73, enabled: true, config: { kind: "finance", cfg: { apiKey: "", provider: "pappers" } } },
    { id: "s6", name: "NLP Engine", description: "Semantic analysis of collected signals via Ollama to detect issues and irritants.", type: "Analysis", status: "ACTIVE", priority: "High", lastSync: "Today, 09:25", coverage: 96, enabled: true, config: { kind: "nlp", cfg: { maxInputs: 25, prompt: DEFAULT_NLP_PROMPT } } },
  ]);

  const [selected, setSelected] = useState<SourceEngine | null>(null);
  const [localCfg, setLocalCfg] = useState<EngineConfig>({ kind: "other" });

  const stats = useMemo(() => {
    const total = sources.length;
    const active = sources.filter((s) => s.status === "ACTIVE").length;
    const paused = sources.filter((s) => s.status === "PAUSED").length;
    const avgCoverage = Math.round(sources.reduce((sum, s) => sum + s.coverage, 0) / Math.max(total, 1));
    return { total, active, paused, avgCoverage };
  }, [sources]);

  const openConfig = (source: SourceEngine) => {
    setSelected(source);
    setLocalCfg(JSON.parse(JSON.stringify(source.config)));
  };

  const toggleSource = (id: string) => {
    setSources((cur) => cur.map((s) => s.id === id ? { ...s, enabled: !s.enabled, status: !s.enabled ? "ACTIVE" : "PAUSED" } : s));
  };

  const save = () => {
    if (!selected) return;
    setSources((cur) => cur.map((s) => s.id === selected.id ? { ...s, config: localCfg } : s));
    setSelected(null);
  };

  // helpers for typed config
  const wCfg = localCfg.kind === "website" ? localCfg.cfg : null;
  const lCfg = localCfg.kind === "linkedin" ? localCfg.cfg : null;
  const rCfg = localCfg.kind === "reviews" ? localCfg.cfg : null;
  const nCfg = localCfg.kind === "news" ? localCfg.cfg : null;
  const fCfg = localCfg.kind === "finance" ? localCfg.cfg : null;
  const nlpCfg = localCfg.kind === "nlp" ? localCfg.cfg : null;

  const setW = (patch: Partial<WebsiteConfig>) => setLocalCfg({ kind: "website", cfg: { ...wCfg!, ...patch } });
  const setL = (patch: Partial<LinkedInConfig>) => setLocalCfg({ kind: "linkedin", cfg: { ...lCfg!, ...patch } });
  const setR = (patch: Partial<ReviewsConfig>) => setLocalCfg({ kind: "reviews", cfg: { ...rCfg!, ...patch } });
  const setN = (patch: Partial<NewsConfig>) => setLocalCfg({ kind: "news", cfg: { ...nCfg!, ...patch } });
  const setF = (patch: Partial<FinanceConfig>) => setLocalCfg({ kind: "finance", cfg: { ...fCfg!, ...patch } });
  const setNlp = (patch: Partial<NlpConfig>) => setLocalCfg({ kind: "nlp", cfg: { ...nlpCfg!, ...patch } });

  const togglePage = (page: string, pages: string[], setter: (pages: string[]) => void) => {
    setter(pages.includes(page) ? pages.filter((p) => p !== page) : [...pages, page]);
  };

  return (
    <Box sx={{ pb: 5 }}>
      <PageHeader
        title="Sources & Engines"
        subtitle="Configure the parameters for each collection and analysis engine."
        chip={`${stats.active}/${stats.total} active`}
      />

      {/* Hero */}
      <Card elevation={0} sx={{ mb: 2.5, borderRadius: 5, overflow: "hidden", border: "1px solid rgba(8,145,178,0.16)", background: "radial-gradient(circle at top left, rgba(8,145,178,0.16), transparent 34%), linear-gradient(135deg,#FFFFFF 0%,#F8FAFF 55%,#ECFEFF 100%)", boxShadow: "0 24px 70px rgba(15,23,42,0.08)" }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={2}>
            <Box>
              <Typography sx={{ fontSize: { xs: 22, md: 30 }, fontWeight: 950, color: "#0F172A", letterSpacing: "-0.04em" }}>Sources and technical engines</Typography>
              <Typography sx={{ color: "#64748B", mt: 0.5, fontSize: 14 }}>Activate, deactivate and configure the parameters for each engine that feeds the pipeline.</Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={`${stats.active} active`} sx={{ fontWeight: 900, bgcolor: "#DCFCE7", color: "#15803D", borderRadius: 2 }} />
              <Chip label={`${stats.paused} paused`} sx={{ fontWeight: 900, bgcolor: "#FEF3C7", color: "#B45309", borderRadius: 2 }} />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Table */}
      <Card elevation={0} sx={{ borderRadius: 5, border: "1px solid #E5E7EB", boxShadow: "0 18px 45px rgba(15,23,42,0.06)" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow sx={{ "& .MuiTableCell-head": { bgcolor: "#F8FAFC", fontWeight: 800, fontSize: 11, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" } }}>
                  <TableCell sx={{ minWidth: 280 }}>Engine</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last sync</TableCell>
                  <TableCell>Enabled</TableCell>
                  <TableCell align="right">Config</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sources.map((source) => {
                  const ic = iconBg[source.id] || { bg: "#F1F5F9", color: "#64748B" };
                  return (
                    <TableRow key={source.id} hover sx={{ "&:hover": { bgcolor: "#F8FAFF" } }}>
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Box sx={{ width: 40, height: 40, borderRadius: 3, display: "grid", placeItems: "center", bgcolor: ic.bg, color: ic.color, flexShrink: 0 }}>{sourceIcon(source.id)}</Box>
                          <Box>
                            <Typography sx={{ fontWeight: 900, fontSize: 14, color: "#0F172A", whiteSpace: "nowrap" }}>{source.name}</Typography>
                            <Typography sx={{ fontSize: 12, color: "#94A3B8", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{source.description}</Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell><Chip size="small" label={source.type} sx={{ fontWeight: 800, borderRadius: 2, bgcolor: source.type === "Collection" ? "#EEF2FF" : source.type === "Analysis" ? "#FEF3C7" : "#ECFDF5", color: source.type === "Collection" ? "#4338CA" : source.type === "Analysis" ? "#B45309" : "#047857" }} /></TableCell>
                      <TableCell><Chip size="small" icon={statusMeta[source.status].icon as any} label={statusMeta[source.status].label} color={statusMeta[source.status].color} sx={{ fontWeight: 800, borderRadius: 2 }} /></TableCell>
                      <TableCell><Typography sx={{ fontSize: 13, color: "#64748B", whiteSpace: "nowrap" }}>{source.lastSync}</Typography></TableCell>
                      <TableCell><Switch checked={source.enabled} onChange={() => toggleSource(source.id)} sx={{ "& .MuiSwitch-thumb": { bgcolor: source.enabled ? "#6254E8" : undefined } }} /></TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => openConfig(source)} sx={{ color: "#6254E8", bgcolor: "#EEF2FF", borderRadius: 2, "&:hover": { bgcolor: "#E0E7FF" } }}>
                          <TuneIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>

      {/* Config Drawer */}
      <Drawer anchor="right" open={Boolean(selected)} onClose={() => setSelected(null)} PaperProps={{ sx: { width: { xs: "100%", sm: 500 }, borderTopLeftRadius: { xs: 0, sm: 28 }, borderBottomLeftRadius: { xs: 0, sm: 28 }, overflow: "hidden", boxShadow: "0 30px 90px rgba(15,23,42,0.22)" } }}>
        {selected && (
          <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(180deg,#FFFFFF 0%,#F8FAFF 55%,#ECFEFF 100%)" }}>
            {/* Header */}
            <Box sx={{ p: 3, color: "#fff", background: "linear-gradient(135deg,#0891B2,#6254E8)" }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: "rgba(255,255,255,0.2)", display: "grid", placeItems: "center" }}>{sourceIcon(selected.id)}</Box>
                <Box>
                  <Typography sx={{ fontSize: 20, fontWeight: 950 }}>{selected.name}</Typography>
                  <Typography sx={{ mt: 0.3, fontSize: 13, opacity: 0.88 }}>Engine configuration - Admin only</Typography>
                </Box>
              </Stack>
            </Box>

            {/* Body */}
            <Box sx={{ p: 3, flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2.5 }}>

              {/* === WEBSITE SCRAPER === */}
              {wCfg && (
                <>
                  <SectionTitle>Timeout per page</SectionTitle>
                  <TextField label="Timeout (ms)" type="number" value={wCfg.timeout} onChange={(e) => setW({ timeout: Number(e.target.value) })} fullWidth helperText="Current value in scraper: 3000 ms" />

                  <SectionTitle>Pages to scrape</SectionTitle>
                  <Typography sx={{ fontSize: 12, color: "#64748B", mb: 1 }}>
                    {wCfg.pages.length === 0 ? "No page selected" : `${wCfg.pages.length} page${wCfg.pages.length > 1 ? "s" : ""} selected`}
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
                    {WEBSITE_PAGES.map((page) => {
                      const selected = wCfg.pages.includes(page);
                      return (
                        <Box
                          key={page}
                          onClick={() => togglePage(page, wCfg.pages, (pages) => setW({ pages }))}
                          sx={{
                            cursor: "pointer",
                            borderRadius: 3,
                            border: `2px solid ${selected ? "#6254E8" : "#E2E8F0"}`,
                            bgcolor: selected ? "rgba(98,84,232,0.06)" : "#FAFAFA",
                            p: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            transition: "all 0.15s",
                            "&:hover": { borderColor: "#6254E8", bgcolor: "rgba(98,84,232,0.04)" },
                          }}
                        >
                          <Typography sx={{ fontSize: 13, fontWeight: selected ? 800 : 600, color: selected ? "#6254E8" : "#475569", textTransform: "capitalize" }}>
                            {page}
                          </Typography>
                          <Box sx={{
                            width: 20, height: 20, borderRadius: "50%",
                            border: `2px solid ${selected ? "#6254E8" : "#CBD5E1"}`,
                            bgcolor: selected ? "#6254E8" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}>
                            {selected && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#fff" }} />}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </>
              )}

              {/* === LINKEDIN === */}
              {lCfg && (
                <>
                  <SectionTitle>Maximum number of profiles</SectionTitle>
                  <TextField label="Max profiles / members" type="number" value={lCfg.maxProfiles} onChange={(e) => setL({ maxProfiles: Number(e.target.value) })} fullWidth helperText="Current value in scraper: 12" />

                  <SectionTitle>Navigation timeout (ms)</SectionTitle>
                  <TextField label="Timeout (ms)" type="number" value={lCfg.timeout} onChange={(e) => setL({ timeout: Number(e.target.value) })} fullWidth helperText="Current value: 200 ms" />

                  <SectionTitle>Pages to analyze</SectionTitle>
                  <Typography sx={{ fontSize: 12, color: "#64748B", mb: 1 }}>
                    {lCfg.pages.length === 0 ? "No page selected" : `${lCfg.pages.length} page${lCfg.pages.length > 1 ? "s" : ""} selected`}
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
                    {LINKEDIN_PAGES.map((page) => {
                      const sel = lCfg.pages.includes(page);
                      return (
                        <Box
                          key={page}
                          onClick={() => togglePage(page, lCfg.pages, (pages) => setL({ pages }))}
                          sx={{
                            cursor: "pointer",
                            borderRadius: 3,
                            border: `2px solid ${sel ? "#0A66C2" : "#E2E8F0"}`,
                            bgcolor: sel ? "rgba(10,102,194,0.06)" : "#FAFAFA",
                            p: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            transition: "all 0.15s",
                            "&:hover": { borderColor: "#0A66C2", bgcolor: "rgba(10,102,194,0.04)" },
                          }}
                        >
                          <Typography sx={{ fontSize: 13, fontWeight: sel ? 800 : 600, color: sel ? "#0A66C2" : "#475569", textTransform: "capitalize" }}>
                            {page}
                          </Typography>
                          <Box sx={{
                            width: 20, height: 20, borderRadius: "50%",
                            border: `2px solid ${sel ? "#0A66C2" : "#CBD5E1"}`,
                            bgcolor: sel ? "#0A66C2" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.15s",
                          }}>
                            {sel && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#fff" }} />}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </>
              )}

              {/* === REVIEWS === */}
              {rCfg && (
                <>
                  <SectionTitle>Maximum number of comments</SectionTitle>
                  <TextField label="Max comments" type="number" value={rCfg.maxComments} onChange={(e) => setR({ maxComments: Number(e.target.value) })} fullWidth helperText="Current value in scraper: 10" />
                </>
              )}

              {/* === NEWS === */}
              {nCfg && (
                <>
                  <SectionTitle>Maximum number of articles</SectionTitle>
                  <TextField label="Max articles to scrape" type="number" value={nCfg.maxArticles} onChange={(e) => setN({ maxArticles: Number(e.target.value) })} fullWidth helperText="Current value: 15" />

                  <SectionTitle>API Provider</SectionTitle>
                  <TextField select label="Provider" value={nCfg.provider} onChange={(e) => setN({ provider: e.target.value as any })} fullWidth>
                    <MenuItem value="gnews">GNews API</MenuItem>
                    <MenuItem value="pappers">Pappers</MenuItem>
                    <MenuItem value="yahoo">Yahoo Finance</MenuItem>
                  </TextField>

                  <TextField label="API Key" value={nCfg.apiKey} onChange={(e) => setN({ apiKey: e.target.value })} fullWidth placeholder="Your GNews API key..." />
                </>
              )}

              {/* === FINANCE === */}
              {fCfg && (
                <>
                  <SectionTitle>Financial data provider</SectionTitle>
                  <TextField select label="Provider" value={fCfg.provider} onChange={(e) => setF({ provider: e.target.value as any })} fullWidth>
                    <MenuItem value="pappers">Pappers</MenuItem>
                    <MenuItem value="yahoo">Yahoo Finance</MenuItem>
                  </TextField>

                  <TextField label="API Key" value={fCfg.apiKey} onChange={(e) => setF({ apiKey: e.target.value })} fullWidth placeholder="Your Pappers API key..." />
                </>
              )}

              {/* === NLP === */}
              {nlpCfg && (
                <>
                  <SectionTitle>Maximum number of inputs sent to Ollama</SectionTitle>
                  <TextField label="Max comments + articles" type="number" value={nlpCfg.maxInputs} onChange={(e) => setNlp({ maxInputs: Number(e.target.value) })} fullWidth helperText="Current value: 25 inputs per analysis" />

                  <SectionTitle>System prompt sent to Ollama</SectionTitle>
                  <TextField
                    label="Ollama prompt"
                    value={nlpCfg.prompt}
                    onChange={(e) => setNlp({ prompt: e.target.value })}
                    multiline
                    minRows={7}
                    fullWidth sx={{ "& .MuiInputBase-root": { fontSize: 12.5, fontFamily: "monospace", lineHeight: 1.7 } }}
                  />
                  <Card elevation={0} sx={{ borderRadius: 3, bgcolor: "#F8FAFC", border: "1px solid #E5E7EB" }}>
                    <CardContent sx={{ p: 1.5 }}>
                      <Typography sx={{ fontSize: 12, color: "#64748B", lineHeight: 1.6 }}>
                        This prompt is sent to <strong>Ollama</strong> for each NLP analysis batch. Modify it to refine the detection of commercial signals.
                      </Typography>
                    </CardContent>
                  </Card>
                </>
              )}

            </Box>

            {/* Footer */}
            <Box sx={{ p: 2.5, borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "flex-end", gap: 1.2, bgcolor: "rgba(255,255,255,0.9)", backdropFilter: "blur(12px)" }}>
              <Button onClick={() => setSelected(null)} sx={{ borderRadius: 3, fontWeight: 850 }}>Cancel</Button>
              <Button variant="contained" onClick={save} sx={{ borderRadius: 3, fontWeight: 900, background: "linear-gradient(135deg,#0891B2,#6254E8)", boxShadow: "0 14px 30px rgba(8,145,178,0.25)" }}>
                Save
              </Button>
            </Box>
          </Box>
        )}
      </Drawer>
    </Box>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 900, color: "#0F172A", textTransform: "uppercase", letterSpacing: "0.06em" }}>{children}</Typography>
      <Divider sx={{ mt: 0.5 }} />
    </Box>
  );
}