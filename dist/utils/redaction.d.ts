export declare const AI_PII_PLACEHOLDER = "[DONNEE_PERSONNELLE]";
export declare function nameTokens(...values: Array<unknown>): string[];
export declare function redactText(text: string, secrets?: string[], tokens?: string[]): string;
export declare function findResidualPii(text: string, secrets?: string[], tokens?: string[]): string[];
export interface AIIdentity {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    birthDate?: string;
    cin?: string;
    photo?: string;
}
export type RedactionResult = {
    ok: true;
    safe: Record<string, unknown>;
    issues: [];
} | {
    ok: false;
    safe: Record<string, unknown>;
    issues: string[];
};
export declare function redactProfileForAi(profile: Record<string, any>, identity?: AIIdentity): RedactionResult;
