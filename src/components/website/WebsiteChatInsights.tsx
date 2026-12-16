import { EventAvailable, Forum } from '@mui/icons-material';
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
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getChatConversation, listChatConversations } from '../../services/websiteService';
import type {
  PortfolioChatConversationDetailResponse,
  PortfolioChatConversationSummary,
  PortfolioChatStats,
} from '../../types/models';
import { formatDate } from '../../utils/date';

interface WebsiteChatInsightsProps {
  enabled: boolean;
  storageEnabled: boolean;
}

const CHAT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};
const formatChatDate = (value: string) =>
  formatDate(value, { withTime: true, localeOptions: CHAT_DATE_OPTIONS });

const StatsRow: React.FC<{ stats: PortfolioChatStats }> = ({ stats }) => (
  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
    <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
        }}
      >
        Total conversations
      </Typography>
      <Typography variant="h5">{stats.total_conversations}</Typography>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
        }}
      >
        This week
      </Typography>
      <Typography variant="h5">{stats.conversations_this_week}</Typography>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
        }}
      >
        Messages stored
      </Typography>
      <Typography variant="h5">{stats.total_messages}</Typography>
    </Paper>
  </Stack>
);

const ConversationDialog: React.FC<{
  open: boolean;
  detail: PortfolioChatConversationDetailResponse | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}> = ({ open, detail, loading, error, onClose }) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
    <DialogTitle>Visitor conversation</DialogTitle>
    <DialogContent dividers>
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}
      {!loading && error && <Alert severity="error">{error}</Alert>}
      {!loading && detail && (
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{
              flexWrap: 'wrap',
            }}
          >
            <Chip size="small" label={`Started ${formatChatDate(detail.started_at)}`} />
            <Chip size="small" label={`${detail.message_count} messages`} />
            {detail.calendly_mentioned && (
              <Chip
                size="small"
                color="success"
                icon={<EventAvailable />}
                label="Scheduling mentioned"
              />
            )}
          </Stack>
          {(detail.referrer || detail.user_agent) && (
            <Typography
              variant="caption"
              sx={{
                color: 'text.secondary',
                display: 'block',
              }}
            >
              {detail.referrer ? `Referrer: ${detail.referrer}` : null}
              {detail.referrer && detail.user_agent ? ' · ' : null}
              {detail.user_agent ? `Browser: ${detail.user_agent}` : null}
            </Typography>
          )}
          <Divider />
          {detail.messages.map((message, index) => (
            <Box
              key={`${message.created_at}-${index}`}
              sx={{
                alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
              }}
            >
              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  bgcolor:
                    message.role === 'user'
                      ? 'primary.main'
                      : (theme) => (theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100'),
                  color: message.role === 'user' ? 'primary.contrastText' : 'text.primary',
                  borderRadius: 2,
                }}
              >
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                  {message.content}
                </Typography>
              </Paper>
              <Typography
                variant="caption"
                sx={{
                  color: 'text.secondary',
                  mt: 0.5,
                  display: 'block',
                }}
              >
                {message.role === 'user' ? 'Visitor' : 'Assistant'} ·{' '}
                {formatChatDate(message.created_at)}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Close</Button>
    </DialogActions>
  </Dialog>
);

export const WebsiteChatInsights: React.FC<WebsiteChatInsightsProps> = ({
  enabled,
  storageEnabled,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<PortfolioChatStats | null>(null);
  const [conversations, setConversations] = useState<PortfolioChatConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<PortfolioChatConversationDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const detailRequestIdRef = useRef(0);

  const loadConversations = useCallback(async () => {
    if (!enabled || !storageEnabled) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await listChatConversations();
      setStats(data.stats);
      setConversations(data.conversations);
    } catch {
      setError('Unable to load chat conversations.');
    } finally {
      setLoading(false);
    }
  }, [enabled, storageEnabled]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const openConversation = async (conversationId: string) => {
    const requestId = ++detailRequestIdRef.current;
    setSelectedId(conversationId);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await getChatConversation(conversationId);
      if (requestId === detailRequestIdRef.current) {
        setDetail(data);
      }
    } catch {
      if (requestId === detailRequestIdRef.current) {
        setDetail(null);
        setDetailError('Unable to load conversation details.');
      }
    } finally {
      if (requestId === detailRequestIdRef.current) {
        setDetailLoading(false);
      }
    }
  };

  if (!enabled || !storageEnabled) {
    return null;
  }

  return (
    <Box>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
          mb: 1,
        }}
      >
        <Forum color="primary" />
        <Typography variant="h6" component="h2">
          Visitor conversations
        </Typography>
      </Stack>
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          marginBottom: '16px',
        }}
      >
        Review what visitors asked your portfolio chatbot. Conversations are kept for 90 days.
      </Typography>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
          <CircularProgress size={28} />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!loading && stats && <StatsRow stats={stats} />}

      {!loading && conversations.length === 0 && (
        <Alert severity="info">
          No stored conversations yet. They will appear after visitors chat.
        </Alert>
      )}

      {!loading && conversations.length > 0 && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Last active</TableCell>
                <TableCell>Preview</TableCell>
                <TableCell align="right">Messages</TableCell>
                <TableCell align="center">Scheduling</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {conversations.map((conversation) => (
                <TableRow key={conversation.conversation_id} hover>
                  <TableCell>{formatChatDate(conversation.last_message_at)}</TableCell>
                  <TableCell sx={{ maxWidth: 360 }}>
                    <Typography variant="body2" noWrap title={conversation.preview}>
                      {conversation.preview || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{conversation.message_count}</TableCell>
                  <TableCell align="center">
                    {conversation.calendly_mentioned ? (
                      <Chip size="small" color="success" label="Yes" />
                    ) : (
                      <Typography
                        variant="body2"
                        sx={{
                          color: 'text.secondary',
                        }}
                      >
                        —
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      onClick={() => void openConversation(conversation.conversation_id)}
                      aria-label={`View conversation from ${formatChatDate(conversation.last_message_at)}`}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConversationDialog
        open={Boolean(selectedId)}
        detail={detail}
        loading={detailLoading}
        error={detailError}
        onClose={() => {
          detailRequestIdRef.current += 1;
          setSelectedId(null);
          setDetail(null);
          setDetailError(null);
          setDetailLoading(false);
        }}
      />
    </Box>
  );
};

export default WebsiteChatInsights;
