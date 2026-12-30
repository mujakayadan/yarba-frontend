import { Box, Button, Typography } from '@mui/material';
import { useState } from 'react';
import type { PortfolioSection } from '../../types/portfolio';
import { bulletHint } from '../sections/bulletGuidance';
import { SectionsEditor } from '../sections/SectionsEditor';
import { SectionsView } from '../sections/SectionsView';

interface Props {
  sections: PortfolioSection[];
  onChange: (sections: PortfolioSection[]) => void;
}

export function PortfolioImportReview({ sections, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const flagged = sections
    .flatMap((s) => s.entries)
    .flatMap((e) => e.bullets)
    .filter(bulletHint).length;
  return (
    <>
      <Box sx={{ mb: 2 }}>
        <Typography variant="body2" role="status">
          {flagged > 0 &&
            (flagged === 1
              ? 'One long or multiline item to review. '
              : `${flagged} long or multiline items to review. `)}
          Check dates and results. Separate unrelated achievements and keep wrapped lines together.
        </Typography>
        <Button onClick={() => setEditing(!editing)}>
          {editing ? 'Preview sections' : 'Edit before saving'}
        </Button>
      </Box>
      {editing ? (
        <SectionsEditor sections={sections} onChange={onChange} />
      ) : (
        <SectionsView sections={sections} variant="accordions" />
      )}
    </>
  );
}
