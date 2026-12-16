import axios from 'axios';
import { Adapter, Display, FileLocation, Index, Track } from 'bento-jbrowse';
import {
  BamAdapter,
  FILE_TYPE_BAI,
  FILE_TYPE_BAM,
  FILE_TYPE_VCF_EXTENSION,
  FILE_TYPE_VCF_INDEX,
  MULTI_FILES_VIEW,
  UriLocation,
  VariantAdapter,
  alignment,
  assemblyNames,
  chunkSizeLimit,
  chunkSizeLimit2,
  defaultSession,
  height,
  maxDisplayedBpPerPx,
  variant,
} from '../../../bento/JBrowseData';
import {
  createAlignmentTrack,
  createVarientTrack,
  getAdapter,
  getAllFilesUri,
  getDefaultSession,
  getSessionDisplayValue,
  getTracks,
  getVariant,
  setAlignmentUrl,
  setSelectedFiles,
  setVarientUrl,
} from '../util';

const bamFile = {
  file_name: 'sample.bam',
  file_type: FILE_TYPE_BAM,
  file_location: 'https://files.example.test/alignments/sample.bam',
};

const baiFile = {
  file_name: 'sample.bam.bai',
  file_type: FILE_TYPE_BAI,
  file_location: 'https://indexes.example.test/sample.bam.bai?version=2',
};

const vcfFile = {
  file_name: 'sample.vcf.gz',
  file_type: FILE_TYPE_VCF_EXTENSION,
  file_location: 'https://files.example.test/variants/sample.vcf.gz',
};

const tbiFile = {
  file_name: 'sample.vcf.gz.tbi',
  file_type: FILE_TYPE_VCF_INDEX,
  file_location: 'https://indexes.example.test/sample.vcf.gz.tbi',
};

const alignmentUris = {
  file_name: bamFile.file_name,
  bamLocationUri: bamFile.file_location,
  indexUri: baiFile.file_location,
};

const variantUris = {
  file_name: vcfFile.file_name,
  vcfGzLocationUri: vcfFile.file_location,
  indexUri: tbiFile.file_location,
};

describe('getAdapter', () => {
  test('creates a BAM adapter with separate data and index locations', () => {
    const adapter = getAdapter(alignmentUris);

    expect(adapter).toBeInstanceOf(Adapter);
    expect(adapter.bamLocation).toBeInstanceOf(FileLocation);
    expect(adapter.index).toBeInstanceOf(Index);
    expect(adapter.index.location).toBeInstanceOf(FileLocation);
    expect(adapter).toMatchObject({
      type: BamAdapter,
      bamLocation: {
        uri: bamFile.file_location,
        locationType: UriLocation,
      },
      index: {
        location: { uri: baiFile.file_location, locationType: UriLocation },
      },
    });
  });

  test.each([undefined, null])(
    'throws when the URI options are %s',
    options => {
      expect(getAdapter.bind(null, options)).toThrow(TypeError);
    }
  );
});

describe('getVariant', () => {
  test('creates a VCF adapter with separate data and index locations', () => {
    const adapter = getVariant(variantUris);

    expect(adapter.vcfGzLocation).toBeInstanceOf(FileLocation);
    expect(adapter.index).toBeInstanceOf(Index);
    expect(adapter.index.location).toBeInstanceOf(FileLocation);
    expect(adapter).toMatchObject({
      type: VariantAdapter,
      vcfGzLocation: {
        uri: vcfFile.file_location,
        locationType: UriLocation,
      },
      index: {
        location: { uri: tbiFile.file_location, locationType: UriLocation },
      },
    });
  });

  test.each([undefined, null])(
    'throws when the URI options are %s',
    options => {
      expect(getVariant.bind(null, options)).toThrow(TypeError);
    }
  );
});

describe('getSessionDisplayValue', () => {
  test('applies the display limits and derives its configuration ID from the track ID', () => {
    const display = getSessionDisplayValue(alignment.display, 'bam-1');

    expect(display).toBeInstanceOf(Display);
    expect(display).toMatchObject({
      type: alignment.display,
      configuration: `bam-1-${alignment.display}`,
      height,
      maxDisplayedBpPerPx,
    });
  });
});

