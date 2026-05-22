import DoctorProfileCard from '../components/DoctorProfileCard';
import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';

const AboutPage = () => (
  <>
    <SEO title="About Dr. Arjun Upadhyay | Spine Clinic Physiotherapy" path="/about" />
    <section className="section-gap bg-gradient-to-br from-white via-sky-50 to-emerald-50">
      <div className="section-shell">
        <SectionHeading
          eyebrow="About Doctor"
          title="Clinical expertise with a deeply personalised approach"
          description="Dr. Arjun Upadhyay helps patients recover from pain, surgery, neurological conditions, and performance-limiting injuries with clear plans and close follow-through."
        />
        <div className="mt-12">
          <DoctorProfileCard />
        </div>
        <div className="mt-10 rounded-[32px] bg-white p-8 shadow-soft">
          <p className="text-base leading-8 text-brand-light">
            With over a decade of hands-on physiotherapy experience, Dr. Arjun Upadhyay focuses on helping every patient
            move better, hurt less, and return to daily life with confidence. His care philosophy combines assessment
            depth, patient education, manual therapy, exercise prescription, and practical home guidance.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {['MPT', 'BPT', 'Certified Manual Therapist', 'Dry Needling Specialist', 'Sports Rehab Certified'].map(
              (item) => (
                <div key={item} className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-brand-dark">
                  {item}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  </>
);

export default AboutPage;
