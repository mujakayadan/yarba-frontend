import {
  Add as AddIcon,
  ContentCopy as CopyIcon,
  Delete as DeleteIcon,
  VpnKey as KeyIcon,
} from '@mui/icons-material';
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
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { MobileRecordCard, ResponsiveRecordList } from '../../components/common';
import { EmptyState } from '../../components/common/EmptyState';
import { PagePrimaryButton } from '../../components/common/PagePrimaryButton';
import { PageLoadingState } from '../../components/common/PageState';
import { ViewPageHeader } from '../../components/common/ViewPageHeader';
import { useToast } from '../../contexts/ToastContext';
import { useAgentTokenMutations, useAgentTokens } from '../../hooks/useApplications';
import {
  AGENT_TOKEN_SCOPES,
  type AgentTokenScope,
  DEFAULT_AGENT_TOKEN_SCOPES,
} from '../../types/application';
import { extractApiErrorMessage } from '../../utils/apiErrors';
import { formatDate } from '../../utils/date';

const MCP_ENDPOINT_URL = 'https://yarba.app/mcp';
const MCP_CONFIG_SNIPPET = JSON.stringify(
  {
    mcpServers: {
      yarba: {
        url: MCP_ENDPOINT_URL,
        headers: {
          Authorization: 'Bearer <YOUR_YARBA_AGENT_TOKEN>',
        },
      },
    },
  },
  null,
  2
);

