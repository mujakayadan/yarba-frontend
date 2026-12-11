import {
  CheckCircle as CompleteIcon,
  ExpandMore as ExpandMoreIcon,
  RadioButtonUnchecked as IncompleteIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Collapse,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import type React from 'react';
import { useState } from 'react';
import { MONO_FONT_FAMILY } from '../../theme/fonts';

export interface GettingStartedItem {
  label: string;
  description: string;
  complete: boolean;
  action: string;
  path: string;
}

interface GettingStartedCardProps {
  items: GettingStartedItem[];
  onNavigate: (path: string) => void;
}

const REVIEW_ACTION = 'Review';

export const GettingStartedCard: React.FC<GettingStartedCardProps> = ({ items, onNavigate }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [expanded, setExpanded] = useState(false);
  const completedCount = items.filter((item) => item.complete).length;
  const nextItem = items.find((item) => !item.complete);

  if (!nextItem) {
    return null;
  }

  const progress = (completedCount / items.length) * 100;
  const progressLabel = `${completedCount} of ${items.length} complete`;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        mb: 3.5,
        bgcolor: isDark ? '#262420' : '#F3EFE6',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
            Get started
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontFamily: MONO_FONT_FAMILY, color: 'text.secondary' }}
          >
            {progressLabel}
          </Typography>
        </Box>
        <IconButton
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse setup steps' : 'Expand setup steps'}
          onClick={() => setExpanded((open) => !open)}
          size="small"
          sx={{
            mt: -0.5,
            '& .MuiSvgIcon-root': {
              transform: expanded ? 'rotate(180deg)' : 'none',
              transition: (t) =>
                t.transitions.create('transform', {
                  duration: t.transitions.duration.shorter,
                }),
            },
          }}
        >
          <ExpandMoreIcon />
        </IconButton>
      </Box>

      <LinearProgress
        aria-label="Setup progress"
        variant="determinate"
        value={progress}
        sx={{ mt: 1.5, height: 5 }}
      />

      <Collapse in={!expanded} unmountOnExit>
        <Box
          sx={{
            mt: 2,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600 }}>{nextItem.label}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {nextItem.description}
            </Typography>
          </Box>
          <Button
            variant="contained"
            onClick={() => onNavigate(nextItem.path)}
            sx={{ width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}
          >
            {nextItem.action}
          </Button>
        </Box>
      </Collapse>

      <Collapse in={expanded} unmountOnExit>
        <Stack sx={{ mt: 1.5 }} spacing={0.5}>
          {items.map((item) => (
            <Box
              key={item.label}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minHeight: 44,
              }}
            >
              {item.complete ? (
                <CompleteIcon color="success" fontSize="small" aria-label="Complete" />
              ) : (
                <IncompleteIcon color="disabled" fontSize="small" aria-label="Not complete" />
              )}
              <Typography sx={{ flex: 1, minWidth: 0 }} noWrap title={item.label}>
                {item.label}
              </Typography>
              <Button
                size="small"
                variant={item.complete ? 'text' : 'outlined'}
                aria-label={item.complete ? `${REVIEW_ACTION} ${item.label}` : item.action}
                onClick={() => onNavigate(item.path)}
              >
                {item.complete ? REVIEW_ACTION : item.action}
              </Button>
            </Box>
          ))}
        </Stack>
      </Collapse>
    </Paper>
  );
};
