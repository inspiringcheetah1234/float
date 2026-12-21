// Meta Pixel. Loads only when window.TRACKING.metaPixelId (config.js) is set.
// Pages call window.track('EventName', { ... }) whether or not the pixel is on.
(function () {
  'use strict';
  var id = String((window.TRACKING || {}).metaPixelId || '').trim();
  window.track = function () {};
  if (!/^\d{10,20}$/.test(id)) return;

  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */

  window.fbq('init', id);
  window.fbq('track', 'PageView');
  window.track = function (event, params) {
    try { window.fbq('track', event, params || {}); } catch (e) { /* never break the page */ }
  };
})();
