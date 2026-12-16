import { render } from "../render.mjs";
import { pilots } from "../pilots.mjs";
import { defaults, series } from "../series.mjs";
import fs from "node:fs";
for (let pilot of pilots) {
  let p = {
    ...defaults,
    ...pilot,
    id: "pilot" + pilot.series,
    label: series[pilot.series],
    duration: 30,
  };
  try {
    console.log(new Date(), p.topic);
    p.output = await render(
      p,
      (s, n, t) => {
        if (n % 60 === 0) console.log(s, n, t);
      },
      new AbortController().signal,
    );
    fs.writeFileSync("data/" + p.id + ".json", JSON.stringify(p));
    console.log(new Date(), p.output);
  } catch (e) {
    console.error(e);
  }
}
