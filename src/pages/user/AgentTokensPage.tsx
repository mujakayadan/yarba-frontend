import {
  Add as AddIcon,
  Check as CheckIcon,
  ContentCopy as CopyIcon,
  ExpandMore as ExpandMoreIcon,
  VpnKey as KeyIcon,
  ShieldOutlined as ShieldIcon,
  Terminal as TerminalIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useAgentTokenMutations, useAgentTokens } from '../../hooks/useApplications';
import {
  AGENT_TOKEN_SCOPES,
  type AgentTokenInfo,
  type AgentTokenScope,
} from '../../types/application';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';

const MCP_ENDPOINT_URL = 'https://www.yarba.app/mcp';

function buildMcpConfigSnippet(tokenPlaceholder: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        yarba: {
          url: MCP_ENDPOINT_URL,
          headers: {
            Authorization: `Bearer ${tokenPlaceholder}`,
          },
        },
      },
    },
    null,
    2
  );
}

const DEFAULT_MCP_SNIPPET = buildMcpConfigSnippet('<YOUR_YARBA_AGENT_TOKEN>');

type ExpirationPreset = '7' | '30' | '60' | '90' | '365' | 'custom' | 'never';

const EXPIRATION_OPTIONS: readonly { value: ExpirationPreset; label: string }[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '60', label: '60 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '1 year (365 days)' },
  { value: 'custom', label: 'Custom...' },
  { value: 'never', label: 'No expiration (Never)' },
];

interface ScopeGroup {
  id: string;
  title: string;
  subtitle: string;
  sensitive?: boolean;
  scopes: readonly AgentTokenScope[];
}

const SCOPE_GROUPS: readonly ScopeGroup[] = [
  {
    id: 'profile',
    title: 'Portfolio & Profile',
    subtitle: 'Read personal details, life story, and read or upsert portfolio sections.',
    scopes: ['profiles:read', 'profiles:write', 'portfolios:write'],
  },
  {
    id: 'documents',
    title: 'Resumes & Cover Letters',
    subtitle: 'Read, tailor, fit pages, and compile LaTeX PDFs.',
    scopes: ['resumes:read', 'resumes:write', 'cover_letters:read', 'cover_letters:write'],
  },
  {
    id: 'applications',
    title: 'Applications & Jobs',
    subtitle: 'Extract job descriptions and read or update tracked applications.',
    scopes: ['applications:read', 'applications:write', 'jobs:extract'],
  },
  {
    id: 'sensitive',
    title: 'Sensitive Autofill Data',
    subtitle: 'Restricted EEO demographics and stored career-site credentials.',
    sensitive: true,
    scopes: ['applications:demographics:read', 'applications:credentials:read'],
  },
];

const MCP_ASSISTANT_SCOPES: readonly AgentTokenScope[] = [
  'profiles:read',
  'profiles:write',
  'portfolios:write',
  'resumes:read',
  'resumes:write',
  'cover_letters:read',
  'cover_letters:write',
  'applications:read',
];

const READ_ONLY_SCOPES: readonly AgentTokenScope[] = [
  'profiles:read',
  'resumes:read',
  'cover_letters:read',
  'applications:read',
];

const FULL_AUTOMATION_SCOPES: readonly AgentTokenScope[] = [
  'profiles:read',
  'profiles:write',
  'portfolios:write',
  'resumes:read',
  'resumes:write',
  'cover_letters:read',
  'cover_letters:write',
  'applications:read',
  'applications:write',
  'jobs:extract',
];

const ALL_SCOPES: readonly AgentTokenScope[] = AGENT_TOKEN_SCOPES.map((s) => s.value);

const SCOPE_META = new Map(AGENT_TOKEN_SCOPES.map((s) => [s.value, s]));

