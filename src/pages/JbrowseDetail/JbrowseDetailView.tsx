import React, { useEffect, useState } from 'react';
import _ from 'lodash';
import { SkeletonLoader } from '../../components/Skeleton';
import { JBrowseComponent, type Track } from 'bento-jbrowse';
import {
  theme,
  alignment,
  variant,
  alignemntLocation,
  variantLocation,
  defaultSession,
} from '../../bento/JBrowseData';
import {
  setVarientUrl,
  setAlignmentUrl,
  createAlignmentTrack,
  createVarientTrack,
  getDefaultSession,
  type JbrowseFile,
} from './util';
import type { ResolvedReference } from './referenceCatalog';

type JbrowseDetailViewProps = {
  displayMode?: string;
  jbrowseFiles?: JbrowseFile[][];
  options?: { additionalTracks?: (Track & { display: string })[] };
  resolvedReference?: ResolvedReference;
};

const JbrowseDetailView = ({
  displayMode,
  jbrowseFiles,
  options: { additionalTracks = [] } = {},
  resolvedReference,
}: JbrowseDetailViewProps) => {
  const [trackList, setTracks] = useState<Track[]>([]);
  const initialRegion = resolvedReference?.reference?.initial_region;
  const [location, setLocation] = useState<string | null>();
  const [session, setSession] = useState<typeof defaultSession>();
  const catalogReference = resolvedReference?.catalogReference;
  const jbrowseAssembly = catalogReference?.jbrowse;

  useEffect(() => {
    if (!catalogReference || !jbrowseAssembly || !jbrowseFiles?.length) {
      return;
    }

    const usesCanFam3Config = catalogReference.id === 'CanFam3.1';
    const tracks: Track[] = [];
    const trackAssemblyNames = [jbrowseAssembly.name];
    let startLocation = usesCanFam3Config ? variantLocation : initialRegion;
    jbrowseFiles.forEach((files, index) => {
      const alignmentUris = setAlignmentUrl(files);
      const trackNumber = index + 1;
      if (alignmentUris) {
        if (usesCanFam3Config) startLocation = alignemntLocation;
        const alignment1 = _.cloneDeep(alignment);
        alignment1.trackId = `${alignment.trackId}_${trackNumber}`;
        alignment1.trackName = files[0].file_name;
        const alignmentTrack = createAlignmentTrack(
          alignmentUris,
          alignment1,
          displayMode,
          trackAssemblyNames
        );
        tracks.push(alignmentTrack);
      }
      const variantUris = setVarientUrl(files);
      if (variantUris) {
        const variant1 = _.cloneDeep(variant);
        variant1.trackId = `${variant.trackId}_${trackNumber}`;
        variant1.trackName = files[0].file_name;
        const variantTrack = createVarientTrack(
          variantUris,
          variant1,
          trackAssemblyNames
        );
        tracks.push(variantTrack);
      }
    });

    const annotationTrackIds = catalogReference.annotation_tracks;
    const referenceTracks = additionalTracks.filter(
      track =>
        track.assemblyNames.includes(jbrowseAssembly.name) &&
        (annotationTrackIds == null ||
          annotationTrackIds.includes(track.trackId))
    );
    tracks.push(..._.cloneDeep(referenceTracks));

    const sessionTemplate = _.cloneDeep(defaultSession);
    const referenceTrack = sessionTemplate.view.tracks.find(
      track => track.type === 'ReferenceSequenceTrack'
    );
    if (!referenceTrack) {
      throw new Error(
        'The JBrowse session template is missing its reference track.'
      );
    }
    const referenceTrackId = jbrowseAssembly.sequence.trackId;
    referenceTrack.configuration = referenceTrackId;
    referenceTrack.displays[0].configuration = `${referenceTrackId}-LinearReferenceSequenceDisplay`;

    setLocation(startLocation);
    setTracks(tracks);
    setSession(getDefaultSession(tracks, sessionTemplate));
  }, [jbrowseFiles, resolvedReference, initialRegion]);

  if (!jbrowseAssembly || trackList.length === 0) {
    return <SkeletonLoader />;
  }

  return (
    <>
      <JBrowseComponent
        theme={theme}
        tracks={trackList}
        assemblies={[jbrowseAssembly]}
        location={location}
        defaultSession={session}
      />
    </>
  );
};

export default JbrowseDetailView;
