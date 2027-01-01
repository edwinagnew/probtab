import React from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import '../styles/panel_styles.css';
import '../styles/tut_styles.css';

import { NavComp } from "./mainNav";

//a page showing one tutorial
export const TutorialPage = ({ children }) => (
  <main>
    <div className="everything-container">
      <NavComp/>
      <div className="tut-selector">
        {children}
      </div>
    </div>
  </main>
);
