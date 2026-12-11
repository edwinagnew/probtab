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
import { PresetsComp } from "../components/presets";
import { DEFAULT_CLASSES } from "../presets";
import { useUrlParam, classesParam } from "../urlState";

const IndexPage = () => {

  const graphRef = useRef();

  const [layoutKey, setLayoutKey] = useState(0);
  const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(DEFAULT_CLASSES);
  useUrlParam("classes", tickedNodes, setTickedNodes, classesParam);

  return (
      <main>

        <div className="everything-container">
          <NavComp/>

          <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={known} graphRef={graphRef} layoutKey={layoutKey}/>

          <PresetsComp onChoose={setTickedNodes}/>
          <CheckFormComp comp_dict={comp_dict} ticked={tickedNodes} changeFunc={changeTicked}/>
          <ControlButtonComp graphRef={graphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}/>

        </div>

      </main>
  )
}

export default IndexPage

export const Head = () => <title>The Problematic Table</title>