const AgentTokensPage: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const { data: tokens = [], isLoading, isError } = useAgentTokens();
  const { createMutation, revokeMutation } = useAgentTokenMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [selectedScopes, setSelectedScopes] = useState<AgentTokenScope[]>(
    DEFAULT_AGENT_TOKEN_SCOPES
  );
  const [rawTokenDialog, setRawTokenDialog] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; label: string } | null>(null);

  const activeTokens = useMemo(() => tokens.filter((token) => token.is_active), [tokens]);

  const toggleScope = (scope: AgentTokenScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope]
    );
  };

  const handleCreate = async () => {
    if (!label.trim()) {
      showError('Label is required');
      return;
    }
    if (selectedScopes.length === 0) {
      showError('Select at least one scope');
      return;
    }

    try {
      const created = await createMutation.mutateAsync({
        label: label.trim(),
        scopes: selectedScopes,
        expires_in_days: expiresInDays ? Number(expiresInDays) : null,
      });
      setCreateOpen(false);
      setLabel('');
      setSelectedScopes(DEFAULT_AGENT_TOKEN_SCOPES);
      setExpiresInDays('90');
      setRawTokenDialog(created.raw_token);
      showSuccess('Agent token created');
    } catch (err) {
      showError(extractApiErrorMessage(err, 'Failed to create agent token'));
    }
  };

  const handleCopyToken = async () => {
    if (!rawTokenDialog) {
      return;
    }
    try {
      await navigator.clipboard.writeText(rawTokenDialog);
      showSuccess('Token copied to clipboard');
    } catch {
      showError('Failed to copy token');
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
    <Box sx={{ px: { xs: 2.5, sm: 3 }, pt: 2, pb: 3 }}>
      <ViewPageHeader
        title="Agent Access Tokens"
        action={
          <PagePrimaryButton startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Create Token
          </PagePrimaryButton>
        }
      />

      <Alert severity="info" sx={{ mb: 3 }}>
        Personal access tokens let automation agents act on your behalf within the scopes you
        choose. Treat them like passwords — the raw token is shown only once at creation.
      </Alert>

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, borderRadius: 2 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 1.5 }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Connect AI Agents via MCP
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Use any MCP client with Streamable HTTP at <code>{MCP_ENDPOINT_URL}</code> to read
              your portfolio, tailor 1–2 page resumes, compile PDFs, and track applications.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<CopyIcon />}
            onClick={() => {
              void navigator.clipboard.writeText(MCP_CONFIG_SNIPPET);
              showSuccess('MCP config snippet copied');
            }}
            sx={{ flexShrink: 0 }}
          >
            Copy MCP Config
          </Button>
        </Stack>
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
          {MCP_CONFIG_SNIPPET}
        </Box>
      </Paper>

      {isError ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          Failed to load agent tokens.
        </Alert>
      ) : activeTokens.length === 0 ? (
        <EmptyState
          title="No active agent tokens"
          description="Create one for your apply automation client."
          icon={<KeyIcon color="disabled" />}
        />
      ) : (
        <ResponsiveRecordList
          cards={activeTokens.map((token) => (
            <MobileRecordCard
              key={token.id}
              title={token.label}
              meta={`Expires ${formatDate(token.expires_at, { withTime: true })} · Last used ${formatDate(token.last_used_at, { withTime: true })}`}
              actions={
                <Button
                  size="small"
                  color="error"
                  variant="outlined"
                  startIcon={<DeleteIcon />}
                  onClick={() => setRevokeTarget({ id: token.id, label: token.label })}
                  aria-label={`Revoke ${token.label}`}
                >
                  Revoke
                </Button>
              }
            >
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
                {token.scopes.map((scope) => (
                  <Chip key={scope} label={scope} size="small" variant="outlined" />
                ))}
              </Stack>
            </MobileRecordCard>
          ))}
          table={
            <Paper elevation={1}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Label</TableCell>
                      <TableCell>Scopes</TableCell>
                      <TableCell>Expires</TableCell>
                      <TableCell>Last used</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {activeTokens.map((token) => (
                      <TableRow key={token.id} hover>
                        <TableCell>{token.label}</TableCell>
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            useFlexGap
                            sx={{
                              flexWrap: 'wrap',
                            }}
                          >
                            {token.scopes.map((scope) => (
                              <Chip key={scope} label={scope} size="small" variant="outlined" />
                            ))}
                          </Stack>
                        </TableCell>
                        <TableCell>{formatDate(token.expires_at, { withTime: true })}</TableCell>
                        <TableCell>{formatDate(token.last_used_at, { withTime: true })}</TableCell>
                        <TableCell>{formatDate(token.created_at, { withTime: true })}</TableCell>
                        <TableCell align="right">
                          <Tooltip title="Revoke token">
                            <IconButton
                              color="error"
                              onClick={() => setRevokeTarget({ id: token.id, label: token.label })}
                              aria-label={`Revoke ${token.label}`}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          }
        />
      )}

      <Box sx={{ mt: 3 }}>
        <Button component={RouterLink} to="/user" variant="text">
          Back to account settings
        </Button>
      </Box>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Agent Token</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="OpenClaw laptop"
              fullWidth
              required
            />
            <TextField
              label="Expires in (days)"
              type="number"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              fullWidth
              helperText="Leave empty for no expiry (not recommended)"
              slotProps={{
                htmlInput: { min: 1, max: 365 },
              }}
            />
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Scopes
              </Typography>
              <FormGroup>
                {AGENT_TOKEN_SCOPES.map((scope) => (
                  <FormControlLabel
                    key={scope.value}
                    control={
                      <Checkbox
                        checked={selectedScopes.includes(scope.value)}
                        onChange={() => toggleScope(scope.value)}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2">{scope.label}</Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: 'text.secondary',
                          }}
                        >
                          {scope.description}
                        </Typography>
                      </Box>
                    }
                  />
                ))}
              </FormGroup>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={createMutation.isPending}
            startIcon={createMutation.isPending ? <CircularProgress size={18} /> : null}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(rawTokenDialog)}
        onClose={() => setRawTokenDialog(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Save your agent token</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Copy this token now. You will not be able to see it again.
          </DialogContentText>
          <TextField
            value={rawTokenDialog ?? ''}
            fullWidth
            multiline
            minRows={2}
            slotProps={{
              input: {
                readOnly: true,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={handleCopyToken} aria-label="Copy token">
                      <CopyIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setRawTokenDialog(null)}>
            I have saved it
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(revokeTarget)} onClose={() => setRevokeTarget(null)}>
        <DialogTitle>Revoke agent token?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Revoke &quot;{revokeTarget?.label}&quot;? Any automation using this token will stop
            working immediately.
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
            Revoke
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentTokensPage;
