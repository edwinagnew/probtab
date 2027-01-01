import React from "react";

import Form from "react-bootstrap/Form";

import { LANDSCAPES, useLandscape } from "../landscapes";

import "../styles/form_styles.css";

// a menu choosing the landscape shown; onChoose(id) is called with the one chosen
export const LandscapeSelect = ({ onChoose }) => (
  <Form.Select size="sm" className="landscape-select" aria-label="Landscape" title="Which world of classes to show"
    value={useLandscape().id} onChange={(event) => onChoose(event.target.value)}>
    {LANDSCAPES.map(({ id, name }) => <option key={id} value={id}>{name} complexity</option>)}
  </Form.Select>
);
