import { z } from 'zod';

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const SKILL_SUGGESTIONS = {
  cleaning: ['Deep cleaning', 'Bathroom cleaning', 'Sofa shampooing', 'Kitchen degreasing', 'Move-in cleaning'],
  plumbing: ['Leak repair', 'Tap & mixer fitting', 'Drain unclogging', 'Water tank cleaning', 'Geyser installation'],
  electrical: ['House wiring', 'Switchboard repair', 'Fan installation', 'Inverter setup', 'Light fitting'],
  carpentry: ['Furniture assembly', 'Door & lock repair', 'Modular kitchen', 'Wardrobe repair'],
  painting: ['Interior painting', 'Texture walls', 'Waterproofing', 'Wood polishing'],
  appliance_repair: ['Washing machine', 'Refrigerator', 'Microwave', 'RO purifier', 'Chimney'],
  ac_service: ['AC servicing', 'Gas refill', 'AC installation', 'Split AC', 'Window AC'],
  pest_control: ['Termite control', 'Cockroach treatment', 'Bed bug treatment', 'Mosquito control'],
  salon_women: ['Waxing', 'Facials', 'Threading', 'Manicure', 'Bridal makeup'],
  salon_men: ['Haircut', 'Beard styling', 'Head massage', 'Hair colour'],
  massage_spa: ['Swedish massage', 'Deep tissue', 'Aromatherapy', 'Foot reflexology'],
  home_tutoring: ['Mathematics', 'Physics', 'Chemistry', 'English', 'Board exam prep'],
  packers_movers: ['Packing', 'Local shifting', 'Intercity moves', 'Vehicle transport'],
  gardening: ['Lawn care', 'Pruning', 'Balcony gardens', 'Plant care'],
};

export const STEPS = [
  { key: 'basics', title: 'About you', blurb: 'Photo, contact and a short intro' },
  { key: 'services', title: 'Services', blurb: 'What you do and how long you have done it' },
  { key: 'location', title: 'Location', blurb: 'Where customers can find you' },
  { key: 'documents', title: 'Documents', blurb: 'ID and address proof for verification' },
  { key: 'review', title: 'Review', blurb: 'Check everything and submit' },
];

const phone = z
  .string()
  .trim()
  .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

export const basicsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name')
    .max(80)
    .regex(/^[\p{L}\p{M}' .-]+$/u, 'Letters and spaces only'),
  phone,
  headline: z.string().trim().max(100, 'Keep it under 100 characters'),
  bio: z.string().trim().min(30, 'Write at least 30 characters so customers get a feel for you').max(1000),
});

export const servicesSchema = z.object({
  categories: z.array(z.string()).min(1, 'Pick at least one category').max(5, 'Up to 5 categories'),
  skills: z.array(z.string()).min(1, 'Add at least one skill').max(15),
  experienceYears: z.coerce
    .number({ error: 'Enter a number' })
    .int('Whole years only')
    .min(0, "Can't be negative")
    .max(60, 'That seems like a lot'),
  hourlyRate: z.preprocess(
    (v) => (v === '' || v === null || v === undefined || Number.isNaN(v) ? null : Number(v)),
    z.number().int('Whole rupees only').min(0).max(100000).nullable(),
  ),
});

export const locationSchema = z.object({
  addressLine: z.string().trim().min(5, 'Enter your street address').max(200),
  city: z.string().trim().min(2, 'Enter your city').max(60),
  state: z.string().min(1, 'Pick your state'),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
  serviceRadiusKm: z.coerce.number().int().min(1).max(100),
});
