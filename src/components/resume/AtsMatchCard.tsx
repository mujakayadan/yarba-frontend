import {
  ExpandMore as ExpandMoreIcon,
  CheckCircleOutlined as MatchedIcon,
  WarningAmber as MissingIcon,
  TrendingUp as ScoreIcon,
} from '@mui/icons-material';
import {
  Box,
  Chip,
  Collapse,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import type { ResumeMatchAnalysis } from '../../types/models';

interface AtsMatchCardProps {
  matchAnalysis: ResumeMatchAnalysis;
  defaultExpanded?: boolean;
}

const getScoreColor = (score: number): 'success' | 'warning' | 'error' => {
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'error';
};

export const AtsMatchCard: React.FC<AtsMatchCardProps> = ({
  matchAnalysis,
  defaultExpanded = true,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const clampedScore = Math.max(0, Math.min(100, Math.round(matchAnalysis.score)));
  const scoreColor = getScoreColor(clampedScore);
  const matchedKeywords = matchAnalysis.matched_keywords ?? [];
  const missingSkills = matchAnalysis.missing_skills ?? [];
  const tailoringNotes = matchAnalysis.tailoring_notes ?? [];

  return (
    <Paper
      elevation={0}
      sx={{ mb: 3, p: 2, bgcolor: 'grey.50', border: 1, borderColor: 'divider' }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <ScoreIcon color={scoreColor} fontSize="small" />
          <Typography variant="h6" component="div" color="primary">
            ATS Match Analysis
          </Typography>
          <Chip label={`${clampedScore}% Match`} color={scoreColor} size="small" variant="filled" />
        </Box>
        <IconButton
          size="small"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse ATS match analysis' : 'Expand ATS match analysis'}
          onClick={() => setExpanded((prev) => !prev)}
          sx={{
            '& .MuiSvgIcon-root': {
              transform: expanded ? 'rotate(180deg)' : 'none',
              transition: (theme) =>
                theme.transitions.create('transform', {
                  duration: theme.transitions.duration.shorter,
                }),
            },
          }}
        >
          <ExpandMoreIcon />
        </IconButton>
      </Box>

      <LinearProgress
        aria-label="ATS match score"
        variant="determinate"
        value={clampedScore}
        color={scoreColor}
        sx={{ mt: 1.5, height: 8, borderRadius: 1 }}
      />

      <Collapse in={expanded} unmountOnExit>
        <Divider sx={{ my: 2 }} />
        <Stack spacing={2}>
          <Box>
            <Stack direction="row" spacing={0.75} sx={{ mb: 1, alignItems: 'center' }}>
              <MatchedIcon color="success" fontSize="small" />
              <Typography variant="subtitle2">Matched Keywords</Typography>
            </Stack>
            {matchedKeywords.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {matchedKeywords.map((keyword) => (
                  <Chip
                    key={keyword}
                    label={keyword}
                    size="small"
                    color="success"
                    variant="outlined"
                  />
                ))}
              </Box>
            ) : (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No matched keywords recorded.
              </Typography>
            )}
          </Box>

          <Box>
            <Stack direction="row" spacing={0.75} sx={{ mb: 1, alignItems: 'center' }}>
              <MissingIcon color="warning" fontSize="small" />
              <Typography variant="subtitle2">Missing Skills</Typography>
            </Stack>
            {missingSkills.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {missingSkills.map((skill) => (
                  <Chip key={skill} label={skill} size="small" color="warning" variant="outlined" />
                ))}
              </Box>
            ) : (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No missing skills flagged.
              </Typography>
            )}
          </Box>

          {tailoringNotes.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.75 }}>
                Tailoring Notes
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {tailoringNotes.map((note) => (
                  <Typography key={note} component="li" variant="body2" sx={{ mb: 0.5 }}>
                    {note}
                  </Typography>
                ))}
              </Box>
            </Box>
          )}
        </Stack>
      </Collapse>
    </Paper>
  );
};
