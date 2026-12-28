import {
  AutoFixHigh as AutoFixHighIcon,
  CheckCircleOutlined as CheckCircleIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  auditPortfolioBullets,
  type BulletIssue,
  type BulletIssueKind,
  type EntryAuditResult,
  type PolishBulletsResponse,
  type PortfolioBulletAuditResponse,
  polishPortfolioBullets,
  type SectionAuditResult,
} from '../../services/portfolioService';
import type { PortfolioSection } from '../../types/portfolio';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const ISSUE_CHIP_LABELS: Record<BulletIssueKind, string> = {
  too_long: 'Too long',
  too_short: 'Too short',
  multi_sentence: 'Multi-sentence',
  weak_verb: 'Weak verb',
  fluff: 'Fluff',
  low_specificity: 'No metric',
  formatting: 'Formatting',
  broken_grammar: 'Grammar',
  duplicate: 'Duplicate',
  entry_bullet_count: 'Bullet count',
};

const getIssueChipLabel = (kind: string): string =>
  ISSUE_CHIP_LABELS[kind as BulletIssueKind] ?? kind.replace(/_/g, ' ');

const getIssueChipColor = (severity: BulletIssue['severity']): 'error' | 'warning' | 'info' => {
  if (severity === 'error') return 'error';
  if (severity === 'warning') return 'warning';
  return 'info';
};

const getScoreColor = (score: number): 'success' | 'warning' | 'error' => {
  if (score >= 85) return 'success';
  if (score >= 65) return 'warning';
  return 'error';
};

interface BulletAuditDialogProps {
  open: boolean;
  onClose: () => void;
  sections: PortfolioSection[];
  onApplyPolishedBullets: (
    sectionId: string,
    entryIndex: number,
    polishedBullets: string[]
  ) => void;
}

const getEntryKey = (sectionId: string, entryIndex: number): string =>
  `${sectionId}::${entryIndex}`;

