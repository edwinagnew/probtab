import React from "react";
import Button from "react-bootstrap/Button";
import ButtonGroup from "react-bootstrap/ButtonGroup";
import OverlayTrigger from "react-bootstrap/OverlayTrigger";
import Tooltip from "react-bootstrap/Tooltip";

import { recentreGraph } from "../utils";

const SHORTCUTS = [
  ["Arrow keys", "pan"],
  ["+ / −", "zoom"],
  ["Click", "open a class or edge"],
  ["Shift-click", "open it in a new window"],
  ["Double-click", "look inside a class"],
  ["Esc", "close the front popup"],
  ["Delete", "remove the selected hypothesis"],
];

const ShortcutsTooltip = (props) => (
  <Tooltip id="shortcuts-tooltip" {...props}>
    <table className="shortcuts">
      <tbody>
        {SHORTCUTS.map(([keys, action]) => (
          <tr key={keys}>
            <th>{keys}</th>
            <td>{action}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </Tooltip>
);

// the graph's controls; `children` go under the buttons
export const ControlButtonComp = ({ graphRef, onResetLayout, children }) => (
  <div className="button-panel">
    <ButtonGroup vertical>
      <Button onClick={() => recentreGraph(graphRef.current)}>Recentre</Button>
      <Button onClick={onResetLayout}>Reset layout</Button>
      <OverlayTrigger placement="right" delay={{ show: 150, hide: 300 }} overlay={ShortcutsTooltip}>
        <Button>Shortcuts</Button>
      </OverlayTrigger>
    </ButtonGroup>
    {children}
  </div>
);
