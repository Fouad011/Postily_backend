import { IAdminSetting, IAiSystemPrompt, AiServiceKey } from '../models/index.js';
import { AiProviderName } from './ai/provider.types.js';
export declare function getOrCreateSettings(): Promise<IAdminSetting>;
export declare function getPricingCents(): Promise<{
    freeBalanceCents: number;
    applicationPriceCents: number;
    analysisFeeCents: number;
    cvAnalysisFeeCents: number;
    settings: IAdminSetting;
}>;
export declare function getActiveSystemPrompt(serviceKey: AiServiceKey): Promise<IAiSystemPrompt>;
export declare function getAiGenerationConfig(serviceKey: AiServiceKey): Promise<{
    provider: AiProviderName;
    model: string;
    systemPrompt: string;
    promptVersion: number;
    timeoutMs: number;
}>;
