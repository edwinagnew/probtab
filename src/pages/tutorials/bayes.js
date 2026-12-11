import React from "react";

import { TutorialPage } from "../../components/tutorialPage";
import BayesTutorial from "../../tutorials/bayes.mdx";

const BayesPage = () => (
  <TutorialPage>
    <BayesTutorial/>
  </TutorialPage>
);

export default BayesPage;

export const Head = () => <title>Bayesian Epistemology | The Problematic Table</title>
