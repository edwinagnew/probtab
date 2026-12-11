import React, { useRef, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';

import { comp_dict, known } from "../classes";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { ControlButtonComp } from "../components/controlPanel";
import { NavComp } from "../components/mainNav";

const IndexPage = () => {

  const graphRef = useRef();

  const [layoutKey, setLayoutKey] = useState(0);
  const [tickedNodes, changeTicked] = useTickedClasses(["P", "NP", "BPP", "PSPACE"]); //these are the default selected nodes for now

  return (
      <main>

        <div className="everything-container">
          <NavComp/>

          <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={known} graphRef={graphRef} layoutKey={layoutKey}/>

          <CheckFormComp comp_dict={comp_dict} ticked={tickedNodes} changeFunc={changeTicked}/>
          <ControlButtonComp graphRef={graphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}/>

        </div>

      </main>
  )
}

export default IndexPage

export const Head = () => <title>The Problematic Table</title>
