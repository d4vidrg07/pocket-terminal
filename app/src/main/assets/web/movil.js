// Solo en la app de Android: avisa a app.js de que no hay sincronización y resuelve el botón «atrás».
window.APP = true;
window.atras = () => {
  const b = document.querySelector('#can') || document.querySelector('#vol');
  if (b) { b.click(); return true; }
  if (location.hash && location.hash !== '#hoy') { location.hash = 'hoy'; return true; }
  return false;
};
