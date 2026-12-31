import { Link } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import { sections, siteMeta } from '../data/catalogue.js'
import './HomePage.css'

function ItemLink({ item }) {
  if (item.internal) {
    return (
      <Link to={item.href} className="cat-item__title">
        {item.title}
      </Link>
    )
  }
  if (!item.href) return <span className="cat-item__title muted">{item.title}</span>
  return (
    <a className="cat-item__title" href={item.href} target="_blank" rel="noreferrer">
      {item.title}
    </a>
  )
}

export default function HomePage() {
  return (
    <>
      <SiteNav active="home" />
      <header className="hero">
        <div className="hero__copy">
          <p className="hero__eyebrow">Packing catalogue</p>
          <h1 className="hero__brand">Packman</h1>
          <p className="hero__lede">
            Equal and unequal packings in containers — browse the catalogue and results.
          </p>
          <div className="hero__cta">
            <Link className="btn btn-primary" to="/cci">
              Explore circles in a circle
            </Link>
            <a className="btn btn-ghost" href="#catalogue">
              Browse full catalogue
            </a>
          </div>
        </div>
        <div className="hero__visual" aria-hidden="true">
          <svg className="hero__rings" viewBox="0 0 420 420" role="img">
            <circle className="ring ring-a" cx="210" cy="210" r="168" />
            <circle className="ring ring-b" cx="210" cy="210" r="118" />
            <circle className="disk disk-1" cx="210" cy="120" r="42" />
            <circle className="disk disk-2" cx="288" cy="168" r="42" />
            <circle className="disk disk-3" cx="288" cy="252" r="42" />
            <circle className="disk disk-4" cx="210" cy="300" r="42" />
            <circle className="disk disk-5" cx="132" cy="252" r="42" />
            <circle className="disk disk-6" cx="132" cy="168" r="42" />
            <circle className="disk disk-7" cx="210" cy="210" r="42" />
          </svg>
          <img className="hero__photo" src="https://www.packomania.com/cci.gif" alt="" />
        </div>
      </header>

      <section className="utility-bar" aria-label="Site tools">
        <a href={siteMeta.links.pending} target="_blank" rel="noreferrer">Pending requests</a>
        <a href={siteMeta.links.hints} target="_blank" rel="noreferrer">Submission hints</a>
        <a href={siteMeta.links.cataloguePdf} target="_blank" rel="noreferrer">
          Bidisperse catalogue PDF
          <span className="date-chip">{siteMeta.links.cataloguePdfDate}</span>
        </a>
        <a href={siteMeta.links.wizard} target="_blank" rel="noreferrer">Packing wizard</a>
      </section>

      <p className="dedication">{siteMeta.dedication}</p>

      <main id="catalogue" className="catalogue">
        {sections.map((section) => (
          <section key={section.id} className="cat-section" id={section.id}>
            <header className="cat-section__head">
              <p className="cat-section__num">Section {section.number}</p>
              <h2>{section.title}</h2>
              <p className="cat-section__blurb">{section.blurb}</p>
            </header>
            {section.groups.map((group) => (
              <div key={group.id} className="cat-group">
                {group.heading ? <h3 className="cat-group__heading">{group.heading}</h3> : null}
                <ul className="cat-list">
                  {group.items.map((item) => (
                    <li key={item.title} className={`cat-item${item.featured ? ' is-featured' : ''}`}>
                      <div className="cat-item__main">
                        {item.thumb ? (
                          <img src={item.thumb} alt="" className="cat-item__thumb" width="72" height="72" />
                        ) : null}
                        <div>
                          <ItemLink item={item} />
                          {item.updated ? (
                            <p className="cat-item__meta">
                              {item.revived ? 'Revived' : 'Last updated'} <time>{item.updated}</time>
                            </p>
                          ) : null}
                          {item.calc ? (
                            item.internal ? (
                              <Link className="cat-item__calc" to={item.calc}>Calculation form</Link>
                            ) : (
                              <a className="cat-item__calc" href={item.calc} target="_blank" rel="noreferrer">
                                Calculation form
                              </a>
                            )
                          ) : null}
                        </div>
                      </div>
                      {item.summary ? (
                        <p className="cat-item__meta cat-item__summary">{item.summary}</p>
                      ) : null}
                      {item.children ? (
                        <ul className="cat-sublist">
                          {item.children.map((child) => (
                            <li key={child.href}>
                              <a href={child.href} target="_blank" rel="noreferrer">{child.title}</a>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {group.note ? (
                  <p className="cat-note">
                    {group.note.href ? (
                      <>
                        A standout irregular packing (
                        <a href={group.note.href} target="_blank" rel="noreferrer">ccin200</a>
                        ), found by computers and humans — notably André Müller.
                      </>
                    ) : (
                      group.note.text
                    )}
                  </p>
                ) : null}
              </div>
            ))}
          </section>
        ))}
      </main>
    </>
  )
}
