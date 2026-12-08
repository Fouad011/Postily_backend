import mongoose, { Document } from 'mongoose';
export interface BilingualText {
    ar: string;
    fr: string;
}
export declare const BilingualSchema: mongoose.Schema<BilingualText, mongoose.Model<BilingualText, any, any, any, mongoose.Document<unknown, any, BilingualText, any, {}> & BilingualText & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, mongoose.DefaultSchemaOptions, BilingualText, mongoose.Document<unknown, {}, mongoose.FlatRecord<BilingualText>, {}, mongoose.DefaultSchemaOptions> & mongoose.FlatRecord<BilingualText> & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>;
export declare const OptionalBilingualSchema: mongoose.Schema<Partial<BilingualText>, mongoose.Model<Partial<BilingualText>, any, any, any, mongoose.Document<unknown, any, Partial<BilingualText>, any, {}> & Partial<BilingualText> & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, mongoose.DefaultSchemaOptions, Partial<BilingualText>, mongoose.Document<unknown, {}, mongoose.FlatRecord<Partial<BilingualText>>, {}, mongoose.DefaultSchemaOptions> & mongoose.FlatRecord<Partial<BilingualText>> & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>;
export type OrganizationType = 'ministry' | 'public_office' | 'private_company' | 'institution';
export interface IOrganization extends Document {
    name: BilingualText;
    slug: string;
    type: OrganizationType;
    logo?: string;
    website?: string;
    description?: Partial<BilingualText>;
    city?: string;
    featured: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Organization: mongoose.Model<IOrganization, {}, {}, {}, mongoose.Document<unknown, {}, IOrganization, {}, {}> & IOrganization & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
