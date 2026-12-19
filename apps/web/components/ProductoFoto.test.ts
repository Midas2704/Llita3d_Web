import { describe, expect, it } from "vitest";
import { esFotoReal } from "./ProductoFoto";

describe("esFotoReal", () => {
  it("reconoce fotos subidas (data URL), http(s) y rutas locales", () => {
    expect(esFotoReal("data:image/jpeg;base64,abc123")).toBe(true);
    expect(esFotoReal("https://api.llita3d.cl/uploads/catalogo/x.jpg")).toBe(true);
    expect(esFotoReal("http://localhost:8000/uploads/catalogo/x.jpg")).toBe(true);
    expect(esFotoReal("/uploads/catalogo/x.jpg")).toBe(true);
  });

  it("no reconoce ids de placeholder como foto real", () => {
    expect(esFotoReal("medalla-1")).toBe(false);
    expect(esFotoReal("trofeo-2")).toBe(false);
  });

  it("encuentra la primera foto real aunque el placeholder venga antes en el arreglo (bug Medalla Simple)", () => {
    const imagenes = ["medalla-1", "data:image/jpeg;base64,fotoReal"];
    const fotos = imagenes.filter(esFotoReal);
    expect(fotos).toEqual(["data:image/jpeg;base64,fotoReal"]);
    expect(imagenes.find(esFotoReal)).toBe("data:image/jpeg;base64,fotoReal");
  });

  it("no encuentra ninguna foto real si todos son ids de placeholder", () => {
    const imagenes = ["medalla-1", "medalla-2"];
    expect(imagenes.filter(esFotoReal)).toEqual([]);
  });
});
