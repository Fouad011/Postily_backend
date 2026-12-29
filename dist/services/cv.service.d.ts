export declare function extractPdfText(filePath: string): Promise<string>;
export declare function heuristicExtract(text: string): {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    location: string;
    linkedIn: string;
    portfolio: string;
    professionalTitle: string;
    summary: string;
    education: never[];
    experience: never[];
    skills: string[];
    personalSkills: never[];
    languages: {
        language: string;
        level: string;
    }[];
    certifications: never[];
    projects: never[];
    interests: string;
    otherInformation: string;
    rawPreview: string;
};
export declare function getActiveCv(userId: string): Promise<(import("mongoose").Document<unknown, {}, import("../models/UserCv.js").IUserCv, {}, {}> & import("../models/UserCv.js").IUserCv & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}) | null>;
export declare function createOrReplaceCv(userId: string, payload: any, file?: {
    name: string;
    url: string;
    storagePath: string;
    mimeType: string;
    size: number;
}): Promise<import("mongoose").Document<unknown, {}, import("../models/UserCv.js").IUserCv, {}, {}> & import("../models/UserCv.js").IUserCv & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
export declare function deleteCv(userId: string): Promise<{
    ok: boolean;
}>;
