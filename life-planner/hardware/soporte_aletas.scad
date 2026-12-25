// Segunda versión del soporte: dos aletas sueltas. El cable pasa entre ellas y se separan según la orientación
// (unos 60 mm de hueco en vertical, 120 mm en horizontal). Se imprimen tumbadas, sin soportes. Unidades: mm.
use <soporte_tablet.scad> // logo() y mp()

part  = "imprimir"; // "imprimir" | "montaje"
foot  = 22;         // ancho de cada aleta
depth = 90;         // fondo
a     = 10;         // inclinación
t     = 8.25; tol = 1.2; lift = 35; lip_h = 6; lip_t = 4; rest = 80; back_t = 6;
$fn   = 64;

u = [sin(a), cos(a)];
n = [cos(a), -sin(a)];
P = [lip_t * cos(a), lift];
B = P - lip_t * n;
Q = P + (t + tol) * n;
R = Q + rest * u;
S = R + back_t * n;
C = [S.x + 4, 14];  // tira de la curva trasera: hacia dentro, como una vela
E = [depth, 6];
curve = [for (k = [0 : 0.04 : 1]) (1 - k) * (1 - k) * S + 2 * k * (1 - k) * C + k * k * E];

module profile() offset(r = 1.5) offset(delta = -1.5)
  polygon(concat([[0, 0], B, B + lip_h * u, P + lip_h * u, P, Q, R], curve, [[depth, 0]]));

module aleta() difference() {
  rotate([90, 0, 90]) linear_extrude(foot) profile();
  translate([4, 10, -1]) cube([foot - 8, depth - 20, 1.6]); // cinta de doble cara
}
// los logos del otro diseño, centrados en el frente de cada aleta y algo más pequeños
module at_front(x0, k) translate([foot / 2, 0.8, 19]) scale([k, 1, k]) translate([-x0, -0.8, -18.5]) children();
module izquierda() difference() { aleta(); at_front(15, 0.7) logo(); }
module derecha()   difference() { aleta(); at_front(75, 0.75) mp(); }

if (part == "imprimir") {
  rotate([0, -90, 0]) izquierda();
  translate([0, depth + 8, 0]) rotate([0, -90, 0]) derecha();
} else {
  izquierda();
  translate([foot + 60, 0, 0]) derecha();
}
