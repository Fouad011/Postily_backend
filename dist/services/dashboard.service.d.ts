import mongoose from 'mongoose';
export type Preset = 'today' | '7d' | '30d' | '12m' | 'custom';
export declare function resolveRange(query: Record<string, unknown>): {
    preset: Preset;
    from: Date;
    to: Date;
    prevFrom: Date;
    prevTo: Date;
    tz: string;
    label: string;
};
export declare function getOverview(query: Record<string, unknown>): Promise<{
    range: {
        preset: Preset;
        from: Date;
        to: Date;
        prevFrom: Date;
        prevTo: Date;
        tz: string;
        label: string;
    };
    dataAvailableSince: any;
    kpis: {
        views: {
            value: number;
            prev: number;
            delta: number | null;
        };
        uniqueVisitors: {
            value: any;
            prev: any;
            delta: number | null;
        };
        applyClicks: {
            value: number;
            prev: number;
            delta: number | null;
        };
        newSubscribers: {
            value: number;
            prev: number;
            delta: number | null;
        };
    };
    series: {
        byDay: {
            date: any;
            views: any;
        }[];
        byWeek: {
            week: any;
            views: any;
        }[];
        byMonth: {
            month: any;
            views: any;
        }[];
        byWeekday: {
            day: string;
            views: any;
        }[];
        thisWeek: {
            day: string;
            date: string;
            views: number;
        }[];
        lastWeek: {
            day: string;
            date: string;
            views: number;
        }[];
    };
    weekCompare: {
        bestDay: {
            day: string;
            date: string;
            views: number;
        };
        worstDay: {
            day: string;
            date: string;
            views: number;
        };
        average: number;
        thisWeekTotal: number;
        lastWeekTotal: number;
    };
    top: {
        annonces: {
            _id: any;
            views: any;
            title: any;
            slug: any;
            type: any;
        }[];
        categories: {
            _id: string;
            name: any;
            views: any;
        }[];
        organismes: {
            _id: string;
            name: any;
            views: any;
        }[];
        referrers: {
            host: any;
            views: any;
        }[];
    };
    todo: {
        expiringSoon: {
            _id: string;
            title: any;
            slug: any;
            deadlineDate: any;
        }[];
        drafts: {
            _id: string;
            title: any;
            slug: any;
            updatedAt: any;
        }[];
        noViews: {
            _id: string;
            title: any;
            slug: any;
            createdAt: any;
        }[];
    };
}>;
export declare function getDayDetail(dateStr: string): Promise<{
    date: string;
    topAnnouncements: {
        _id: any;
        views: any;
        title: any;
        slug: any;
    }[];
    referrers: {
        host: any;
        views: any;
    }[];
}>;
export declare function getAnnouncementOverview(id: string, query: Record<string, unknown>): Promise<{
    announcement: {
        _id: string;
        title: mongoose.FlattenMaps<import("../models/Organization.js").BilingualText>;
        slug: string;
        type: import("../models/Announcement.js").AnnouncementType;
        status: import("../models/Announcement.js").AnnouncementStatus;
        deadlineDate: Date | undefined;
        publicationDate: Date;
        historicViewsCounter: number;
    };
    range: {
        preset: Preset;
        from: Date;
        to: Date;
        prevFrom: Date;
        prevTo: Date;
        tz: string;
        label: string;
    };
    dataAvailableSince: any;
    kpis: {
        views: {
            value: number;
            prev: number;
            delta: number | null;
        };
        uniqueVisitors: {
            value: any;
            prev: any;
            delta: number | null;
        };
        applyClicks: {
            value: number;
            prev: number;
            delta: number | null;
        };
        ctr: {
            value: number | null;
            prev: number | null;
            delta: number | null;
        };
    };
    series: {
        byDay: {
            date: any;
            views: any;
        }[];
        byWeek: {
            week: any;
            views: any;
        }[];
        byMonth: {
            month: any;
            views: any;
        }[];
        byWeekday: {
            day: string;
            views: any;
        }[];
        thisWeek: {
            day: string;
            date: string;
            views: number;
        }[];
        lastWeek: {
            day: string;
            date: string;
            views: number;
        }[];
    };
    weekCompare: {
        bestDay: {
            day: string;
            date: string;
            views: number;
        };
        worstDay: {
            day: string;
            date: string;
            views: number;
        };
        average: number;
        thisWeekTotal: number;
        lastWeekTotal: number;
    };
    top: {
        referrers: {
            host: any;
            views: any;
        }[];
        devices: {
            device: any;
            views: any;
        }[];
    };
} | null>;
export declare function getAnnouncementDayDetail(id: string, dateStr: string): Promise<{
    date: string;
    referrers: never[];
    devices: never[];
    views?: undefined;
} | {
    date: string;
    views: any;
    referrers: {
        host: any;
        views: any;
    }[];
    devices: {
        device: any;
        views: any;
    }[];
}>;
