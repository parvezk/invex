// What the model and effort switches next to the prompt box may ask for. The first of each is the default.
export const MODELS = ["claude-opus-5-5", "claude-fable-5-2"] as const;
export const EFFORTS = ["medium", "low", "high", "xhigh", "max"] as const;
export const pick = <T extends string>(allowed: readonly T[], value: unknown) => allowed.find((a) => a === value) ?? allowed[0];
