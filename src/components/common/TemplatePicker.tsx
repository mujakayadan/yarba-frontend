import { CheckCircle as CheckIcon, Close as CloseIcon } from '@mui/icons-material';
import {
  Box,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import type React from 'react';
import { MONO_FONT_FAMILY, SANS_FONT_FAMILY, SERIF_FONT_FAMILY } from '../../theme/fonts';

export interface DocumentTemplateOption {
  id: string;
  name: string;
  vibe: string;
  description: string;
  serif: boolean;
  centered: boolean;
  accentColor: string;
  inkColor: string;
  ruleColor: string;
  paperTint: string;
}

export const RESUME_TEMPLATE_OPTIONS: DocumentTemplateOption[] = [
  {
    id: 'editorial',
    name: 'Editorial',
    vibe: 'Warm & Calm',
    description: 'Archival serif typography with terracotta accent rules and generous whitespace.',
    serif: true,
    centered: false,
    accentColor: '#9A4A18',
    inkColor: '#1C1917',
    ruleColor: '#D6CFC2',
    paperTint: '#FDFBF7',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    vibe: 'Clean Sans',
    description: 'Calm Scandinavian sans-serif with subtle slate hairlines and crisp hierarchy.',
    serif: false,
    centered: false,
    accentColor: '#475569',
    inkColor: '#181C24',
    ruleColor: '#CBD5E1',
    paperTint: '#FFFFFF',
  },
  {
    id: 'classic',
    name: 'Classic',
    vibe: 'Traditional',
    description: 'Timeless centered serif header with crisp black horizontal section rules.',
    serif: true,
    centered: true,
    accentColor: '#181715',
    inkColor: '#181715',
    ruleColor: '#181715',
    paperTint: '#FFFFFF',
  },
  {
    id: 'modern',
    name: 'Modern',
    vibe: 'Contemporary',
    description: 'Structured sans-serif pairing deep navy headings with emerald date accents.',
    serif: false,
    centered: true,
    accentColor: '#003366',
    inkColor: '#212529',
    ruleColor: '#003366',
    paperTint: '#FFFFFF',
  },
  {
    id: 'academic',
    name: 'Academic CV',
    vibe: 'Scholarly',
    description: 'Burgundy serif layout tailored for research, coursework, and publications.',
    serif: true,
    centered: false,
    accentColor: '#78181E',
    inkColor: '#1F2937',
    ruleColor: '#78181E',
    paperTint: '#FFFFFF',
  },
];

export const COVER_LETTER_TEMPLATE_OPTIONS: DocumentTemplateOption[] = [
  {
    id: 'editorial',
    name: 'Editorial',
    vibe: 'Warm & Calm',
    description: 'Refined left-aligned serif letter with a subtle terracotta accent rule.',
    serif: true,
    centered: false,
    accentColor: '#9A4A18',
    inkColor: '#1C1917',
    ruleColor: '#9A4A18',
    paperTint: '#FDFBF7',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    vibe: 'Clean Sans',
    description: 'Quiet modern sans-serif letter with airy margins and slate hairlines.',
    serif: false,
    centered: false,
    accentColor: '#475569',
    inkColor: '#181C24',
    ruleColor: '#CBD5E1',
    paperTint: '#FFFFFF',
  },
  {
    id: 'standard',
    name: 'Classic',
    vibe: 'Traditional',
    description: 'Centered formal serif letterhead with classic correspondence spacing.',
    serif: true,
    centered: true,
    accentColor: '#181715',
    inkColor: '#181715',
    ruleColor: '#181715',
    paperTint: '#FFFFFF',
  },
  {
    id: 'modern',
    name: 'Modern',
    vibe: 'Contemporary',
    description: 'Left-aligned navy sans-serif header with crisp bold accent rule.',
    serif: false,
    centered: false,
    accentColor: '#003366',
    inkColor: '#212529',
    ruleColor: '#003366',
    paperTint: '#FFFFFF',
  },
];

export const normalizeResumeTemplateId = (id?: string | null): string =>
  !id || id === 'default' ? 'classic' : id;

export const normalizeCoverLetterTemplateId = (id?: string | null): string =>
  !id || id === 'default' ? 'standard' : id;

export const getResumeTemplateLabel = (id?: string | null): string => {
  const normalized = normalizeResumeTemplateId(id);
  return RESUME_TEMPLATE_OPTIONS.find((t) => t.id === normalized)?.name ?? normalized;
};

export const getCoverLetterTemplateLabel = (id?: string | null): string => {
  const normalized = normalizeCoverLetterTemplateId(id);
  return COVER_LETTER_TEMPLATE_OPTIONS.find((t) => t.id === normalized)?.name ?? normalized;
};

/** Miniature typographic paper wireframe showing each template's real visual identity. */
const TemplateMiniPreview: React.FC<{
  option: DocumentTemplateOption;
  kind: 'resume' | 'cover-letter';
}> = ({ option, kind }) => {
  const font = option.serif ? SERIF_FONT_FAMILY : SANS_FONT_FAMILY;

  return (
    <Box
      aria-hidden="true"
      sx={{
        height: 152,
        p: 1.75,
        bgcolor: option.paperTint,
        borderBottom: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.9,
        overflow: 'hidden',
      }}
    >
      {/* Header block */}
      <Box sx={{ textAlign: option.centered ? 'center' : 'left' }}>
        <Typography
          sx={{
            fontFamily: font,
            fontSize: '0.82rem',
            fontWeight: 700,
            letterSpacing: option.serif ? '0.02em' : '-0.01em',
            color: option.inkColor,
            lineHeight: 1.15,
          }}
        >
          ALEX RIVERA
        </Typography>
        <Typography
          sx={{
            fontFamily: SANS_FONT_FAMILY,
            fontSize: '0.52rem',
            color: '#78716C',
            mt: 0.25,
          }}
        >
          alex@example.com · Austin, TX
        </Typography>
        <Box
          sx={{
            mt: 0.75,
            height: 1.5,
            width: '100%',
            bgcolor: option.ruleColor,
            opacity: 0.85,
          }}
        />
      </Box>

      {kind === 'resume' ? (
        <>
          <Box>
            <Typography
              sx={{
                fontFamily: font,
                fontSize: '0.54rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: option.accentColor,
                mb: 0.35,
              }}
            >
              Experience
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.35 }}>
              <Box
                sx={{
                  width: '54%',
                  height: 5,
                  borderRadius: 1,
                  bgcolor: option.inkColor,
                  opacity: 0.75,
                }}
              />
              <Box
                sx={{
                  width: '22%',
                  height: 4,
                  borderRadius: 1,
                  bgcolor: option.accentColor,
                  opacity: 0.55,
                }}
              />
            </Box>
            <Box
              sx={{
                width: '92%',
                height: 4,
                borderRadius: 1,
                bgcolor: '#A8A29E',
                opacity: 0.5,
                mb: 0.3,
              }}
            />
            <Box
              sx={{ width: '78%', height: 4, borderRadius: 1, bgcolor: '#A8A29E', opacity: 0.45 }}
            />
          </Box>
          <Box>
            <Typography
              sx={{
                fontFamily: font,
                fontSize: '0.54rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: option.accentColor,
                mb: 0.35,
              }}
            >
              Skills
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Box
                sx={{
                  width: '26%',
                  height: 5,
                  borderRadius: 1,
                  bgcolor: option.accentColor,
                  opacity: 0.28,
                }}
              />
              <Box
                sx={{
                  width: '32%',
                  height: 5,
                  borderRadius: 1,
                  bgcolor: option.accentColor,
                  opacity: 0.22,
                }}
              />
              <Box
                sx={{
                  width: '24%',
                  height: 5,
                  borderRadius: 1,
                  bgcolor: option.accentColor,
                  opacity: 0.2,
                }}
              />
            </Box>
          </Box>
        </>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.55, pt: 0.25 }}>
          <Box
            sx={{
              width: '34%',
              height: 4.5,
              borderRadius: 1,
              bgcolor: option.inkColor,
              opacity: 0.65,
            }}
          />
          <Box
            sx={{ width: '96%', height: 4, borderRadius: 1, bgcolor: '#A8A29E', opacity: 0.55 }}
          />
          <Box
            sx={{ width: '90%', height: 4, borderRadius: 1, bgcolor: '#A8A29E', opacity: 0.5 }}
          />
          <Box
            sx={{ width: '82%', height: 4, borderRadius: 1, bgcolor: '#A8A29E', opacity: 0.45 }}
          />
          <Box
            sx={{
              width: '94%',
              height: 4,
              borderRadius: 1,
              bgcolor: '#A8A29E',
              opacity: 0.5,
              mt: 0.5,
            }}
          />
          <Box
            sx={{ width: '68%', height: 4, borderRadius: 1, bgcolor: '#A8A29E', opacity: 0.45 }}
          />
          <Box
            sx={{
              width: '24%',
              height: 5,
              borderRadius: 1,
              bgcolor: option.accentColor,
              opacity: 0.7,
              mt: 0.6,
            }}
          />
        </Box>
      )}
    </Box>
  );
};

