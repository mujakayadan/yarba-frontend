import {
  Divider,
  List,
  ListItem,
  ListItemText,
  Link as MuiLink,
  Paper,
  Typography,
} from '@mui/material';
import React from 'react';
import type { Publication } from '../../../types/portfolio';
import { safeExternalHref } from '../../../utils/openUrl';

interface ParsedPublicationsDisplayProps {
  publications: Publication[];
}

const ParsedPublicationsDisplay: React.FC<ParsedPublicationsDisplayProps> = ({ publications }) => {
  if (!publications || publications.length === 0) {
    return <Typography>No publications data provided.</Typography>;
  }

  return (
    <Paper elevation={2} sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" gutterBottom>
        Publications
      </Typography>
      <List disablePadding>
        {publications.map((pub, index) => {
          const safeHref = safeExternalHref(pub.link);
          return (
            <React.Fragment key={index}>
              <ListItem alignItems="flex-start" sx={{ flexDirection: 'column', pl: 0 }}>
                <ListItemText
                  primary={
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                      {pub.name || 'N/A'}
                    </Typography>
                  }
                  secondary={
                    <>
                      {pub.publisher && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: 'text.secondary',
                          }}
                        >
                          Publisher: {pub.publisher}
                        </Typography>
                      )}
                      {pub.time && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: 'text.secondary',
                          }}
                        >
                          Time: {pub.time}
                        </Typography>
                      )}
                      {pub.link && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: 'text.secondary',
                          }}
                        >
                          Link:{' '}
                          {safeHref ? (
                            <MuiLink href={safeHref} target="_blank" rel="noopener noreferrer">
                              {pub.link}
                            </MuiLink>
                          ) : (
                            pub.link
                          )}
                        </Typography>
                      )}
                    </>
                  }
                  slotProps={{
                    secondary: { component: 'div' },
                  }}
                />
              </ListItem>
              {index < publications.length - 1 && <Divider component="li" sx={{ my: 1 }} />}
            </React.Fragment>
          );
        })}
      </List>
    </Paper>
  );
};

export default ParsedPublicationsDisplay;
