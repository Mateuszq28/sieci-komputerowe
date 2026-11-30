import React from 'react';
import DebugBug from './DebugBug';

export default function Step({children, debug}) {
  return <>{children}<DebugBug preset={debug} /></>;
}
