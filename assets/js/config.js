/* Public configuration. No secrets here: the endpoint is the public URL of the Google Apps Script web app. */
window.ZS = window.ZS || {};
ZS.config = {
  endpoint: '',               // Apps Script web app URL (…/exec). Empty = preview mode (nothing is sent).
  adminUrl: '',               // Apps Script admin deployment URL (Google login required).
  maxFileMB: 10,
  maxFiles: 12,
  showPrices: true,
  portfolio: {pages: 49, pdf: 'assets/portfolio/Zakaria_SEKKINE_Portfolio_2026.pdf'},
  owner: 'Zakaria SEKKINE',
  profile: {
    first: 'Zakaria', last: 'SEKKINE', brand: 'ZACK. SEK',
    role: {en: 'Senior Graphic Designer', ar: 'مصمم جرافيك أول'},
    location: {en: 'Algeria', ar: 'الجزائر'}, reach: {en: 'ALGERIA | WORLDWIDE', ar: 'الجزائر | حول العالم'},
    phone: '+213 5 53 50 38 78', whatsapp: '213553503878', email: 'zakariasekkinepro@gmail.com', instagram: 'zack.sek',
    website: '', // personal site not live yet: keep empty to hide it from the card
    behance: '',   // full Behance profile URL (hidden while empty)
    linkedin: 'https://www.linkedin.com/in/zakariasekkine/',
    work: [
      {label: {en: 'i-Yusr brand guidelines', ar: 'دليل هوية i-Yusr'}, href: 'https://brand.i-yusr.com/i-yusr/'},
      {label: {en: 'QivoPay brand guidelines', ar: 'دليل هوية QivoPay'}, href: 'https://brand.i-yusr.com/qivopay/'},
    ],
  },
};
