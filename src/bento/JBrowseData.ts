import gql from 'graphql-tag';

export const assemblyNames = ['CanFam3.1'];

export const BamAdapter = 'BamAdapter';
export const VariantAdapter = 'VcfTabixAdapter';
export const UriLocation = 'UriLocation';
export const FILE_TYPE_BAM = 'bam';
export const FILE_TYPE_BAI = 'bai';
export const FILE_TYPE_VCF = 'vcf';
export const FILE_TYPE_VCF_EXTENSION = 'gz';
export const FILE_TYPE_VCF_INDEX = 'tbi';
export const JbrowserFiles = [
  FILE_TYPE_BAM,
  FILE_TYPE_BAI,
  FILE_TYPE_VCF,
  FILE_TYPE_VCF_INDEX,
];
export const alignemntLocation = 'chr1:60,632,043..60,636,011';
export const variantLocation = 'chr1:60,032,043..60,636,011';
export const maxDisplayedBpPerPx = 50000;
export const height = 200;
// size in bytes
export const chunkSizeLimit = 20000000;
export const chunkSizeLimit2 = 10000000;

export const ButtonText1 = 'View in';
export const ButtonText2 = 'JBrowse';

export const MULTI_FILES_VIEW = 'multiFilesView';
export const SINGLE_FILE_VIEW = 'singleFileView';

export const MAX_NUMBER_OF_FILES = 3;

// button style
export const JBROWSE_BTN_ID = 'jbrowse_multi_view_button';
export const JBROWSE_TOOLTIP_ICON_ID = 'jbrowse_tooltip_icon';
export const JBROWSE_HELP_ICON_BTN = 'jbrowse_help_icon_btn';
export const DISABLE_RIPPLE = true;
// --------------- Tooltip configuration --------------
export const tooltipContent = {
  src: 'https://raw.githubusercontent.com/CBIIT/datacommons-assets/main/icdc/images/svgs/Tooltip.SpeechBubble.svg',
  alt: 'help icon',
};

export const jbrowseIconSrc =
  'https://raw.githubusercontent.com/CBIIT/datacommons-assets/main/icdc/jbrowseIcons/jbrowseLogo.svg';

export const tooltipMsg1 = 'Select compatible files';

export const tooltipMsg2 = 'View selected files in Jbrowse, up to 3 files max';

export const tooltipErrMsg =
  'Compatible files selected exceed the limit that can be loaded into a single session of JBrowse';

export const alignment = {
  trackId: 'my_alignments_track',
  trackName: 'My Alignment',
  type: 'AlignmentsTrack',
  display: 'LinearPileupDisplay',
  maxDisplayedBpPerPx: 50000,
  height: 200,
};
export const variant = {
  trackId: 'my_variant_track',
  trackName: 'My Variants',
  type: 'VariantTrack',
  display: 'LinearVariantDisplay',
  maxDisplayedBpPerPx: 50000,
  height: 200,
};

const annotation = {
  name: 'NCBI RefSeq (GFF3)',
  trackId: 'GCF_000002285.3_CanFam3.1_genomic.sorted.gff',
  type: 'FeatureTrack',
  display: 'LinearBasicDisplay',
  maxDisplayedBpPerPx: 50000,
  height: 200,
  metadata: {
    source:
      'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/002/285/GCF_000002285.3_CanFam3.1/',
    dateaccessed: '4/5/2022',
  },
  adapter: {
    type: 'Gff3TabixAdapter',
    gffGzLocation: {
      uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/GCF_000002285.3_CanFam3.1_genomic.sorted.gff.gz',
      locationType: 'UriLocation',
    },
    index: {
      location: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/GCF_000002285.3_CanFam3.1_genomic.sorted.gff.gz.tbi',
        locationType: 'UriLocation',
      },
    },
  },
  assemblyNames: [...assemblyNames],
};

const ensembl = {
  name: 'Ensembl (GFF3)',
  trackId: 'canFam3.ensGene.sorted.gff',
  type: 'FeatureTrack',
  display: 'LinearBasicDisplay',
  maxDisplayedBpPerPx: 50000,
  height: 200,
  metadata: {
    source: 'https://hgdownload.soe.ucsc.edu/goldenPath/canFam3/bigZips/genes/',
    dateaccessed: '4/5/2022',
  },
  adapter: {
    type: 'Gff3TabixAdapter',
    gffGzLocation: {
      uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/canFam3.ensGene.sorted.gff.gz',
      locationType: 'UriLocation',
    },
    index: {
      location: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/canFam3.ensGene.sorted.gff.gz.tbi',
        locationType: 'UriLocation',
      },
    },
  },
  assemblyNames: [...assemblyNames],
};

