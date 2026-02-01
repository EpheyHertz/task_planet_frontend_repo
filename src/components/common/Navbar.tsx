import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
} from '@mui/material';
import { Home, Add, Logout } from '@mui/icons-material';
import { useAuth } from '../../context/useAuth';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    logout();
    navigate('/login');
  };

  // Don't show navbar on login/signup pages
  if (location.pathname === '/login' || location.pathname === '/signup') {
    return null;
  }

  return (
    <AppBar 
      position="fixed" 
      sx={{ 
        bgcolor: 'white', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            color: '#1976d2',
            cursor: 'pointer',
          }}
          onClick={() => navigate('/feed')}
        >
          TaskPlanet
        </Typography>

        {user ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              color="primary"
              onClick={() => navigate('/feed')}
              sx={{ 
                bgcolor: location.pathname === '/feed' ? 'rgba(25, 118, 210, 0.1)' : 'transparent' 
              }}
            >
              <Home />
            </IconButton>
            
            <IconButton
              color="primary"
              onClick={() => navigate('/create')}
              sx={{ 
                bgcolor: location.pathname === '/create' ? 'rgba(25, 118, 210, 0.1)' : 'transparent' 
              }}
            >
              <Add />
            </IconButton>

            <IconButton onClick={handleMenu}>
              <Avatar
                sx={{ width: 32, height: 32, bgcolor: '#1976d2' }}
                src={user.profilePicture}
              >
                {user.username?.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem disabled>
                <Typography variant="body2" color="textSecondary">
                  @{user.username}
                </Typography>
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <Logout sx={{ mr: 1, fontSize: 20 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
        ) : (
          <Box>
            <Button color="primary" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/signup')}
              sx={{ ml: 1 }}
            >
              Sign Up
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
