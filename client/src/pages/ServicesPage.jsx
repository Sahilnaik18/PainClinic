import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';
import ServiceCard from '../components/ServiceCard';
import { services } from '../utils/constants';

const ServicesPage = () => (
  <>
    <SEO title="Physiotherapy Services in Karwar | Spine Clinic Physiotherapy" path="/services" />
    <section className="section-gap bg-hero-grid">
      <div className="section-shell">
        <SectionHeading
          eyebrow="Services"
          title="Specialized physiotherapy care built around your recovery"
          description="From chronic back pain and sports injuries to neurological rehabilitation and home visits, our services are designed to restore movement with confidence."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <ServiceCard key={service.title} service={service} />
          ))}
        </div>
      </div>
    </section>
  </>
);

export default ServicesPage;
