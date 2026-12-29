import { Close, SportsEsportsOutlined } from '@mui/icons-material';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';
import { usePrivacyPreferences } from '../../contexts/PrivacyPreferencesContext';
import { isNativeRuntime } from '../../platform/nativeRuntime';
import { createDebugger } from '../../utils/debug';

const debug = createDebugger('ChickenNinja');

const gameDocument = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'">
<link rel="stylesheet" href="/chicken-ninja/game.css">
<title>Chicken Ninja</title>
</head><body><script src="/chicken-ninja/game.js"></script></body></html>`;

interface Props {
  open: boolean;
  paused: boolean;
  completed: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export function ChickenNinja({ open, paused, completed, onOpen, onClose }: Props) {
  const { analyticsEnabled } = usePrivacyPreferences();
  const measured = useRef(new Set<string>());
  useEffect(() => {
    if (!analyticsEnabled || isNativeRuntime()) return;
    const event = completed
      ? 'Waiting room completed'
      : open
        ? 'Chicken Ninja opened'
        : 'Waiting room viewed';
    if (measured.current.has(event) || (completed && measured.current.size === 0)) return;
    measured.current.add(event);
    const opened = measured.current.has('Chicken Ninja opened');
    void import('@vercel/analytics')
      .then(({ track }) => track(event, completed ? { opened } : undefined))
      .catch(() => debug.warn('Optional analytics unavailable'));
  }, [analyticsEnabled, completed, open]);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (paused) frame.current?.contentWindow?.postMessage('pause', '*');
  }, [paused]);

  if (!open && completed) return null;
  if (!open)
    return (
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' } }}
        >
          <SportsEsportsOutlined color="primary" sx={{ fontSize: 40 }} />
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" component="h2">
              Chicken Ninja
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Swipe through the flock and dodge the bats in a 60-second round. The game pauses when
              your resume is ready.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            onClick={onOpen}
            aria-label="Play Chicken Ninja while you wait"
          >
            Play while you wait
          </Button>
        </Stack>
      </Paper>
    );
  return (
    <Box>
      <Box
        component="iframe"
        title="Chicken Ninja"
        ref={frame}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={gameDocument}
        sx={{
          display: 'block',
          width: '100%',
          height: 'clamp(300px, 54dvh, 580px)',
          border: 0,
          borderRadius: 3,
        }}
      />
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          mt: 1,
        }}
      >
        <Typography variant="caption" color="text.secondary">
          Scores stay in this game session.
        </Typography>
        <Button size="small" startIcon={<Close />} onClick={onClose}>
          Close game
        </Button>
      </Stack>
    </Box>
  );
}
