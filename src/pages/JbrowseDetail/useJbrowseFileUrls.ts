import { useQuery } from '@tanstack/react-query';
import { APP_QUERY_KEYS } from '../../utils/queryKeys';
import { getAllFilesUri, getFileServiceEndpoint } from './util';

type Files = Parameters<typeof APP_QUERY_KEYS.jbrowse.fileUrls>[1];

export const useJbrowseFileUrls = (files: Files = [], enabled = true) => {
  const endpoint = getFileServiceEndpoint();

  return useQuery({
    queryKey: APP_QUERY_KEYS.jbrowse.fileUrls(endpoint, files),
    queryFn: ({ signal }) =>
      Promise.all(
        files.map(file => getAllFilesUri(file, { signal, endpoint }))
      ),
    enabled: enabled && files.length > 0,
    // The service's URL lifetime is not specified here. Fetch anew on opening
    // the viewer, and avoid background updates that would rebuild its session.
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
};
