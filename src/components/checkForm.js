import React, { useState } from 'react';

import Form from 'react-bootstrap/Form';
import FormControl from 'react-bootstrap/FormControl';
import Button from 'react-bootstrap/Button';
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import { InlineTex } from 'react-tex';

import { useLandscape } from '../landscapes';




import "../styles/form_styles.css"

//the class list: ticks classes in and out by changeFunc(classes, checked), at most `max` of them
export const CheckFormComp = ({ ticked, changeFunc, max = Infinity }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { comp_dict, matchesSearch } = useLandscape();

  const filteredKeys = Object.keys(comp_dict).filter((cls) => matchesSearch(cls, searchQuery));
  //whether ticking `classes` too keeps within `max`, or ticks none that aren't already (so that with more
  //than `max` ticked, as after switching to credences, those can still be unticked)
  const canTick = (classes) => {
    const size = new Set([...ticked, ...classes]).size;
    return size === new Set(ticked).size || size <= max;
  };
  const capNote = `At most ${max} classes`;

  //filtered classes by family, in the order families first appear
  const groupedCheckboxes = {};
  filteredKeys.forEach((cls) => {
    const family = comp_dict[cls].family || 'Other';
    if (!groupedCheckboxes[family]) {
      groupedCheckboxes[family] = [];
    }
    groupedCheckboxes[family].push(cls);
  });

  return (
    <div className='checkbox-container'>
      <FormControl
        type="text"
        placeholder="Search..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="mb-0"
      />
      <Form>
        <Form.Check
          type="switch"
          label="All"
          id="select-all"
          checked={filteredKeys.length > 0 && filteredKeys.every((cls) => ticked.includes(cls))}
          disabled={!canTick(filteredKeys)}
          onChange={(e) => changeFunc(filteredKeys, e.target.checked)}
        />
        {Object.keys(groupedCheckboxes).map((family) => (
          <div key={`checkbox-group-${family}`}>
            <Form.Label className="mb-0">
              {family}
            </Form.Label>
            <FamilyToggle members={groupedCheckboxes[family]} ticked={ticked} changeFunc={changeFunc} canTick={canTick} />
            {groupedCheckboxes[family].map((cls) => {
              const isCapped = !canTick([cls]);
              return (
                <div key={`checkbox-${cls}`}>
                  <Form.Check
                    label={<ClassLabel name={cls} tip={isCapped ? capNote : comp_dict[cls].shortDescription} />}
                    id={`class-${cls}`}
                    checked={ticked.includes(cls)}
                    disabled={isCapped}
                    onChange={(e) => changeFunc([cls], e.target.checked)}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </Form>
    </div>
  );
};

//a class's name, with `tip` (its description, as the graph previews it) on hover
const ClassLabel = ({ name, tip }) => (
  <OverlayTrigger placement="right" delay={{ show: 200, hide: 0 }} overlay={<Tooltip>{tip}</Tooltip>}>
    <span><InlineTex texContent={useLandscape().texClass(name)} /></span>
  </OverlayTrigger>
);

//button ticking every class in a family, or unticking them all if they're all ticked
const FamilyToggle = ({ members, ticked, changeFunc, canTick }) => {
  const allTicked = members.every((cls) => ticked.includes(cls));
  return (
    <Button variant="link" size="sm" className="family-toggle" disabled={!allTicked && !canTick(members)} onClick={() => changeFunc(members, !allTicked)}>
      {allTicked ? "none" : "all"}
    </Button>
  );
};

//ticked classes, and the change handler for CheckFormComp's checkboxes, which (un)ticks a list of classes
export function useTickedClasses(initial) {
  const [ticked, setTicked] = useState(initial);
  const changeTicked = (classes, checked) => {
    setTicked((prevTicked) => {
      const others = prevTicked.filter((item) => !classes.includes(item));
      return checked ? [...others, ...classes] : others;
    });
  };
  return [ticked, changeTicked, setTicked];
}
