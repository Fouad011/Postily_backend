import { z } from 'zod';
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const changePasswordSchema: z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>;
export declare const announcementInputSchema: z.ZodObject<{
    title: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    slug: z.ZodOptional<z.ZodString>;
    type: z.ZodEnum<["job", "concours", "internship", "result", "guide"]>;
    organization: z.ZodString;
    cityRegion: z.ZodString;
    sector: z.ZodString;
    diplomaLevel: z.ZodEnum<["none", "bac", "bac2", "bac3", "bac5", "doctorat"]>;
    contractType: z.ZodDefault<z.ZodOptional<z.ZodEnum<["cdi", "cdd", "anapec", "stage", "freelance", "fonction_publique", "other"]>>>;
    profile: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    numberOfPositions: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    publicationDate: z.ZodOptional<z.ZodDate>;
    deadlineDate: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
    examDate: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
    description: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    requirements: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    howToApply: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    officialLink: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    applicationEmail: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    attachments: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        mimeType: z.ZodString;
        size: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        url: string;
        mimeType: string;
        size?: number | undefined;
    }, {
        name: string;
        url: string;
        mimeType: string;
        size?: number | undefined;
    }>, "many">>>;
    source: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<["draft", "published", "expired"]>>>;
    featured: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    tags: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
}, "strip", z.ZodTypeAny, {
    type: "result" | "job" | "concours" | "internship" | "guide";
    status: "draft" | "published" | "expired";
    description: {
        ar: string;
        fr: string;
    };
    source: string;
    featured: boolean;
    title: {
        ar: string;
        fr: string;
    };
    organization: string;
    cityRegion: string;
    sector: string;
    diplomaLevel: "none" | "bac" | "bac2" | "bac3" | "bac5" | "doctorat";
    contractType: "cdi" | "cdd" | "anapec" | "stage" | "freelance" | "fonction_publique" | "other";
    profile: {
        ar: string;
        fr: string;
    };
    numberOfPositions: number;
    requirements: {
        ar: string;
        fr: string;
    };
    howToApply: {
        ar: string;
        fr: string;
    };
    officialLink: string;
    applicationEmail: string;
    attachments: {
        name: string;
        url: string;
        mimeType: string;
        size?: number | undefined;
    }[];
    tags: string[];
    slug?: string | undefined;
    publicationDate?: Date | undefined;
    deadlineDate?: Date | null | undefined;
    examDate?: Date | null | undefined;
}, {
    type: "result" | "job" | "concours" | "internship" | "guide";
    description: {
        ar: string;
        fr: string;
    };
    title: {
        ar: string;
        fr: string;
    };
    organization: string;
    cityRegion: string;
    sector: string;
    diplomaLevel: "none" | "bac" | "bac2" | "bac3" | "bac5" | "doctorat";
    status?: "draft" | "published" | "expired" | undefined;
    source?: string | undefined;
    slug?: string | undefined;
    featured?: boolean | undefined;
    contractType?: "cdi" | "cdd" | "anapec" | "stage" | "freelance" | "fonction_publique" | "other" | undefined;
    profile?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    numberOfPositions?: number | undefined;
    publicationDate?: Date | undefined;
    deadlineDate?: Date | null | undefined;
    examDate?: Date | null | undefined;
    requirements?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    howToApply?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    officialLink?: string | undefined;
    applicationEmail?: string | undefined;
    attachments?: {
        name: string;
        url: string;
        mimeType: string;
        size?: number | undefined;
    }[] | undefined;
    tags?: string[] | undefined;
}>;
export declare const bulkActionSchema: z.ZodObject<{
    ids: z.ZodArray<z.ZodString, "many">;
    action: z.ZodEnum<["publish", "expire", "delete", "feature", "unfeature"]>;
}, "strip", z.ZodTypeAny, {
    action: "delete" | "publish" | "expire" | "feature" | "unfeature";
    ids: string[];
}, {
    action: "delete" | "publish" | "expire" | "feature" | "unfeature";
    ids: string[];
}>;
export declare const organizationInputSchema: z.ZodObject<{
    name: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    slug: z.ZodOptional<z.ZodString>;
    type: z.ZodEnum<["ministry", "public_office", "private_company", "institution"]>;
    logo: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    website: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    description: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    city: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    featured: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    type: "ministry" | "public_office" | "private_company" | "institution";
    name: {
        ar: string;
        fr: string;
    };
    description: {
        ar: string;
        fr: string;
    };
    logo: string;
    website: string;
    city: string;
    featured: boolean;
    slug?: string | undefined;
}, {
    type: "ministry" | "public_office" | "private_company" | "institution";
    name: {
        ar: string;
        fr: string;
    };
    description?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    slug?: string | undefined;
    logo?: string | undefined;
    website?: string | undefined;
    city?: string | undefined;
    featured?: boolean | undefined;
}>;
export declare const categoryInputSchema: z.ZodObject<{
    name: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    slug: z.ZodOptional<z.ZodString>;
    icon: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    description: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    order: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    name: {
        ar: string;
        fr: string;
    };
    description: {
        ar: string;
        fr: string;
    };
    icon: string;
    order: number;
    slug?: string | undefined;
}, {
    name: {
        ar: string;
        fr: string;
    };
    description?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    slug?: string | undefined;
    icon?: string | undefined;
    order?: number | undefined;
}>;
export declare const articleInputSchema: z.ZodObject<{
    title: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    slug: z.ZodOptional<z.ZodString>;
    excerpt: z.ZodDefault<z.ZodOptional<z.ZodObject<{
        ar: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        fr: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar?: string | undefined;
        fr?: string | undefined;
    }>>>;
    content: z.ZodObject<{
        ar: z.ZodString;
        fr: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ar: string;
        fr: string;
    }, {
        ar: string;
        fr: string;
    }>;
    coverImage: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    category: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    tags: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    authorName: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<["draft", "published"]>>>;
    featured: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    publishedAt: z.ZodOptional<z.ZodDate>;
}, "strip", z.ZodTypeAny, {
    status: "draft" | "published";
    featured: boolean;
    title: {
        ar: string;
        fr: string;
    };
    tags: string[];
    excerpt: {
        ar: string;
        fr: string;
    };
    content: {
        ar: string;
        fr: string;
    };
    coverImage: string;
    authorName: string;
    slug?: string | undefined;
    category?: string | null | undefined;
    publishedAt?: Date | undefined;
}, {
    title: {
        ar: string;
        fr: string;
    };
    content: {
        ar: string;
        fr: string;
    };
    status?: "draft" | "published" | undefined;
    slug?: string | undefined;
    featured?: boolean | undefined;
    tags?: string[] | undefined;
    excerpt?: {
        ar?: string | undefined;
        fr?: string | undefined;
    } | undefined;
    coverImage?: string | undefined;
    category?: string | null | undefined;
    authorName?: string | undefined;
    publishedAt?: Date | undefined;
}>;
export declare const campaignInputSchema: z.ZodEffects<z.ZodObject<{
    name: z.ZodString;
    type: z.ZodEnum<["direct", "adsense", "adsterra"]>;
    slotId: z.ZodEnum<["top-leaderboard", "header", "sidebar-top", "sidebar-sticky", "in-feed", "article-p2", "article-p5", "below-infobox", "before-apply", "footer-banner", "bottom-banner", "mobile-sticky"]>;
    websiteUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    imageUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    htmlCode: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    adsenseAdUnitId: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    adsensePublisherId: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    adsterraCode: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    targetUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    startDate: z.ZodEffects<z.ZodDate, Date, unknown>;
    endDate: z.ZodEffects<z.ZodDate, Date, unknown>;
    priority: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["scheduled", "active", "paused", "expired", "archived"]>>;
    advertiserName: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    websiteUrl: string;
    imageUrl: string;
    htmlCode: string;
    adsensePublisherId: string;
    adsenseAdUnitId: string;
    adsterraCode: string;
    targetUrl: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    advertiserName: string;
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
}, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
    websiteUrl?: string | undefined;
    imageUrl?: string | undefined;
    htmlCode?: string | undefined;
    adsensePublisherId?: string | undefined;
    adsenseAdUnitId?: string | undefined;
    adsterraCode?: string | undefined;
    targetUrl?: string | undefined;
    startDate?: unknown;
    endDate?: unknown;
    priority?: number | undefined;
    advertiserName?: string | undefined;
}>, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    websiteUrl: string;
    imageUrl: string;
    htmlCode: string;
    adsensePublisherId: string;
    adsenseAdUnitId: string;
    adsterraCode: string;
    targetUrl: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    advertiserName: string;
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
}, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
    websiteUrl?: string | undefined;
    imageUrl?: string | undefined;
    htmlCode?: string | undefined;
    adsensePublisherId?: string | undefined;
    adsenseAdUnitId?: string | undefined;
    adsterraCode?: string | undefined;
    targetUrl?: string | undefined;
    startDate?: unknown;
    endDate?: unknown;
    priority?: number | undefined;
    advertiserName?: string | undefined;
}>;
export declare const campaignStatusSchema: z.ZodObject<{
    action: z.ZodEnum<["activate", "pause", "archive"]>;
}, "strip", z.ZodTypeAny, {
    action: "pause" | "activate" | "archive";
}, {
    action: "pause" | "activate" | "archive";
}>;
/** @deprecated Use campaignInputSchema. Kept for older internal callers. */
export declare const adInputSchema: z.ZodEffects<z.ZodObject<{
    name: z.ZodString;
    type: z.ZodEnum<["direct", "adsense", "adsterra"]>;
    slotId: z.ZodEnum<["top-leaderboard", "header", "sidebar-top", "sidebar-sticky", "in-feed", "article-p2", "article-p5", "below-infobox", "before-apply", "footer-banner", "bottom-banner", "mobile-sticky"]>;
    websiteUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    imageUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    htmlCode: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    adsenseAdUnitId: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    adsensePublisherId: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    adsterraCode: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    targetUrl: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    startDate: z.ZodEffects<z.ZodDate, Date, unknown>;
    endDate: z.ZodEffects<z.ZodDate, Date, unknown>;
    priority: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["scheduled", "active", "paused", "expired", "archived"]>>;
    advertiserName: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    websiteUrl: string;
    imageUrl: string;
    htmlCode: string;
    adsensePublisherId: string;
    adsenseAdUnitId: string;
    adsterraCode: string;
    targetUrl: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    advertiserName: string;
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
}, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
    websiteUrl?: string | undefined;
    imageUrl?: string | undefined;
    htmlCode?: string | undefined;
    adsensePublisherId?: string | undefined;
    adsenseAdUnitId?: string | undefined;
    adsterraCode?: string | undefined;
    targetUrl?: string | undefined;
    startDate?: unknown;
    endDate?: unknown;
    priority?: number | undefined;
    advertiserName?: string | undefined;
}>, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    websiteUrl: string;
    imageUrl: string;
    htmlCode: string;
    adsensePublisherId: string;
    adsenseAdUnitId: string;
    adsterraCode: string;
    targetUrl: string;
    startDate: Date;
    endDate: Date;
    priority: number;
    advertiserName: string;
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
}, {
    type: "direct" | "adsense" | "adsterra";
    name: string;
    slotId: "top-leaderboard" | "header" | "sidebar-top" | "sidebar-sticky" | "in-feed" | "article-p2" | "article-p5" | "below-infobox" | "before-apply" | "footer-banner" | "bottom-banner" | "mobile-sticky";
    status?: "expired" | "scheduled" | "active" | "paused" | "archived" | undefined;
    websiteUrl?: string | undefined;
    imageUrl?: string | undefined;
    htmlCode?: string | undefined;
    adsensePublisherId?: string | undefined;
    adsenseAdUnitId?: string | undefined;
    adsterraCode?: string | undefined;
    targetUrl?: string | undefined;
    startDate?: unknown;
    endDate?: unknown;
    priority?: number | undefined;
    advertiserName?: string | undefined;
}>;
export declare const subscriberInputSchema: z.ZodObject<{
    email: z.ZodString;
    type: z.ZodDefault<z.ZodEnum<["newsletter", "job_alert"]>>;
    frequency: z.ZodDefault<z.ZodEnum<["daily", "weekly"]>>;
    language: z.ZodDefault<z.ZodEnum<["ar", "fr"]>>;
    categories: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    cityRegions: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
}, "strip", z.ZodTypeAny, {
    type: "newsletter" | "job_alert";
    email: string;
    frequency: "daily" | "weekly";
    language: "ar" | "fr";
    categories: string[];
    cityRegions: string[];
}, {
    email: string;
    type?: "newsletter" | "job_alert" | undefined;
    frequency?: "daily" | "weekly" | undefined;
    language?: "ar" | "fr" | undefined;
    categories?: string[] | undefined;
    cityRegions?: string[] | undefined;
}>;
export declare const contactInputSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    subject: z.ZodString;
    message: z.ZodString;
}, "strip", z.ZodTypeAny, {
    message: string;
    name: string;
    email: string;
    subject: string;
}, {
    message: string;
    name: string;
    email: string;
    subject: string;
}>;
