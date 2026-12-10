import { Box, Divider, Paper, Typography } from '@mui/material';
import type React from 'react';
import Grid from '../../../../mui/Grid';
import type { PortfolioViewTabProps } from '../../../../types/portfolioView';
import { safeExternalHref } from '../../../../utils/openUrl';

export const PublicationsViewTab: React.FC<PortfolioViewTabProps> = ({ sorted }) => {
  const { sortedPublications } = sorted;

  return (
    <>
      {sortedPublications.length > 0 ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {sortedPublications.map((pub, index) => (
            <Paper key={index} elevation={1} sx={{ p: 3, mb: 1 }}>
              <Grid container spacing={2}>
                {/* Publication Title/Name */}
                <Grid item xs={12}>
                  <Box sx={{ mb: 2 }}>
                    <Typography
                      variant="subtitle2"
                      gutterBottom
                      sx={{
                        color: 'text.secondary',
                      }}
                    >
                      Title
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        fontWeight: 'medium',
                      }}
                    >
                      {pub.name || pub.title || 'Untitled Publication'}
                    </Typography>
                  </Box>
                  <Divider />
                </Grid>

                {/* Publisher */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ my: 1 }}>
                    <Typography
                      variant="subtitle2"
                      gutterBottom
                      sx={{
                        color: 'text.secondary',
                      }}
                    >
                      Publisher
                    </Typography>
                    <Typography variant="body1">{pub.publisher || 'Not specified'}</Typography>
                  </Box>
                </Grid>

                {/* Date/Time */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ my: 1 }}>
                    <Typography
                      variant="subtitle2"
                      gutterBottom
                      sx={{
                        color: 'text.secondary',
                      }}
                    >
                      Published Date
                    </Typography>
                    <Typography variant="body1">
                      {pub.time || pub.date || 'Not specified'}
                    </Typography>
                  </Box>
                </Grid>

                {/* Authors if available */}
                {pub.authors && pub.authors.length > 0 && (
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ mt: 1 }}>
                      <Typography
                        variant="subtitle2"
                        gutterBottom
                        sx={{
                          color: 'text.secondary',
                        }}
                      >
                        Authors
                      </Typography>
                      <Typography variant="body1">{pub.authors.join(', ')}</Typography>
                    </Box>
                  </Grid>
                )}

                {/* Description if available */}
                {pub.description && (
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ mt: 1 }}>
                      <Typography
                        variant="subtitle2"
                        gutterBottom
                        sx={{
                          color: 'text.secondary',
                        }}
                      >
                        Description
                      </Typography>
                      <Typography variant="body1">{pub.description}</Typography>
                    </Box>
                  </Grid>
                )}

                {/* Link/URL if available */}
                {(pub.link || pub.url) &&
                  (() => {
                    const url = safeExternalHref(pub.link || pub.url);
                    if (!url) return null;

                    return (
                      <Grid item xs={12}>
                        <Divider sx={{ my: 1 }} />
                        <Box sx={{ mt: 1 }}>
                          <Typography
                            variant="subtitle2"
                            gutterBottom
                            sx={{
                              color: 'text.secondary',
                            }}
                          >
                            Link
                          </Typography>
                          <Typography
                            variant="body2"
                            component="a"
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              wordBreak: 'break-all',
                              color: 'primary.main',
                              textDecoration: 'underline',
                            }}
                          >
                            {url}
                          </Typography>
                        </Box>
                      </Grid>
                    );
                  })()}
              </Grid>
            </Paper>
          ))}
        </Box>
      ) : (
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
          }}
        >
          No publications added yet
        </Typography>
      )}
    </>
  );
};