export const BulletAuditDialog: React.FC<BulletAuditDialogProps> = ({
  open,
  onClose,
  sections,
  onApplyPolishedBullets,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PortfolioBulletAuditResponse | null>(null);
  const [polishingKey, setPolishingKey] = useState<string | null>(null);
  const [polishError, setPolishError] = useState<Record<string, string>>({});
  const [polishPreviews, setPolishPreviews] = useState<Record<string, PolishBulletsResponse>>({});
  const [appliedKeys, setAppliedKeys] = useState<Record<string, boolean>>({});

  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const wasOpenRef = useRef(false);

  const runAudit = useCallback(async (targetSections: PortfolioSection[]) => {
    setLoading(true);
    setError(null);
    setPolishPreviews({});
    setPolishError({});
    setAppliedKeys({});
    try {
      const data = await auditPortfolioBullets(targetSections);
      setReport(data);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, 'Failed to audit portfolio bullets.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      void runAudit(sectionsRef.current);
    }
    wasOpenRef.current = open;
  }, [open, runAudit]);

  const handlePolishEntry = async (section: SectionAuditResult, entry: EntryAuditResult) => {
    const key = getEntryKey(section.section_id, entry.entry_index);
    const sourceSection = sections.find((s) => s.id === section.section_id);
    const sourceEntry = sourceSection?.entries[entry.entry_index];
    const bullets =
      sourceEntry && sourceEntry.bullets.length > 0
        ? sourceEntry.bullets
        : entry.bullets.map((b) => b.text);

    if (bullets.length === 0) {
      return;
    }

    const contextParts = [
      sourceEntry?.subtitle,
      sourceEntry?.description,
      sourceEntry?.meta,
    ].filter((part): part is string => Boolean(part?.trim()));

    setPolishingKey(key);
    setPolishError((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      const result = await polishPortfolioBullets({
        entry_title: entry.title || section.title,
        bullets,
        context: contextParts.length > 0 ? contextParts.join(' · ') : null,
      });
      setPolishPreviews((prev) => ({ ...prev, [key]: result }));
    } catch (err: unknown) {
      setPolishError((prev) => ({
        ...prev,
        [key]: extractApiErrorMessage(err, 'Failed to polish bullets with rubric.'),
      }));
    } finally {
      setPolishingKey(null);
    }
  };

  const handleApply = (sectionId: string, entryIndex: number) => {
    const key = getEntryKey(sectionId, entryIndex);
    const preview = polishPreviews[key];
    if (!preview) {
      return;
    }
    onApplyPolishedBullets(sectionId, entryIndex, preview.polished_bullets);
    setAppliedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const flaggedSections = (report?.sections ?? [])
    .map((section) => ({
      ...section,
      flaggedEntries: section.entries.filter(
        (entry) =>
          entry.issues.length > 0 || entry.bullets.some((bullet) => bullet.issues.length > 0)
      ),
    }))
    .filter((section) => section.flaggedEntries.length > 0);

  const issueBreakdownEntries = Object.entries(report?.issue_counts ?? {}).filter(
    ([, count]) => count > 0
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Box>
            <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
              Portfolio Bullet Audit
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
              Deterministic XYZ rubric check for clarity, strong verbs, specificity, and length.
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => void runAudit(sections)}
            disabled={loading}
          >
            Re-run
          </Button>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        {loading && (
          <Stack spacing={2} sx={{ py: 6, alignItems: 'center' }}>
            <CircularProgress size={32} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Auditing portfolio bullets against the XYZ rubric...
            </Typography>
          </Stack>
        )}

        {!loading && error && <Alert severity="error">{error}</Alert>}

        {!loading && !error && report && (
          <Stack spacing={3}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 1.5 }}
              >
                <Box>
                  <Typography
                    variant="overline"
                    sx={{ color: 'text.secondary', letterSpacing: 0.8 }}
                  >
                    Portfolio Health Score
                  </Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'baseline' }}>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      {report.overall_score}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      / 100 · {report.total_bullets}{' '}
                      {report.total_bullets === 1 ? 'bullet' : 'bullets'} · {report.total_issues}{' '}
                      {report.total_issues === 1 ? 'issue' : 'issues'}
                    </Typography>
                  </Stack>
                </Box>
                <Chip
                  label={
                    report.overall_score >= 85
                      ? 'Strong'
                      : report.overall_score >= 65
                        ? 'Needs polish'
                        : 'Needs attention'
                  }
                  color={getScoreColor(report.overall_score)}
                  variant="outlined"
                />
              </Stack>

              <LinearProgress
                variant="determinate"
                value={Math.max(0, Math.min(100, report.overall_score))}
                color={getScoreColor(report.overall_score)}
                sx={{ height: 8, borderRadius: 4, mb: issueBreakdownEntries.length > 0 ? 2 : 0 }}
              />

              {issueBreakdownEntries.length > 0 && (
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {issueBreakdownEntries.map(([kind, count]) => (
                    <Chip
                      key={kind}
                      size="small"
                      variant="outlined"
                      label={`${getIssueChipLabel(kind)}: ${count}`}
                    />
                  ))}
                </Stack>
              )}
            </Paper>

            {flaggedSections.length === 0 ? (
              <Paper
                variant="outlined"
                sx={{ p: 4, borderRadius: 2, textAlign: 'center', bgcolor: 'action.hover' }}
              >
                <CheckCircleIcon color="success" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  All bullets pass the rubric
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  No flagged bullets were found across your current portfolio sections.
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={2.5}>
                {flaggedSections.map((section) => (
                  <Box key={section.section_id}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.secondary',
                        mb: 1,
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                      }}
                    >
                      {section.title}
                    </Typography>
                    <Stack spacing={2}>
                      {section.flaggedEntries.map((entry) => {
                        const key = getEntryKey(section.section_id, entry.entry_index);
                        const preview = polishPreviews[key];
                        const isPolishing = polishingKey === key;
                        const isApplied = Boolean(appliedKeys[key]);
                        const entryPolishError = polishError[key];
                        const flaggedBullets = entry.bullets.filter((b) => b.issues.length > 0);
                        const scoreDelta = preview ? preview.after_score - preview.before_score : 0;

                        return (
                          <Paper key={key} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                            <Stack
                              direction={{ xs: 'column', sm: 'row' }}
                              spacing={1.5}
                              sx={{
                                justifyContent: 'space-between',
                                alignItems: { sm: 'center' },
                                mb: 1.5,
                              }}
                            >
                              <Box sx={{ minWidth: 0 }}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  useFlexGap
                                  sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                >
                                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                    {entry.title || 'Untitled entry'}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={`Score ${entry.score}/100`}
                                    color={getScoreColor(entry.score)}
                                    variant="outlined"
                                  />
                                  {isApplied && (
                                    <Chip
                                      size="small"
                                      label="Applied to editor"
                                      color="success"
                                      icon={<CheckCircleIcon />}
                                    />
                                  )}
                                </Stack>
                                {entry.subtitle && (
                                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                    {entry.subtitle}
                                  </Typography>
                                )}
                              </Box>

                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={
                                  isPolishing ? (
                                    <CircularProgress size={14} color="inherit" />
                                  ) : (
                                    <AutoFixHighIcon />
                                  )
                                }
                                onClick={() => void handlePolishEntry(section, entry)}
                                disabled={isPolishing || entry.bullet_count === 0}
                                sx={{ flexShrink: 0 }}
                              >
                                {isPolishing ? 'Polishing...' : 'Polish with Rubric'}
                              </Button>
                            </Stack>

                            {entry.issues.length > 0 && (
                              <Stack
                                direction="row"
                                spacing={0.75}
                                useFlexGap
                                sx={{ flexWrap: 'wrap', mb: 1.5 }}
                              >
                                {entry.issues.map((issue) => (
                                  <Tooltip
                                    key={`${issue.kind}-${issue.message}-${issue.match ?? ''}`}
                                    title={issue.message}
                                  >
                                    <Chip
                                      size="small"
                                      label={getIssueChipLabel(issue.kind)}
                                      color={getIssueChipColor(issue.severity)}
                                      variant="outlined"
                                    />
                                  </Tooltip>
                                ))}
                              </Stack>
                            )}

                            <Stack spacing={1.25} divider={<Divider flexItem />}>
                              {flaggedBullets.map((bullet) => (
                                <Box key={bullet.index}>
                                  <Typography variant="body2" sx={{ mb: 0.75 }}>
                                    • {bullet.text}
                                  </Typography>
                                  <Stack
                                    direction="row"
                                    spacing={0.5}
                                    useFlexGap
                                    sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                                  >
                                    <Typography
                                      variant="caption"
                                      sx={{ color: 'text.secondary', mr: 0.5 }}
                                    >
                                      {bullet.word_count} words
                                    </Typography>
                                    {bullet.issues.map((issue) => (
                                      <Tooltip
                                        key={`${issue.kind}-${issue.message}-${issue.match ?? ''}`}
                                        title={issue.message}
                                      >
                                        <Chip
                                          size="small"
                                          label={getIssueChipLabel(issue.kind)}
                                          color={getIssueChipColor(issue.severity)}
                                          variant="outlined"
                                          sx={{ height: 22, fontSize: '0.72rem' }}
                                        />
                                      </Tooltip>
                                    ))}
                                  </Stack>
                                </Box>
                              ))}
                            </Stack>

                            {entryPolishError && (
                              <Alert severity="error" sx={{ mt: 1.5 }}>
                                {entryPolishError}
                              </Alert>
                            )}

                            {preview && (
                              <Box
                                sx={{
                                  mt: 2,
                                  pt: 2,
                                  borderTop: '1px dashed',
                                  borderColor: 'divider',
                                }}
                              >
                                <Stack
                                  direction={{ xs: 'column', sm: 'row' }}
                                  spacing={1}
                                  sx={{
                                    justifyContent: 'space-between',
                                    alignItems: { sm: 'center' },
                                    mb: 1.5,
                                  }}
                                >
                                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                      Rubric Polish Preview
                                    </Typography>
                                    <Chip
                                      size="small"
                                      color={scoreDelta >= 0 ? 'success' : 'warning'}
                                      label={`${preview.before_score} → ${preview.after_score} (${scoreDelta >= 0 ? '+' : ''}${scoreDelta})`}
                                    />
                                  </Stack>
                                  <Stack direction="row" spacing={1}>
                                    <Button
                                      size="small"
                                      variant="text"
                                      onClick={() =>
                                        setPolishPreviews((prev) => {
                                          const next = { ...prev };
                                          delete next[key];
                                          return next;
                                        })
                                      }
                                    >
                                      Dismiss
                                    </Button>
                                    <Button
                                      size="small"
                                      variant="contained"
                                      onClick={() =>
                                        handleApply(section.section_id, entry.entry_index)
                                      }
                                      disabled={isApplied}
                                    >
                                      {isApplied ? 'Applied' : 'Apply to Editor'}
                                    </Button>
                                  </Stack>
                                </Stack>

                                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                                  <Paper
                                    variant="outlined"
                                    sx={{
                                      flex: 1,
                                      p: 1.5,
                                      borderRadius: 1.5,
                                      bgcolor: 'action.hover',
                                    }}
                                  >
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        fontWeight: 600,
                                        color: 'text.secondary',
                                        display: 'block',
                                        mb: 0.75,
                                      }}
                                    >
                                      Before
                                    </Typography>
                                    <Stack spacing={0.75}>
                                      {preview.original_bullets.map((bullet) => (
                                        <Typography
                                          key={`before-${bullet}`}
                                          variant="body2"
                                          sx={{ color: 'text.secondary' }}
                                        >
                                          • {bullet}
                                        </Typography>
                                      ))}
                                    </Stack>
                                  </Paper>

                                  <Paper
                                    variant="outlined"
                                    sx={{
                                      flex: 1,
                                      p: 1.5,
                                      borderRadius: 1.5,
                                      borderColor: 'success.light',
                                    }}
                                  >
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        fontWeight: 600,
                                        color: 'success.main',
                                        display: 'block',
                                        mb: 0.75,
                                      }}
                                    >
                                      After
                                    </Typography>
                                    <Stack spacing={0.75}>
                                      {preview.polished_bullets.map((bullet) => (
                                        <Typography key={`after-${bullet}`} variant="body2">
                                          • {bullet}
                                        </Typography>
                                      ))}
                                    </Stack>
                                  </Paper>
                                </Stack>
                              </Box>
                            )}
                          </Paper>
                        );
                      })}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};
