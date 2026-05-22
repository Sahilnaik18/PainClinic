import { Award, Clock3, MapPin, Star } from 'lucide-react';
import { clinicInfo } from '../utils/constants';
import doctorImage from '../assets/doctor-arjun.png';

const DoctorProfileCard = () => (
  <div className="glass-card rounded-[32px] p-8">
    <div className="flex flex-col gap-8 lg:flex-row lg:items-center">
      <div className="h-36 w-36 rounded-[28px] bg-gradient-to-br from-brand-primary via-brand-accent to-brand-secondary p-[2px] shadow-soft">
        <img src={doctorImage} alt={clinicInfo.doctor} className="h-full w-full rounded-[26px] object-cover object-top" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-primary">Lead Physiotherapist</p>
        <h3 className="mt-2 font-display text-3xl font-bold text-brand-dark">{clinicInfo.doctor}</h3>
        <p className="mt-2 text-base text-brand-light">{clinicInfo.qualification}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4">
            <Award className="mb-2 text-brand-primary" size={20} />
            <p className="text-sm font-semibold text-brand-dark">10+ Years Experience</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <Star className="mb-2 text-brand-primary" size={20} />
            <p className="text-sm font-semibold text-brand-dark">32+ Reviews</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <Clock3 className="mb-2 text-brand-primary" size={20} />
            <p className="text-sm font-semibold text-brand-dark">{clinicInfo.hours}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <MapPin className="mb-2 text-brand-primary" size={20} />
            <p className="text-sm font-semibold text-brand-dark">Majali, Karwar</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default DoctorProfileCard;