function computeExpiryDateLabel(preset: ExpirationPreset, customDays: string): string | null {
  if (preset === 'never') {
    return null;
  }
  const days = preset === 'custom' ? Number(customDays) : Number(preset);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    return null;
  }
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return target.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTokenExpiryBadge(token: AgentTokenInfo): {
  label: string;
  color: 'default' | 'warning' | 'error';
} {
  if (!token.expires_at) {
    return { label: 'Never expires', color: 'default' };
  }
  const expiresMs = new Date(token.expires_at).getTime();
  const diffDays = Math.ceil((expiresMs - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) {
    return { label: 'Expired', color: 'error' };
  }
  if (diffDays <= 14) {
    return { label: `Expires in ${diffDays}d`, color: 'warning' };
  }
  return {
    label: `Expires ${formatDate(token.expires_at)}`,
    color: 'default',
  };
}

const AgentTokensPage: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const { data: tokens = [], isLoading, isError } = useAgentTokens();
  const { createMutation, revokeMutation } = useAgentTokenMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [expirationPreset, setExpirationPreset] = useState<ExpirationPreset>('90');
  const [customDays, setCustomDays] = useState('180');
  const [selectedScopes, setSelectedScopes] = useState<AgentTokenScope[]>([
    ...MCP_ASSISTANT_SCOPES,
  ]);
  const [createdToken, setCreatedToken] = useState<{ label: string; rawToken: string } | null>(
    null
  );
  const [copiedKey, setCopiedKey] = useState<'token' | 'mcp' | 'snippet' | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; label: string } | null>(null);
  const [mcpGuideOpen, setMcpGuideOpen] = useState(false);

  const activeTokens = useMemo(() => tokens.filter((token) => token.is_active), [tokens]);
  const selectedSet = useMemo(() => new Set(selectedScopes), [selectedScopes]);
  const expiryDateLabel = useMemo(
    () => computeExpiryDateLabel(expirationPreset, customDays),
    [expirationPreset, customDays]
  );

  const toggleScope = (scope: AgentTokenScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope]
    );
  };

  const toggleGroup = (scopes: readonly AgentTokenScope[]) => {
    const allSelected = scopes.every((s) => selectedSet.has(s));
    if (allSelected) {
      const toRemove = new Set(scopes);
      setSelectedScopes((prev) => prev.filter((s) => !toRemove.has(s)));
    } else {
      setSelectedScopes((prev) => Array.from(new Set([...prev, ...scopes])));
    }
  };

  const resetCreateForm = () => {
    setLabel('');
    setExpirationPreset('90');
    setCustomDays('180');
    setSelectedScopes([...MCP_ASSISTANT_SCOPES]);
  };

  const copyText = async (text: string, key: 'token' | 'mcp' | 'snippet', message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showSuccess(message);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      showError('Failed to copy to clipboard');
    }
  };

  const handleCreate = async () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      showError('Token name is required');
      return;
    }
    if (selectedScopes.length === 0) {
      showError('Select at least one permission scope');
      return;
    }

    let expiresInDays: number | null;
    if (expirationPreset === 'never') {
      expiresInDays = null;
    } else {
      const parsed = expirationPreset === 'custom' ? Number(customDays) : Number(expirationPreset);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
        showError('Custom expiration must be between 1 and 365 days');
        return;
      }
      expiresInDays = parsed;
    }

    try {
      const created = await createMutation.mutateAsync({
        label: trimmedLabel,
        scopes: selectedScopes,
        expires_in_days: expiresInDays,
      });
      setCreateOpen(false);
      resetCreateForm();
      setCreatedToken({ label: created.label, rawToken: created.raw_token });
      showSuccess('Agent token generated');
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Failed to generate agent token'));
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) {
      return;
    }
    try {
      await revokeMutation.mutateAsync(revokeTarget.id);
      setRevokeTarget(null);
      showSuccess('Agent token revoked');
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Failed to revoke agent token'));
    }
  };

  if (isLoading) {
    return <PageLoadingState />;
  }

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 4, maxWidth: 960, mx: 'auto' }}>
      <ViewPageHeader
        title="Agent Access Tokens"
        action={
          <PagePrimaryButton startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Generate new token
          </PagePrimaryButton>
        }
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: -1.5, mb: 3 }}>
        Personal access tokens let MCP clients and automation agents act on your behalf within the
        scopes you grant.
      </Typography>

      {isError ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          Failed to load agent tokens.
        </Alert>
      ) : activeTokens.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, mb: 3, borderRadius: 2 }}>
          <EmptyState
            title="No active agent tokens"
            description="Generate a personal access token to connect Claude, Cursor, Antigravity, or your apply automation client."
            icon={<KeyIcon color="disabled" />}
          />
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <PagePrimaryButton startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
              Generate new token
            </PagePrimaryButton>
          </Box>
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ mb: 3, borderRadius: 2, overflow: 'hidden' }}>
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              bgcolor: 'action.hover',
              borderBottom: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Active tokens ({activeTokens.length})
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Tokens are shown only once at creation
            </Typography>
          </Box>
          <Stack divider={<Divider flexItem />}>
            {activeTokens.map((token) => {
              const expiry = getTokenExpiryBadge(token);
              return (
                <Box
                  key={token.id}
                  sx={{
                    px: 2.5,
                    py: 2,
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    gap: 2,
                  }}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      useFlexGap
                      sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.75 }}
                    >
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {token.label}
                      </Typography>
                      <Chip
                        label={expiry.label}
                        size="small"
                        color={expiry.color}
                        variant={expiry.color === 'default' ? 'outlined' : 'filled'}
                      />
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={0.5}
                      useFlexGap
                      sx={{ flexWrap: 'wrap', mb: 1 }}
                    >
                      {token.scopes.map((scope) => (
                        <Chip
                          key={scope}
                          label={scope}
                          size="small"
                          variant="outlined"
                          sx={{
                            fontFamily: 'monospace',
                            fontSize: '0.72rem',
                            height: 22,
                          }}
                        />
                      ))}
                    </Stack>

                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Created {formatDate(token.created_at)}
                      {' · '}
                      {token.last_used_at
                        ? `Last used ${formatDate(token.last_used_at, { withTime: true })}`
                        : 'Never used'}
                    </Typography>
                  </Box>

                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    onClick={() => setRevokeTarget({ id: token.id, label: token.label })}
                    aria-label={`Revoke ${token.label}`}
                    sx={{ flexShrink: 0 }}
                  >
                    Revoke
                  </Button>
                </Box>
              );
            })}
          </Stack>
        </Paper>
      )}

      <Paper variant="outlined" sx={{ mb: 3, borderRadius: 2, overflow: 'hidden' }}>
        <Box
          onClick={() => setMcpGuideOpen((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setMcpGuideOpen((prev) => !prev);
            }
          }}
          sx={{
            px: 2.5,
            py: 1.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
            <TerminalIcon fontSize="small" color="action" />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Connect AI Agents via MCP
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Streamable HTTP endpoint: <code>{MCP_ENDPOINT_URL}</code>
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={copiedKey === 'snippet' ? <CheckIcon /> : <CopyIcon />}
              onClick={(e) => {
                e.stopPropagation();
                void copyText(DEFAULT_MCP_SNIPPET, 'snippet', 'MCP config snippet copied');
              }}
            >
              {copiedKey === 'snippet' ? 'Copied' : 'Copy Config'}
            </Button>
            <ExpandMoreIcon
              fontSize="small"
              sx={{
                transform: mcpGuideOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 150ms ease',
                color: 'text.secondary',
              }}
            />
          </Stack>
        </Box>
        <Collapse in={mcpGuideOpen}>
          <Divider />
          <Box sx={{ p: 2.5 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
              Add this to your MCP client (Claude Desktop, Cursor, Antigravity, or any Streamable
              HTTP MCP host) and replace the placeholder with a generated token:
            </Typography>
            <Box
              component="pre"
              sx={{
                m: 0,
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: 'background.default',
                border: '1px solid',
                borderColor: 'divider',
                overflowX: 'auto',
                fontSize: '0.8rem',
                lineHeight: 1.5,
              }}
            >
              {DEFAULT_MCP_SNIPPET}
            </Box>
          </Box>
        </Collapse>
      </Paper>

      <Box>
        <Button component={RouterLink} to="/user" variant="text">
          Back to account settings
        </Button>
      </Box>

      {/* GitHub-style Generate New Token Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
            New personal access token
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Personal access tokens function like scoped API keys for MCP clients and automation.
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Token name"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Cursor MCP, Claude Desktop, Apply Bot"
                helperText="What is this token for?"
                fullWidth
                required
                autoFocus
              />

              <FormControl fullWidth sx={{ minWidth: { sm: 240 } }}>
                <InputLabel id="token-expiration-label">Expiration</InputLabel>
                <Select
                  labelId="token-expiration-label"
                  label="Expiration"
                  value={expirationPreset}
                  onChange={(e) => setExpirationPreset(e.target.value as ExpirationPreset)}
                >
                  {EXPIRATION_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
                <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, ml: 1.75 }}>
                  {expirationPreset === 'never'
                    ? 'Does not expire automatically'
                    : expiryDateLabel
                      ? `Expires on ${expiryDateLabel}`
                      : 'Enter 1–365 days'}
                </Typography>
              </FormControl>
            </Stack>

            {expirationPreset === 'custom' && (
              <TextField
                label="Custom expiration (days)"
                type="number"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                helperText="Enter a duration between 1 and 365 days"
                slotProps={{ htmlInput: { min: 1, max: 365 } }}
                sx={{ maxWidth: 260 }}
              />
            )}

            {expirationPreset === 'never' && (
              <Alert severity="warning" icon={<ShieldIcon fontSize="inherit" />}>
                Tokens with no expiration remain valid until you manually revoke them. Prefer an
                expiration date when possible.
              </Alert>
            )}

            <Box>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: { sm: 'center' },
                  mb: 1.5,
                }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Select scopes
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Scopes define the access granted to this personal token.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Chip
                    label="MCP Assistant"
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() => setSelectedScopes([...MCP_ASSISTANT_SCOPES])}
                  />
                  <Chip
                    label="Read-only"
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() => setSelectedScopes([...READ_ONLY_SCOPES])}
                  />
                  <Chip
                    label="Full Automation"
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() => setSelectedScopes([...FULL_AUTOMATION_SCOPES])}
                  />
                  <Chip
                    label={selectedScopes.length === ALL_SCOPES.length ? 'Clear all' : 'Select all'}
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() =>
                      setSelectedScopes(
                        selectedScopes.length === ALL_SCOPES.length ? [] : [...ALL_SCOPES]
                      )
                    }
                  />
                </Stack>
              </Stack>

              <Stack spacing={1.5}>
                {SCOPE_GROUPS.map((group) => {
                  const selectedInGroup = group.scopes.filter((s) => selectedSet.has(s)).length;
                  const allGroupSelected = selectedInGroup === group.scopes.length;
                  const someGroupSelected = selectedInGroup > 0 && !allGroupSelected;

                  return (
                    <Paper
                      key={group.id}
                      variant="outlined"
                      sx={{
                        borderRadius: 1.5,
                        overflow: 'hidden',
                        borderColor: group.sensitive ? 'warning.light' : 'divider',
                      }}
                    >
                      <Box
                        sx={{
                          px: 2,
                          py: 1.25,
                          bgcolor: group.sensitive ? 'rgba(237, 108, 2, 0.05)' : 'action.hover',
                          borderBottom: '1px solid',
                          borderColor: 'divider',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Checkbox
                            size="small"
                            checked={allGroupSelected}
                            indeterminate={someGroupSelected}
                            onChange={() => toggleGroup(group.scopes)}
                            slotProps={{
                              input: { 'aria-label': `Select all ${group.title} scopes` },
                            }}
                          />
                          <Box>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                {group.title}
                              </Typography>
                              {group.sensitive && (
                                <Chip
                                  label="Sensitive"
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                  sx={{ height: 20, fontSize: '0.7rem' }}
                                />
                              )}
                            </Stack>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {group.subtitle}
                            </Typography>
                          </Box>
                        </Stack>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {selectedInGroup}/{group.scopes.length}
                        </Typography>
                      </Box>

                      <Stack divider={<Divider flexItem />}>
                        {group.scopes.map((scopeValue) => {
                          const meta = SCOPE_META.get(scopeValue);
                          if (!meta) {
                            return null;
                          }
                          const checked = selectedSet.has(scopeValue);
                          return (
                            <Box
                              key={scopeValue}
                              onClick={() => toggleScope(scopeValue)}
                              sx={{
                                px: 2,
                                py: 1,
                                pl: 3.5,
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 1,
                                cursor: 'pointer',
                                '&:hover': { bgcolor: 'action.hover' },
                              }}
                            >
                              <Checkbox
                                size="small"
                                checked={checked}
                                onChange={() => toggleScope(scopeValue)}
                                onClick={(e) => e.stopPropagation()}
                                sx={{ mt: -0.25 }}
                                slotProps={{ input: { 'aria-label': meta.label } }}
                              />
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  useFlexGap
                                  sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                >
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {meta.label}
                                  </Typography>
                                  <Typography
                                    component="code"
                                    variant="caption"
                                    sx={{
                                      px: 0.75,
                                      py: 0.1,
                                      borderRadius: 0.75,
                                      bgcolor: 'action.selected',
                                      fontFamily: 'monospace',
                                      fontSize: '0.72rem',
                                    }}
                                  >
                                    {scopeValue}
                                  </Typography>
                                </Stack>
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                  {meta.description}
                                </Typography>
                              </Box>
                            </Box>
                          );
                        })}
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {selectedScopes.length} {selectedScopes.length === 1 ? 'scope' : 'scopes'} selected
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleCreate}
              disabled={createMutation.isPending || !label.trim() || selectedScopes.length === 0}
              startIcon={createMutation.isPending ? <CircularProgress size={16} /> : null}
            >
              Generate token
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* One-time Token Reveal Dialog */}
      <Dialog
        open={Boolean(createdToken)}
        onClose={() => setCreatedToken(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Token generated: {createdToken?.label}</DialogTitle>
        <DialogContent>
          <Alert severity="success" sx={{ mb: 2 }}>
            Make sure to copy your personal access token now. You won&apos;t be able to see it
            again.
          </Alert>
          <TextField
            label="Personal access token"
            value={createdToken?.rawToken ?? ''}
            fullWidth
            slotProps={{
              input: {
                readOnly: true,
                sx: { fontFamily: 'monospace', fontSize: '0.85rem' },
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => {
                        if (createdToken) {
                          void copyText(createdToken.rawToken, 'token', 'Token copied');
                        }
                      }}
                      aria-label="Copy token"
                    >
                      {copiedKey === 'token' ? <CheckIcon color="success" /> : <CopyIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={copiedKey === 'token' ? <CheckIcon /> : <CopyIcon />}
              onClick={() => {
                if (createdToken) {
                  void copyText(createdToken.rawToken, 'token', 'Token copied');
                }
              }}
            >
              {copiedKey === 'token' ? 'Token copied' : 'Copy token'}
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={copiedKey === 'mcp' ? <CheckIcon /> : <TerminalIcon />}
              onClick={() => {
                if (createdToken) {
                  void copyText(
                    buildMcpConfigSnippet(createdToken.rawToken),
                    'mcp',
                    'Ready-to-paste MCP config copied'
                  );
                }
              }}
            >
              {copiedKey === 'mcp' ? 'MCP config copied' : 'Copy ready MCP config'}
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setCreatedToken(null)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <Dialog open={Boolean(revokeTarget)} onClose={() => setRevokeTarget(null)}>
        <DialogTitle>Revoke agent token?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Revoke &quot;{revokeTarget?.label}&quot;? Any MCP client or automation using this token
            will lose access immediately.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevokeTarget(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={handleRevoke}
            disabled={revokeMutation.isPending}
          >
            Revoke token
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentTokensPage;
