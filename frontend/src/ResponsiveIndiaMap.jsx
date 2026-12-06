import React from 'react';
import IndiaMap from './IndiaMap';

export default React.memo(function ResponsiveIndiaMap(props) {
  return <IndiaMap {...props} />;
});
