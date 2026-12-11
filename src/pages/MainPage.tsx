import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { Box, Button, Divider, Stack, Typography, useTheme } from '@mui/material';
import type React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../theme/fonts';

const WORKFLOW_STEPS = [
  {
    index: '01',
    title: 'Import your truth',
    description:
      'Upload existing resumes, CVs, or academic transcripts—or add custom sections directly. Every skill, project, and role lives in one structured portfolio.',
  },
  {
    index: '02',
    title: 'Tailor to any role',
    description:
      'Paste a job description and Yarba selects the most relevant experiences and competencies from your real background—never fabricated filler.',
  },
  {
    index: '03',
    title: 'Ship & track',
    description:
      'Export publication-grade LaTeX PDFs, generate matching cover letters, publish a clean personal site, and track every application in one workspace.',
  },
];

const CAPABILITIES = [
  {
    kicker: 'RESUMES',
    title: 'Grounded in your portfolio',
    description:
      'Flexible custom sections adapt to engineering, academia, healthcare, design, or operations—never locked into rigid templates.',
  },
  {
    kicker: 'COVER LETTERS',
    title: 'Paired with each application',
    description:
      'Generate focused, authentic letters drawn directly from the tailored resume and role requirements in seconds.',
  },
  {
    kicker: 'PORTFOLIO & SITE',
    title: 'One source of record',
    description:
      'Update your experience once and reuse it across resumes, cover letters, and your public portfolio website.',
  },
];

const MainPage: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ pb: { xs: 4, md: 8 } }}>
      {/* Editorial Hero */}
      <Box
        component="section"
        sx={{
          pt: { xs: 4, sm: 7, md: 9 },
          pb: { xs: 6, md: 8 },
          maxWidth: 780,
        }}
      >
        <Typography
          sx={{
            fontFamily: MONO_FONT_FAMILY,
            fontSize: '0.75rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'accent.main',
            mb: 2,
          }}
        >
          Career Workspace · Portfolio-First
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontFamily: SERIF_FONT_FAMILY,
            fontWeight: 500,
            fontSize: { xs: '2.5rem', sm: '3.5rem', md: '4.125rem' },
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: 'text.primary',
            mb: 3,
          }}
        >
          Your career,{' '}
          <Box component="span" sx={{ fontStyle: 'italic', color: 'accent.main' }}>
            faithfully
          </Box>{' '}
          told.
        </Typography>

        <Typography
          sx={{
            fontSize: { xs: '1.0625rem', sm: '1.1875rem' },
            lineHeight: 1.65,
            color: 'text.secondary',
            maxWidth: 620,
            mb: 4,
          }}
        >
          We do not generate fake resumes. Maintain one living portfolio of your real work,
          education, and projects—then let Yarba select the strongest evidence for every role you
          pursue.
        </Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' } }}
        >
          <Button
            component={RouterLink}
            to="/register"
            variant="contained"
            size="large"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            sx={{ px: 3, py: 1.25 }}
          >
            Create your account
          </Button>
          <Button
            component={RouterLink}
            to="/login"
            variant="outlined"
            size="large"
            sx={{ px: 3, py: 1.25 }}
          >
            Sign in
          </Button>
        </Stack>
      </Box>

      <Divider />

      {/* How It Works */}
      <Box component="section" sx={{ py: { xs: 5, md: 7 } }}>
        <Typography
          sx={{
            fontFamily: MONO_FONT_FAMILY,
            fontSize: '0.75rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'text.secondary',
            mb: 1.5,
          }}
        >
          How Yarba Works
        </Typography>
        <Typography
          component="h2"
          variant="h2"
          sx={{ mb: { xs: 3, md: 5 }, maxWidth: 640, fontSize: { xs: '1.75rem', sm: '2.25rem' } }}
        >
          One honest record, tailored cleanly for every opportunity.
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: { xs: 3, md: 4 },
          }}
        >
          {WORKFLOW_STEPS.map((step) => (
            <Box
              key={step.index}
              sx={{
                pt: 2.5,
                borderTop: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.8125rem',
                  color: 'accent.main',
                  mb: 1.25,
                }}
              >
                {step.index}
              </Typography>
              <Typography component="h3" variant="h5" sx={{ mb: 1, color: 'text.primary' }}>
                {step.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
                {step.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Divider />

      {/* Capabilities */}
      <Box component="section" sx={{ py: { xs: 5, md: 7 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 2.5,
          }}
        >
          {CAPABILITIES.map((item) => (
            <Box
              key={item.kicker}
              sx={{
                p: 3,
                borderRadius: 2.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.7rem',
                  letterSpacing: '0.1em',
                  color: 'text.secondary',
                  mb: 1.5,
                }}
              >
                {item.kicker}
              </Typography>
              <Typography component="h3" variant="h5" sx={{ mb: 1.25, color: 'text.primary' }}>
                {item.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
                {item.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Closing CTA */}
      <Box
        component="section"
        sx={{
          mt: 2,
          p: { xs: 3.5, sm: 5 },
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: isDark ? '#262420' : '#F3EFE6',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 3,
        }}
      >
        <Box sx={{ maxWidth: 560 }}>
          <Typography
            component="h2"
            variant="h3"
            sx={{ mb: 1, fontSize: { xs: '1.625rem', sm: '2rem' } }}
          >
            Ready to build from your real work?
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            Start with your portfolio or upload your existing documents—your first tailored resume
            takes minutes.
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/register"
          variant="contained"
          size="large"
          endIcon={<ArrowForwardIcon fontSize="small" />}
          sx={{ flexShrink: 0, px: 3, py: 1.25 }}
        >
          Get started
        </Button>
      </Box>
    </Box>
  );
};

export default MainPage;
