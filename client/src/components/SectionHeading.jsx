import { motion } from 'framer-motion';

const SectionHeading = ({ eyebrow, title, description, center = false }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.3 }}
    transition={{ duration: 0.5 }}
    className={center ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}
  >
    {eyebrow ? <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-brand-primary">{eyebrow}</p> : null}
    <h2 className="font-display text-3xl font-bold tracking-tight text-brand-dark sm:text-4xl">{title}</h2>
    {description ? <p className="mt-4 text-base leading-7 text-brand-light">{description}</p> : null}
  </motion.div>
);

export default SectionHeading;
