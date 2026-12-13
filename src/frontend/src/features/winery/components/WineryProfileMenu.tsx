import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MuiMenu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import { LogOut, Settings } from 'lucide-react';
import type { WineryResponseDto } from '../types';

export interface WineryProfileMenuProps {
  winery: WineryResponseDto | null | undefined;
  userEmail?: string | null;
  onLogout: () => void | Promise<void>;
}

const STATUS_CHIP_CONFIG = {
  Approved: {
    label: 'Aprobada',
    color: '#6ee7b7',
    bgcolor: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.35)',
  },
  Pending: {
    label: 'En revisión',
    color: '#fcd34d',
    bgcolor: 'rgba(245, 158, 11, 0.15)',
    border: '1px solid rgba(245, 158, 11, 0.35)',
  },
  Rejected: {
    label: 'Rechazada',
    color: '#fecdd3',
    bgcolor: 'rgba(114, 47, 55, 0.38)',
    border: '1px solid rgba(244, 63, 94, 0.35)',
  },
} as const;

/**
 * Menú desplegable de perfil de bodega construido con MUI con la misma estética que DashboardNavbar.
 */
export default function WineryProfileMenu({
  winery,
  userEmail,
  onLogout,
}: WineryProfileMenuProps) {
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const isMenuOpen = Boolean(menuAnchorEl);

  const handleOpenMenu = (event: MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
  };

  const wineryName = winery?.name || 'Mi Bodega';
  const logoSrc = winery?.logoUrl?.trim() ? winery.logoUrl.trim() : undefined;
  const initial = (wineryName.trim().charAt(0) || 'B').toUpperCase();
  const statusConfig =
    winery?.status === 'Approved'
      ? STATUS_CHIP_CONFIG.Approved
      : winery?.status === 'Rejected'
        ? STATUS_CHIP_CONFIG.Rejected
        : STATUS_CHIP_CONFIG.Pending;

  return (
    <>
      <IconButton
        type="button"
        onClick={handleOpenMenu}
        aria-expanded={isMenuOpen}
        aria-haspopup="menu"
        aria-label="Abrir menú de bodega"
        sx={{
          p: 0,
          borderRadius: '9999px',
          transition: 'transform 160ms ease',
          '&:hover': { transform: 'scale(1.03)' },
          '&:active': { transform: 'scale(0.97)' },
        }}
      >
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          badgeContent={
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: '9999px',
                bgcolor: isMenuOpen ? '#722f37' : '#18181b',
                border: '1.5px solid #0d0d0f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isMenuOpen ? '#fecdd3' : '#d4d4d8',
                boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
              }}
            >
              <KeyboardArrowDownRoundedIcon
                sx={{
                  fontSize: 13,
                  transition: 'transform 180ms ease',
                  transform: isMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </Box>
          }
        >
          <Avatar
            src={logoSrc}
            alt={wineryName}
            sx={{
              width: { xs: 38, sm: 42 },
              height: { xs: 38, sm: 42 },
              bgcolor: '#292524',
              fontSize: '0.9rem',
              border: '1px solid',
              borderColor: isMenuOpen
                ? 'rgba(244, 63, 94, 0.55)'
                : 'rgba(255, 255, 255, 0.16)',
              transition: 'border-color 160ms ease',
            }}
          >
            {initial}
          </Avatar>
        </Badge>
      </IconButton>

      <MuiMenu
        anchorEl={menuAnchorEl}
        open={isMenuOpen}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            'aria-label': 'Gestión de bodega',
            sx: {
              mt: 1.25,
              width: 276,
              borderRadius: 3.5,
              bgcolor: '#18181b',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#e4e4e7',
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.88)',
              p: 1,
            },
          },
        }}
      >
        <MenuItem
          component={Link}
          to="/bodega/perfil"
          onClick={handleCloseMenu}
          sx={{
            borderRadius: 2.5,
            px: 1.25,
            py: 1.25,
            mb: 0.75,
            bgcolor: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.07)',
              borderColor: 'rgba(255, 255, 255, 0.12)',
            },
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ width: '100%', minWidth: 0, alignItems: 'center' }}>
            <Avatar
              src={logoSrc}
              alt={wineryName}
              sx={{
                width: 36,
                height: 36,
                bgcolor: '#292524',
                fontSize: '0.85rem',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                flexShrink: 0,
              }}
            >
              {initial}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography
                  variant="body2"
                  noWrap
                  sx={{ fontWeight: 600, color: '#f4f4f5', fontSize: '0.84rem', lineHeight: 1.3 }}
                >
                  {wineryName}
                </Typography>
                <Chip
                  size="small"
                  label={statusConfig.label}
                  sx={{
                    height: 20,
                    flexShrink: 0,
                    fontSize: '0.62rem',
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    bgcolor: statusConfig.bgcolor,
                    color: statusConfig.color,
                    border: statusConfig.border,
                    '& .MuiChip-label': { px: 0.85 },
                  }}
                />
              </Stack>
              <Typography
                variant="caption"
                noWrap
                sx={{ display: 'block', color: '#a1a1aa', fontSize: '0.75rem', mt: 0.15 }}
              >
                {userEmail || 'bodega@ayvino.com'}
              </Typography>
            </Box>
          </Stack>
        </MenuItem>

        <Divider sx={{ my: 0.75, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

        <MenuItem
          component={Link}
          to="/bodega/configuracion"
          onClick={handleCloseMenu}
          sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
            <Settings className="h-4 w-4" />
          </ListItemIcon>
          <ListItemText
            primary="Configuración de bodega"
            slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }}
          />
        </MenuItem>

        <Divider sx={{ my: 0.75, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

        <MenuItem
          onClick={() => {
            handleCloseMenu();
            void onLogout();
          }}
          sx={{
            borderRadius: 2,
            fontSize: '0.8rem',
            py: 1,
            color: '#fb7185',
            '&:hover': { bgcolor: 'rgba(244, 63, 94, 0.1)' },
          }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: '#fb7185' }}>
            <LogOut className="h-4 w-4" />
          </ListItemIcon>
          <ListItemText
            primary="Cerrar sesión"
            slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }}
          />
        </MenuItem>
      </MuiMenu>
    </>
  );
}
