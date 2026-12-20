import { redirect } from "next/navigation";

// El contenido de esta página (ficha técnica de materiales) se fusionó con
// /impresion-3d para no repetir la misma información de máquinas y
// materiales en dos páginas distintas. Se mantiene esta ruta con un
// redirect para no romper enlaces ya compartidos.
export default function MaterialesPage() {
  redirect("/impresion-3d");
}
