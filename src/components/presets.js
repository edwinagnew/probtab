import React from "react";

import Button from "react-bootstrap/Button";

import { useLandscape } from "../landscapes";

import "../styles/form_styles.css";

//buttons replacing the ticked classes with one of the landscape's preset selections
export const PresetsComp = ({ onChoose }) => (
  <div className="presets-container">
    {useLandscape().presets.map(({ name, classes }) => (
      <Button key={name} variant="outline-dark" size="sm" onClick={() => onChoose(classes)}>{name}</Button>
    ))}
  </div>
);