const liftover = {
  name: 'Liftover- hg38 genes mapped to canFam3 (GFF3)',
  trackId: 'hg38tocanFam3.sorted.gff',
  type: 'FeatureTrack',
  display: 'LinearBasicDisplay',
  maxDisplayedBpPerPx: 50000,
  height: 200,
  metadata: {
    source:
      'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/GCF_000001405.26_GRCh38/',
    dateaccessed: '1/30/2023',
  },
  adapter: {
    type: 'Gff3TabixAdapter',
    gffGzLocation: {
      uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/hg38tocanFam3.sorted.gff.gz',
      locationType: 'UriLocation',
    },
    index: {
      location: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/hg38tocanFam3.sorted.gff.gz.tbi',
        locationType: 'UriLocation',
      },
    },
  },
  textSearching: {
    textSearchAdapter: {
      type: 'TrixTextSearchAdapter',
      textSearchAdapterId: 'sorted_hg38tocanfam3-index',
      ixFilePath: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/hg38tocanFam3.sorted.gff.gz.ix',
        locationType: 'UriLocation',
      },
      ixxFilePath: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/hg38tocanFam3.sorted.gff.gz.ixx',
        locationType: 'UriLocation',
      },
      metaFilePath: {
        uri: 'https://d3qlumquwycjrs.cloudfront.net/annotations/hg38tocanFam3.sorted.gff.gz_meta.json',
        locationType: 'UriLocation',
      },
      assemblyNames: [...assemblyNames],
    },
  },
  assemblyNames: [...assemblyNames],
};

const createUcscGeneTracks = (
  assemblyName: string,
  accessionPath: string,
  accession: string
) =>
  [
    ['ncbiRefSeq', 'NCBI RefSeq'],
    ['ensGene', 'Ensembl'],
  ].map(([source, name]) => ({
    name,
    trackId: `${accession}_${assemblyName}.${source}`,
    type: 'FeatureTrack',
    display: 'LinearBasicDisplay',
    assemblyNames: [assemblyName],
    adapter: {
      type: 'BigBedAdapter',
      bigBedLocation: {
        uri: `https://hgdownload.soe.ucsc.edu/hubs/GCF/${accessionPath}/${accession}/bbi/${accession}_${assemblyName}.${source}.bb`,
        locationType: UriLocation,
      },
    },
  }));

export const jBrowseOptions = {
  jBrowse: true,
  additionalTracks: [
    annotation,
    ensembl,
    liftover,
    ...createUcscGeneTracks(
      'UU_Cfam_GSD_1.0',
      '011/100/685',
      'GCF_011100685.1'
    ),
    ...createUcscGeneTracks('ROS_Cfam_1.0', '014/441/545', 'GCF_014441545.1'),
  ],
};

export const defaultSession = {
  name: 'My session',
  view: {
    id: 'linearGenomeView',
    type: 'LinearGenomeView',
    tracks: [
      {
        type: 'ReferenceSequenceTrack',
        configuration: 'reference_id_CanFam3.1',
        displays: [
          {
            type: 'LinearReferenceSequenceDisplay',
            maxDisplayedBpPerPx: 22345,
            height: 200,
            configuration:
              'reference_id_CanFam3.1-LinearReferenceSequenceDisplay',
          },
        ],
      },
    ],
  },
};

export const GET_FILES_ID_BY_NAME = gql`
  query getFileIdByName($file_name: [String]) {
    fileIdsFromFileName(file_name: $file_name) {
      file_uuid
      file_name
      study_code
    }
  }
`;

export const GET_JBROWSE_REFERENCES = gql`
  query getJBrowseReferences(
    $study_code: [String!]!
    $file_format: [String!]!
  ) {
    jbrowseReferences(study_code: $study_code, file_format: $file_format) {
      study_code
      file_format
      reference_id
      reference_assembly
      reference_distribution
      mapping_status
      initial_region
    }
  }
`;

export const theme = {
  palette: {
    primary: {
      main: '#5da8a3',
    },
    secondary: {
      main: '#333',
    },
  },
};
