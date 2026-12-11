import React, { Component, useState } from 'react';

import Form from 'react-bootstrap/Form';
import FormControl from 'react-bootstrap/FormControl';
import Button from 'react-bootstrap/Button';
import { InlineTex } from 'react-tex';

import { texName } from '../classes';




import "../styles/form_styles.css"

export class CheckFormComp extends Component {
  constructor(props) {
    super(props);

    this.state = {
      searchQuery: '', // State to store the search query
    };
  }

  handleSearchChange = (e) => {
    this.setState({ searchQuery: e.target.value });
  };

    render() {
      const { searchQuery } = this.state;
      const { comp_dict, ticked, changeFunc } = this.props;

      const filteredKeys = Object.keys(comp_dict).filter((cls) =>
        cls.toLowerCase().includes(searchQuery.toLowerCase())
      );

      // Create an object to group checkboxes by family
      const groupedCheckboxes = {};

      filteredKeys.forEach((cls) => {
        const family = comp_dict[cls].family || 'Other'; // Use 'Other' if family is undefined
        if (!groupedCheckboxes[family]) {
          groupedCheckboxes[family] = [];
        }
        groupedCheckboxes[family].push(cls);
      });


      return(
          <div className='checkbox-container'>
            <FormControl
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={this.handleSearchChange}
              className="mb-0"
            />
            <Form>
              <Form.Check
                type="switch"
                label="All"
                id="select-all"
                checked={filteredKeys.length > 0 && filteredKeys.every((cls) => ticked.includes(cls))}
                onChange={(e) => changeFunc(filteredKeys, e.target.checked)}
              />
              {Object.keys(groupedCheckboxes).map((family) => (
                <div key={`checkbox-group-${family}`}>
                  <Form.Label className="mb-0">
                    {family} {/* Display the family name as a label */}
                  </Form.Label>
                  <FamilyToggle members={groupedCheckboxes[family]} ticked={ticked} changeFunc={changeFunc} />
                  {groupedCheckboxes[family].map((cls) => (
                    <div key={`checkbox-${cls}`}>
                      <Form.Check
                        label={<InlineTex texContent={"$$" + texName(cls) + "$$"} />}
                        id={cls}
                        checked={ticked.includes(cls)}
                        onChange={(e) => changeFunc([cls], e.target.checked)}
                        
                      />
                    </div>
                  ))}
                </div>
              ))}
            </Form>
        </div> 
      )
    }
}

//button ticking every class in a family, or unticking them all if they're all ticked
const FamilyToggle = ({ members, ticked, changeFunc }) => {
  const allTicked = members.every((cls) => ticked.includes(cls));
  return (
    <Button variant="link" size="sm" className="family-toggle" onClick={() => changeFunc(members, !allTicked)}>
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
  return [ticked, changeTicked];
}
