// AVISO: no imprimir todavía. Con estos valores el borde inferior queda a 3 mm de la base y no cabe el cable USB-C.
// Pendiente de las medidas reales de la tablet (ver ../ROADMAP.md).
// Soporte minimalista para tablet 11" (borrador paramétrico). Unidades: mm.
// Ejes: X = ancho, Y = profundidad (Y+ = hacia ti), Z = altura.
// Mide tu tablet y ajusta w, h y t antes de imprimir.
part    = "assembly";   // "assembly" | "base" | "holder"
w       = 258;          // ancho en horizontal (en vertical: 170)
h       = 170;          // alto en horizontal (en vertical: 258), solo para la vista fantasma
t       = 7.5;          // grosor de la tablet
tol     = 0.8;          // holgura
th      = 12;           // inclinación hacia atrás (grados)
y0      = 40;           // Y de la cara trasera en el borde inferior
wedge_h = 80;           // altura del respaldo; por encima queda libre la cámara
slot    = 4.5;          // ranura para tornillo M4
front   = t + tol;
pad_y   = y0 - 1;
pad_d   = front + 3;
slot_y  = pad_y + pad_d / 2;

function yb(z) = y0 - (z - 7) * tan(th);  // cara trasera de la tablet a la altura z

// Pinza de esquina: pie bajo la esquina inferior + pared lateral. Origen en la cara interior.
module holder() {
  difference() {
    union() {
      translate([-12, pad_y, 0]) cube([16, pad_d, 3]);
      translate([0, yb(22) - 0.5, 3]) cube([4, pad_y + pad_d - (yb(22) - 0.5), 15]);
    }
    translate([-4, slot_y, -1]) cylinder(d = slot, h = 10);  // paso del tornillo M4 por la ranura
  }
}

module base() {
  difference() {
    translate([-150, 0, 0]) cube([300, 60, 4]);
    translate([-135, slot_y - slot / 2, -1]) cube([270, slot, 6]);
  }
  // respaldo inclinado: solo toca la parte trasera de la tablet, deja libres los bordes
  translate([-70, 0, 0]) rotate([90, 0, 90]) linear_extrude(140)
    polygon([[0, 4], [yb(4), 4], [yb(wedge_h), wedge_h], [0, wedge_h]]);
}

module assembly() {
  base();
  translate([w / 2 + 0.5, 0, 4]) holder();
  translate([-(w / 2 + 0.5), 0, 4]) mirror([1, 0, 0]) holder();
  %translate([0, y0, 7]) rotate([th, 0, 0]) translate([-w / 2, 0, 0]) cube([w, t, h]);
}

if (part == "base") base();
else if (part == "holder") translate([12, -pad_y, 0]) holder();
else if (part == "assembly") assembly();
