from scripts.diagnosticar_especificaciones_decimales import detectar_sospechosos


def test_detecta_el_caso_reportado_grosor_partido() -> None:
    sospechas = detectar_sospechosos(["Diámetro 8 cm", "Grosor 0", "5 cm", "PLA"])
    assert len(sospechas) == 1
    assert "Grosor 0" in sospechas[0]
    assert "5 cm" in sospechas[0]


def test_no_marca_especificaciones_correctas() -> None:
    assert detectar_sospechosos(["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"]) == []
    assert detectar_sospechosos(["Tamaño 15,5 x 20,5 cm"]) == []


def test_lista_vacia_no_falla() -> None:
    assert detectar_sospechosos([]) == []
