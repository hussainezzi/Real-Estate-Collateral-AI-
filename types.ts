
export interface EnhancedPhoto {
  id: string;
  enhancedUrl: string;
  caption: string;
}

export interface StagedImage {
  id: string;
  url: string;
  prompt: string;
}

export interface LoadingStates {
  enhancing: boolean;
  staging: boolean;
  listing: boolean;
}
