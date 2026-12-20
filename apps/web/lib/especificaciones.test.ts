import { describe, expect, it } from "vitest";
import { aLista, aTexto } from "./especificaciones";

describe("aLista", () => {
  it("permite decimales con coma sin partir la especificación", () => {
    const texto = "Diámetro 8 cm\nGrosor 0,5 cm\nPLA";
    expect(aLista(texto)).toEqual(["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"]);
  });

  it("permite decimales con punto", () => {
    expect(aLista("Grosor 0.5 cm")).toEqual(["Grosor 0.5 cm"]);
  });

  it("no divide medidas compuestas con dos decimales y una 'x'", () => {
    expect(aLista("Tamaño 15,5 x 20,5 cm")).toEqual(["Tamaño 15,5 x 20,5 cm"]);
  });

  it("ignora líneas vacías y recorta espacios", () => {
    expect(aLista("  Rojo \n\n Azul \n")).toEqual(["Rojo", "Azul"]);
  });

  it("devuelve un arreglo vacío para texto vacío", () => {
    expect(aLista("")).toEqual([]);
  });
});

describe("aTexto", () => {
  it("une cada especificación en su propia línea", () => {
    expect(aTexto(["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"])).toBe("Diámetro 8 cm\nGrosor 0,5 cm\nPLA");
  });

  it("es el inverso de aLista", () => {
    const original = ["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"];
    expect(aLista(aTexto(original))).toEqual(original);
  });
});
