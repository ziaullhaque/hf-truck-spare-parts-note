import { env } from '@/lib/env'

export const BUSINESS = {
  name: 'HF Truck Spare Parts',
  altName: 'Hamza & Feni Auto Center',
  nameBn: 'এইচএফ ট্রাক স্পেয়ার পার্টস',
  type: 'Truck Spare Parts Retailer',
  location: 'Mahipal, Feni, Bangladesh',
  locationBn: 'মহিপাল, ফেনী',
  phone: env.businessPhone,
} as const
