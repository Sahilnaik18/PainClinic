import { Link } from 'react-router-dom';
import { clinicInfo, services } from '../utils/constants';
import logo from '../assets/logo.png';

const Footer = () => (
  <footer className="border-t border-brand-border bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)]">
    <div className="section-shell grid gap-10 py-14 md:grid-cols-2 xl:grid-cols-4">
      <div>
        <div className="flex items-center gap-3">
          <div className="brand-surface flex h-16 w-16 items-center justify-center overflow-hidden rounded-[22px] p-1.5">
            <img src={logo} alt={clinicInfo.name} className="h-full w-full scale-[1.08] object-contain" />
          </div>
          <p className="font-display text-2xl font-bold text-brand-dark">Pain Clinic</p>
        </div>
        <p className="mt-4 text-sm leading-7 text-brand-light">
          Trusted physiotherapy care focused on spine health, recovery, and better movement for every stage of healing.
        </p>
        <a
          href={clinicInfo.googleBusinessLink}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary mt-5"
        >
          View Google Business
        </a>
      </div>

      <div>
        <p className="font-display text-lg font-semibold text-brand-dark">Quick Links</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-brand-light">
          <Link to="/">Home</Link>
          <Link to="/services">Services</Link>
          <Link to="/about">About Doctor</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy-policy">Privacy Policy</Link>
        </div>
      </div>

      <div>
        <p className="font-display text-lg font-semibold text-brand-dark">Services</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-brand-light">
          {services.slice(0, 6).map((service) => (
            <span key={service.title}>{service.title}</span>
          ))}
        </div>
      </div>

      <div>
        <p className="font-display text-lg font-semibold text-brand-dark">Contact</p>
        <div className="mt-4 space-y-3 text-sm text-brand-light">
          <p>{clinicInfo.location}</p>
          <p>{clinicInfo.phone}</p>
          <p>{clinicInfo.hours}</p>
        </div>
      </div>
    </div>

    <div className="border-t border-brand-border py-5 text-center text-sm text-brand-light">
      Copyright {new Date().getFullYear()} {clinicInfo.name}. All rights reserved.
    </div>
  </footer>
);

export default Footer;
