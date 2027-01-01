import React from "react";

import { MODES } from "../useMode";
import { SegmentedControl } from "./common";

// Inspect's modes (useMode.js) that are `isAvailable`, side by side, `mode` chosen: onChange(mode)
export const ModeSwitch = ({ mode, onChange, isAvailable }) => (
  <SegmentedControl name="mode" className="mode-switch" value={mode} onChange={onChange}
    options={MODES.filter(({ id }) => isAvailable(id)).map(({ id, name }) => ({ id, label: name }))} />
);
