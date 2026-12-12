// The Speculate page's controls for what the worlds are made of: the classes, as chips to remove
// with a menu to add more, and a form to add a statement between two of them.

import React, { useState } from "react";
import { InlineTex } from "react-tex";

import Button from "react-bootstrap/Button";
import Dropdown from "react-bootstrap/Dropdown";
import Form from "react-bootstrap/Form";

import { RELATIONS } from "../credences";

const Tex = ({ tex }) => <InlineTex texContent={"$$" + tex + "$$"} />;

// `classes` as chips, each with × while there are more than `min`, and "+ add class" from
// `allClasses` while there are fewer than `max`. texName(name) is a class's TeX.
export function ClassChips({ classes, allClasses, min, max, texName, onAdd, onRemove }) {
  const addable = allClasses.filter((name) => !classes.includes(name));
  return (
    <div className="class-chips" aria-label="The worlds' classes">
      {classes.map((name) => (
        <span key={name} className="class-chip">
          <Tex tex={texName(name)} />
          {classes.length > min && (
            <button type="button" className="class-chip-remove" aria-label={"Remove " + name} title={"Remove " + name} onClick={() => onRemove(name)}>×</button>
          )}
        </span>
      ))}
      {classes.length < max && (
        <Dropdown onSelect={onAdd}>
          <Dropdown.Toggle variant="link" size="sm" className="class-chip-add">+ add class</Dropdown.Toggle>
          <Dropdown.Menu className="class-chip-menu">
            {addable.map((name) => (
              <Dropdown.Item key={name} eventKey={name}><Tex tex={texName(name)} /></Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      )}
    </div>
  );
}

// A form to add the statement "A = B" or "A ⊆ B" between two of `classes`; onAdd({classes, relation}).
// isShown(statement) says whether it's in the table already, so it can't be added again.
export function StatementForm({ classes, isShown, onAdd }) {
  const [statement, setStatement] = useState({ from: classes[0], relation: RELATIONS[0], to: classes[1] });
  // the classes chosen, or others while those aren't among `classes` any more
  const from = classes.includes(statement.from) ? statement.from : classes[0];
  const to = classes.includes(statement.to) && statement.to !== from ? statement.to : classes.find((name) => name !== from);
  const proposed = { classes: [from, to], relation: statement.relation };
  const select = (field, options, label) => (
    <Form.Select size="sm" aria-label={label} value={{ from, to, relation: statement.relation }[field]} onChange={(event) => setStatement({ from, to, relation: statement.relation, [field]: event.target.value })}>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </Form.Select>
  );
  return (
    <Form className="statement-form" onSubmit={(event) => { event.preventDefault(); onAdd(proposed); }}>
      <span>Add a statement</span>
      {select("from", classes, "First class")}
      {select("relation", RELATIONS, "Relation")}
      {select("to", classes.filter((name) => name !== from), "Second class")}
      <Button type="submit" size="sm" variant="outline-secondary" disabled={isShown(proposed)}>Add</Button>
    </Form>
  );
}
