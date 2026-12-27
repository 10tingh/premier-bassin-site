/* Site settings that are likely to change. Prices, seasons and URLs live here.
   After editing, run `node build.js` in the local tooling folder: it rewrites index.html (trip prices, FAQ, schema) and llms.txt from this file.
   The booking form only needs formspreeFormId and contactEmail at runtime. */
window.SITE_CONFIG = {
  siteUrl: 'https://premierbassin.com/',

  contactEmail: 'PremierBassin@gmail.com',

  /* The part after /f/ in https://formspree.io/f/XXXXXXXX. While this is empty or starts with "PASTE"
     the form sends nothing and shows a "not connected yet" message with an email link. */
  formspreeFormId: 'xvkrbvpz',

  prices: { trip4: 400, trip6: 500, trip8: 600, extraGuest: 100, deposit: 100 },
  seasons: { headwaters: 'November to May', lakeGeneva: 'May to November' },

  /* Golden Ticket Giveaway banner. It appears on its own at `start` and disappears at `end`; nothing to edit on the day.
     Times are Central (Lake Geneva), -06:00 in winter. end is the first moment after the giveaway, so Jan 19 00:00 closes it at the end of Jan 18.
     To preview before it goes live, open the site with ?giveaway=preview on the end of the address. */
  giveaway: { start: '2027-01-04T00:00:00-06:00', end: '2027-01-19T00:00:00-06:00' },

  /* Social URLs. Empty values are left out of the page. */
  social: {
    facebook: 'https://www.facebook.com/PremierBassin/',
    instagram: 'https://www.instagram.com/premierbassin/',
    youtube: 'https://www.youtube.com/@PremierBassin'
  }
};
