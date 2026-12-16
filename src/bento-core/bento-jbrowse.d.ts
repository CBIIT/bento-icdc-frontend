declare module 'bento-jbrowse' {
  export class FileLocation {
    uri: string;
    locationType: string;
    constructor(_uri: string, _locationType: string);
  }

  export class Index {
    location: FileLocation;
    constructor(_location: FileLocation);
  }

  export class Adapter {
    type: string;
    bamLocation: FileLocation;
    index: Index;
    chunkSizeLimit?: number;
    constructor(_type: string, _bamLocation: FileLocation, _index: Index);
  }

  export class Display {
    type: string;
    height: number;
    maxDisplayedBpPerPx: number;
    configuration: string;
    constructor(
      _type: string,
      _height: number,
      _maxDisplayedBpPerPx: number,
      _configuration: string
    );
  }

  export class ViewTrack {
    type: string;
    configuration: string;
    displays: Display[];
    constructor(_type: string, _configuration: string, _displays: Display[]);
  }

  export class Track {
    trackId: string;
    name: string;
    assemblyNames: string[];
    type: string;
    adapter: object;

    constructor(
      _trackId: string,
      _name: string,
      _assemblyNames: string[],
      _type: string,
      _adapter: object
    );
  }

  export const JBrowseComponent: import('react').ComponentType<{
    assemblies: { name: string; sequence: { trackId: string } }[];
    tracks: Track[];
    theme?: import('@mui/material/styles').ThemeOptions;
    location?: string | null;
    defaultSession?: typeof import('../bento/JBrowseData').defaultSession;
  }>;
}
