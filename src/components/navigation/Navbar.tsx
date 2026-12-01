import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { siteConfig } from '../../data/site';
import logo from '../../assets/creativewebtech-logo-transparent.png';
import { SearchDialog } from './SearchDialog';
import { ButtonLink } from '../ui/ButtonLink';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) firstLinkRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <header className="sticky top-0 z-50 h-20 border-b border-brand-border bg-white/95 lg:backdrop-blur-md">
      <nav className="container flex h-full items-center justify-between gap-4" aria-label="Primary navigation">
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label={`${siteConfig.name} home`}>
          <img src={logo} alt="CREATIVEWEB TECHNOLOGIES LIMITED logo" className="h-10 w-auto max-w-[52px] object-contain" />
          <span className="hidden max-w-[190px] text-[11px] font-extrabold uppercase leading-tight tracking-[0.12em] text-brand-charcoal sm:block">
            {siteConfig.name}
          </span>
          <span className="max-w-[120px] text-[9px] font-extrabold uppercase leading-tight tracking-[0.08em] text-brand-charcoal sm:hidden">
            {siteConfig.name}
          </span>
        </Link>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex">
          {siteConfig.nav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                clsx(
                  'relative py-2 text-sm font-semibold transition-colors hover:text-brand-turquoiseDark',
                  isActive ? 'text-brand-turquoiseDark' : 'text-brand-charcoal'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  <span
                    className={clsx(
                      'absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full bg-brand-turquoise transition-all duration-200',
                      isActive ? 'w-7' : 'w-0'
                    )}
                  />
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ButtonLink to="/contact" variant="orange" size="sm" className="hidden sm:inline-flex">
            Get in touch
          </ButtonLink>
          <SearchDialog />
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setIsOpen((value) => !value)}
            className="rounded-full p-2.5 text-brand-charcoal transition-colors hover:bg-brand-pale lg:hidden"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      <div
        id="mobile-menu"
        className={clsx(
          'fixed inset-x-0 bottom-0 top-20 z-40 overflow-y-auto bg-white transition-all duration-200 lg:hidden',
          isOpen ? 'visible opacity-100' : 'invisible opacity-0'
        )}
        aria-hidden={!isOpen}
      >
        <div className="container flex flex-col gap-1 py-8">
          {siteConfig.nav.map((item, index) => (
            <NavLink
              key={item.href}
              to={item.href}
              ref={index === 0 ? firstLinkRef : undefined}
              end={item.href === '/'}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'flex items-center justify-between border-b border-brand-border py-4 text-lg font-bold',
                  isActive ? 'text-brand-turquoiseDark' : 'text-brand-charcoal'
                )
              }
            >
              {item.label}
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
            </NavLink>
          ))}
          <ButtonLink
            to="/academy"
            variant="orange"
            className="mt-6 w-full"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => setIsOpen(false)}
          >
            Academy
          </ButtonLink>
          <ButtonLink
            to="/contact"
            variant="orange"
            className="mt-6 w-full"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => setIsOpen(false)}
          >
            Get in touch
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
