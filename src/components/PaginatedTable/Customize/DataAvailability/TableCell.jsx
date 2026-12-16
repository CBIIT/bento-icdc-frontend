import React from 'react';
import { withStyles, Tooltip } from '@material-ui/core';
import { FiberManualRecordRounded } from '@material-ui/icons';
import Styles from './CellStyle';
import CustomThemeProvider from './CustomTheme';

export function studyDisposition(value) {
  const embargo = 'under embargo';
  const pending = 'pending';
  if (value.toString().toLowerCase() === embargo) {
    return 'embargo';
  }
  if (value.toString().toLowerCase() === pending) {
    return 'pending';
  }
  return undefined;
}

const DataAvailabilityCellView = props => {
  const {
    classes,
    column,
    interOpData,
    clinical_study_designation: studyDesignation,
    dataField,
    numberOfCaseFiles = 0,
    numberOfStudyFiles = 0,
    numberOfPublications = 0,
    numberOfImageCollections = 0,
    // header,
  } = props;
  const generateCRDCLinks = (linksArray, clinicalStudyDesignation) => (
    <ul className={classes.crdcLinks}>
      {linksArray.map((link, index) => (
        <li key={`${link.repository}-${index}`}>
          <a
            className={classes.crdcLinkStyle}
            target="_blank"
            rel="noreferrer"
            href={link.url}
          >
            {`${link.repository} | ICDC-${clinicalStudyDesignation}`}
            <img
              style={{
                width: '1.5em',
              }}
              src="https://raw.githubusercontent.com/CBIIT/datacommons-assets/main/icdc/images/svgs/ExternalLink.svg"
              alt="external link icon"
            />
          </a>
        </li>
      ))}
    </ul>
  );

  const currentStudyData = (interOpData?.externalDataOverview ?? []).filter(
    study => study && study.clinical_study_designation === studyDesignation
  );
  const crdcLinks = currentStudyData
    .flatMap(study => study.CRDCLinks || [])
    .filter(
      link =>
        link?.url?.trim() && link.url.trim().toLowerCase() !== 'api failed'
    );
  const generateIndicatorTooltipTitle = () => {
    switch (dataField) {
      case 'numberOfCaseFiles':
        return `${numberOfCaseFiles} Case File(s)`;
      case 'numberOfStudyFiles':
        return `${numberOfStudyFiles} Study File(s)`;
      case 'numberOfImageCollections':
        return `${numberOfImageCollections} Image Collection(s)`;
      case 'numberOfPublications':
        return `${numberOfPublications} Publication(s)`;
      default: {
        return (
          currentStudyData.length &&
          generateCRDCLinks(crdcLinks, studyDesignation)
        );
      }
    }
  };

  const value = props[dataField];
  let flag;
  if (dataField === 'CRDCLinksText') {
    flag = crdcLinks.length > 0;
  } else {
    flag = Array.isArray(value) ? value.length > 0 : value > 0;
  }
  const title = generateIndicatorTooltipTitle(column, value, currentStudyData);
  return (
    <CustomThemeProvider>
      {flag && (
        <div className={classes.dataAvailIndicator}>
          <Tooltip
            classes={{
              tooltip:
                dataField === 'CRDCLinksText'
                  ? classes.externalLinkDalTooltip
                  : classes.defaultDalTooltip,
            }}
            title={title}
            interactive={dataField === 'CRDCLinksText'}
          >
            <FiberManualRecordRounded
              className={classes.dataAvailIndicatorIcon}
            />
          </Tooltip>
        </div>
      )}
    </CustomThemeProvider>
  );
};

export default withStyles(Styles)(DataAvailabilityCellView);
