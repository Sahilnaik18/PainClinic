import FAQAccordion from '../components/FAQAccordion';
import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';
import { faqItems } from '../utils/constants';

const FAQPage = () => (
  <>
    <SEO title="Physiotherapy FAQs | Spine Clinic Physiotherapy" path="/faq" />
    <section className="section-gap bg-gradient-to-br from-white via-sky-50 to-emerald-50">
      <div className="section-shell">
        <SectionHeading
          eyebrow="FAQ"
          title="Helpful answers before your visit"
          description="A quick guide to booking, services, home visits, and preparing for your first appointment."
          center
        />
        <div className="mx-auto mt-12 max-w-4xl">
          <FAQAccordion items={faqItems} />
        </div>
      </div>
    </section>
  </>
);

export default FAQPage;
