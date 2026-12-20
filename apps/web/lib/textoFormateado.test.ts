import { describe, expect, it } from "vitest";
import { aParrafos } from "./textoFormateado";

describe("aParrafos", () => {
  it("un salto de línea simple queda dentro del mismo párrafo", () => {
    expect(aParrafos("Resistente\nLavable")).toEqual([["Resistente", "Lavable"]]);
  });

  it("una línea en blanco separa párrafos independientes", () => {
    expect(aParrafos("Primer párrafo.\n\nSegundo párrafo.")).toEqual([["Primer párrafo."], ["Segundo párrafo."]]);
  });

  it("varias líneas en blanco seguidas no crean párrafos vacíos", () => {
    expect(aParrafos("Uno\n\n\n\nDos")).toEqual([["Uno"], ["Dos"]]);
  });

  it("recorta espacios y descarta párrafos vacíos", () => {
    expect(aParrafos("  Uno  \n\n   \n\n Dos ")).toEqual([["Uno"], ["Dos"]]);
  });

  it("texto vacío no produce párrafos", () => {
    expect(aParrafos("")).toEqual([]);
  });
});
