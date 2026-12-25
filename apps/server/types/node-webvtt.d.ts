
declare module "node-webvtt" {
  export interface Cue {
    identifier: string;
    start: number;
    end: number;
    text: string;
    styles: string;
  }

  export interface ParseOptions {
    meta?: boolean;
    strict?: boolean;
  }

  export interface ParseOutput {
    valid: boolean;
    strict?: boolean;
    cues: Cue[];
    errors?: unknown[];
    meta?: Record<string, string>;
  }

  export function parse(
    input: string,
    options?: ParseOptions
  ): ParseOutput;

  export function compile(input: {
    valid: boolean;
    meta?: Record<string, string>;
    cues: Cue[];
  }): string;

  export function segment(
    input: string,
    segmentLength?: number
  ): Array<{
    cues: Cue[];
    duration: number;
  }>;

  const webvtt: {
    parse: typeof parse;
    compile: typeof compile;
    segment: typeof segment;
    hls: {
      hlsSegment: (
        input: string,
        segmentLength?: number,
        startOffset?: string
      ) => Array<{ filename: string; content: string }>;
      hlsSegmentPlaylist: (
        input: string,
        segmentLength?: number
      ) => string;
    };
  };

  export default webvtt;
}
