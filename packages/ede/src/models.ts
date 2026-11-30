import { getGenerativeModel, InferenceMode, type AI, type GenerativeModel } from 'firebase/ai';
import { nanoCreateOptions } from './device.ts';
import type { FeatureSpec } from './feature.ts';

/**
 * Models holds one GenerativeModel per inference mode, all configured with
 * the feature's enum schema on both sides: `responseConstraint` for the
 * Prompt API and `text/x.enum` for Gemini in the cloud.
 */
export interface Models {
  preferDevice: GenerativeModel;
  preferCloud: GenerativeModel;
  onlyDevice: GenerativeModel;
  onlyCloud: GenerativeModel;
}

/** createModels builds the four models for one feature and cloud model. */
export function createModels<L extends string>(
  ai: AI,
  feature: FeatureSpec<L>,
  cloudModel: string,
): Models {
  const make = (mode: InferenceMode) =>
    getGenerativeModel(ai, {
      mode,
      onDeviceParams: {
        createOptions: nanoCreateOptions(),
        // The Prompt API takes plain JSON Schema; the same enum as the cloud schema.
        promptOptions: { responseConstraint: { type: 'string', enum: [...feature.labels] } },
      },
      inCloudParams: {
        model: cloudModel,
        generationConfig: { responseMimeType: 'text/x.enum', responseSchema: feature.schema },
      },
    });
  return {
    preferDevice: make(InferenceMode.PREFER_ON_DEVICE),
    preferCloud: make(InferenceMode.PREFER_IN_CLOUD),
    onlyDevice: make(InferenceMode.ONLY_ON_DEVICE),
    onlyCloud: make(InferenceMode.ONLY_IN_CLOUD),
  };
}
