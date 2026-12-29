export declare function buildGoogleAuthUrl(userId: string): {
    url: string;
    state: string;
};
export declare function verifyOauthState(state: string): {
    userId: string;
};
export declare function handleGoogleCallback(code: string, state: string): Promise<import("mongoose").Document<unknown, {}, import("../models/GmailConnection.js").IGmailConnection, {}, {}> & import("../models/GmailConnection.js").IGmailConnection & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
export declare function getAuthorizedGmailClient(userId: string): Promise<{
    client: import("google-auth-library").OAuth2Client;
    conn: import("mongoose").Document<unknown, {}, import("../models/GmailConnection.js").IGmailConnection, {}, {}> & import("../models/GmailConnection.js").IGmailConnection & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    };
}>;
export declare function sendApplicationEmail(opts: {
    userId: string;
    to: string;
    subject: string;
    bodyText: string;
    attachment?: {
        filename: string;
        content: Buffer;
        mimeType: string;
    };
}): Promise<{
    messageId: string;
}>;
export declare function disconnectGmail(userId: string): Promise<{
    ok: boolean;
}>;
