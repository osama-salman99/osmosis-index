/* Shared by the six preview directions so each page differs only in design, never
   in what it knows. Coder is deliberately absent from the map: it is the Coder IDE,
   not a vps-health service, so nothing polls it and it has no honest status. */
window.FLEET_SVC = {
  coder: null,
  session: 'session-controller',
  health: 'vps-health',
  transport: 'transport-service',
  media: 'media-app',
  home: 'home-app',
  almanac: 'almanac-app'
};

/* Calls back with {id: true|false} for every polled service, then again every 40s.
   A blocked or failed fetch simply never calls back — every design treats "unknown"
   as its resting state rather than flashing a false red. */
window.fleetStatus = function (cb) {
  function poll() {
    fetch('https://health.example.test/api/fleet', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.services) return;
        var by = {};
        d.services.forEach(function (s) { by[s.id] = s.up; });
        cb(by);
      })
      .catch(function () {});
  }
  poll();
  setInterval(poll, 40000);
};
