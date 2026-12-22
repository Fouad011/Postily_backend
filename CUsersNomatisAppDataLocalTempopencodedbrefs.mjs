import mongoose from 'mongoose';
import {env} from './src/config/env.ts';
import {Category,CityRegion} from './src/models/index.ts';
await mongoose.connect(env.MONGODB_URI);
const cats=await Category.find().select('name slug').lean();
const cities=await CityRegion.find().select('cityName slug').lean();
console.log('CATS='+JSON.stringify(cats.map((c)=>({fr:c.name?.fr,slug:c.slug}))));
console.log('CITIES='+JSON.stringify(cities.map((c)=>({fr:c.cityName?.fr,slug:c.slug}))));
await mongoose.disconnect();
