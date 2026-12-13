import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useQuery } from '@tanstack/react-query';
import type React from 'react';
import { useState } from 'react';
import { getPortfolioAnalytics } from '../../services/websiteService';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../../theme/fonts';

const EVENT_LABELS: Record<string, string> = {
  page_view: 'Page View',
  paper_view: 'Paper / Post View',
  pdf_download: 'PDF Download',
  doi_click: 'DOI Click',
  repo_click: 'Repo Click',
  project_click: 'Project Click',
  blog_cta_click: 'Blog CTA Click',
  chat_open: 'Chat Open',
  contact_submit: 'Contact Submit',
};

export const WebsiteAnalyticsPanel: React.FC = () => {
  const [days, setDays] = useState<number>(30);
  const [siteFilter, setSiteFilter] = useState<'all' | 'portfolio' | 'blog'>('all');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['portfolio-analytics', days, siteFilter],
    queryFn: () => getPortfolioAnalytics(days, siteFilter === 'all' ? undefined : siteFilter),
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (isError || !data) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => void refetch()}>
            Retry
          </Button>
        }
      >
        Could not load portfolio analytics.
      </Alert>
    );
  }

  const metricCards = [
    { label: 'Total Views', value: data.total_views },
    { label: 'Unique Sessions', value: data.unique_sessions },
    { label: 'PDF & DOI Clicks', value: data.pdf_downloads + data.doi_clicks },
    { label: 'Repo & Project Clicks', value: data.repo_clicks + data.project_clicks },
    { label: 'Chat Opens', value: data.chat_opens },
  ];

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography variant="h6">Visitor Analytics</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Privacy-friendly activity from your portfolio and hosted blog (no raw IPs stored).
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={siteFilter}
            onChange={(_e, val) => val && setSiteFilter(val)}
          >
            <ToggleButton value="all">All</ToggleButton>
            <ToggleButton value="portfolio">Portfolio</ToggleButton>
            <ToggleButton value="blog">Blog</ToggleButton>
          </ToggleButtonGroup>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={days}
            onChange={(_e, val) => val && setDays(val)}
          >
            <ToggleButton value={7}>7d</ToggleButton>
            <ToggleButton value={30}>30d</ToggleButton>
            <ToggleButton value={90}>90d</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Box>

      {/* Top KPI Strip */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' },
          gap: 2,
        }}
      >
        {metricCards.map((card) => (
          <Paper key={card.label} variant="outlined" sx={{ p: 2 }}>
            <Typography
              sx={{
                fontFamily: MONO_FONT_FAMILY,
                fontSize: '0.68rem',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'text.secondary',
                mb: 0.75,
              }}
            >
              {card.label}
            </Typography>
            <Typography
              sx={{ fontFamily: SERIF_FONT_FAMILY, fontSize: '1.85rem', fontWeight: 500 }}
            >
              {card.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Grid container spacing={2.5}>
        {/* Top Pages & Papers */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Top Pages &amp; Papers
            </Typography>
            {data.top_pages.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No views recorded in the last {days} days.
              </Typography>
            ) : (
              <Stack divider={<Divider />} spacing={1.25}>
                {data.top_pages.map((page) => (
                  <Box
                    key={`${page.site}:${page.path}`}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={page.site}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.68rem', height: 22 }}
                      />
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ fontFamily: MONO_FONT_FAMILY, fontSize: '0.8rem' }}
                      >
                        {page.path}
                      </Typography>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: MONO_FONT_FAMILY, color: 'text.secondary', flexShrink: 0 }}
                    >
                      {page.views} views · {page.unique_sessions} sess
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* Top Targets (PDF, DOI, Repo, Project) */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Top Clicks &amp; Interactions
            </Typography>
            {data.top_targets.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No click interactions recorded yet.
              </Typography>
            ) : (
              <Stack divider={<Divider />} spacing={1.25}>
                {data.top_targets.map((item) => (
                  <Box
                    key={`${item.site}:${item.event}:${item.target}`}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={EVENT_LABELS[item.event] ?? item.event}
                        size="small"
                        sx={{ fontSize: '0.68rem', height: 22 }}
                      />
                      <Typography variant="body2" noWrap>
                        {item.target}
                      </Typography>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: MONO_FONT_FAMILY, fontWeight: 600 }}
                    >
                      {item.count}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Activity Feed */}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
          Recent Activity
        </Typography>
        {data.recent_activity.length === 0 ? (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Activity events from your portfolio or blog will appear here in real time.
          </Typography>
        ) : (
          <Stack divider={<Divider />} spacing={1.25}>
            {data.recent_activity.map((ev, idx) => (
              <Box
                key={`${ev.created_at}-${ev.event}-${idx}`}
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={ev.site}
                    size="small"
                    variant="outlined"
                    sx={{ fontSize: '0.68rem', height: 22 }}
                  />
                  <Chip
                    label={EVENT_LABELS[ev.event] ?? ev.event}
                    size="small"
                    sx={{ fontSize: '0.68rem', height: 22 }}
                  />
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: MONO_FONT_FAMILY, fontSize: '0.78rem' }}
                  >
                    {ev.path}
                  </Typography>
                  {ev.target && (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      → {ev.target}
                    </Typography>
                  )}
                </Box>
                <Typography
                  variant="caption"
                  sx={{ fontFamily: MONO_FONT_FAMILY, color: 'text.secondary' }}
                >
                  {new Date(ev.created_at).toLocaleString()}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
};

export default WebsiteAnalyticsPanel;
