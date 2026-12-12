export const PROPERTY_TYPES = [
  { value: 'house', label: 'House', plural: 'Houses' },
  { value: 'apartment', label: 'Apartment', plural: 'Apartments' },
  { value: 'plot', label: 'Plot / Land', plural: 'Plots / Land' },
  { value: 'commercial', label: 'Commercial', plural: 'Commercial' },
  { value: 'farmhouse', label: 'Farmhouse', plural: 'Farmhouses' },
] as const;

export const PURPOSES = [
  { value: 'sale', label: 'For Sale' },
  { value: 'rent', label: 'For Rent' },
  { value: 'sold', label: 'Sold' },
] as const;

export const CURRENCIES = ['USD', 'PKR', 'AED', 'SAR', 'GBP', 'EUR', 'INR', 'CAD', 'AUD'];

export const TRACKING_STATUSES = [
  'Newly Added', 'Interested', 'Shortlisted', 'Contacted', 'Visit Scheduled',
  'Visited', 'Negotiating', 'Rejected', 'Purchased', 'Sold / Unavailable',
];

export const CONDITIONS = ['New', 'Excellent', 'Good', 'Needs Renovation', 'Under Construction'];
export const FURNISHINGS = ['Unfurnished', 'Semi-furnished', 'Furnished'];

export const SOURCES = [
  'Facebook Marketplace', 'Facebook Group', 'Zameen', 'OLX', 'WhatsApp', 'Instagram',
  'Property Dealer', 'Direct Owner', 'Website', 'Referral', 'Physical Visit', 'Other',
];

export const CONTACT_TYPES = ['Owner', 'Agent', 'Dealer', 'Builder', 'Other'];

export const AMENITIES = [
  { id: 'parking', name: 'Parking' }, { id: 'garage', name: 'Garage' },
  { id: 'balcony', name: 'Balcony' }, { id: 'terrace', name: 'Terrace' },
  { id: 'garden', name: 'Garden' }, { id: 'security', name: 'Security' },
  { id: 'elevator', name: 'Elevator' }, { id: 'basement', name: 'Basement' },
  { id: 'servant', name: 'Servant Quarter' }, { id: 'corner', name: 'Corner Property' },
  { id: 'west-open', name: 'West Open' }, { id: 'road-facing', name: 'Road Facing' },
  { id: 'central-ac', name: 'Central AC' }, { id: 'heating', name: 'Heating' },
  { id: 'pool', name: 'Pool' }, { id: 'gym', name: 'Gym' }, { id: 'ev', name: 'EV Charger' },
  { id: 'electricity', name: 'Electricity' }, { id: 'gas', name: 'Gas' }, { id: 'water', name: 'Water Supply' },
];
export const UTILITY_IDS = ['electricity', 'gas', 'water'];

export const VISIT_STATUSES = ['Planned', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'];

export const INSPECTION_ITEMS = [
  'Construction quality', 'Water availability', 'Electricity availability', 'Gas availability',
  'Street condition', 'Parking availability', 'Neighbourhood condition', 'Security',
  'Noise levels', 'Natural lighting', 'Ventilation', 'Ownership documents', 'Renovation requirements',
];

export const DECISION_STEPS = [
  'Initial research & save options', 'Schedule property visits', 'Take photos & notes',
  'Compare top choices', 'Finalize decision / next steps',
];

export const NOTE_CATEGORIES = ['General', 'Advantages', 'Disadvantages', 'Negotiation', 'Observation', 'Neighbourhood'];

export const typeLabel = (value: string) => PROPERTY_TYPES.find((t) => t.value === value)?.label ?? value;
export const purposeLabel = (value: string) => PURPOSES.find((p) => p.value === value)?.label ?? value;
