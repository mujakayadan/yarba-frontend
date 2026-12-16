import {
  Add as AddIcon,
  CheckCircle as CheckIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { updateWebsiteConfig } from '../../services/websiteService';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../../theme/fonts';
import type { BlogPost, BlogTheme, PortfolioWebsiteResponse } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/apiErrors';

const BLOG_THEMES: Array<{
  id: BlogTheme;
  name: string;
  description: string;
  bg: string;
  ink: string;
  accent: string;
}> = [
  {
    id: 'editorial',
    name: 'Editorial Paper',
    description: 'Warm archival paper with Newsreader serif headings and terracotta accents.',
    bg: '#FAF9F6',
    ink: '#141413',
    accent: '#B45309',
  },
  {
    id: 'minimal-mono',
    name: 'Minimalist Mono',
    description: 'Stark monochrome layout with JetBrains Mono headings and clean index lines.',
    bg: '#FFFFFF',
    ink: '#111111',
    accent: '#525252',
  },
  {
    id: 'dark-technical',
    name: 'Dark Technical',
    description: 'Calm obsidian canvas with crisp light typography and subtle blue highlights.',
    bg: '#0F1115',
    ink: '#F3F4F6',
    accent: '#60A5FA',
  },
  {
    id: 'classic-academic',
    name: 'Classic Academic',
    description: 'Scholarly ivory paper with deep burgundy accents and literary prose.',
    bg: '#FCFAF5',
    ink: '#1F2937',
    accent: '#78181E',
  },
];

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

interface WebsiteBlogPanelProps {
  website: PortfolioWebsiteResponse;
  disabled?: boolean;
  onUpdated: (website: PortfolioWebsiteResponse) => void;
  onDeploymentStarted: () => void;
}

export const WebsiteBlogPanel: React.FC<WebsiteBlogPanelProps> = ({
  website,
  disabled = false,
  onUpdated,
  onDeploymentStarted,
}) => {
  const { showSuccess, showError } = useToast();
  const [blogEnabled, setBlogEnabled] = useState(Boolean(website.config.blog_enabled));
  const [analyticsEnabled, setAnalyticsEnabled] = useState(
    website.config.analytics_enabled ?? true
  );
  const [blogTheme, setBlogTheme] = useState<BlogTheme>(website.config.blog_theme ?? 'editorial');
  const [blogTitle, setBlogTitle] = useState(website.config.blog_title ?? '');
  const [blogTagline, setBlogTagline] = useState(website.config.blog_tagline ?? '');
  const [posts, setPosts] = useState<BlogPost[]>(website.config.blog_posts ?? []);
  const [saving, setSaving] = useState(false);

  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftTags, setDraftTags] = useState('');
  const [draftContent, setDraftContent] = useState('');

  const handleAddPost = () => {
    const title = draftTitle.trim();
    if (!title) return;
    const baseSlug = slugify(title) || `post-${Date.now()}`;
    const existingSlugs = new Set(posts.map((p) => p.slug));
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (existingSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    const newPost: BlogPost = {
      slug: uniqueSlug,
      title,
      summary: draftSummary.trim(),
      content: draftContent.trim(),
      published_at: new Date().toISOString().slice(0, 10),
      tags: draftTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      published: true,
    };
    setPosts((prev) => [newPost, ...prev]);
    setDraftTitle('');
    setDraftSummary('');
    setDraftTags('');
    setDraftContent('');
  };

  const handleDeletePost = (slug: string) => {
    setPosts((prev) => prev.filter((p) => p.slug !== slug));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateWebsiteConfig(
        {
          blog_enabled: blogEnabled,
          analytics_enabled: analyticsEnabled,
          blog_theme: blogTheme,
          blog_title: blogTitle.trim() || null,
          blog_tagline: blogTagline.trim() || null,
          blog_posts: posts,
        },
        true
      );
      onUpdated(updated);
      onDeploymentStarted();
      showSuccess('Hosted blog settings saved and website rebuild started.');
    } catch (err: unknown) {
      showError(extractApiErrorMessage(err, 'Failed to save blog settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h6">Hosted Blog &amp; Analytics</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Publish a multi-theme blog at <strong>{website.subdomain}.yarba.app/blog</strong>,
          auto-wired to your portfolio analytics and AI assistant.
        </Typography>
      </Box>

      <Stack spacing={1}>
        <FormControlLabel
          control={
            <Switch
              checked={blogEnabled}
              onChange={(e) => setBlogEnabled(e.target.checked)}
              disabled={disabled || saving}
            />
          }
          label="Enable hosted blog (/blog)"
        />
        <FormControlLabel
          control={
            <Switch
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              disabled={disabled || saving}
            />
          }
          label="Auto-wire privacy-friendly visitor analytics to portfolio and blog"
        />
      </Stack>

      {blogEnabled && (
        <>
          <Divider />
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Blog Theme
            </Typography>
            <Grid container spacing={2}>
              {BLOG_THEMES.map((t) => {
                const selected = blogTheme === t.id;
                return (
                  <Grid size={{ xs: 12, sm: 6 }} key={t.id}>
                    <Card
                      variant="outlined"
                      sx={{
                        borderWidth: selected ? 2 : 1,
                        borderColor: selected ? 'accent.main' : 'divider',
                        height: '100%',
                      }}
                    >
                      <CardActionArea
                        onClick={() => setBlogTheme(t.id)}
                        disabled={disabled || saving}
                        sx={{
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'stretch',
                        }}
                      >
                        <Box
                          sx={{
                            p: 2,
                            bgcolor: t.bg,
                            color: t.ink,
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          <Typography
                            sx={{
                              fontFamily: MONO_FONT_FAMILY,
                              fontSize: '0.62rem',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              color: t.accent,
                              mb: 0.5,
                            }}
                          >
                            Writing &amp; Notes
                          </Typography>
                          <Typography
                            sx={{
                              fontFamily: SERIF_FONT_FAMILY,
                              fontSize: '1.1rem',
                              fontWeight: 500,
                            }}
                          >
                            {t.name}
                          </Typography>
                        </Box>
                        <Box sx={{ p: 1.75, flex: 1 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mb: 0.5,
                            }}
                          >
                            <Typography variant="subtitle2">{t.name}</Typography>
                            {selected && (
                              <Chip
                                icon={<CheckIcon sx={{ fontSize: 14 }} />}
                                label="Selected"
                                size="small"
                              />
                            )}
                          </Box>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {t.description}
                          </Typography>
                        </Box>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Box>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Blog Title"
                placeholder="e.g. Research & Engineering Notes"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                disabled={disabled || saving}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Blog Tagline"
                placeholder="Essays, papers, and project write-ups."
                value={blogTagline}
                onChange={(e) => setBlogTagline(e.target.value)}
                disabled={disabled || saving}
              />
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              Add a Blog Post
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                fullWidth
                size="small"
                label="Post Title"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                disabled={disabled || saving}
              />
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 7 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Short Summary"
                    value={draftSummary}
                    onChange={(e) => setDraftSummary(e.target.value)}
                    disabled={disabled || saving}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Tags (comma-separated)"
                    placeholder="research, engineering"
                    value={draftTags}
                    onChange={(e) => setDraftTags(e.target.value)}
                    disabled={disabled || saving}
                  />
                </Grid>
              </Grid>
              <TextField
                fullWidth
                multiline
                minRows={3}
                size="small"
                label="Post Body (separate paragraphs with a blank line)"
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                disabled={disabled || saving}
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={handleAddPost}
                  disabled={!draftTitle.trim() || disabled || saving}
                >
                  Add Post
                </Button>
              </Box>
            </Stack>
          </Paper>

          {posts.length > 0 ? (
            <Stack spacing={1.25}>
              <Typography variant="subtitle2">Posts ({posts.length})</Typography>
              {posts.map((post) => (
                <Paper
                  key={post.slug}
                  variant="outlined"
                  sx={{
                    p: 1.75,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" noWrap>
                      {post.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontFamily: MONO_FONT_FAMILY, color: 'text.secondary' }}
                    >
                      /blog/{post.slug}/ · {post.published_at}
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    color="error"
                    aria-label={`Delete ${post.title}`}
                    onClick={() => handleDeletePost(post.slug)}
                    disabled={disabled || saving}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Alert severity="info">
              Add your first post above, or save now to publish an empty /blog landing page.
            </Alert>
          )}
        </>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          onClick={() => void handleSave()}
          disabled={disabled || saving}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {saving ? 'Saving & Rebuilding…' : 'Save & Rebuild Website'}
        </Button>
      </Box>
    </Stack>
  );
};

export default WebsiteBlogPanel;
