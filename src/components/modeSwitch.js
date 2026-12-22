import React from "react";

import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import { MODES } from "../useMode";

// Inspect's modes (useMode.js) that are `isAvailable`, side by side, `mode` chosen: onChange(mode)
export const ModeSwitch = ({ mode, onChange, isAvailable }) => (
  <ToggleButtonGroup type="radio" name="inspect-mode" size="sm" className="mode-switch" value={mode} onChange={onChange}>
    {MODES.filter(({ id }) => isAvailable(id)).map(({ id, name }) => (
      <ToggleButton key={id} id={"mode-" + id} value={id} variant="outline-secondary">{name}</ToggleButton>
    ))}
  </ToggleButtonGroup>
);
