const response = await fetch('https://localhost:3000/push/send', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: id_del_usuario,
    title: 'Nueva cita registrada',
    body: 'Tienes una cita...',
    icon: '/icon-192.png',
    url: '/settings',          // URL a abrir al hacer click
  }),
});