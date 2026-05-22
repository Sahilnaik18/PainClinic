import { Helmet } from 'react-helmet-async';
import { clinicInfo } from '../utils/constants';

const SEO = ({ title, description, path = '' }) => {
  const fullTitle = title || 'Best Physiotherapy Clinic in Karwar | Spine Clinic Physiotherapy';
  const fullDescription =
    description ||
    'Expert spine, back pain, sports injury and neurological physiotherapy care by Dr. Arjun Upadhyay at NH-66, Majali, Karwar.';
  const canonicalUrl = `https://www.spineclinicphysiotherapy.com${path}`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: clinicInfo.name,
    image: canonicalUrl,
    telephone: clinicInfo.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'NH-66, Majali',
      addressLocality: 'Karwar',
      addressRegion: 'Karnataka',
      postalCode: '581345',
      addressCountry: 'IN',
    },
    medicalSpecialty: 'Physiotherapy',
    openingHours: 'Mo-Sa 08:00-14:00',
    founder: clinicInfo.doctor,
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={fullDescription} />
      <meta
        name="keywords"
        content="Physiotherapy Karwar, Spine Clinic Karwar, Back Pain Treatment Karwar, Sports Rehab Karwar, Dr Arjun Upadhyay Physiotherapist"
      />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={fullDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content="website" />
      <meta property="twitter:card" content="summary_large_image" />
      <link rel="canonical" href={canonicalUrl} />
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
    </Helmet>
  );
};

export default SEO;