describe('getDefaultSession', () => {
  test('reports a custom track missing a display type', () => {
    expect(() =>
      getDefaultSession(
        [{ type: 'FeatureTrack', trackId: 'annotations-1' }],
        defaultSession
      )
    ).toThrow('JBrowse track "annotations-1" has no display type.');
  });

  test('appends alignment, variant, and custom displays in input order', () => {
    const session = JSON.parse(JSON.stringify(defaultSession));
    const tracks = [
      { type: alignment.type, trackId: 'bam-1' },
      { type: variant.type, trackId: 'vcf-1' },
      {
        type: 'FeatureTrack',
        trackId: 'annotations-1',
        display: 'LinearBasicDisplay',
      },
    ];

    const result = getDefaultSession(tracks, session);

    expect(result.view.tracks).toMatchObject([
      ...defaultSession.view.tracks,
      {
        type: alignment.type,
        configuration: 'bam-1',
        displays: [
          {
            type: alignment.display,
            configuration: `bam-1-${alignment.display}`,
          },
        ],
      },
      {
        type: variant.type,
        configuration: 'vcf-1',
        displays: [
          { type: variant.display, configuration: `vcf-1-${variant.display}` },
        ],
      },
      {
        type: 'FeatureTrack',
        configuration: 'annotations-1',
        displays: [
          {
            type: 'LinearBasicDisplay',
            configuration: 'annotations-1-LinearBasicDisplay',
          },
        ],
      },
    ]);
    expect(session).toStrictEqual(defaultSession);
    expect(result.view.tracks[0].displays[0]).not.toBe(
      session.view.tracks[0].displays[0]
    );
  });

  test.each([
    ['undefined', undefined],
    ['null', null],
    ['an empty array', []],
  ])('returns a deep copy when tracks is %s', (_, tracks) => {
    const result = getDefaultSession(tracks, defaultSession);

    expect(result).toStrictEqual(defaultSession);
    expect(result).not.toBe(defaultSession);
    expect(result.view.tracks[0].displays[0]).not.toBe(
      defaultSession.view.tracks[0].displays[0]
    );
  });
});

describe('createAlignmentTrack', () => {
  test('uses the default alignment metadata and chunk size limit', () => {
    const track = createAlignmentTrack(alignmentUris);

    expect(track).toBeInstanceOf(Track);
    expect(track).toMatchObject({
      trackId: alignment.trackId,
      name: alignment.trackName,
      type: alignment.type,
      adapter: {
        type: BamAdapter,
        bamLocation: { uri: bamFile.file_location },
        index: { location: { uri: baiFile.file_location } },
        chunkSizeLimit,
      },
    });
    expect(track.assemblyNames).toStrictEqual(assemblyNames);
  });

  test('uses custom metadata and the multi-file chunk size limit', () => {
    const view = {
      ...alignment,
      trackId: 'alignment-2',
      trackName: 'Second sample alignments',
    };

    const track = createAlignmentTrack(alignmentUris, view, MULTI_FILES_VIEW);

    expect(track).toMatchObject({
      trackId: view.trackId,
      name: view.trackName,
      type: view.type,
      adapter: { chunkSizeLimit: chunkSizeLimit2 },
    });
  });

  test('throws when the URI options are omitted', () => {
    expect(createAlignmentTrack.bind(null)).toThrow(TypeError);
  });
});

describe('createVarientTrack', () => {
  const customView = {
    ...variant,
    trackId: 'variant-2',
    trackName: 'Second sample variants',
  };

  test.each([
    ['default', undefined, variant],
    ['custom', customView, customView],
  ])(
    'uses %s variant metadata and preserves the file URLs',
    (_, view, expectedView) => {
      const track = createVarientTrack(variantUris, view);

      expect(track).toBeInstanceOf(Track);
      expect(track).toMatchObject({
        trackId: expectedView.trackId,
        name: expectedView.trackName,
        type: expectedView.type,
        adapter: {
          type: VariantAdapter,
          vcfGzLocation: { uri: vcfFile.file_location },
          index: { location: { uri: tbiFile.file_location } },
        },
      });
      expect(track.assemblyNames).toStrictEqual(assemblyNames);
    }
  );

  test('throws when the URI options are omitted', () => {
    expect(createVarientTrack.bind(null)).toThrow(TypeError);
  });
});

