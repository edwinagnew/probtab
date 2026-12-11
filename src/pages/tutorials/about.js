import React from "react";

import { TutorialPage } from "../../components/tutorialPage";
import AboutTutorial from "../../tutorials/about.mdx";

const AboutPage = () => (
  <TutorialPage>
    <AboutTutorial/>
  </TutorialPage>
);

export default AboutPage;

export const Head = () => <title>About | The Problematic Table</title>
