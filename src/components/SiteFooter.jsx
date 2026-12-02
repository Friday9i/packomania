import { siteMeta } from '../data/catalogue'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Prototype redesign of{' '}
        <a href="https://www.packomania.com/" target="_blank" rel="noreferrer">
          packomania.com
        </a>
        . Catalogue data ©{' '}
        <a href={siteMeta.links.authorEmail}>E. Specht</a>, Otto-von-Guericke-Universität
        Magdeburg — last source update {siteMeta.lastHomeUpdate}.
      </p>
      <p>
        <a href={siteMeta.links.privacy} target="_blank" rel="noreferrer">
          Privacy statement (OVGU / GDPR)
        </a>
      </p>
    </footer>
  )
}
