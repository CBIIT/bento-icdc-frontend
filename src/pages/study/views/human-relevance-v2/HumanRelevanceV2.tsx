import React, { useId } from 'react';
import styled from '@emotion/styled';
import { HumanRelevanceNodeData } from '../../../../generated-types/types';
import ComparativeTable from './ComparativeTable';
import HumanRelevanceHero from './HumanRelevanceHero';
import ComparativeIntro from './ComparativeIntro';
import type { ComparativeData } from './comparativeData';

const Page = styled.div`
  padding: 24px 32px 48px;
  font-family: 'Open Sans', sans-serif;
  color: #172b3a;
  h2,
  h3,
  p {
    margin: 0;
  }
  a {
    color: #006b91;
  }
  @media (max-width: 700px) {
    padding: 16px;
  }
`;

const Details = styled.dl`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-areas: 'genes therapies' 'pathways therapies';
  gap: 34px 100px;
  margin: 32px 44px 0;
  padding: 0 0 48px;
  border-bottom: 1px solid #09557b;
  color: #000;
  > div {
    display: grid;
    grid-template-columns: 186px minmax(0, 1fr);
    gap: 28px;
    align-content: start;
    align-items: start;
  }
  > div:nth-of-type(1) {
    grid-area: genes;
  }
  > div:nth-of-type(2) {
    grid-area: therapies;
  }
  > div:nth-of-type(3) {
    grid-area: pathways;
  }
  dt {
    color: #01769d;
    font-family: 'Open Sans', sans-serif;
    font-size: 17px;
    font-weight: 400;
    font-style: normal;
    line-height: 20px;
    letter-spacing: 0.002em;
    text-transform: uppercase;
  }
  dd {
    margin: 0;
    color: #000;
    font-family: 'Open Sans', sans-serif;
    font-size: 18px;
    font-weight: 400;
    font-style: normal;
    line-height: 22px;
    letter-spacing: 0.2px;
    overflow-wrap: anywhere;
  }
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
    grid-template-areas: 'genes' 'pathways' 'therapies';
    gap: 28px;
    margin-inline: 24px;
  }
  @media (max-width: 600px) {
    > div {
      grid-template-columns: 1fr;
      gap: 8px;
    }
  }
`;

const ComparativeSection = styled.section`
  padding-top: 28px;
  scroll-margin-top: 24px;
`;

const displayList = (items?: Array<string | null> | null) =>
  items?.filter(item => item?.trim()).join(', ') || 'No data available.';

export default function HumanRelevanceV2({
  data,
  artwork,
  comparativeData,
}: {
  data?: HumanRelevanceNodeData;
  artwork: { src: string; alt: string };
  comparativeData?: ComparativeData;
}) {
  const comparativeId = useId();

  return (
    <Page>
      <HumanRelevanceHero
        statement={data?.human_relevance_statement}
        nciLink={data?.nci_link_to_relevant_human_cancer}
        comparativeId={comparativeId}
        artwork={artwork}
      />

      <Details>
        <div>
          <dt>Relevant genes</dt>
          <dd>{displayList(data?.relevant_human_genes)}</dd>
        </div>
        <div>
          <dt>Experimental therapies</dt>
          <dd>
            {displayList(data?.relevant_experimental_therapeutic_intervention)}
          </dd>
        </div>
        <div>
          <dt>Relevant pathways</dt>
          <dd>{displayList(data?.relevant_human_pathways)}</dd>
        </div>
      </Details>

      <ComparativeSection
        id={comparativeId}
        aria-labelledby={`${comparativeId}-title`}
      >
        <ComparativeIntro titleId={`${comparativeId}-title`} />
        <ComparativeTable data={comparativeData} />
      </ComparativeSection>
    </Page>
  );
}
