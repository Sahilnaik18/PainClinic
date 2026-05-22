import { Quote, Star } from 'lucide-react';

const TestimonialCard = ({ testimonial }) => (
  <article className="rounded-[28px] border border-white/70 bg-white p-6 shadow-soft">
    <div className="mb-4 flex items-center justify-between">
      <div className="flex gap-1 text-amber-400">
        {[...Array(5)].map((_, index) => (
          <Star key={index} size={16} fill="currentColor" />
        ))}
      </div>
      <Quote className="text-blue-200" size={28} />
    </div>
    <p className="text-sm leading-7 text-brand-light">“{testimonial.quote}”</p>
    <div className="mt-6">
      <p className="font-display text-lg font-semibold text-brand-dark">{testimonial.name}</p>
      <p className="text-sm text-brand-light">{testimonial.type}</p>
    </div>
  </article>
);

export default TestimonialCard;
