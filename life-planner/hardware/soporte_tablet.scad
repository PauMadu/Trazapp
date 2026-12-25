// Soporte de escritorio para Lenovo Tab M10 HD 2.ª gen. (TB-X306F). Unidades: mm.
// Una sola pieza, sin tornillos ni soportes de impresión. Vale en vertical (USB-C abajo, por el hueco central)
// y en horizontal (USB-C a un lado, botones hacia arriba).
// Ejes: X = ancho, Y = fondo (Y+ = hacia atrás), Z = altura.
part   = "soporte";   // "soporte" | "prueba" (rodaja de 8 mm para comprobar el encaje) | "montaje"

t      = 8.25;        // grosor de la tablet (con funda, el de la funda)
tol    = 1.2;         // holgura de la ranura
a      = 15;          // inclinación hacia atrás (grados)
width  = 90;          // ancho del soporte (la tablet mide 149 x 241)
lift   = 35;          // altura del canto inferior: hueco para la clavija USB-C
lip_h  = 6;           // pestaña delantera (no llega a tapar la pantalla)
lip_t  = 4;
rest   = 90;          // largo del respaldo
back_t = 6;
wall   = 7;          // grosor del marco (vaciado por los lados)
corner = 14;         // redondeo de las esquinas superiores, visto de frente
$fn    = 64;
depth  = 95;          // fondo de la base
gap    = 30;          // hueco central para el cable
tunnel = 10;          // alto del paso del cable hacia atrás

u = [sin(a), cos(a)];            // "arriba" a lo largo de la tablet
n = [cos(a), -sin(a)];           // hacia atrás, perpendicular a la tablet
P = [lip_t * cos(a), lift];      // canto inferior delantero de la tablet
B = P - lip_t * n;
Q = P + (t + tol) * n;
R = Q + rest * u;

module outline() polygon([[0, 0], B, B + lip_h * u, P + lip_h * u, P, Q, R, R + back_t * n, [depth, 8], [depth, 0]]);
// canto redondeado y ventana triangular (el vértice hacia arriba se imprime sin soportes)
module profile() difference() {
  offset(r = 1.5) offset(delta = -1.5) outline();
  offset(r = 4) offset(delta = -(wall + 4)) outline();
}
module prism(w) rotate([90, 0, 90]) linear_extrude(w) profile();
// silueta de frente: rectángulo con las esquinas de arriba redondeadas
module front_mask() translate([0, depth + 5, 0]) rotate([90, 0, 0]) linear_extrude(depth + 10) hull() {
  square([width, 1]);
  for (x = [corner, width - corner]) translate([x, R.y + back_t / 2 - corner]) circle(corner);
}

// los dos anillos del logo de Life Planner, grabados 0,8 mm en el frente
module logo() translate([(width - gap) / 4, 0.8, lift / 2 + 1]) rotate([90, 0, 0]) linear_extrude(2)
  for (x = [-3.5, 3.5]) translate([x, 0]) difference() { circle(7.6); circle(6.4); }
// monograma MP, calcado en píxeles de la imagen original y escalado a 20 mm de ancho
module arc_pts(r) polygon([[513, 357 - r], for (i = [-90 : 5 : 90]) [584 + r * cos(i), 357 + r * sin(i)], [513, 357 + r]]);
module mp() translate([width - (width - gap) / 4, 0.8, lift / 2 + 1]) rotate([90, 0, 0]) linear_extrude(2)
  scale([20 / 488, -20 / 488]) translate([-452, -432]) difference() {
    union() {
      polygon([[208, 619], [208, 245], [254, 245], [362, 387], [470, 245], [520, 245], [513, 469], [513, 619],
               [466, 619], [466, 328], [362, 462], [257, 326], [257, 619]]);
      arc_pts(112);
    }
    arc_pts(65.5);
  }
module stand() difference() {
  intersection() { prism(width); front_mask(); }
  logo();
  mp();
  translate([(width - gap) / 2, -1, -1]) cube([gap, Q.x + 5, lift + lip_h + 8]);  // clavija
  translate([(width - gap) / 2, -1, -1]) cube([gap, depth + 2, tunnel + 1]);      // salida del cable
  // rebajes para cinta de doble cara o gomas adhesivas que lo fijan a la mesa
  for (x = [6, width - 24], y = [8, depth - 26]) translate([x, y, -1]) cube([18, 18, 1.6]);
}

if (part == "soporte") stand();
else if (part == "prueba") linear_extrude(8) profile();
else {
  stand();
  %translate([(width - 149.4) / 2, P.x, P.y]) rotate([-a, 0, 0]) cube([149.4, t, 241.5]);
}
