import { Menu, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { clinicInfo } from '../utils/constants';
import logo from '../assets/logo.png';

const links = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/80 backdrop-blur-xl">
      <div className="section-shell flex h-20 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="brand-surface flex h-14 w-14 items-center justify-center overflow-hidden rounded-[20px] p-1.5 sm:h-16 sm:w-16">
            <img src={logo} alt={clinicInfo.name} className="h-full w-full scale-[1.08] object-contain" />
          </div>
          <div>
            <p className="font-display text-lg font-bold text-brand-dark sm:text-xl">Pain Clinic</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-sm font-semibold transition ${isActive ? 'text-brand-primary' : 'text-brand-dark hover:text-brand-primary'}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <a href={`tel:${clinicInfo.phone}`} className="btn-secondary">
            <Phone size={18} />
            Call
          </a>
          <Link to="/appointment" className="btn-primary">
            Book Now
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-2xl border border-brand-border p-3 lg:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-brand-border bg-white lg:hidden">
          <div className="section-shell flex flex-col gap-4 py-4">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="text-sm font-semibold text-brand-dark"
              >
                {link.label}
              </NavLink>
            ))}
            <div className="flex gap-3">
              <a href={`tel:${clinicInfo.phone}`} className="btn-secondary flex-1">
                Call
              </a>
              <Link to="/appointment" onClick={() => setOpen(false)} className="btn-primary flex-1">
                Book
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
};

export default Navbar;
