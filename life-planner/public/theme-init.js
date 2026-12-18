// Aplica el tema guardado antes de pintar, para evitar el parpadeo claro→oscuro.
try { if (JSON.parse(localStorage.getItem('lp:theme')) === 'dark') document.documentElement.classList.add('dark'); } catch (e) {}
