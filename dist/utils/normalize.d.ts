type AnyRecord = Record<string, any>;
type Localized = {
    fr?: string;
    ar?: string;
};
export declare function stripParentheses(value: string | undefined | null): string;
export declare function normalizeLocalized(value: Localized | undefined | null): Localized | undefined | null;
export declare function normalizeSelectItem<T extends AnyRecord>(item: T): T;
export declare function normalizeAnnouncementRefs<T extends AnyRecord>(doc: T): T;
export declare const DIPLOMA_LEVELS: readonly [{
    readonly value: "none";
    readonly label: {
        readonly fr: "Non précisé";
        readonly ar: "غير محدد";
    };
}, {
    readonly value: "bac";
    readonly label: {
        readonly fr: "Baccalauréat";
        readonly ar: "البكالوريا";
    };
}, {
    readonly value: "bac2";
    readonly label: {
        readonly fr: "Bac+2";
        readonly ar: "البكالوريا + سنتين";
    };
}, {
    readonly value: "bac3";
    readonly label: {
        readonly fr: "Bac+3";
        readonly ar: "البكالوريا + 3 سنوات";
    };
}, {
    readonly value: "bac5";
    readonly label: {
        readonly fr: "Bac+5";
        readonly ar: "البكالوريا + 5 سنوات";
    };
}, {
    readonly value: "doctorat";
    readonly label: {
        readonly fr: "Doctorat";
        readonly ar: "الدكتوراه";
    };
}];
export {};
