import { CheckCircle } from '@mui/icons-material';
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import type React from 'react';
import { MONO_FONT_FAMILY, SERIF_FONT_FAMILY } from '../../theme/fonts';

export interface WebsiteThemeOption {
  name: string;
  value: string;
  previewImage?: string;
  description: string;
}

export const WEBSITE_THEMES: WebsiteThemeOption[] = [
  {
    name: 'Editorial',
    value: 'editorial',
    description:
      'Warm archival paper, Newsreader serif headings, hairline rules, and calm typography.',
  },
  {
    name: 'Modern',
    value: 'modern',
    previewImage: '/assets/modern_preview.svg',
    description: 'Clean, professional layout with timelines and project cards.',
  },
  {
    name: 'Developer',
    value: 'threejs',
    previewImage: '/assets/threejs_preview.svg',
    description: 'Dark developer aesthetic with animated accents and code-inspired styling.',
  },
  {
    name: 'Bento',
    value: 'bento',
    previewImage: '/assets/bento_preview.svg',
    description: 'Playful bento-grid layout with bold cards and soft gradients.',
  },
  {
    name: 'Neon',
    value: 'neon',
    previewImage: '/assets/neon_preview.svg',
    description: 'Cyberpunk-inspired theme with glowing panels and grid backgrounds.',
  },
];

const EditorialThemeMiniPreview: React.FC = () => (
  <Box
    aria-label="Editorial portfolio theme preview"
    sx={{
      height: 180,
      p: 2.5,
      bgcolor: '#FAF8F4',
      borderBottom: '1px solid #E6E2D8',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    }}
  >
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <Typography
        sx={{
          fontFamily: SERIF_FONT_FAMILY,
          fontWeight: 600,
          fontSize: '0.85rem',
          color: '#181715',
        }}
      >
        Alex Rivera
      </Typography>
      <Typography sx={{ fontFamily: MONO_FONT_FAMILY, fontSize: '0.62rem', color: '#636059' }}>
        Experience · Skills
      </Typography>
    </Box>
    <Box>
      <Typography
        sx={{
          fontFamily: MONO_FONT_FAMILY,
          fontSize: '0.6rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: '#B45309',
          mb: 0.5,
        }}
      >
        Portfolio
      </Typography>
      <Typography
        sx={{
          fontFamily: SERIF_FONT_FAMILY,
          fontSize: '1.25rem',
          color: '#181715',
          lineHeight: 1.15,
        }}
      >
        Crafted, calm, and readable.
      </Typography>
    </Box>
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Box
        sx={{
          flex: 1,
          height: 22,
          borderRadius: 1,
          bgcolor: '#FFFFFF',
          border: '1px solid #E6E2D8',
        }}
      />
      <Box
        sx={{
          flex: 1,
          height: 22,
          borderRadius: 1,
          bgcolor: '#FFFFFF',
          border: '1px solid #E6E2D8',
        }}
      />
    </Box>
  </Box>
);

interface WebsiteThemeSelectorProps {
  selectedTheme: string;
  onChange: (theme: string) => void;
}

export const WebsiteThemeSelector: React.FC<WebsiteThemeSelectorProps> = ({
  selectedTheme,
  onChange,
}) => (
  <Grid container spacing={2}>
    {WEBSITE_THEMES.map((theme) => {
      const selected = selectedTheme === theme.value;

      return (
        <Grid size={{ xs: 12, sm: 6 }} key={theme.value}>
          <Card
            variant="outlined"
            sx={{
              height: '100%',
              borderColor: selected ? 'accent.main' : 'divider',
              borderWidth: selected ? 2 : 1,
            }}
          >
            <CardActionArea
              onClick={() => onChange(theme.value)}
              aria-pressed={selected}
              sx={{ height: '100%', alignItems: 'stretch' }}
            >
              <Box sx={{ position: 'relative' }}>
                {theme.previewImage ? (
                  <CardMedia
                    component="img"
                    height="180"
                    image={theme.previewImage}
                    alt={`${theme.name} portfolio theme preview`}
                    sx={{ objectFit: 'cover' }}
                  />
                ) : (
                  <EditorialThemeMiniPreview />
                )}
                {selected && (
                  <Chip
                    icon={<CheckCircle />}
                    label="Selected"
                    color="primary"
                    size="small"
                    sx={{ position: 'absolute', top: 12, right: 12 }}
                  />
                )}
              </Box>
              <CardContent>
                <Typography variant="h6" component="h3" gutterBottom>
                  {theme.name}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: 'text.secondary',
                  }}
                >
                  {theme.description}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      );
    })}
  </Grid>
);

export default WebsiteThemeSelector;
