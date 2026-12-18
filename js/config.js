/* Site settings that are likely to change. Prices, seasons and URLs live here.
   After editing, run `node build.js` in the local tooling folder: it rewrites index.html (trip prices, FAQ, schema) and llms.txt from this file.
   The booking form only needs formspreeFormId and contactEmail at runtime. */
window.SITE_CONFIG = {
  siteUrl: 'https://premierbassin.com/',

  contactEmail: 'PremierBassin@gmail.com',

  /* The part after /f/ in https://formspree.io/f/XXXXXXXX. While this is empty or starts with "PASTE"
     the form sends nothing and shows a "not connected yet" message with an email link. */
  formspreeFormId: 'PASTE_FORMSPREE_ID',

  prices: { trip4: 400, trip6: 500, trip8: 600, extraGuest: 100, deposit: 100 },
  seasons: { headwaters: 'November to May', lakeGeneva: 'May to November' },

  /* Social URLs. Empty values are left out of the page. */
  social: {
    facebook: 'https://www.facebook.com/captkevin.wolfram',
    instagram: 'https://www.instagram.com/kevin_wolfram_fishing/',
    youtube: 'https://www.youtube.com/@PremierBassin'
  }
};
