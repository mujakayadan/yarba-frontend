import { GitHub as GitHubIcon, OpenInNew as OpenInNewIcon } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { type GitHubImportCandidate, importGitHubRepos } from '../../services/portfolioService';
import { extractApiErrorMessage } from '../../utils/apiErrors';

interface GitHubImportDialogProps {
  open: boolean;
  onClose: () => void;
  defaultGithub?: string;
  onImportSelected: (candidates: GitHubImportCandidate[]) => void;
}

export const GitHubImportDialog: React.FC<GitHubImportDialogProps> = ({
  open,
  onClose,
  defaultGithub = '',
  onImportSelected,
}) => {
  const [githubInput, setGithubInput] = useState(defaultGithub);
  const [maxRepos, setMaxRepos] = useState('6');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedLogin, setResolvedLogin] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<GitHubImportCandidate[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      setGithubInput((prev) => prev || defaultGithub);
      setError(null);
    }
  }, [open, defaultGithub]);

  const selectedCandidates = useMemo(
    () => candidates.filter((candidate) => selectedKeys.has(candidate.source_key)),
    [candidates, selectedKeys]
  );

  const handleFetch = async () => {
    const trimmed = githubInput.trim();
    if (!trimmed) {
      setError('Enter a GitHub username or profile URL.');
      return;
    }

    const parsedMax = Number(maxRepos);
    const boundedMax = Number.isInteger(parsedMax) ? Math.max(1, Math.min(15, parsedMax)) : 6;

    setLoading(true);
    setError(null);
    try {
      const response = await importGitHubRepos({
        github_username_or_url: trimmed,
        max_repos: boundedMax,
        apply: false,
      });
      setResolvedLogin(response.login);
      setCandidates(response.candidates);
      setSelectedKeys(new Set(response.candidates.map((c) => c.source_key)));
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to fetch GitHub repositories.'));
      setCandidates([]);
      setSelectedKeys(new Set());
    } finally {
      setLoading(false);
    }
  };

  const toggleCandidate = (sourceKey: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(sourceKey)) {
        next.delete(sourceKey);
      } else {
        next.add(sourceKey);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedKeys.size === candidates.length) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(candidates.map((c) => c.source_key)));
    }
  };

  const handleImport = () => {
    if (selectedCandidates.length === 0) {
      return;
    }
    onImportSelected(selectedCandidates);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <GitHubIcon fontSize="small" />
          <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
            Import Projects from GitHub
          </Typography>
        </Stack>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Fetch your public repositories and draft rubric-compliant project bullets before merging
          them into your editor.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'flex-start' } }}
          >
            <TextField
              label="GitHub username or URL"
              value={githubInput}
              onChange={(e) => setGithubInput(e.target.value)}
              placeholder="e.g. octocat or https://github.com/octocat"
              fullWidth
              size="small"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleFetch();
                }
              }}
            />
            <TextField
              label="Max repos"
              type="number"
              value={maxRepos}
              onChange={(e) => setMaxRepos(e.target.value)}
              size="small"
              slotProps={{ htmlInput: { min: 1, max: 15 } }}
              sx={{ width: { xs: '100%', sm: 120 }, flexShrink: 0 }}
            />
            <Button
              variant="contained"
              onClick={() => void handleFetch()}
              disabled={loading || !githubInput.trim()}
              startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <GitHubIcon />}
              sx={{ flexShrink: 0, minHeight: 40 }}
            >
              {loading ? 'Fetching...' : 'Fetch Repos'}
            </Button>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          {loading && (
            <Stack spacing={1.5} sx={{ py: 4, alignItems: 'center' }}>
              <CircularProgress size={28} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Reading repositories and drafting rubric-compliant project entries...
              </Typography>
            </Stack>
          )}

          {!loading && resolvedLogin && candidates.length === 0 && !error && (
            <Alert severity="info">
              No eligible public non-fork repositories were found for @{resolvedLogin}.
            </Alert>
          )}

          {!loading && candidates.length > 0 && (
            <Box>
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Drafted projects for @{resolvedLogin} ({selectedCandidates.length} of{' '}
                  {candidates.length} selected)
                </Typography>
                <Button size="small" onClick={toggleAll}>
                  {selectedKeys.size === candidates.length ? 'Deselect all' : 'Select all'}
                </Button>
              </Stack>

              <Stack spacing={1.5}>
                {candidates.map((candidate) => {
                  const checked = selectedKeys.has(candidate.source_key);
                  return (
                    <Paper
                      key={candidate.source_key}
                      variant="outlined"
                      onClick={() => toggleCandidate(candidate.source_key)}
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        cursor: 'pointer',
                        borderColor: checked ? 'primary.main' : 'divider',
                        transition: 'border-color 150ms ease',
                      }}
                    >
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                        <Checkbox
                          size="small"
                          checked={checked}
                          onChange={() => toggleCandidate(candidate.source_key)}
                          onClick={(e) => e.stopPropagation()}
                          sx={{ mt: -0.5, ml: -0.5 }}
                          slotProps={{ input: { 'aria-label': `Select ${candidate.title}` } }}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack
                            direction="row"
                            spacing={1}
                            useFlexGap
                            sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}
                          >
                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                              {candidate.title}
                            </Typography>
                            {candidate.already_exists && (
                              <Chip
                                size="small"
                                label="Update existing"
                                color="warning"
                                variant="outlined"
                              />
                            )}
                            <Chip
                              size="small"
                              label={`Score ${candidate.bullet_audit.score}/100`}
                              color={
                                candidate.bullet_audit.score >= 85
                                  ? 'success'
                                  : candidate.bullet_audit.score >= 65
                                    ? 'warning'
                                    : 'error'
                              }
                              variant="outlined"
                            />
                            {candidate.period && (
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {candidate.period}
                              </Typography>
                            )}
                          </Stack>

                          {(candidate.meta || candidate.url) && (
                            <Stack
                              direction="row"
                              spacing={1.5}
                              useFlexGap
                              sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 1 }}
                            >
                              {candidate.meta && (
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                  {candidate.meta}
                                </Typography>
                              )}
                              {candidate.url && (
                                <Link
                                  href={candidate.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  variant="caption"
                                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}
                                >
                                  View repo
                                  <OpenInNewIcon sx={{ fontSize: 12 }} />
                                </Link>
                              )}
                            </Stack>
                          )}

                          <Stack spacing={0.5}>
                            {candidate.bullets.map((bullet) => (
                              <Typography key={`${candidate.source_key}-${bullet}`} variant="body2">
                                • {bullet}
                              </Typography>
                            ))}
                          </Stack>
                        </Box>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Selected projects will merge into your Projects section; click Save Changes when ready.
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleImport}
            disabled={selectedCandidates.length === 0}
          >
            {selectedCandidates.length > 0
              ? `Import ${selectedCandidates.length} ${selectedCandidates.length === 1 ? 'Project' : 'Projects'}`
              : 'Import Selected'}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
