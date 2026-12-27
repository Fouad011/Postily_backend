import mongoose from 'mongoose';
import { env } from './src/config/env.js';
import { Category, CityRegion, Organization, Announcement } from './src/models/index.js';

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  const cats = await Category.find().select('name slug').lean();
  const cities = await CityRegion.find().select('cityName regionName slug').lean();
  const orgs = await Organization.find().select('name slug').lean();
  console.log('CATEGORIES:', JSON.stringify(cats));
  console.log('CITIES:', JSON.stringify(cities));
  console.log('ORGS:', JSON.stringify(orgs));
  console.log('ANNOUNCEMENTS_COUNT:', await Announcement.countDocuments());
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
