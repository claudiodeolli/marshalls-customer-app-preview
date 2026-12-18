'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactElement } from 'react';
import { useAuth } from '@/lib/AuthContext';
import {
  MONTH_NAMES,
  PROFILE_PHOTO_STORAGE_KEY,
  PROFILE_PHOTO_UPDATED_EVENT_NAME,
  WEEKDAY_NAMES,
} from './Navbar.constants';
import type { NavbarProps } from './Navbar.interface';

function MenuIcon(): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="feather feather-menu ficon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function LogoutIcon(): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ marginRight: '7px', flexShrink: 0 }}
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function buildGreeting(firstName: string): string {
  const now = new Date();
  const greetingName = firstName !== '' ? `${firstName}! ` : '';

  return `Olá, ${greetingName} Hoje é ${WEEKDAY_NAMES[now.getDay()]}, ${now.getDate()} de ${MONTH_NAMES[now.getMonth()]} de ${now.getFullYear()}`;
}

function readProfilePhotoUrl(event: Event): string | null {
  if (!(event instanceof CustomEvent)) return null;

  const detail: unknown = event.detail;

  if (typeof detail !== 'object' || detail === null) return null;

  if (!('url' in detail)) return null;

  const url: unknown = detail.url;

  return typeof url === 'string' ? url : null;
}

// P-261217-W06: the menu is rendered at the root of the page so it stays above
// the thin line under the header (.app-content::before/::after, z-index 13),
// which the header and everything inside it sit below. It keeps the place it
// had inside the header: 4px under the avatar button, aligned to its right
// edge, with the text settings it inherited from that button.
interface DropdownPosition {
  top: number;
  right: number;
}

const DROPDOWN_OFFSET_PX = 4;

function measureDropdownPosition(anchor: HTMLElement): DropdownPosition {
  // Measured from the padding box, as absolute positioning inside the button
  // was: the button has a 2px border.
  const anchorRect = anchor.getBoundingClientRect();
  const paddingBoxBottom = anchorRect.top + anchor.clientTop + anchor.clientHeight;
  const paddingBoxRight = anchorRect.left + anchor.clientLeft + anchor.clientWidth;
  return {
    top: paddingBoxBottom + DROPDOWN_OFFSET_PX,
    right: document.documentElement.clientWidth - paddingBoxRight,
  };
}

export default function Navbar({ onHamburgerClick }: NavbarProps): ReactElement {
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null);
  const [greeting, setGreeting] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const dropdownRef = useRef<HTMLLIElement | null>(null);

  const firstName = user?.name?.split(' ')[0] ?? user?.firstName ?? '';
  const initials = firstName !== '' ? firstName[0].toUpperCase() : '?';

  useEffect(() => {
    setGreeting(buildGreeting(firstName));
  }, [firstName]);

  useEffect(() => {
    const savedProfilePhoto = localStorage.getItem(PROFILE_PHOTO_STORAGE_KEY);

    if (savedProfilePhoto !== null) setProfilePhoto(savedProfilePhoto);

    function handleProfilePhotoUpdated(event: Event): void {
      const profilePhotoUrl = readProfilePhotoUrl(event);

      if (profilePhotoUrl !== null) setProfilePhoto(profilePhotoUrl);
    }

    window.addEventListener(PROFILE_PHOTO_UPDATED_EVENT_NAME, handleProfilePhotoUpdated);

    return () => window.removeEventListener(PROFILE_PHOTO_UPDATED_EVENT_NAME, handleProfilePhotoUpdated);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (dropdownRef.current === null) return;

      if (!(event.target instanceof Node)) return;

      if (!dropdownRef.current.contains(event.target)) setIsDropdownOpen(false);
    }

    function closeDropdown(): void {
      setIsDropdownOpen(false);
    }

    document.addEventListener('click', handleClickOutside);
    window.addEventListener('resize', closeDropdown);

    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('resize', closeDropdown);
    };
  }, []);

  return (
    <nav
      className="header-navbar navbar navbar-expand-lg align-items-center floating-nav navbar-light navbar-shadow"
      role="navigation"
      data-nav="brand-center"
    >
      <div className="navbar-container d-flex content" style={{ height: '70.38px', alignItems: 'center' }}>
        <div className="bookmark-wrapper d-flex align-items-center">
          <ul className="nav navbar-nav">
            <li className="nav-item d-xl-none">
              <a
                className="nav-link menu-toggle"
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  onHamburgerClick();
                }}
                style={{ padding: '7px 10.5px' }}
              >
                <MenuIcon />
              </a>
            </li>
          </ul>
          <ul className="nav navbar-nav">
            <li className="nav-item d-none d-xl-block">
              <a
                className="nav-link"
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  onHamburgerClick();
                }}
                style={{ cursor: 'pointer' }}
              >
                <MenuIcon />
              </a>
            </li>
          </ul>
        </div>

        <ul className="nav navbar-nav align-items-center ml-auto">
          {greeting !== '' && (
            <li className="nav-item">
              <span className="navbar-greeting">{greeting}</span>
            </li>
          )}
          <li className="nav-item dropdown dropdown-user" ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              className={`nav-item-user-btn${isDropdownOpen ? ' nav-item-user-btn--open' : ''}`}
              onClick={(event) => {
                event.stopPropagation();
                setDropdownPosition(measureDropdownPosition(event.currentTarget));
                setIsDropdownOpen((currentDropdownOpen) => !currentDropdownOpen);
              }}
            >
              <div
                className="_user-avatar"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: profilePhoto !== '' ? 'transparent' : 'linear-gradient(145deg, #003DFF 0%, #00E5FF 95%)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '16px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                {profilePhoto !== '' ? (
                  <img
                    src={profilePhoto}
                    alt="Foto de perfil"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  initials
                )}
              </div>

              {isDropdownOpen &&
                dropdownPosition !== null &&
                createPortal(
                  <div
                    data-user-dd="1"
                    className="_dropdown-enter"
                    style={{
                      display: 'block',
                      position: 'fixed',
                      lineHeight: 1,
                      letterSpacing: 'normal',
                      textAlign: 'center',
                      top: `${dropdownPosition.top}px`,
                      right: `${dropdownPosition.right}px`,
                      background: '#fff',
                      border: '1px solid #ebe9f1',
                      borderRadius: '5.012px',
                      boxShadow: '0 5px 25px rgba(34,41,47,0.1)',
                      minWidth: '180px',
                      zIndex: 9999,
                    }}
                  >
                    <a
                      href="#"
                      className="_sair-link"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '10.5px 17.92px',
                        color: '#ea5455',
                        fontWeight: 500,
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                      onClick={(event) => {
                        event.preventDefault();
                        setIsDropdownOpen(false);
                        logout();
                      }}
                    >
                      <LogoutIcon />
                      Sair
                    </a>
                  </div>,
                  document.body,
                )}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
