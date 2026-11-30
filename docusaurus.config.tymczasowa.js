// Konfiguracja TYMCZASOWEJ kopii strony (własny GitHub Pages) — do czasu
// aktualizacji repozytorium głównego. Nie zmienia docusaurus.config.js,
// tylko nadpisuje w nim kilka pól. Używa jej skrypt publikuj.ps1.
const base = require('./docusaurus.config.js');

const url = process.env.STRONA_URL || base.url;
const baseUrl = process.env.STRONA_BASE || base.baseUrl;

module.exports = {
  ...base,
  url,
  baseUrl,
  // kopia tymczasowa nie powinna trafiać do wyszukiwarek
  noIndex: true,
  themeConfig: {
    ...base.themeConfig,
    announcementBar: {
      id: 'kopia-tymczasowa',
      content:
        'Tymczasowa kopia instrukcji z poprawkami. Obowiązuje do czasu aktualizacji strony głównej.',
      backgroundColor: '#fef3c7',
      textColor: '#111827',
      isCloseable: false,
    },
    navbar: {
      ...base.themeConfig.navbar,
      items: [
        { to: 'pathname:///zloty-start.html', label: '🥇 Złoty start', position: 'left', target: '_self' },
        ...base.themeConfig.navbar.items,
      ],
    },
  },
};
