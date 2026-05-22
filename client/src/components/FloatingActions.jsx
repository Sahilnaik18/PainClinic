import { ArrowUp, Calendar, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { clinicInfo } from '../utils/constants';

const FloatingActions = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 320);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div className="fixed bottom-5 right-5 z-40 flex flex-col gap-3">
        <a
          href={`https://wa.me/${clinicInfo.whatsapp}`}
          target="_blank"
          rel="noreferrer"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-secondary text-white shadow-soft transition hover:-translate-y-1"
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle size={22} />
        </a>
        {showScrollTop ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand-primary shadow-soft"
          >
            <ArrowUp size={22} />
          </button>
        ) : null}
      </div>

      <div className="fixed inset-x-4 bottom-4 z-30 rounded-full bg-brand-dark p-2 shadow-soft lg:hidden">
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`tel:${clinicInfo.phone}`}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-brand-dark"
          >
            Call Now
          </a>
          <Link to="/appointment" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-primary px-4 py-3 text-sm font-semibold text-white">
            <Calendar size={18} />
            Book Appointment
          </Link>
        </div>
      </div>
    </>
  );
};

export default FloatingActions;
