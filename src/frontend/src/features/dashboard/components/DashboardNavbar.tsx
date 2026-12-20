import { useState, useRef, useEffect, type MouseEvent } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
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
import {
  Wine,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  History,
  Bookmark,
  User,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../auth';
import { cn } from '../../../lib/utils';
import { getAvatarUrl } from '../../../lib/avatar';
import CommunityModal from '../../../components/community/CommunityModal';

interface DashboardNavbarProps {
  stockCount?: number;
}

/**
 * DashboardNavbar Component
 * Barra de navegación superior con estética idéntica al Landing:
 * - Navbar Central (Descubrimiento): únicamente "Explorar", "Maridaje" y "Comunidad".
 * - Avatar Dropdown (Gestión Personal): Encabezado de usuario, Bloque Colección (Mi Cava con badge, Mi historial, Deseados),
 *   separador y Bloque Cuenta (Cuenta, Cerrar sesión).
 * - Efecto Smart Autohide al finalizar el Hero.
 * - Transparencia exacta al Landing (transparente en tope, translúcido con blur en scroll).
 */
export default function DashboardNavbar({
  stockCount = 24,
}: DashboardNavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboardRoute = location.pathname === '/dashboard';

  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);

  const isProfileMenuOpen = Boolean(menuAnchorEl);
  const lastScrollY = useRef(0);

  // Detección optimizada de dirección de scroll (smart autohide también en /dashboard):
  // - Al estar arriba (scrollY <= 140px en /dashboard o dentro del Hero en otras rutas) permanece visible.
  // - Al deslizar hacia abajo se oculta para dar más visión al catálogo; al subir vuelve a aparecer.
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
          const heroEl = document.getElementById('hero-section');
          const heroThreshold = isDashboardRoute
            ? 140
            : heroEl
              ? heroEl.offsetTop + heroEl.offsetHeight - 80
              : window.innerHeight * 0.8;

          const delta = currentScrollY - lastScrollY.current;

          // Al estar arriba de todo (scrollY <= 20px) es completamente transparente
          setIsScrolled(currentScrollY > 20);

          if (currentScrollY <= heroThreshold) {
            setIsVisible(true);
          } else if (delta > 8) {
            setIsVisible(false);
            setMenuAnchorEl(null);
            setMobileMenuOpen(false);
          } else if (delta < -8) {
            setIsVisible(true);
          }

          lastScrollY.current = Math.max(0, currentScrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [isDashboardRoute]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ayvino-navbar-offset', isVisible ? '72px' : '0px');
    return () => {
      document.documentElement.style.setProperty('--ayvino-navbar-offset', '72px');
    };
  }, [isVisible]);

  // Cerrar menú móvil al presionar Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuAnchorEl(null);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const isWinery = user?.role === 'Winery';
  const isAdmin = user?.role === 'Admin';
  const profilePath = user?.username ? `/perfil/${user.username}` : '/perfil';

  // Solo secciones de descubrimiento general en la barra horizontal central
  const discoveryLinks: { label: string; to?: string; isModal?: boolean }[] = [
    { label: 'Explorar', to: '/dashboard' },
    { label: 'Maridaje', to: '/maridaje' },
    { label: 'Comunidad', isModal: true },
  ];

  const handleOpenProfileMenu = (event: MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleCloseProfileMenu = () => {
    setMenuAnchorEl(null);
  };

  const handleExploreClick = () => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 w-full transition-all duration-300 transform',
          isVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none',
          isScrolled
            ? 'backdrop-blur-md bg-stone-950/60 border-b border-white/5 shadow-lg shadow-black/40'
            : 'bg-transparent border-b border-transparent shadow-none'
        )}
      >
        <div className="h-[72px] max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Columna 1 (Logo): branding oficial AyVino. idéntico al Landing */}
          <div className="flex items-center shrink-0">
            <Link
              to="/dashboard"
              state={{ resetExplore: Date.now() }}
              onClick={handleExploreClick}
              className="text-xl font-bold tracking-tight text-zinc-100 hover:text-white transition-colors"
            >
              AyVino<span className="text-rose-500">.</span>
            </Link>
          </div>

          {/* Columna 2 (Navbar Central): únicamente descubrimiento general */}
          <nav
            aria-label="Navegación principal de descubrimiento"
            className="hidden md:flex items-center gap-8 lg:gap-10 transition-all duration-300"
          >
            {discoveryLinks.map((link) =>
              link.isModal ? (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => setCommunityOpen(true)}
                  className="text-[15px] font-medium text-zinc-300 hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  {link.label}
                </button>
              ) : (
                <NavLink
                  key={link.label}
                  to={link.to!}
                  state={link.label === 'Explorar' ? { resetExplore: Date.now() } : undefined}
                  onClick={link.label === 'Explorar' ? handleExploreClick : undefined}
                  className={({ isActive }) =>
                    cn(
                      'text-[15px] font-medium transition-colors duration-150 whitespace-nowrap',
                      isActive ? 'text-white font-semibold' : 'text-zinc-300 hover:text-white'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              )
            )}

            {isWinery && (
              <NavLink
                to="/bodega/dashboard"
                className={({ isActive }) =>
                  cn(
                    'text-[15px] font-medium transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap',
                    isActive ? 'text-white font-semibold' : 'text-zinc-300 hover:text-white'
                  )
                }
              >
                <LayoutDashboard className="h-4 w-4 text-zinc-400" />
                <span>Bodega</span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  cn(
                    'text-[15px] font-medium transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap text-rose-300 hover:text-white font-semibold',
                    isActive && 'text-white'
                  )
                }
              >
                <Shield className="h-4 w-4 text-rose-400" />
                <span>Panel Admin</span>
              </NavLink>
            )}
          </nav>

          {/* Columna 3 (Acciones): Trigger unificado Avatar + Badge Chevron */}
          <div className="flex items-center gap-4 shrink-0">
            <IconButton
              type="button"
              onClick={handleOpenProfileMenu}
              aria-expanded={isProfileMenuOpen}
              aria-haspopup="menu"
              aria-label="Menú de perfil de usuario"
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
                      bgcolor: isProfileMenuOpen ? '#722f37' : '#18181b',
                      border: '1.5px solid #0d0d0f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isProfileMenuOpen ? '#fecdd3' : '#d4d4d8',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                    }}
                  >
                    <KeyboardArrowDownRoundedIcon
                      sx={{
                        fontSize: 13,
                        transition: 'transform 180ms ease',
                        transform: isProfileMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </Box>
                }
              >
                <Avatar
                  src={getAvatarUrl(user)}
                  alt={user?.username || 'Usuario'}
                  sx={{
                    width: { xs: 38, sm: 42 },
                    height: { xs: 38, sm: 42 },
                    bgcolor: '#292524',
                    fontSize: '0.9rem',
                    border: '1px solid',
                    borderColor: isProfileMenuOpen
                      ? 'rgba(244, 63, 94, 0.55)'
                      : 'rgba(255, 255, 255, 0.16)',
                    transition: 'border-color 160ms ease',
                  }}
                />
              </Badge>
            </IconButton>

            <MuiMenu
              anchorEl={menuAnchorEl}
              open={isProfileMenuOpen}
              onClose={handleCloseProfileMenu}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{
                paper: {
                  'aria-label': 'Gestión de usuario y bodega',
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
              {/* Cabecera clicable hacia Mi Perfil: Avatar 36px + Nombre + Badge elegante + Email */}
              <MenuItem
                component={Link}
                to={profilePath}
                onClick={handleCloseProfileMenu}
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
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', width: '100%', minWidth: 0 }}>
                  <Avatar
                    src={getAvatarUrl(user)}
                    alt={user?.username || 'Usuario'}
                    sx={{
                      width: 36,
                      height: 36,
                      bgcolor: '#292524',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      flexShrink: 0,
                    }}
                  />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ fontWeight: 600, color: '#f4f4f5', fontSize: '0.84rem', lineHeight: 1.3 }}
                      >
                        {user?.username || 'Martina Sommelier'}
                      </Typography>
                      {(isAdmin || isWinery) && (
                        <Chip
                          size="small"
                          label={user?.role}
                          sx={{
                            height: 20,
                            flexShrink: 0,
                            fontSize: '0.62rem',
                            fontWeight: 600,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            bgcolor: 'rgba(114, 47, 55, 0.38)',
                            color: '#fecdd3',
                            border: '1px solid rgba(244, 63, 94, 0.35)',
                            '& .MuiChip-label': { px: 0.85 },
                          }}
                        />
                      )}
                    </Stack>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ display: 'block', color: '#a1a1aa', fontSize: '0.75rem', mt: 0.15 }}
                    >
                      {user?.email || 'sommelier@ayvino.com'}
                    </Typography>
                  </Box>
                </Stack>
              </MenuItem>

              <Divider sx={{ my: 0.75, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

              <MenuItem
                component={Link}
                to="/cava"
                onClick={handleCloseProfileMenu}
                sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
                  <Wine className="h-4 w-4" />
                </ListItemIcon>
                <ListItemText primary="Mi Cava" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
                <Box
                  component="span"
                  sx={{
                    ml: 1,
                    px: 1,
                    py: 0.25,
                    borderRadius: '9999px',
                    bgcolor: 'rgba(255, 255, 255, 0.08)',
                    fontFamily: 'monospace',
                    fontSize: '0.7rem',
                    color: '#d4d4d8',
                  }}
                >
                  {stockCount}
                </Box>
              </MenuItem>

              <MenuItem
                component={Link}
                to={user?.username ? `/perfil/${user.username}?tab=historial` : '/perfil?tab=historial'}
                onClick={handleCloseProfileMenu}
                sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
                  <History className="h-4 w-4" />
                </ListItemIcon>
                <ListItemText primary="Mi historial" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
              </MenuItem>

              <MenuItem
                component={Link}
                to={user?.username ? `/perfil/${user.username}?tab=favoritos` : '/perfil?tab=favoritos'}
                onClick={handleCloseProfileMenu}
                sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
                  <Bookmark className="h-4 w-4" />
                </ListItemIcon>
                <ListItemText primary="Favoritos" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
              </MenuItem>

              <Divider sx={{ my: 0.75, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

              <MenuItem
                component={Link}
                to="/cuenta"
                onClick={handleCloseProfileMenu}
                sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
                  <User className="h-4 w-4" />
                </ListItemIcon>
                <ListItemText primary="Cuenta" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
              </MenuItem>

              {isWinery && (
                <MenuItem
                  component={Link}
                  to="/bodega/dashboard"
                  onClick={handleCloseProfileMenu}
                  sx={{ borderRadius: 2, fontSize: '0.8rem', py: 1 }}
                >
                  <ListItemIcon sx={{ minWidth: 32, color: '#a1a1aa' }}>
                    <LayoutDashboard className="h-4 w-4" />
                  </ListItemIcon>
                  <ListItemText primary="Panel Bodega" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
                </MenuItem>
              )}

              <Divider sx={{ my: 0.75, borderColor: 'rgba(255, 255, 255, 0.08)' }} />

              <MenuItem
                onClick={() => {
                  handleCloseProfileMenu();
                  void handleLogout();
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
                <ListItemText primary="Cerrar sesión" slotProps={{ primary: { sx: { fontSize: '0.8rem', fontWeight: 500 } } }} />
              </MenuItem>
            </MuiMenu>

            {/* Botón de Menú Móvil */}
            <div className="flex md:hidden items-center">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Menú de navegación"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Menú Desplegable Móvil */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-white/5 bg-stone-950/95 backdrop-blur-md px-6 py-5 space-y-4">
            <div className="flex items-center gap-3 p-3 bg-stone-900/60 rounded-xl border border-white/5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-800 overflow-hidden">
                <img
                  src={getAvatarUrl(user)}
                  alt={user?.username || 'Usuario'}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(user?.username || 'AyVino')}&backgroundColor=1c1917,292524`;
                  }}
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-100">{user?.username || 'Martina Sommelier'}</p>
                <p className="text-[11px] text-zinc-400">{user?.email || 'sommelier@ayvino.com'}</p>
              </div>
            </div>

            <div className="flex flex-col space-y-2 text-sm font-medium">
              {discoveryLinks.map((link) =>
                link.isModal ? (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setCommunityOpen(true);
                    }}
                    className="text-left py-2 text-[15px] font-medium text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {link.label}
                  </button>
                ) : (
                  <NavLink
                    key={link.label}
                    to={link.to!}
                    state={link.label === 'Explorar' ? { resetExplore: Date.now() } : undefined}
                    onClick={
                      link.label === 'Explorar'
                        ? handleExploreClick
                        : () => setMobileMenuOpen(false)
                    }
                    className={({ isActive }) =>
                      cn(
                        'py-2 text-[15px] font-medium transition-colors',
                        isActive ? 'text-white font-semibold' : 'text-zinc-300 hover:text-white'
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                )
              )}

              <hr className="my-1 border-t border-white/5" />

              <Link
                to="/cava"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-2 text-[15px] font-medium text-zinc-300 hover:text-white"
              >
                <span>Mi Cava</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-xs text-zinc-400">
                  {stockCount}
                </span>
              </Link>

              <Link
                to={user?.username ? `/perfil/${user.username}?tab=historial` : '/perfil?tab=historial'}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[15px] font-medium text-zinc-300 hover:text-white"
              >
                Mi historial
              </Link>

              <Link
                to={user?.username ? `/perfil/${user.username}?tab=favoritos` : '/perfil?tab=favoritos'}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[15px] font-medium text-zinc-300 hover:text-white"
              >
                Favoritos
              </Link>

              <Link
                to="/cuenta"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[15px] font-medium text-zinc-300 hover:text-white"
              >
                Cuenta
              </Link>

              {isWinery && (
                <Link
                  to="/bodega/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[15px] font-medium text-zinc-200 hover:text-white flex items-center gap-2"
                >
                  <LayoutDashboard className="h-4 w-4 text-zinc-400" />
                  <span>Panel Bodega</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-[15px] font-medium text-rose-300 hover:text-white flex items-center gap-2 font-semibold"
                >
                  <Shield className="h-4 w-4 text-rose-400" />
                  <span>Panel de Administración</span>
                </Link>
              )}
            </div>

            <div className="pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleLogout();
                }}
                className="w-full text-center py-2.5 rounded-xl border border-rose-500/20 text-rose-400 font-medium text-xs uppercase tracking-wider hover:bg-rose-500/10 cursor-pointer"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Modal de Comunidad */}
      <CommunityModal isOpen={communityOpen} onClose={() => setCommunityOpen(false)} />
    </>
  );
}
