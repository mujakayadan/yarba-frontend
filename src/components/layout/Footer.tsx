import { Box, Link, Typography } from '@mui/material';
import type React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { LEGAL_NAV_ITEMS } from '../../content/legalDocuments';
import { SERIF_FONT_FAMILY } from '../../theme/fonts';
import { SAFE_AREA } from '../../theme/safeArea';

const Footer: React.FC = () => {
  return (
    <Box
      component="footer"
      sx={{
        pt: 3,
        pb: `max(24px, ${SAFE_AREA.bottom})`,
        pl: `max(24px, ${SAFE_AREA.left})`,
        pr: `max(24px, ${SAFE_AREA.right})`,
        mt: 'auto',
        backgroundColor: 'background.default',
        borderTop: '1px solid',
        borderColor: 'divider',
        width: '100%',
      }}
    >
      <Box
        sx={{
          maxWidth: 1120,
          mx: 'auto',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            fontSize: '0.8125rem',
          }}
        >
          <Box
            component="span"
            sx={{ fontFamily: SERIF_FONT_FAMILY, fontWeight: 600, color: 'text.primary', mr: 1 }}
          >
            yarba
          </Box>
          © {new Date().getFullYear()}
        </Typography>

        <Box
          component="ul"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            p: 0,
            m: 0,
            gap: { xs: 1.5, sm: 2.5 },
            listStyle: 'none',
          }}
        >
          {[
            { label: 'About', path: '/about' },
            { label: 'Support', path: '/support' },
            { label: 'FAQ', path: '/faq' },
            ...LEGAL_NAV_ITEMS.map((item) => ({ label: item.label, path: item.path })),
            { label: 'Report Abuse', path: '/report' },
            { label: 'Contact', path: '/contact' },
          ].map((item) => (
            <Box component="li" key={item.path} sx={{ display: 'inline' }}>
              <Link
                component={RouterLink}
                to={item.path}
                underline="hover"
                sx={{
                  color: 'text.secondary',
                  fontSize: '0.8125rem',
                  '&:hover': { color: 'text.primary' },
                }}
              >
                {item.label}
              </Link>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default Footer;
