import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { detailedServices } from '../../data/detailedServices';
import { courses } from '../../data/courses';

interface SearchResult {
  title: string;
  description: string;
  href: string;
  group: string;
}

const searchableItems: SearchResult[] = [
  { title: 'Home', description: 'Software engineering company homepage', href: '/', group: 'Pages' },
  { title: 'About Us', description: 'About CREATIVEWEB TECHNOLOGIES LIMITED', href: '/about', group: 'Pages' },
  { title: 'Services', description: 'Web, cloud, DevOps and software engineering', href: '/services', group: 'Pages' },
  { title: 'Technologies', description: 'Technologies used across our work', href: '/technologies', group: 'Pages' },
  { title: 'Portfolio', description: 'Selected project work', href: '/portfolio', group: 'Pages' },
  { title: 'Contact', description: 'Contact the team', href: '/contact', group: 'Pages' },
  { title: 'Technology Academy', description: 'Practical technology training', href: '/academy', group: 'Pages' },
  ...detailedServices.map((service) => ({
    title: service.title,
    description: service.description,
    href: `/services/${service.slug}`,
    group: 'Services',
  })),
  ...courses.map((course) => ({
    title: course.title,
    description: course.description,
    href: `/academy/courses/${course.slug}`,
    group: 'Courses',
  })),
];

export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < 2) return [];
    return searchableItems
      .filter((item) => `${item.title} ${item.description} ${item.group}`.toLowerCase().includes(normalized))
      .slice(0, 8);
  }, [query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-full p-2.5 text-brand-charcoal transition-colors hover:bg-brand-pale hover:text-brand-turquoiseDark"
        aria-label="Open site search"
      >
        <Search size={20} strokeWidth={2.2} />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-brand-charcoal/50 px-4 pt-20 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search this website"
            className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-panel"
          >
            <div className="flex items-center gap-3 border-b border-brand-border px-5 py-4">
              <Search size={22} className="text-brand-turquoiseDark" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search services, courses and pages"
                className="w-full border-none bg-transparent text-base outline-none placeholder:text-muted"
                aria-label="Search query"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 hover:bg-brand-light"
                aria-label="Close search"
              >
                <X size={20} />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {query.trim().length < 2 && (
                <p className="px-3 py-6 text-sm text-muted">Enter at least two characters to search.</p>
              )}
              {query.trim().length >= 2 && results.length === 0 && (
                <p className="px-3 py-6 text-sm text-muted">No matching pages found.</p>
              )}
              {results.map((result) => (
                <Link
                  key={result.href}
                  to={result.href}
                  onClick={() => setIsOpen(false)}
                  className="group flex items-start justify-between gap-4 rounded-2xl px-4 py-3 transition-colors hover:bg-brand-pale"
                >
                  <span>
                    <span className="block text-sm font-bold text-brand-charcoal">{result.title}</span>
                    <span className="mt-1 block text-xs text-muted">{result.description}</span>
                  </span>
                  <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-turquoiseDark">
                    {result.group}
                    <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
