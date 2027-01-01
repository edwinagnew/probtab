import React from "react";

import { TutorialPage } from "../../components/tutorialPage";
import PosetTutorial from "../../tutorials/poset.mdx";

const PosetPage = () => (
  <TutorialPage>
    <PosetTutorial/>
  </TutorialPage>
);

export default PosetPage;

export const Head = () => <title>Partial Orders | The Problematic Table</title>
