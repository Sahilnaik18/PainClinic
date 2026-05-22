import { MapPin, MessageCircle, Phone } from 'lucide-react';
import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';
import { clinicInfo } from '../utils/constants';

const ContactPage = () => (
  <>
    <SEO title="Contact Spine Clinic Physiotherapy | Karwar" path="/contact" />
    <section className="section-gap bg-white">
      <div className="section-shell grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading
            eyebrow="Contact"
            title="Reach the clinic however you prefer"
            description="Call, WhatsApp, or visit the clinic in Majali, Karwar for personalised physiotherapy guidance."
          />
          <div className="mt-8 space-y-5">
            <div className="rounded-[28px] bg-slate-50 p-6 shadow-soft">
              <Phone className="mb-3 text-brand-primary" size={22} />
              <p className="font-semibold text-brand-dark">Phone</p>
              <a href={`tel:${clinicInfo.phone}`} className="mt-2 block text-brand-light">
                {clinicInfo.phone}
              </a>
            </div>
            <div className="rounded-[28px] bg-slate-50 p-6 shadow-soft">
              <MessageCircle className="mb-3 text-brand-secondary" size={22} />
              <p className="font-semibold text-brand-dark">WhatsApp</p>
              <a href={`https://wa.me/${clinicInfo.whatsapp}`} target="_blank" rel="noreferrer" className="mt-2 block text-brand-light">
                Chat with clinic
              </a>
            </div>
            <div className="rounded-[28px] bg-slate-50 p-6 shadow-soft">
              <MapPin className="mb-3 text-brand-accent" size={22} />
              <p className="font-semibold text-brand-dark">Address</p>
              <p className="mt-2 text-brand-light">{clinicInfo.location}</p>
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-[36px] border border-brand-border shadow-soft">
          <iframe
            title="Spine Clinic Physiotherapy map"
            src="https://maps.google.com/maps?q=NH-66,%20Majali,%20Karwar,%20Karnataka%20581345&t=&z=13&ie=UTF8&iwloc=&output=embed"
            className="h-[540px] w-full"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  </>
);

export default ContactPage;
