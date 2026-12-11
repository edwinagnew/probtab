import React from "react";

import Button from "react-bootstrap/Button";

import { PRESETS } from "../presets";

import "../styles/form_styles.css";

//buttons replacing the ticked classes with a preset selection
export const PresetsComp = ({ onChoose }) => (
  <div className="presets-container">
    {PRESETS.map(({ name, classes }) => (
      <Button key={name} variant="outline-dark" size="sm" onClick={() => onChoose(classes)}>{name}</Button>
    ))}
  </div>
);
