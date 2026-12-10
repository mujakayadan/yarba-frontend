import { Button, type ButtonProps } from '@mui/material';
import type React from 'react';

/** Keeps view/edit primary actions (e.g. Edit Profile, Save Changes) the same width. */
export const PAGE_PRIMARY_ACTION_MIN_WIDTH = 168;

type PagePrimaryButtonProps = ButtonProps &
  Pick<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel'>;

export const PagePrimaryButton: React.FC<PagePrimaryButtonProps> = ({ sx, ...props }) => (
  <Button
    variant="contained"
    color="primary"
    sx={{ minWidth: PAGE_PRIMARY_ACTION_MIN_WIDTH, ...sx }}
    {...props}
  />
);
