import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const NotFoundPage = () => (
  <>
    <SEO title="Page Not Found | Spine Clinic Physiotherapy" />
    <section className="section-shell flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-primary">404</p>
      <h1 className="mt-4 font-display text-4xl font-bold text-brand-dark">This page could not be found.</h1>
      <p className="mt-4 max-w-xl text-brand-light">Let’s get you back to the main clinic website or appointment booking flow.</p>
      <Link to="/" className="btn-primary mt-8">
        Return Home
      </Link>
    </section>
  </>
);

export default NotFoundPage;
