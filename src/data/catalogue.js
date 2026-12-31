const P = 'https://www.packomania.com'

export const siteMeta = {
  lastHomeUpdate: '22-Nov-2026',
  dedication:
    'Dedicated to the Hungarian mathematicians who pioneered this discipline.',
  links: {
    pending: `${P}/pending-requests.html`,
    hints: `${P}/hints.html`,
    cataloguePdf: `${P}/catalogue_of_bidisperse_circle_packings_v1.2.pdf`,
    cataloguePdfDate: '19-Jul-2026',
    wizard: 'https://hydra.ovgu.de/wizard.php',
    literature: `${P}/lit.html`,
    privacy: 'https://www.ovgu.de/datenschutzerklaerung.html',
  },
}

export const sections = [
  {
    id: 'section-1',
    number: 1,
    title: 'Equal & unequal circles in fixed containers',
    blurb: 'Maximum packing density inside shapes of fixed size.',
    groups: [
      {
        id: 'fixed-classic',
        items: [
          { title: 'Circles in a square', href: `${P}/csq/csq.html`, updated: '19-Nov-2026', thumb: 'https://www.packomania.com/csq.gif', calc: `${P}/csq/csq.html#Applications` },
          { title: 'Circles in a circle', href: '/cci', internal: true, summary: 'Results through N = 5023. Distances are as of 2026-12-31. The Packo reference distances are as of 2026-11-30.', thumb: 'https://www.packomania.com/cci.gif', featured: true },
          {
            title: 'Circles in rectangles', href: null, updated: '25-Jun-2013',
            children: [100, 200, 300, 400, 500, 600, 700, 800].map((w) => ({
              title: `1×0.${String(w).padStart(5, '0')}`, href: `${P}/crc_${w}/crc.html`,
            })),
          },
          { title: 'Circles in an isosceles right triangle', href: `${P}/crt/crt.html`, updated: '18-Mar-2011' },
          { title: 'Circles in a semicircle', href: `${P}/csc/csc.html`, updated: '03-Nov-2026', calc: `${P}/csc/csc.html#Applications` },
          { title: 'Circles in a circular quadrant', href: `${P}/ccq/ccq.html`, updated: '04-Jul-2011' },
        ],
      },
      {
        id: 'unequal-circle',
        heading: 'Unequal radii in a circle',
        items: [
          { title: 'rᵢ = i', href: `${P}/ccin/ccin.html`, updated: '10-Sep-2026' },
          { title: 'rᵢ = i⁺¹⁄²', href: `${P}/ccir/ccir.html`, updated: '05-Jul-2026' },
          { title: 'rᵢ = i⁻¹⁄²', href: `${P}/ccis/ccis.html`, updated: '05-Jul-2026' },
          { title: 'rᵢ = i⁻²⁄³', href: `${P}/ccic/ccic.html`, updated: '06-Jul-2026' },
          { title: 'rᵢ = i⁻¹⁄⁵', href: `${P}/ccib/ccib.html`, updated: '06-Jul-2026' },
          { title: 'Benchmark instances', href: `${P}/cciuneq/cciuneq.html`, updated: '02-Jun-2024' },
          { title: 'Packing wizard', href: 'https://hydra.ovgu.de/wizard.php', updated: '11-Jul-2026', revived: true },
        ],
        note: { text: 'ccin200', href: `${P}/ccin/ccin200.html` },
      },
      {
        id: 'unequal-square',
        heading: 'Unequal radii in a square',
        items: [
          { title: 'rᵢ = i', href: `${P}/csqn/csqn.html`, updated: '10-Sep-2026' },
          { title: 'rᵢ = i⁺¹⁄²', href: `${P}/csqr/csqr.html`, updated: '21-Jul-2026' },
          { title: 'rᵢ = i⁻¹⁄²', href: `${P}/csqs/csqs.html`, updated: '21-Jul-2026' },
          { title: 'Variable radii', href: `${P}/csqv/csqv.html`, updated: '17-Nov-2026' },
        ],
        note: { text: 'Thanks to Neil J. A. Sloane and Ya-Ping Lu, who helped resume this work.' },
      },
      {
        id: 'polygons',
        heading: 'Circles in regular polygons',
        items: [
          ['Pentagon', 'cpt', '06-Mar-2023'], ['Hexagon', 'chx', '18-Dec-2020'], ['Heptagon', 'chp', '05-Dec-2020'],
          ['Octagon', 'coc', '29-Jul-2026'], ['Nonagon', 'cno', '05-Dec-2020'], ['Decagon', 'cdc', '05-Dec-2020'],
          ['Hendecagon', 'chd', '07-Dec-2020'], ['Dodecagon', 'cdd', '07-Dec-2020'], ['Tridecagon', 'ctd', '07-Dec-2020'],
          ['Tetradecagon', 'crd', '08-Dec-2020'], ['Pentadecagon', 'cpd', '14-Dec-2020'], ['Hexadecagon', 'cxd', '07-Mar-2023'],
          ['Heptadecagon', 'ced', '10-Dec-2020'],
        ].map(([name, slug, updated]) => ({ title: name, href: `${P}/${slug}/${slug}.html`, updated })),
      },
    ],
  },
  {
    id: 'section-2', number: 2, title: 'Variable-sized containers',
    blurb: 'Containers that change shape or open dimensions to maximize density.',
    groups: [{ id: 'variable', items: [
      { title: 'Circles in rectangles (variable aspect ratio)', href: `${P}/crc_var/crc.html`, updated: '10-Dec-2011' },
      { title: 'Circular open dimension problem (CODP)', href: `${P}/cst/cst.html`, updated: '01-Nov-2012' },
    ]}],
  },
  {
    id: 'section-3', number: 3, title: 'Spheres in fixed containers',
    blurb: 'Three-dimensional packing of equal and unequal spheres.',
    groups: [{ id: 'spheres', items: [
      { title: 'Spheres in a cube', href: `${P}/scu/scu.html`, updated: '08-Nov-2026' },
      { title: 'Spheres in a sphere', href: `${P}/ssp/ssp.html`, updated: '13-Jul-2026' },
      { title: 'Spheres in a sphere (rᵢ = i)', href: `${P}/sspn/sspn.html`, updated: '11-Jul-2026' },
    ]}],
  },
  {
    id: 'section-4', number: 4, title: 'Hyperspheres',
    blurb: 'Equal hyperspheres in higher-dimensional hyperspheres.',
    groups: [{ id: 'hyperspheres', items: [
      { title: '4D hyperspheres in a 4D hypersphere', href: `${P}/hsp4/hsp4.html`, updated: '09-Nov-2026' },
      { title: '5D hyperspheres in a 5D hypersphere', href: `${P}/hsp5/hsp5.html`, updated: '09-Nov-2026' },
      { title: '6D hyperspheres in a 6D hypersphere', href: `${P}/hsp6/hsp6.html`, updated: '09-Nov-2026' },
    ]}],
  },
  {
    id: 'section-5', number: 5, title: 'Literature',
    blurb: 'Bibliographic notes and related reading.',
    groups: [{ id: 'lit', items: [{ title: 'Literature index', href: `${P}/lit.html` }] }],
  },
]
