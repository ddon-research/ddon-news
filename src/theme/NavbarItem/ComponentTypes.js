import ComponentTypes from '@theme-original/NavbarItem/ComponentTypes';
import React from 'react';
import CrossSiteDropdown from '@site/src/theme/NavbarItem/CrossSiteDropdown';

export default {
  ...ComponentTypes,
  'custom-membersDropdown': (props) => <CrossSiteDropdown site="members" {...props} />,
  'custom-newsDropdown': (props) => <CrossSiteDropdown site="news" {...props} />,
  'custom-manualPlatformDropdown': (props) => <CrossSiteDropdown site="manual" {...props} />,
  'custom-shopDropdown': (props) => <CrossSiteDropdown site="shop" {...props} />,
  'custom-startingDropdown': (props) => <CrossSiteDropdown site="starting" {...props} />,
};
