import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const ServiceCard = ({ service }) => {
  const Icon = service.icon;

  return (
    <motion.article
      whileHover={{ y: -8 }}
      className="group rounded-[28px] border border-white/70 bg-white p-6 shadow-soft transition"
    >
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-emerald-100 text-brand-primary">
        <Icon size={26} />
      </div>
      <h3 className="font-display text-xl font-semibold text-brand-dark">{service.title}</h3>
      <p className="mt-3 text-sm leading-7 text-brand-light">{service.description}</p>
      <button className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary">
        Learn More
        <ArrowRight size={16} className="transition group-hover:translate-x-1" />
      </button>
    </motion.article>
  );
};

export default ServiceCard;
