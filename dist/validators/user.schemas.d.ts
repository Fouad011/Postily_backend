import { z } from 'zod';
export declare const consentAcceptanceSchema: z.ZodObject<{
    acceptTerms: z.ZodLiteral<true>;
    acceptPrivacy: z.ZodLiteral<true>;
    acceptAiProcessing: z.ZodLiteral<true>;
    version: z.ZodLiteral<"2026-12-25.1">;
}, "strip", z.ZodTypeAny, {
    version: "2026-12-25.1";
    acceptTerms: true;
    acceptPrivacy: true;
    acceptAiProcessing: true;
}, {
    version: "2026-12-25.1";
    acceptTerms: true;
    acceptPrivacy: true;
    acceptAiProcessing: true;
}>;
export declare const userRegisterSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    phone: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    location: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    professionalTitle: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    preferredLanguage: z.ZodDefault<z.ZodOptional<z.ZodEnum<["fr", "ar"]>>>;
} & {
    acceptTerms: z.ZodLiteral<true>;
    acceptPrivacy: z.ZodLiteral<true>;
    acceptAiProcessing: z.ZodLiteral<true>;
    version: z.ZodLiteral<"2026-12-25.1">;
}, "strip", z.ZodTypeAny, {
    name: string;
    version: "2026-12-25.1";
    email: string;
    phone: string;
    location: string;
    professionalTitle: string;
    preferredLanguage: "ar" | "fr";
    password: string;
    acceptTerms: true;
    acceptPrivacy: true;
    acceptAiProcessing: true;
}, {
    name: string;
    version: "2026-12-25.1";
    email: string;
    password: string;
    acceptTerms: true;
    acceptPrivacy: true;
    acceptAiProcessing: true;
    phone?: string | undefined;
    location?: string | undefined;
    professionalTitle?: string | undefined;
    preferredLanguage?: "ar" | "fr" | undefined;
}>;
export declare const userLoginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const userProfileUpdateSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    location: z.ZodOptional<z.ZodString>;
    professionalTitle: z.ZodOptional<z.ZodString>;
    preferredLanguage: z.ZodOptional<z.ZodEnum<["fr", "ar"]>>;
    agentMode: z.ZodOptional<z.ZodEnum<["paused", "semi_auto", "auto"]>>;
    autonomousEnabled: z.ZodOptional<z.ZodBoolean>;
    maxAutonomousApplicationsPerDay: z.ZodOptional<z.ZodNumber>;
    minMatchScore: z.ZodOptional<z.ZodNumber>;
    maxAgeWithoutDeadlineDays: z.ZodOptional<z.ZodEffects<z.ZodNumber, 30 | 90, number>>;
    preferredOfferType: z.ZodOptional<z.ZodEnum<["all", "job", "internship"]>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    phone?: string | undefined;
    location?: string | undefined;
    professionalTitle?: string | undefined;
    agentMode?: "auto" | "paused" | "semi_auto" | undefined;
    autonomousEnabled?: boolean | undefined;
    maxAutonomousApplicationsPerDay?: number | undefined;
    minMatchScore?: number | undefined;
    maxAgeWithoutDeadlineDays?: 30 | 90 | undefined;
    preferredOfferType?: "job" | "internship" | "all" | undefined;
    preferredLanguage?: "ar" | "fr" | undefined;
}, {
    name?: string | undefined;
    phone?: string | undefined;
    location?: string | undefined;
    professionalTitle?: string | undefined;
    agentMode?: "auto" | "paused" | "semi_auto" | undefined;
    autonomousEnabled?: boolean | undefined;
    maxAutonomousApplicationsPerDay?: number | undefined;
    minMatchScore?: number | undefined;
    maxAgeWithoutDeadlineDays?: number | undefined;
    preferredOfferType?: "job" | "internship" | "all" | undefined;
    preferredLanguage?: "ar" | "fr" | undefined;
}>;
export declare const cvSchema: z.ZodObject<{
    fullName: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    email: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    phone: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    address: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    location: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    linkedIn: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    portfolio: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    professionalTitle: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    summary: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    education: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        degree: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        school: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        location: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        startDate: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        endDate: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        description: string;
        startDate: string;
        endDate: string;
        location: string;
        degree: string;
        school: string;
    }, {
        description?: string | undefined;
        startDate?: string | undefined;
        endDate?: string | undefined;
        location?: string | undefined;
        degree?: string | undefined;
        school?: string | undefined;
    }>, "many">>>;
    experience: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        title: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        company: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        location: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        startDate: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        endDate: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        current: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        description: string;
        title: string;
        startDate: string;
        endDate: string;
        location: string;
        company: string;
        current: boolean;
    }, {
        description?: string | undefined;
        title?: string | undefined;
        startDate?: string | undefined;
        endDate?: string | undefined;
        location?: string | undefined;
        company?: string | undefined;
        current?: boolean | undefined;
    }>, "many">>>;
    skills: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], unknown>>>;
    personalSkills: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], unknown>>>;
    languages: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
        language: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        level: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        language: string;
        level: string;
    }, {
        language?: string | undefined;
        level?: string | undefined;
    }>, "many">, {
        language: string;
        level: string;
    }[], unknown>>>;
    certifications: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
        title: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        issuer: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        date: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        date: string;
        title: string;
        issuer: string;
    }, {
        date?: string | undefined;
        title?: string | undefined;
        issuer?: string | undefined;
    }>, "many">, {
        date: string;
        title: string;
        issuer: string;
    }[], unknown>>>;
    projects: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        link: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        link: string;
        description: string;
    }, {
        name?: string | undefined;
        link?: string | undefined;
        description?: string | undefined;
    }>, "many">>>;
    interests: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    otherInformation: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    phone: string;
    location: string;
    professionalTitle: string;
    fullName: string;
    address: string;
    linkedIn: string;
    portfolio: string;
    summary: string;
    education: {
        description: string;
        startDate: string;
        endDate: string;
        location: string;
        degree: string;
        school: string;
    }[];
    experience: {
        description: string;
        title: string;
        startDate: string;
        endDate: string;
        location: string;
        company: string;
        current: boolean;
    }[];
    skills: string[];
    personalSkills: string[];
    languages: {
        language: string;
        level: string;
    }[];
    certifications: {
        date: string;
        title: string;
        issuer: string;
    }[];
    projects: {
        name: string;
        link: string;
        description: string;
    }[];
    interests: string;
    otherInformation: string;
}, {
    email?: string | undefined;
    phone?: string | undefined;
    location?: string | undefined;
    professionalTitle?: string | undefined;
    fullName?: string | undefined;
    address?: string | undefined;
    linkedIn?: string | undefined;
    portfolio?: string | undefined;
    summary?: string | undefined;
    education?: {
        description?: string | undefined;
        startDate?: string | undefined;
        endDate?: string | undefined;
        location?: string | undefined;
        degree?: string | undefined;
        school?: string | undefined;
    }[] | undefined;
    experience?: {
        description?: string | undefined;
        title?: string | undefined;
        startDate?: string | undefined;
        endDate?: string | undefined;
        location?: string | undefined;
        company?: string | undefined;
        current?: boolean | undefined;
    }[] | undefined;
    skills?: unknown;
    personalSkills?: unknown;
    languages?: unknown;
    certifications?: unknown;
    projects?: {
        name?: string | undefined;
        link?: string | undefined;
        description?: string | undefined;
    }[] | undefined;
    interests?: string | undefined;
    otherInformation?: string | undefined;
}>;
export declare const rechargeRequestSchema: z.ZodObject<{
    fullName: z.ZodString;
    accountEmail: z.ZodString;
    amountMad: z.ZodNumber;
    bankReference: z.ZodString;
    transferDate: z.ZodDate;
    selectedAmountMad: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    fullName: string;
    accountEmail: string;
    amountMad: number;
    bankReference: string;
    transferDate: Date;
    selectedAmountMad: number;
}, {
    fullName: string;
    accountEmail: string;
    amountMad: number;
    bankReference: string;
    transferDate: Date;
    selectedAmountMad: number;
}>;
export declare const adminSettingsSchema: z.ZodObject<{
    freeBalanceMad: z.ZodOptional<z.ZodNumber>;
    applicationPriceMad: z.ZodOptional<z.ZodNumber>;
    analysisFeeMad: z.ZodOptional<z.ZodNumber>;
    cvAnalysisFeeMad: z.ZodOptional<z.ZodNumber>;
    bankName: z.ZodOptional<z.ZodString>;
    bankAccountName: z.ZodOptional<z.ZodString>;
    bankAccountIban: z.ZodOptional<z.ZodString>;
    bankAccountRib: z.ZodOptional<z.ZodString>;
    bankSwift: z.ZodOptional<z.ZodString>;
    bankInstructions: z.ZodOptional<z.ZodString>;
    aiProvider: z.ZodOptional<z.ZodEnum<["openai", "groq", "gemini"]>>;
    aiModel: z.ZodOptional<z.ZodString>;
    minMatchScore: z.ZodOptional<z.ZodNumber>;
    maxJobsAnalyzedPerUserPerDay: z.ZodOptional<z.ZodNumber>;
    maxEmailsPerUserPerDay: z.ZodOptional<z.ZodNumber>;
    maxAutonomousApplicationsPerDay: z.ZodOptional<z.ZodNumber>;
    maxAutonomousApplicationsPerRun: z.ZodOptional<z.ZodNumber>;
    jobMatchThreshold: z.ZodOptional<z.ZodNumber>;
    autonomousEnabledGlobal: z.ZodOptional<z.ZodBoolean>;
    serviceNoticeEnabled: z.ZodOptional<z.ZodBoolean>;
    serviceNoticeTitleFr: z.ZodOptional<z.ZodString>;
    serviceNoticeTitleAr: z.ZodOptional<z.ZodString>;
    serviceNoticeMessageFr: z.ZodOptional<z.ZodString>;
    serviceNoticeMessageAr: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    maxAutonomousApplicationsPerDay?: number | undefined;
    minMatchScore?: number | undefined;
    freeBalanceMad?: number | undefined;
    applicationPriceMad?: number | undefined;
    analysisFeeMad?: number | undefined;
    cvAnalysisFeeMad?: number | undefined;
    bankName?: string | undefined;
    bankAccountName?: string | undefined;
    bankAccountIban?: string | undefined;
    bankAccountRib?: string | undefined;
    bankSwift?: string | undefined;
    bankInstructions?: string | undefined;
    serviceNoticeEnabled?: boolean | undefined;
    serviceNoticeTitleFr?: string | undefined;
    serviceNoticeTitleAr?: string | undefined;
    serviceNoticeMessageFr?: string | undefined;
    serviceNoticeMessageAr?: string | undefined;
    aiProvider?: "openai" | "groq" | "gemini" | undefined;
    aiModel?: string | undefined;
    maxJobsAnalyzedPerUserPerDay?: number | undefined;
    maxEmailsPerUserPerDay?: number | undefined;
    maxAutonomousApplicationsPerRun?: number | undefined;
    jobMatchThreshold?: number | undefined;
    autonomousEnabledGlobal?: boolean | undefined;
}, {
    maxAutonomousApplicationsPerDay?: number | undefined;
    minMatchScore?: number | undefined;
    freeBalanceMad?: number | undefined;
    applicationPriceMad?: number | undefined;
    analysisFeeMad?: number | undefined;
    cvAnalysisFeeMad?: number | undefined;
    bankName?: string | undefined;
    bankAccountName?: string | undefined;
    bankAccountIban?: string | undefined;
    bankAccountRib?: string | undefined;
    bankSwift?: string | undefined;
    bankInstructions?: string | undefined;
    serviceNoticeEnabled?: boolean | undefined;
    serviceNoticeTitleFr?: string | undefined;
    serviceNoticeTitleAr?: string | undefined;
    serviceNoticeMessageFr?: string | undefined;
    serviceNoticeMessageAr?: string | undefined;
    aiProvider?: "openai" | "groq" | "gemini" | undefined;
    aiModel?: string | undefined;
    maxJobsAnalyzedPerUserPerDay?: number | undefined;
    maxEmailsPerUserPerDay?: number | undefined;
    maxAutonomousApplicationsPerRun?: number | undefined;
    jobMatchThreshold?: number | undefined;
    autonomousEnabledGlobal?: boolean | undefined;
}>;
export declare const adminPromptUpsertSchema: z.ZodObject<{
    service_key: z.ZodEnum<["cv_processing", "cv_extraction", "job_matching", "email_generation"]>;
    system_prompt: z.ZodString;
    activate: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    service_key: "cv_processing" | "cv_extraction" | "job_matching" | "email_generation";
    system_prompt: string;
    activate: boolean;
}, {
    service_key: "cv_processing" | "cv_extraction" | "job_matching" | "email_generation";
    system_prompt: string;
    activate?: boolean | undefined;
}>;
export declare const adminPromptActivateSchema: z.ZodObject<{
    version: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    version: number;
}, {
    version: number;
}>;
