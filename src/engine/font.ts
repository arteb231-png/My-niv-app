import "@fontsource-variable/shantell-sans/wght.css";
import { useEffect, useState } from "react";
import { cancelRender, useDelayRender } from "remotion";

export const FONT = '"Shantell Sans Variable", sans-serif';

/** Holds the render until the font, Cyrillic included, is ready. */
export const useFont = () => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading font"));
  useEffect(() => {
    Promise.all([600, 800].map((w) => document.fonts.load(`${w} 40px ${FONT}`, "Їжак 2027")))
      .then(() => continueRender(handle))
      .catch(cancelRender);
  }, [handle, continueRender]);
};
