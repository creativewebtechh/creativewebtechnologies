import { Link } from 'react-router-dom';
import { ArrowUpRight, Github, Instagram, Linkedin, Mail, Phone, MessageCircle, Twitter } from 'lucide-react';
import { siteConfig } from '../../data/site';
import logo from '../../assets/creativewebtech-logo-transparent.png';

const footerServices = [
  { label: 'Web Development', href: '/services/web-development' },
  { label: 'Cloud Development', href: '/services/cloud-development' },
  { label: 'DevOps Engineering', href: '/services/devops-engineering' },
  { label: 'Software Engineering', href: '/services/software-engineering' },
];

const footerTraining = [
  { label: 'Technology Academy', href: '/academy' },
  { label: 'Web Development', href: '/academy/courses/html-and-css' },
  { label: 'Cloud Computing', href: '/academy/courses/cloud-computing' },
  { label: 'DevOps Training', href: '/academy/courses/devops-engineering' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-brand-border bg-white">
      <div className="container py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:pr-8">
            <Link to="/" className="flex items-center gap-3" aria-label={`${siteConfig.name} home`}>
              <img src={logo} alt="CREATIVEWEB TECHNOLOGIES LIMITED logo" className="h-12 w-auto max-w-[64px] object-contain" />
              <span className="text-xs font-extrabold uppercase leading-tight tracking-[0.12em] text-brand-charcoal">
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-5 text-sm leading-7 text-muted">{siteConfig.description}</p>
            <p className="mt-4 text-sm font-bold text-brand-turquoiseDark">{siteConfig.slogan}</p>
            <div className="mt-6 flex flex-col gap-3 text-sm text-muted">
              <a href={`mailto:${siteConfig.email}`} className="flex items-center gap-2 hover:text-brand-turquoiseDark">
                <Mail size={17} /> {siteConfig.email}
              </a>
              <a href={`tel:${siteConfig.phone}`} className="flex items-center gap-2 hover:text-brand-turquoiseDark">
                <Phone size={17} /> {siteConfig.phone}
              </a>
              <a
                href={`https://wa.me/${siteConfig.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-brand-turquoiseDark"
              >
                <MessageCircle size={17} /> WhatsApp
              </a>
            </div>
          </div>

          <div>
            <h2 className="mb-5 text-sm font-extrabold uppercase tracking-[0.16em] text-brand-charcoal">Company</h2>
            <ul className="space-y-3 text-sm text-muted">
              <li><Link className="hover:text-brand-turquoiseDark" to="/">Home</Link></li>
              <li><Link className="hover:text-brand-turquoiseDark" to="/about">About</Link></li>
              <li><Link className="hover:text-brand-turquoiseDark" to="/portfolio">Portfolio</Link></li>
              <li><Link className="hover:text-brand-turquoiseDark" to="/blog">Blog</Link></li>
              <li><Link className="hover:text-brand-turquoiseDark" to="/contact">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-5 text-sm font-extrabold uppercase tracking-[0.16em] text-brand-charcoal">Services</h2>
            <ul className="space-y-3 text-sm text-muted">
              {footerServices.map((item) => (
                <li key={item.href}>
                  <Link className="hover:text-brand-turquoiseDark" to={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-5 text-sm font-extrabold uppercase tracking-[0.16em] text-brand-charcoal">Training</h2>
            <ul className="space-y-3 text-sm text-muted">
              {footerTraining.map((item) => (
                <li key={item.href}>
                  <Link className="hover:text-brand-turquoiseDark" to={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
            <Link to="/academy" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-brand-orange hover:text-brand-orangeDark">
              Explore academy <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-brand-border">
        <div className="container flex flex-col gap-5 py-6 md:flex-row md:items-center md:justify-between">
          <p className="text-xs text-muted">
            © {currentYear} {siteConfig.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted">
            <Link className="hover:text-brand-turquoiseDark" to="/privacy">Privacy Policy</Link>
            <Link className="hover:text-brand-turquoiseDark" to="/terms">Terms and Conditions</Link>
            <span className="hidden h-4 w-px bg-brand-border sm:block" />
            <a href={siteConfig.social.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="hover:text-brand-turquoiseDark">
              <Github size={17} />
            </a>
            <a href={siteConfig.social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="hover:text-brand-turquoiseDark">
              <Linkedin size={17} />
            </a>
            <a href={siteConfig.social.twitter} target="_blank" rel="noopener noreferrer" aria-label="X" className="hover:text-brand-turquoiseDark">
              <Twitter size={17} />
            </a>
            <a href={siteConfig.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-brand-turquoiseDark">
              <Instagram size={17} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