interface TemplatePickerDialogProps {
  open: boolean;
  kind: 'resume' | 'cover-letter';
  currentTemplateId?: string | null;
  switching?: boolean;
  onClose: () => void;
  onSelect: (templateId: string) => void;
}

export const TemplatePickerDialog: React.FC<TemplatePickerDialogProps> = ({
  open,
  kind,
  currentTemplateId,
  switching = false,
  onClose,
  onSelect,
}) => {
  const options = kind === 'resume' ? RESUME_TEMPLATE_OPTIONS : COVER_LETTER_TEMPLATE_OPTIONS;
  const normalizedCurrent =
    kind === 'resume'
      ? normalizeResumeTemplateId(currentTemplateId)
      : normalizeCoverLetterTemplateId(currentTemplateId);

  return (
    <Dialog open={open} onClose={switching ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          pb: 1.5,
        }}
      >
        <Box>
          <Typography variant="h5" component="span" sx={{ display: 'block' }}>
            Choose {kind === 'resume' ? 'Resume' : 'Cover Letter'} Template
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
            Switch anytime—Yarba saves your selection and recompiles the PDF immediately.
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={switching} aria-label="Close template picker">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 2.5 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 2,
          }}
        >
          {options.map((option) => {
            const active = normalizedCurrent === option.id;
            return (
              <Card
                key={option.id}
                variant="outlined"
                sx={{
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? 'accent.main' : 'divider',
                  position: 'relative',
                }}
              >
                <CardActionArea
                  disabled={switching}
                  onClick={() => onSelect(option.id)}
                  aria-pressed={active}
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                  }}
                >
                  <TemplateMiniPreview option={option} kind={kind} />
                  <Box sx={{ p: 1.75, flex: 1 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {option.name}
                      </Typography>
                      {active ? (
                        <Chip
                          icon={<CheckIcon sx={{ fontSize: 14 }} />}
                          label="Active"
                          size="small"
                          sx={{ height: 22, fontSize: '0.68rem', fontFamily: MONO_FONT_FAMILY }}
                        />
                      ) : (
                        <Typography
                          sx={{
                            fontFamily: MONO_FONT_FAMILY,
                            fontSize: '0.65rem',
                            color: 'text.secondary',
                          }}
                        >
                          {option.vibe}
                        </Typography>
                      )}
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary', lineHeight: 1.45 }}
                    >
                      {option.description}
                    </Typography>
                  </Box>
                </CardActionArea>
              </Card>
            );
          })}
        </Box>

        {switching && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              mt: 2.5,
            }}
          >
            <CircularProgress size={18} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Applying template and compiling fresh PDF…
            </Typography>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
