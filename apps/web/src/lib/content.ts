// All homepage content. Replace with CMS data later.
export const contact = { phone: 'Phone: to be added', email: 'Email: to be added', address: 'Gonikoppal, Kodagu District, Karnataka, India' };

export const nav: { label: string; href: string; children?: [string, string][] }[] = [
  { label: 'Home', href: '#top' },
  { label: 'About Us', href: '#about', children: [['Our college', '#about'], ['Why Cauvery', '#why']] },
  { label: 'Academics', href: '#programmes' },
  { label: 'Departments', href: '#department', children: [['Computer Science & Applications', '#department']] },
  { label: 'Admissions', href: '#apply' },
  { label: 'Campus Life', href: '#campus' },
  { label: 'Placements', href: '#placements' },
  { label: 'IQAC', href: '#iqac' },
  { label: 'News & Events', href: '#news' },
  { label: 'Contact', href: '#contact' },
];

export const hero = {
  notice: 'Admissions Open 2026–27',
  title: 'Empowering Young Minds. Building Future Leaders.',
  text: 'Quality education, innovation and holistic development in the heart of Kodagu.',
};

export const programmes = [
  { name: 'BCA', text: 'Bachelor of Computer Applications' },
  { name: 'BCA – AI & ML', text: 'Computer applications with Artificial Intelligence and Machine Learning' },
  { name: 'B.Sc. Computer Science', text: 'Undergraduate science programme in computing' },
  { name: 'Other undergraduate programmes', text: 'Contact the college office for the full list' },
];

export const reasons = [
  ['17-acre campus', 'Room to study, play and meet.'],
  ['Computer laboratories', 'Modern labs for hands-on work.'],
  ['Wi-Fi-enabled campus', 'Connectivity for learning.'],
  ['Sports and activities', 'Life beyond the classroom.'],
  ['NCC, NSS and more', 'Including Rovers & Rangers and Red Cross.'],
  ['Career support', 'Career guidance and placement support.'],
  ['Clubs and technical events', 'Student clubs and technical activities.'],
];

export const placements = [['85', 'students placed'], ['22', 'companies in placement drives'], ['₹4 LPA', 'average salary'], ['₹6.5 LPA', 'highest package']];

export const news = [
  ['News', 'Sample headline (editable)', 'Replace this with a real college announcement.'],
  ['Event', 'Sample event (editable)', 'Add the event details and date once confirmed.'],
  ['Notice', 'Sample notice (editable)', 'Use this space for admission or academic notices.'],
];
