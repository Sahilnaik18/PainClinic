import { motion } from 'framer-motion';
import { ArrowRight, Calendar, CheckCircle2, Phone, Quote, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import doctorImage from '../assets/doctor-arjun.png';
import logo from '../assets/logo.png';
import AppointmentForm from '../components/AppointmentForm';
import DoctorProfileCard from '../components/DoctorProfileCard';
import FAQAccordion from '../components/FAQAccordion';
import SEO from '../components/SEO';
import SectionHeading from '../components/SectionHeading';
import ServiceCard from '../components/ServiceCard';
import TestimonialCard from '../components/TestimonialCard';
import {
  clinicInfo,
  faqItems,
  galleryCards,
  services,
  testimonialHighlights,
  testimonials,
  trustBadges,
} from '../utils/constants';

const heroStats = [
  { value: '5.0', label: 'Google Rating' },
  { value: '32+', label: 'Patient Reviews' },
  { value: '10+', label: 'Years Experience' },
  { value: '9', label: 'Specialized Services' },
];

const recoveryJourney = [
  'Book a real clinic-managed slot online',
  'Get a tailored assessment and treatment roadmap',
  'Track follow-ups and long-term recovery with the clinic team',
];

const HomePage = () => (
  <>
    <SEO path="/" />

    <section className="relative overflow-hidden bg-hero-grid">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(14,165,233,0.14),transparent_20%),radial-gradient(circle_at_80%_20%,rgba(34,197,94,0.12),transparent_20%)]" />
      <div className="section-shell section-gap relative grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="eyebrow-chip"
          >
            5.0 Google Rating • Trusted physiotherapy care in Karwar
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mt-6 font-display text-5xl font-bold tracking-tight text-brand-dark sm:text-6xl"
          >
            Expert Care for Back & Spine Health
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 max-w-2xl text-lg leading-8 text-brand-light"
          >
            Personalised physiotherapy by Dr. Arjun Upadhyay at NH-66, Majali, Karwar. Recover faster, move better,
            live pain-free.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-8 flex flex-wrap gap-4"
          >
            <Link to="/appointment" className="btn-primary">
              <Calendar size={18} />
              Book Appointment
            </Link>
            <a href={`tel:${clinicInfo.phone}`} className="btn-secondary">
              <Phone size={18} />
              Call Now
            </a>
          </motion.div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {heroStats.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.2 + index * 0.08 }}
                className="glass-card rounded-3xl p-5 text-center"
              >
                <p className="font-display text-3xl font-bold text-brand-dark">{item.value}</p>
                <p className="mt-1 text-sm font-semibold text-brand-light">{item.label}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative"
        >
          <div className="glass-card rounded-[36px] p-6 sm:p-8">
            <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="rounded-[30px] bg-gradient-to-br from-brand-primary via-brand-accent to-brand-secondary p-8 text-white shadow-soft">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-white/10 p-1 backdrop-blur">
                    <img src={logo} alt={clinicInfo.name} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-50">Spine Clinic Physiotherapy</p>
                    <p className="text-sm text-blue-100">Modern healthcare startup style care</p>
                  </div>
                </div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-50">Lead Physiotherapist</p>
                <h3 className="mt-5 font-display text-3xl font-bold">{clinicInfo.doctor}</h3>
                <p className="mt-2 text-blue-50">{clinicInfo.qualification}</p>
                <div className="mt-8 grid gap-4">
                  {[
                    'Personalized treatment strategy',
                    'Evidence-based manual therapy',
                    'Slot-based booking for faster confirmation',
                  ].map((point) => (
                    <div key={point} className="flex items-start gap-3 rounded-2xl bg-white/15 p-4 backdrop-blur">
                      <CheckCircle2 className="mt-0.5" size={18} />
                      <p className="text-sm text-blue-50">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-soft">
                <img src={doctorImage} alt={clinicInfo.doctor} className="h-[320px] w-full object-cover object-top" />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <ShieldCheck size={18} />
                    <p className="text-sm font-semibold">Managed booking slots and structured follow-up care</p>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-brand-light">
                    Patients choose real available slots, and the clinic can track repeat visits, follow-ups, and reminders from one dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>

    <section className="section-shell section-gap">
      <DoctorProfileCard />
    </section>

    <section className="section-gap bg-gradient-to-b from-sky-50/80 to-transparent">
      <div className="section-shell">
        <SectionHeading
          eyebrow="Our Specializations"
          title="9 Ways We Help You Heal"
          description="Each treatment plan is built around your symptoms, goals, lifestyle, and pace of recovery."
          center
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <ServiceCard key={service.title} service={service} />
          ))}
        </div>
      </div>
    </section>

    <section className="section-shell section-gap">
      <SectionHeading
        eyebrow="Why Choose Us"
        title="Clinical precision with a calm, premium patient experience"
        description="A local clinic presence with startup-quality systems, trusted communication, and carefully supervised treatment plans."
        center
      />
      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {trustBadges.map((badge) => (
          <div key={badge} className="rounded-[28px] border border-white/70 bg-white p-6 shadow-soft">
            <p className="font-display text-xl font-semibold text-brand-dark">{badge}</p>
          </div>
        ))}
      </div>
    </section>

    <section className="section-gap bg-white">
      <div className="section-shell grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[34px] bg-gradient-to-br from-slate-900 via-blue-900 to-emerald-800 p-8 text-white shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">Clinic Experience</p>
          <h2 className="mt-4 font-display text-4xl font-bold">Designed to feel professional, personal, and reassuring.</h2>
          <div className="mt-8 space-y-4">
            {testimonialHighlights.map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <Star size={18} className="mt-0.5 text-amber-300" fill="currentColor" />
                <p className="text-sm leading-7 text-blue-50">{item}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-[24px] border border-white/10 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-100">Recovery Journey</p>
            <div className="mt-4 space-y-3">
              {recoveryJourney.map((step, index) => (
                <div key={step} className="flex items-start gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">
                    {index + 1}
                  </div>
                  <p className="text-sm leading-7 text-blue-50">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {galleryCards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rounded-[30px] border border-white/80 bg-white p-6 shadow-soft"
            >
              <div className="mb-5 h-40 overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,rgba(37,99,235,0.12),rgba(14,165,233,0.08),rgba(34,197,94,0.12))]">
                {index === 0 ? (
                  <img src={doctorImage} alt={clinicInfo.doctor} className="h-full w-full object-cover object-top mix-blend-multiply" />
                ) : (
                  <div className="flex h-full items-center justify-center text-brand-primary">
                    <Sparkles size={32} />
                  </div>
                )}
              </div>
              <h3 className="font-display text-xl font-semibold text-brand-dark">{card.title}</h3>
              <p className="mt-3 text-sm leading-7 text-brand-light">{card.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    <section className="section-gap bg-gradient-to-br from-blue-50 via-white to-emerald-50">
      <div className="section-shell">
        <SectionHeading
          eyebrow="Patient Reviews"
          title="Stories that reflect real recovery"
          description="A few words from patients who trusted Spine Clinic Physiotherapy with their healing journey."
          center
        />
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <div className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-dark shadow-soft">
            Google Rating: 5.0 / 5
          </div>
          <div className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-dark shadow-soft">
            32+ Verified Patient Reviews
          </div>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <TestimonialCard key={testimonial.name} testimonial={testimonial} />
          ))}
        </div>
        <div className="mt-10 rounded-[30px] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Quote className="mt-1 text-brand-primary" size={22} />
              <div>
                <p className="font-display text-2xl font-semibold text-brand-dark">Local trust, premium communication</p>
                <p className="mt-2 text-sm text-brand-light">
                  Add your live Google Business review URL here after deployment for stronger conversion and SEO.
                </p>
              </div>
            </div>
            <a
              href={clinicInfo.googleBusinessLink}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              View Google Business
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>

    <section className="section-shell section-gap">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[32px] bg-white p-8 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-primary">About Doctor</p>
          <h2 className="mt-4 font-display text-4xl font-bold text-brand-dark">{clinicInfo.doctor}</h2>
          <p className="mt-4 text-base leading-8 text-brand-light">
            Dr. Arjun Upadhyay is a dedicated physiotherapist known for combining evidence-based treatment with deeply
            personalised care. His approach focuses on reducing pain, improving movement, and building long-term spine
            and musculoskeletal resilience.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {['MPT', 'BPT', 'Certified Manual Therapist', 'Dry Needling Specialist', 'Sports Rehab Certified'].map(
              (certification) => (
                <div key={certification} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-brand-dark">
                  {certification}
                </div>
              )
            )}
          </div>
        </div>
        <div id="book-appointment">
          <SectionHeading
            eyebrow="Book Appointment"
            title="Choose a live slot and start your recovery journey"
            description="The booking form uses clinic-managed appointment slots so patients, reminders, and follow-ups stay in sync."
          />
          <div className="mt-8">
            <AppointmentForm />
          </div>
        </div>
      </div>
    </section>

    <section className="section-gap bg-white">
      <div className="section-shell grid gap-12 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <SectionHeading
            eyebrow="Contact"
            title="Easy to find, easy to reach"
            description="Visit us in Majali, Karwar or connect instantly by phone and WhatsApp."
          />
          <div className="mt-8 space-y-4 rounded-[32px] border border-brand-border bg-brand-background p-6 shadow-soft">
            <p className="text-sm text-brand-light">Address</p>
            <p className="font-semibold text-brand-dark">{clinicInfo.location}</p>
            <p className="text-sm text-brand-light">Phone / WhatsApp</p>
            <p className="font-semibold text-brand-dark">{clinicInfo.phone}</p>
            <p className="text-sm text-brand-light">Clinic Hours</p>
            <p className="font-semibold text-brand-dark">{clinicInfo.hours}</p>
            <a
              href="https://maps.google.com/?q=NH-66%2C%20Majali%2C%20Karwar%2C%20Karnataka%20581345"
              target="_blank"
              rel="noreferrer"
              className="btn-primary mt-2"
            >
              Get Directions
            </a>
          </div>
        </div>
        <div className="overflow-hidden rounded-[36px] border border-brand-border shadow-soft">
          <iframe
            title="Spine Clinic Physiotherapy location"
            src="https://maps.google.com/maps?q=NH-66,%20Majali,%20Karwar,%20Karnataka%20581345&t=&z=13&ie=UTF8&iwloc=&output=embed"
            className="h-[420px] w-full"
            loading="lazy"
          />
        </div>
      </div>
    </section>

    <section className="section-gap bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="section-shell">
        <SectionHeading
          eyebrow="Frequently Asked Questions"
          title="Answers that help you book with confidence"
          description="If you need anything else, call the clinic and we’ll guide you personally."
          center
        />
        <div className="mx-auto mt-12 max-w-4xl">
          <FAQAccordion items={faqItems} />
        </div>
      </div>
    </section>
  </>
);

export default HomePage;
