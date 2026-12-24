import React from 'react';
import SdBanner from '../../assets/sd_banner.svg?react';
import { AppBar, Box, ButtonBase, IconButton, Link, Menu, MenuItem, Toolbar, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MenuIcon from '@mui/icons-material/Menu';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useQuery } from '@tanstack/react-query';
import { getSearchResults } from '../locations/api/locations';
import { useEffect, useState } from 'react';
import { Search, SearchIconWrapper, StyledInputBase } from 'components/search/search';
import { LinkRouter, SearchResultsDialog } from 'components';
import { random } from 'lodash';
import { SearchQueryParams } from '../locations/types';
import { toast } from 'react-toastify';
import { APP_BAR_COLOR } from 'config/theme';
import { useUserLocation } from '../../stores/geolocation-store';
import { useColorMode } from '../../providers/theme-provider';
import { useLocation } from 'react-router-dom';
import { useAskStatus, useAskRequestStore, looksLikeQuestion } from '../ask';
import { ChangeLocationModal } from '@features/geocoding/components/change-location';

export default function SearchAppBar() {
  const theme = useTheme();
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { mode, toggleColorMode } = useColorMode();

  const {location, isLoading: isLocating} = useUserLocation();
  const { pathname } = useLocation();
  const { enabled: askEnabled } = useAskStatus();
  const submitAsk = useAskRequestStore((s) => s.submit);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  
  const notify = () => toast("No results found", {});
  const [anchorElNav, setAnchorElNav] = useState<null | HTMLElement>(null);
  const [searchQuery, setSearchQuery] = useState<SearchQueryParams>({q: '', limit: 10})
  const [searchOpen, setSearchOpen] = useState<boolean>(false)
  // Used to make sure the query is unique if the same params are used
  const [queryId, setQueryId] = useState<number>(random(1, 1000))
  const pages: (keyof typeof pageMap)[] = ['Explore', 'Surf Spots', 'Buoys', 'About'];
  const pageMap = {
    'Explore': '/map',
    'Surf Spots': '/spots',
    'Buoys': '/buoys',
    'About': '/about'
  }
  
  const {data: searchResultData, isSuccess} = useQuery<Record<string, unknown>[]>({
    queryKey: ['search', queryId ,searchQuery],
    queryFn: () => getSearchResults(searchQuery),
    enabled: !!searchQuery && searchQuery.q.length > 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const renderNavLinks = (pageMap: {[key: string]: string}) => {
    const pageLinks = []
    for (const key in pageMap) {
      pageLinks.push(
        <LinkRouter 
          key={key} 
          to={pageMap[key]} 
          underline="none" 
          color="inherit" 
          sx={{ 
            color: 'white', 
            display: 'flex',
            alignItems: 'center',
            px: 2,
            py: 1,
            borderRadius: 1,
            textDecoration: 'none',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              textDecoration: 'none'
            }
          }}
        >
          <Typography 
            variant="h6" 
            noWrap 
            component="div" 
            sx={{
              fontSize: { md: '1rem', lg: '1.125rem' },
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            {key}
          </Typography>
        </LinkRouter>
      );
    }
    return pageLinks;
  }

  const handleSubmit = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.currentTarget.value.trim() !== '') {
      const query = e.currentTarget.value
      // On the home page with Ask on, a question goes to the hero box instead of spot search.
      if (askEnabled && pathname === '/' && looksLikeQuestion(query)) {
        submitAsk(query.trim())
        e.currentTarget.value = ''
        window.scrollTo?.({ top: 0 })
        return
      }
      setSearchQuery({q: query, limit: 10})
      setQueryId(random(1, 1000))
    }
  }

  const handleClose = () => {
    setSearchOpen(false);
    return
  };

  useEffect(() => {
    if (searchResultData?.length) {
      setSearchOpen(true)
    } else if (isSuccess && searchResultData?.length === 0) {
      notify();
    } else {
      setSearchOpen(false);
    }
  }, [searchResultData, isSuccess])

  const handleOpenNavMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNav(event.currentTarget);
  };

  const handleCloseNavMenu = () => {
    setAnchorElNav(null);
  };

  return (
    <>
    <SearchResultsDialog open={searchOpen} onClose={handleClose} searchTerm={searchQuery.q} results={searchResultData} />
    <Box sx={{ flexGrow: 1 }} id={'search-bar-header'} data-testid={'search-bar-header'}>
      <AppBar position="static" elevation={0} sx={{ backgroundColor: APP_BAR_COLOR, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <Toolbar 
          disableGutters 
          sx={{ 
            minHeight: { xs: '64px', sm: '70px' },
            px: { xs: 0.5, sm: 2 },
            py: { xs: 0.5, sm: 1 }
          }}
        >
          {/* Logo - Responsive sizing */}
          <Link href="/" aria-label="Surfe Diem home" underline="none" color="inherit" sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <SdBanner
              style={{
                height: 36,
                width: 'auto',
                maxWidth: isSmallMobile ? 120 : 180,
                color: '#6aebf5',
                marginLeft: 8,
                marginRight: 16,
              }}
            />
          </Link>

          {/* Mobile Menu Button - Improved touch target */}
          <Box sx={{ flexGrow: 1, display: { xs: 'flex', md: 'none' } }}>
            <IconButton
              size="large"
              aria-label="navigation menu"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleOpenNavMenu}
              color="inherit"
              sx={{ 
                padding: { xs: '12px', sm: '16px' },
                minWidth: '48px',
                minHeight: '48px'
              }}
            >
              <MenuIcon sx={{ fontSize: { xs: '24px', sm: '28px' } }} />
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorElNav}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'left',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'left',
              }}
              open={Boolean(anchorElNav)}
              onClose={handleCloseNavMenu}
              sx={{
                zIndex: theme.zIndex.modal,
                display: { xs: 'block', md: 'none' },
                '& .MuiPaper-root': {
                  minWidth: '200px',
                  mt: 1,
                  borderRadius: 2,
                  boxShadow: 3
                }
              }}
            >
              {pages.map((page, idx) => (
                <LinkRouter 
                  key={idx}
                  to={pageMap[page]} 
                  sx={{ 
                    width: '100%', 
                    textDecoration: 'none',
                    display: 'block'
                  }}
                >
                  <MenuItem 
                    onClick={handleCloseNavMenu}
                    sx={{ 
                      py: 1.5,
                      px: 2,
                      minHeight: '48px',
                      width: '100%'
                    }}
                  >
                    <Typography 
                      textAlign="center"
                      component="span"
                      sx={{ 
                        fontSize: '1rem',
                        fontWeight: 500,
                        color: 'text.primary'
                      }}
                    >
                      {page}
                    </Typography>  
                  </MenuItem>
                </LinkRouter>
              ))}
            </Menu>
          </Box>

          {/* Search Bar - Responsive sizing and positioning */}
          <Box sx={{ 
            flexGrow: { xs: 1, md: 0 },
            maxWidth: { xs: '100%', sm: '300px', md: '250px' },
            mx: { xs: 0.5, sm: 2 },
            // order: { xs: 1, md: 2 }
          }}>
            <Search sx={{ 
              width: '100%',
              minWidth: 0, // Allow shrinking
              '& .MuiInputBase-root': {
                height: { xs: '40px', sm: '44px' },
                fontSize: { xs: '14px', sm: '16px' }
              }
            }}>
              <SearchIconWrapper>
                <SearchIcon sx={{ fontSize: { xs: '20px', sm: '24px' } }} />
              </SearchIconWrapper>
              <StyledInputBase
                onKeyDown={(e) => handleSubmit(e)}
                placeholder={isSmallMobile ? "Search..." : "e.g., Santa Cruz, CA"}
                inputProps={{ 'aria-label': 'search' }}
                sx={{
                  '& input': {
                    paddingLeft: { xs: '40px', sm: '48px' },
                    fontSize: { xs: '14px', sm: '16px' }
                  }
                }}
              />
            </Search>
          </Box>

          {/* Desktop Navigation - Hidden on mobile */}
          <Box sx={{ 
            flexGrow: 0, 
            display: { xs: 'none', md: 'flex' },
            alignItems: 'center',
            gap: 1,
            // order: { xs: 2, md: 1 },
            ml: { md: 2 }
          }}>
            {renderNavLinks(pageMap)}
          </Box>
          {/* location display */}
          <Box sx={{
            justifyContent: 'flex-end',
            marginLeft: 'auto',
            flexGrow: 0,
            display: { xs: 'none', md: 'flex' },
            alignItems: 'center',
            ml: { md: 2 }
          }}>
            <ChangeLocationModal open={locationModalOpen} onClose={() => setLocationModalOpen(false)} />
            {location ? (
              <ButtonBase
                onClick={() => setLocationModalOpen(true)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.16)' },
                }}>
                {/* Status dot with faded outer ring */}
                <Box sx={{ position: 'relative', width: 10, height: 10, flexShrink: 0 }}>
                  <Box sx={{
                    position: 'absolute',
                    inset: -3,
                    borderRadius: '50%',
                    backgroundColor: 'primary.light',
                    opacity: 0.25,
                  }} />
                  <Box sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: 'primary.light',
                  }} />
                </Box>
                <Typography variant="body2" sx={{ color: 'white', fontWeight: 500, lineHeight: 1 }}>
                  {location.address}
                </Typography>
              </ButtonBase>
            ) : (
              <ButtonBase
                onClick={() => setLocationModalOpen(true)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.10)' },
                }}>
                <Box sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.3)',
                }} />
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 500, lineHeight: 1 }}>
                  {isLocating ? 'Detecting location…' : 'Set location'}
                </Typography>
              </ButtonBase>
            )}
          </Box>

          {/* Light/dark toggle */}
          <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <IconButton
              onClick={toggleColorMode}
              color="inherit"
              aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              sx={{ ml: 1 }}
            >
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
    </Box>
    </>
  );
}