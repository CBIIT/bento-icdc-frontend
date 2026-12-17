import {
  resolveSelectedReferences,
  type loadReferenceCatalog,
  type ReferenceRow,
} from '../referenceCatalog';

jest.mock('axios', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('sonner', () => ({ toast: { error: jest.fn() } }));
jest.mock('../../../utils/env', () => ({ __esModule: true, default: {} }));

const makeReference = (id: string) => ({
  id,
  distribution: { id: `${id}_distribution` },
  jbrowse: {
    name: id,
    sequence: {
      trackId: `ref_${id}`,
      adapter: {
        twoBitLocation: { uri: 'https://example.test/sequence.2bit' },
        chromSizesLocation: { uri: 'https://example.test/sizes.txt' },
      },
    },
    refNameAliases: {
      adapter: { location: { uri: 'https://example.test/aliases.txt' } },
    },
  },
});
const canFam = makeReference('CanFam3.1');
const ros = makeReference('ROS_Cfam_1.0');
const catalog = {
  references: [canFam, ros],
  unresolved_references: [
    {
      base_reference: canFam.id,
      affected_studies: ['UBC01', 'UBC02', 'UBC03'],
      status: 'verified',
    },
    {
      base_reference: ros.id,
      affected_studies: ['ORGANOIDS01'],
      status: 'pending_verification',
    },
  ],
};
const selection = [{ studyCode: 'UBC01', fileFormat: 'BAM' }];
const matched: ReferenceRow = {
  study_code: 'UBC01',
  file_format: 'BAM',
  mapping_status: 'matched',
  reference_id: ros.id,
  reference_distribution: ros.distribution.id,
  initial_region: '1:8..12',
};
const unmatched: ReferenceRow = {
  study_code: 'UBC01',
  file_format: 'BAM',
  mapping_status: 'unmatched',
};

const resolve = (
  studyCode: string,
  mappingStatus: string,
  initialRegion: string | null = null
) =>
  resolveSelectedReferences(
    [{ studyCode, fileFormat: 'BAM' }],
    [
      {
        study_code: studyCode,
        file_format: 'BAM',
        mapping_status: mappingStatus,
        reference_id: mappingStatus === 'matched' ? ros.id : null,
        reference_distribution:
          mappingStatus === 'matched' ? ros.distribution.id : null,
        initial_region: initialRegion,
      },
    ],
    catalog
  );

test.each([
  ['UBC01', canFam],
  ['UBC02', canFam],
  ['UBC03', canFam],
  ['ORGANOIDS01', ros],
] as const)(
  'uses the listed fallback for unmatched %s without inventing a region',
  (study, expected) => {
    expect(resolve(study, 'unmatched')).toMatchObject({
      error: null,
      resolvedReferences: [
        {
          catalogReference: expected,
          reference: {
            mapping_status: 'unmatched',
            reference_id: expected.id,
            reference_distribution: expected.distribution.id,
            initial_region: null,
          },
        },
      ],
    });
  }
);

test.each([
  ['a reference name without coordinates', 'chr1'],
  ['an inverted interval', 'chr1:20..10'],
  ['a coordinate outside the safe integer range', 'chr1:1..9007199254740992'],
])('rejects a matched region with %s', (_description, region) => {
  expect(resolve('UBC01', 'matched', region).error).toMatch(
    /no valid initial region/
  );
});

test('requires exactly one matching row for each study and format', () => {
  const unrelated = { ...matched, file_format: 'VCF' };
  expect(
    resolveSelectedReferences(selection, [unrelated], catalog).error
  ).toMatch(
    /Expected one JBrowse reference mapping for UBC01 \(BAM\), found 0/
  );
  expect(
    resolveSelectedReferences(selection, [matched, matched], catalog).error
  ).toMatch(
    /Expected one JBrowse reference mapping for UBC01 \(BAM\), found 2/
  );
});

test('rejects a matched reference when its distribution differs from the catalog', () => {
  const wrongDistribution = {
    ...matched,
    reference_distribution: canFam.distribution.id,
  };
  expect(
    resolveSelectedReferences(selection, [wrongDistribution], catalog).error
  ).toMatch(/no exact match for reference "ROS_Cfam_1.0"/);
});

test('reports when the catalog has no fallback list', () => {
  expect(
    resolveSelectedReferences(selection, [unmatched], {
      references: [canFam, ros],
    }).error
  ).toMatch(/Expected one catalog fallback for UBC01 \(BAM\), found 0/);
});

test.each([
  { reason: 'has no base reference', base: undefined, references: [canFam] },
  {
    reason: 'points to an unknown reference',
    base: 'unknown',
    references: [canFam],
  },
  {
    reason: 'points to a reference with no distribution',
    base: canFam.id,
    references: [{ id: canFam.id }],
  },
])('rejects an unmatched fallback that $reason', ({ base, references }) => {
  expect(
    resolveSelectedReferences(selection, [unmatched], {
      references,
      unresolved_references: [
        { affected_studies: ['UBC01'], base_reference: base },
      ],
    }).error
  ).toMatch(/has no base reference with a distribution/);
});

test.each([
  {
    reason: 'keeps the mapping region',
    mappingRegion: ' chr1:1,000..1,200 ',
    expected: 'chr1:1,000..1,200',
  },
  {
    reason: 'uses the catalog region if the mapping region is invalid',
    mappingRegion: 'chr1:0..10',
    expected: 'chr1:5..20',
  },
])('an unmatched mapping $reason', ({ mappingRegion, expected }) => {
  expect(
    resolveSelectedReferences(
      selection,
      [{ ...unmatched, initial_region: mappingRegion }],
      {
        ...catalog,
        references: [
          {
            ...canFam,
            assembly: { name: canFam.id },
            initial_region: 'chr1:5..20',
          },
          ros,
        ],
      }
    )
  ).toMatchObject({
    error: null,
    resolvedReferences: [
      {
        reference: { reference_assembly: canFam.id, initial_region: expected },
      },
    ],
  });
});

test.each([
  { missing: 'the assembly configuration', jbrowse: undefined },
  {
    missing: 'the reference sequence',
    jbrowse: { ...ros.jbrowse, sequence: undefined },
  },
  {
    missing: 'the sequence adapter',
    jbrowse: {
      ...ros.jbrowse,
      sequence: { ...ros.jbrowse.sequence, adapter: undefined },
    },
  },
  {
    missing: 'the sequence URL',
    jbrowse: {
      ...ros.jbrowse,
      sequence: {
        ...ros.jbrowse.sequence,
        adapter: { chromSizesLocation: { uri: 'sizes.txt' } },
      },
    },
  },
  {
    missing: 'the chromosome sizes URL',
    jbrowse: {
      ...ros.jbrowse,
      sequence: {
        ...ros.jbrowse.sequence,
        adapter: { twoBitLocation: { uri: 'sequence.2bit' } },
      },
    },
  },
  {
    missing: 'the reference alias adapter',
    jbrowse: { ...ros.jbrowse, refNameAliases: {} },
  },
  {
    missing: 'the reference alias location',
    jbrowse: { ...ros.jbrowse, refNameAliases: { adapter: {} } },
  },
])('rejects catalog entries missing $missing', ({ jbrowse }) => {
  expect(
    resolveSelectedReferences(selection, [matched], {
      references: [{ ...ros, jbrowse }],
    }).error
  ).toMatch(/missing JBrowse assembly or sequence asset configuration/);
});

describe('loading the reference catalog', () => {
  const manifestUrl = 'https://example.test/manifest.yml';
  const catalogUrl = 'https://example.test/catalog.yml';
  const manifest = { catalog_release: 'v1', catalog_url: catalogUrl };
  const release = { catalog_release: 'v1', references: [canFam, ros] };
  const {
    default: { get },
  } = jest.requireMock<{
    default: { get: jest.Mock<Promise<{ data: string }>, [string]> };
  }>('axios');
  const { default: env } = jest.requireMock<{
    default: { REACT_APP_REFERENCE_CATALOG_MANIFEST_URL?: string };
  }>('../../../utils/env');
  const { toast } = jest.requireMock<{
    toast: { error: jest.Mock<void, [string, { id: string }]> };
  }>('sonner');
  let loadCatalog: typeof loadReferenceCatalog;

  beforeEach(() => {
    get.mockReset();
    toast.error.mockClear();
    env.REACT_APP_REFERENCE_CATALOG_MANIFEST_URL = manifestUrl;
    jest.isolateModules(() => {
      loadCatalog = jest.requireActual<typeof import('../referenceCatalog')>(
        '../referenceCatalog'
      ).loadReferenceCatalog;
    });
  });

  test('reports missing manifest configuration without making a request', async () => {
    delete env.REACT_APP_REFERENCE_CATALOG_MANIFEST_URL;
    await expect(loadCatalog()).rejects.toThrow(
      'REACT_APP_REFERENCE_CATALOG_MANIFEST_URL is not configured.'
    );
    expect(get).not.toHaveBeenCalled();
  });

  test.each([
    ['empty YAML', '', /YAML must contain an object/],
    ['a YAML array', '- v1', /YAML must contain an object/],
    ['a scalar', 'v1', /YAML must contain an object/],
  ])('rejects a manifest with %s', async (_description, yaml, error) => {
    get.mockResolvedValueOnce({ data: yaml });

    await expect(loadCatalog()).rejects.toThrow(error);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(manifestUrl);
  });

  test.each([
    ['no release', JSON.stringify({ catalog_url: catalogUrl })],
    [
      'a blank release',
      'catalog_release: "  "\ncatalog_url: https://example.test/catalog.yml',
    ],
    ['no catalog URL', 'catalog_release: v1'],
    ['a blank catalog URL', 'catalog_release: v1\ncatalog_url: "  "'],
  ])('rejects a manifest with %s', async (_description, yaml) => {
    const message = 'The catalog manifest is missing its release or URL.';
    get.mockResolvedValueOnce({ data: yaml });

    await expect(loadCatalog()).rejects.toThrow(message);
    expect(toast.error).not.toHaveBeenCalled();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(manifestUrl);
  });

  test.each([
    {
      reason: 'the wrong release',
      body: { ...release, catalog_release: 'v2' },
    },
    {
      reason: 'an invalid reference list',
      body: { ...release, references: {} },
    },
    {
      reason: 'an invalid fallback list',
      body: { ...release, unresolved_references: {} },
    },
  ])('rejects a catalog with $reason', async ({ body }) => {
    get
      .mockResolvedValueOnce({ data: JSON.stringify(manifest) })
      .mockResolvedValueOnce({ data: JSON.stringify(body) });

    await expect(loadCatalog()).rejects.toThrow(
      /does not match its manifest or its reference lists are invalid/
    );
  });

  test('can retry a failed request and shares the successful catalog', async () => {
    get
      .mockRejectedValueOnce(new Error('Catalog service unavailable'))
      .mockResolvedValueOnce({ data: JSON.stringify(manifest) })
      .mockResolvedValueOnce({ data: JSON.stringify(release) });

    await expect(loadCatalog()).rejects.toThrow('Catalog service unavailable');

    const [first, second] = await Promise.all([loadCatalog(), loadCatalog()]);
    expect(first).toMatchObject({ manifest, catalog: release });
    expect(second).toBe(first);
    await expect(loadCatalog()).resolves.toBe(first);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      manifestUrl,
      manifestUrl,
      catalogUrl,
    ]);
  });
});

test('preserves a matched reference even when its study has a different fallback', () => {
  expect(resolve('UBC01', 'matched', '1:8..12')).toMatchObject({
    error: null,
    resolvedReferences: [
      {
        catalogReference: ros,
        reference: { initial_region: '1:8..12' },
      },
    ],
  });
});

test.each([
  ['UNLISTED', 'unmatched', /found 0/],
  ['UBC01', 'conflict', /not matched/],
  ['UBC01', 'error', /not matched/],
] as const)(
  'does not use a fallback for %s with status %s',
  (study, status, error) => {
    expect(resolve(study, status).error).toMatch(error);
  }
);
