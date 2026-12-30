import { Box, Typography } from '@mui/material';

export function PortfolioDocumentTips() {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle2">Before you import</Typography>
      <Typography variant="body2" color="text.secondary">
        Use selectable text with clear headings. Give each role its own title, employer and dates.
        If jobs overlap, include the employment type when relevant. Put one achievement on each
        marked line and keep the result with the action. Save general background for the
        description.
      </Typography>
      <Box component="details" sx={{ mt: 1, '& summary': { cursor: 'pointer' } }}>
        <Typography component="summary" variant="body2" color="primary">
          How to break up a paragraph
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          “I automated invoices and saved three hours a week. I also trained six teammates to
          process invoices.”
        </Typography>
        <Box component="ul" sx={{ my: 1, pl: 3, typography: 'body2' }}>
          <li>Automated invoices, saving three hours a week.</li>
          <li>Trained six teammates to process invoices.</li>
        </Box>
        <Typography variant="body2">
          Use numbers only when you can verify them. Check dates, decimal points, units and links
          after parsing.
        </Typography>
      </Box>
    </Box>
  );
}
