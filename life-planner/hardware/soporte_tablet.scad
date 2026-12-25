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
depth  = 95;          // fondo de la base
gap    = 30;          // hueco central para el cable
tunnel = 14;          // alto del paso del cable hacia atrás

u = [sin(a), cos(a)];            // "arriba" a lo largo de la tablet
n = [cos(a), -sin(a)];           // hacia atrás, perpendicular a la tablet
P = [lip_t * cos(a), lift];      // canto inferior delantero de la tablet
B = P - lip_t * n;
Q = P + (t + tol) * n;
R = Q + rest * u;

module profile() polygon([[0, 0], B, B + lip_h * u, P + lip_h * u, P, Q, R, R + back_t * n, [depth, 8], [depth, 0]]);
module prism(w) rotate([90, 0, 90]) linear_extrude(w) profile();

module stand() difference() {
  prism(width);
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
