type CvProfile = {
    fullName?: string;
    email?: string;
    phone?: string;
    location?: string;
    professionalTitle?: string;
    summary?: string;
    skills?: string[];
    personalSkills?: string[];
    languages?: Array<string | {
        language?: string;
        level?: string;
    }>;
    education?: Array<{
        degree?: string;
        school?: string;
        startDate?: string;
        endDate?: string;
        description?: string;
    }>;
    experience?: Array<{
        title?: string;
        company?: string;
        startDate?: string;
        endDate?: string;
        description?: string;
    }>;
    certifications?: Array<string | {
        title?: string;
        issuer?: string;
        date?: string;
    }>;
    projects?: Array<{
        name?: string;
        description?: string;
        link?: string;
    }>;
    interests?: string;
    linkedIn?: string;
    portfolio?: string;
    address?: string;
    otherInformation?: string;
};
type JobOffer = {
    title?: string;
    organization?: string;
    location?: string;
    description?: string;
    requirements?: string;
    diplomaLevel?: string;
    type?: string;
};
export type MatchResult = {
    score: number;
    reasons: string[];
    missing: string[];
};
export type GeneratedEmail = {
    subject: string;
    body: string;
    language: 'fr' | 'ar';
};
export declare function scoreCvAgainstOffer(cv: CvProfile, offer: JobOffer): MatchResult;
declare function deterministicFallback(offer: JobOffer, language: 'fr' | 'ar'): GeneratedEmail;
export { deterministicFallback };
export declare function generateApplicationEmail(cv: CvProfile, offer: JobOffer, language?: 'fr' | 'ar'): Promise<GeneratedEmail>;
