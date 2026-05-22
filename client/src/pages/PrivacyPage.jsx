import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';

const PrivacyPage = () => (
  <>
    <SEO title="Privacy Policy | Spine Clinic Physiotherapy" path="/privacy-policy" />
    <section className="section-gap bg-white">
      <div className="section-shell max-w-4xl">
        <SectionHeading
          eyebrow="Privacy Policy"
          title="Your information is handled with care"
          description="This website collects only the details needed to manage appointment requests and clinic communication."
        />
        <div className="mt-10 rounded-[32px] bg-slate-50 p-8 shadow-soft">
          <div className="space-y-6 text-sm leading-7 text-brand-light">
            <p>
              We collect appointment details such as your name, age, phone number, selected service, preferred date,
              preferred time, and complaint description for scheduling and follow-up purposes.
            </p>
            <p>
              Your information is used only by Spine Clinic Physiotherapy for appointment management, patient support,
              and related clinic communication.
            </p>
            <p>
              We do not sell personal information. Access to appointment data is restricted to authorised clinic staff.
            </p>
            <p>
              If you need your information corrected or removed, please contact the clinic directly.
            </p>
          </div>
        </div>
      </div>
    </section>
  </>
);

export default PrivacyPage;
