import mongoose, { Document } from 'mongoose';
import { BilingualText } from './Organization.js';
export interface ICityRegion extends Document {
    regionCode: string;
    regionName: BilingualText;
    cityName: BilingualText;
    slug: string;
    isMajorCity: boolean;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}
export declare const CityRegion: mongoose.Model<ICityRegion, {}, {}, {}, mongoose.Document<unknown, {}, ICityRegion, {}, {}> & ICityRegion & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