describe('getTracks', () => {
  test('puts data tracks first and appends the original additional tracks', () => {
    const extra = { trackId: 'reference-track' };

    const tracks = getTracks({
      alignmentUris,
      variantUris,
      additionalTracks: [extra],
    });

    expect(tracks.map(track => track.trackId)).toStrictEqual([
      alignment.trackId,
      variant.trackId,
      extra.trackId,
    ]);
    expect(tracks[0]).toBeInstanceOf(Track);
    expect(tracks[1]).toBeInstanceOf(Track);
    expect(tracks[2]).toBe(extra);
  });

  test.each([
    [
      'alignment is absent and the variant has no filename',
      null,
      { vcfGzLocationUri: vcfFile.file_location },
    ],
    [
      'the alignment has no filename and the variant is absent',
      { bamLocationUri: bamFile.file_location },
      null,
    ],
  ])(
    'returns only additional tracks when %s',
    (_, alignmentOptions, variantOptions) => {
      const extra = { trackId: 'reference-track' };

      expect(
        getTracks({
          alignmentUris: alignmentOptions,
          variantUris: variantOptions,
          additionalTracks: [extra],
        })
      ).toStrictEqual([extra]);
    }
  );
});

describe.each([
  ['setAlignmentUrl', setAlignmentUrl, bamFile, baiFile, alignmentUris],
  ['setVarientUrl', setVarientUrl, vcfFile, tbiFile, variantUris],
])('%s', (_, pairFiles, dataFile, indexFile, expectedUris) => {
  test('returns the data and index URLs for a complete pair', () => {
    expect(pairFiles([indexFile, dataFile])).toStrictEqual(expectedUris);
  });

  test.each([
    ['the index is missing', [dataFile]],
    ['the data file is missing', [indexFile]],
    ['the file list is empty', []],
  ])('returns null when %s', (_, files) => {
    expect(pairFiles(files)).toBeNull();
  });
});

describe('getAllFilesUri', () => {
  const endpoint = 'https://file-service.example.test/files/';
  const file = { file_uuid: 'file-123', file_name: vcfFile.file_name };

  let transport;
  let adapterReplacement;

  beforeEach(() => {
    transport = jest.fn();
    adapterReplacement = jest.replaceProperty(
      axios.defaults,
      'adapter',
      transport
    );
  });

  afterEach(() => {
    adapterReplacement.restore();
  });

  test('requests the file UUID and returns the signed URL and final extension', async () => {
    const { signal } = new AbortController();
    transport.mockImplementation(async config => ({
      data: vcfFile.file_location,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }));

    await expect(
      getAllFilesUri(file, { endpoint, signal })
    ).resolves.toStrictEqual({
      file_location: vcfFile.file_location,
      file_type: FILE_TYPE_VCF_EXTENSION,
      file_name: vcfFile.file_name,
    });

    expect(transport).toHaveBeenCalledTimes(1);
    const [request] = transport.mock.calls[0];
    expect(request.url).toBe(`${endpoint}${file.file_uuid}`);
    expect(request.method).toBe('get');
    expect(request.signal).toBe(signal);
    expect(request.headers.get('Content-Type')).toBe('application/pdf');
  });

  test('propagates the original request error', async () => {
    const error = new Error('File service unavailable');
    transport.mockRejectedValue(error);

    await expect(getAllFilesUri(file, { endpoint })).rejects.toBe(error);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  test('skips the transport when the request has already been canceled', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      getAllFilesUri(file, { endpoint, signal: controller.signal })
    ).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    expect(transport).not.toHaveBeenCalled();
  });
});

describe('setSelectedFiles', () => {
  test('deduplicates files and indexes in the order they were selected', () => {
    const selection = [
      tbiFile.file_name,
      bamFile.file_name,
      'notes.txt',
      baiFile.file_name,
      vcfFile.file_name,
    ];

    expect(setSelectedFiles(selection)).toStrictEqual([
      vcfFile.file_name,
      bamFile.file_name,
    ]);
  });

  test('derives data filenames from standalone indexes', () => {
    expect(setSelectedFiles(['reads.bai', 'calls.tbi'])).toStrictEqual([
      'reads.bam',
      'calls.vcf',
    ]);
  });

  test.each([
    ['the selection is missing', undefined],
    ['the selection is empty', []],
    ['the selection contains no supported files', ['notes.txt']],
  ])('returns an empty array when %s', (_, selection) => {
    expect(setSelectedFiles(selection)).toStrictEqual([]);
  });
});
