import React, { useId } from 'react';
import { Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { COMPARATIVE_DIAGNOSIS } from './constants';

export default function ComparisonArtworkDialog({
  open,
  onClose,
  artwork,
}: {
  open: boolean;
  onClose: () => void;
  artwork: { src: string; alt: string };
}) {
  const titleId = useId();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: 'calc(100% - 64px)',
          maxWidth: 1800,
          margin: { xs: 2, sm: 4 },
          borderRadius: '16px',
          backgroundColor: '#fff',
        },
      }}
    >
      <DialogTitle
        id={titleId}
        component="h3"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          padding: { xs: '20px', sm: '32px 60px' },
          fontFamily: 'Raleway, sans-serif',
          fontSize: { xs: '24px', sm: '32px' },
          fontWeight: 600,
          lineHeight: 1.25,
          color: '#000',
        }}
      >
        {COMPARATIVE_DIAGNOSIS} in comparative oncology
        <IconButton
          aria-label="Close comparison artwork"
          onClick={onClose}
          sx={{ color: '#496293' }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ padding: { xs: '0 20px 20px', sm: '0 60px 56px' } }}>
        <img
          src={artwork.src}
          alt={artwork.alt}
          style={{
            display: 'block',
            width: '100%',
            maxHeight: 'calc(100vh - 220px)',
            objectFit: 'contain',
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
