import React, { useEffect } from "react";
import { navigate } from "gatsby";

import { DEFAULT_LANDSCAPE } from "../landscapes";

// Speculate's old address: Inspect's credences, with the query carried over, and the classes Speculate
// started with unless it names some
const SpecRedirect = () => {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("mode", "credences");
    if (!params.has("classes")) params.set("classes", DEFAULT_LANDSCAPE.credences.defaultClasses.join(","));
    navigate("/?" + params, { replace: true });
  }, []);
  return null;
};

export default SpecRedirect;

export const Head = () => <title>The Problematic Table</title>;
