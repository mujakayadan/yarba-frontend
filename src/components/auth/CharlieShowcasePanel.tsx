import { Box, Chip, Divider, Paper, Stack, Typography, useTheme } from '@mui/material';
import type React from 'react';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../../theme/fonts';

interface CharlieShowcasePanelProps {
  mode: 'login' | 'register';
}

const CHARLIE_SKILLS = [
  'Confectionery R&D',
  'Factory Safety',
  'Quality Assurance',
  'Glass Elevator Ops',
];

export const CharlieShowcasePanel: React.FC<CharlieShowcasePanelProps> = ({ mode }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 2.5,
        p: { xs: 3, md: 4 },
        bgcolor: isDark ? '#23211D' : '#F3EFE6',
        borderRight: { md: '1px solid' },
        borderTop: { xs: '1px solid', md: 'none' },
        borderColor: 'divider',
      }}
    >
      <Box>
        <Typography
          sx={{
            fontFamily: MONO_FONT_FAMILY,
            fontSize: '0.6875rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'accent.main',
            mb: 0.75,
          }}
        >
          {mode === 'login'
            ? 'Sample Resume · Golden Ticket Edition'
            : 'Sample Cover Letter · Golden Ticket Edition'}
        </Typography>
        <Typography
          variant="h5"
          sx={{
            fontFamily: SERIF_FONT_FAMILY,
            color: 'text.primary',
            mb: 0.5,
          }}
        >
          {mode === 'login'
            ? 'Every achievement, tailored to the role.'
            : 'Paired cover letters, grounded in your story.'}
        </Typography>
      </Box>

      {/* Warm Archival Paper Document Sheet */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2.25, sm: 2.75 },
          borderRadius: 2,
          bgcolor: 'background.paper',
          borderColor: 'divider',
        }}
      >
        {mode === 'login' ? (
          <Stack spacing={1.5}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 1,
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT_FAMILY,
                    fontSize: '1.25rem',
                    fontWeight: 600,
                    lineHeight: 1.15,
                    color: 'text.primary',
                  }}
                >
                  Charlie Bucket
                </Typography>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT_FAMILY,
                    fontSize: '0.6875rem',
                    color: 'text.secondary',
                    mt: 0.25,
                  }}
                >
                  charlie@wonka.example · London, UK
                </Typography>
              </Box>
              <Chip
                label="98% Match"
                size="small"
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.65rem',
                  height: 22,
                  bgcolor: isDark ? 'rgba(224, 142, 69, 0.16)' : 'rgba(180, 83, 9, 0.10)',
                  color: 'accent.main',
                  fontWeight: 600,
                }}
              />
            </Box>

            <Divider />

            <Box>
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.625rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'accent.main',
                  mb: 0.5,
                }}
              >
                Summary
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.55 }}
              >
                Resourceful confectionery apprentice and fifth Golden Ticket recipient trusted to
                steward Wonka Industries&apos; experimental chocolate operations.
              </Typography>
            </Box>

            <Box>
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.625rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'accent.main',
                  mb: 0.5,
                }}
              >
                Experience
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 1,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  Chief Confectionery Successor
                </Typography>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT_FAMILY,
                    fontSize: '0.625rem',
                    color: 'text.secondary',
                  }}
                >
                  Wonka Factory
                </Typography>
              </Box>
              <Box
                component="ul"
                sx={{
                  m: 0,
                  mt: 0.5,
                  pl: 2,
                  color: 'text.secondary',
                  fontSize: '0.75rem',
                  lineHeight: 1.5,
                  '& li + li': { mt: 0.35 },
                }}
              >
                <li>
                  Completed full 14-wing factory audit with zero safety incidents across 5
                  finalists.
                </li>
                <li>
                  Preserved proprietary Everlasting Gobstopper formula under high-pressure review.
                </li>
              </Box>
            </Box>

            <Box>
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.625rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'accent.main',
                  mb: 0.75,
                }}
              >
                Selected Skills
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                {CHARLIE_SKILLS.map((skill) => (
                  <Chip
                    key={skill}
                    label={skill}
                    size="small"
                    variant="outlined"
                    sx={{ fontSize: '0.6875rem', height: 22 }}
                  />
                ))}
              </Box>
            </Box>
          </Stack>
        ) : (
          <Stack spacing={1.5}>
            <Box>
              <Typography
                sx={{
                  fontFamily: SERIF_FONT_FAMILY,
                  fontSize: '1.1875rem',
                  fontWeight: 600,
                  lineHeight: 1.2,
                  color: 'text.primary',
                }}
              >
                Charlie Bucket
              </Typography>
              <Typography
                sx={{
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: '0.65rem',
                  color: 'text.secondary',
                  mt: 0.25,
                }}
              >
                To: Mr. Willy Wonka · Wonka Chocolate Factory
              </Typography>
            </Box>

            <Divider />

            <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 500 }}>
              Dear Mr. Wonka,
            </Typography>

            <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
              Ever since unwrapping the fifth Golden Ticket, I have admired how Wonka Industries
              pairs fearless invention with genuine craft. Touring the Chocolate Room and Inventing
              Room confirmed that extraordinary products require both imagination and discipline.
            </Typography>

            <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
              As the only tour finalist to follow every safety instruction—and someone who cares
              deeply about the people behind the work—I would be honored to help steward the
              factory&apos;s next chapter.
            </Typography>

            <Box sx={{ pt: 0.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                Warmly,
              </Typography>
              <Typography
                sx={{
                  fontFamily: SERIF_FONT_FAMILY,
                  fontStyle: 'italic',
                  fontSize: '1rem',
                  color: 'accent.main',
                  mt: 0.25,
                }}
              >
                Charlie Bucket
              </Typography>
            </Box>
          </Stack>
        )}
      </Paper>

      <Typography
        sx={{
          fontFamily: MONO_FONT_FAMILY,
          fontSize: '0.6875rem',
          color: 'text.secondary',
        }}
      >
        Portfolio-first · Tailored in seconds · Exported to LaTeX PDF
      </Typography>
    </Box>
  );
};
