import mongoose from 'mongoose';
export declare function prepareApplication(userId: string, announcementId: string, opts: {
    mode: 'semi_auto' | 'auto';
    emailSubject: string;
    emailBody: string;
    matchScore?: number;
    matchReasons?: string[];
    recipientEmail?: string;
}): Promise<mongoose.Document<unknown, {}, import("../models/JobApplication.js").IJobApplication, {}, {}> & import("../models/JobApplication.js").IJobApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}>;
export declare function cancelPreparedApplication(userId: string, applicationId: string): Promise<mongoose.Document<unknown, {}, import("../models/JobApplication.js").IJobApplication, {}, {}> & import("../models/JobApplication.js").IJobApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}>;
export declare function ignorePreparedApplication(userId: string, applicationId: string): Promise<(mongoose.Document<unknown, {}, import("../models/JobApplication.js").IJobApplication, {}, {}> & import("../models/JobApplication.js").IJobApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}) | (mongoose.FlattenMaps<import("../models/JobApplication.js").IJobApplication> & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
})>;
export declare function restoreIgnoredApplication(userId: string, applicationId: string): Promise<(mongoose.Document<unknown, {}, import("../models/JobApplication.js").IJobApplication, {}, {}> & import("../models/JobApplication.js").IJobApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}) | (mongoose.FlattenMaps<import("../models/JobApplication.js").IJobApplication> & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
})>;
export declare function sendPreparedApplication(userId: string, applicationId: string): Promise<(mongoose.FlattenMaps<import("../models/JobApplication.js").IJobApplication> & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}) | null>;
