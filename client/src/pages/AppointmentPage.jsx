import AppointmentForm from '../components/AppointmentForm';
import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';

const AppointmentPage = () => (
  <>
    <SEO title="Book Physiotherapy Appointment in Karwar | Spine Clinic Physiotherapy" path="/appointment" />
    <section className="section-gap bg-gradient-to-br from-white via-sky-50 to-emerald-50">
      <div className="section-shell">
        <SectionHeading
          eyebrow="Appointment Booking"
          title="Book your appointment in minutes"
          description="Submit your preferred slot and continue to WhatsApp for confirmation from the clinic team."
        />
        <div className="mt-12">
          <AppointmentForm />
        </div>
      </div>
    </section>
  </>
);

export default AppointmentPage;
