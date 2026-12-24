import Link from "next/link";

const projects = [
  {
    number: "01",
    name: "WPMS — Pharmacy ERP",
    type: "PHARMACY OPERATIONS · SAAS",
    description:
      "A pharmacy management platform built around stock control, sales, purchasing and day-to-day pharmacy workflows.",
    stack: ["Next.js", "PostgreSQL", "Prisma"],
    href: "https://wpms-ten.vercel.app/",
    label: "Explore live product",
  },
  {
    number: "02",
    name: "FIMA Microfinance",
    type: "FINANCIAL WORKFLOWS",
    description:
      "A digital platform for organising microfinance operations, lending workflows and financial records.",
    stack: ["Next.js", "Full-stack"],
    href: "https://fima-microfinance-management-system.vercel.app/",
    label: "Explore live product",
  },
  {
    number: "03",
    name: "SafeNet",
    type: "NETWORK ENGINEERING",
    description:
      "Network access and FreeRADIUS management tooling focused on safer, more manageable infrastructure.",
    stack: ["Python", "Flask", "Networking"],
    href: "https://github.com/johncharlessarwi-dot/safe-net",
    label: "View source code",
  },
];

const capabilities = [
  ["01", "Full-stack development", "Building responsive interfaces, APIs and database-backed applications."],
  ["02", "Business systems", "Turning operational workflows into practical management software."],
  ["03", "AI integration", "Connecting AI capabilities to useful, secure product experiences."],
  ["04", "Engineering foundations", "Testing, security, performance and maintainable architecture."],
];

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="John Charles Sarwi home">
          <span className="wordmark-mark">JS</span>
          <span>JOHN<span className="accent">.DEV</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <a href="#work">Work</a>
          <a href="#approach">Approach</a>
          <a href="#about">About</a>
          <a className="nav-contact" href="mailto:johncharlessarwi@gmail.com">Let&apos;s talk <span aria-hidden="true">↗</span></a>
        </nav>
        <a className="mobile-contact" href="mailto:johncharlessarwi@gmail.com">Contact ↗</a>
      </header>

      <main id="main-content">
        <section className="hero shell" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> SOFTWARE DEVELOPER <span className="eyebrow-divider">/</span> MOSHI, TANZANIA</p>
            <h1 id="hero-title">I build software<br />that <span className="gradient-text">moves things</span><span className="hero-period">.</span></h1>
            <p className="hero-description">
              I&apos;m John Charles Sarwi — a software developer and Computer Science student focused on useful digital products, full-stack systems and thoughtful AI integration.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#work">Explore selected work <span aria-hidden="true">↘</span></a>
              <a className="button button-quiet" href="mailto:johncharlessarwi@gmail.com">Start a conversation <span aria-hidden="true">↗</span></a>
            </div>
            <div className="hero-footnote"><span>AVAILABLE FOR SELECT PROJECTS</span><span>UTC +3 · EAST AFRICA</span></div>
          </div>

          <div className="hero-art" aria-label="Abstract animated software and systems illustration">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-core"><span>JS</span><i /></div>
            <div className="art-chip chip-top"><span className="chip-light" /> BUILD / SHIP / IMPROVE</div>
            <div className="art-chip chip-bottom"><span>01</span> SOFTWARE WITH PURPOSE</div>
            <div className="art-cross cross-one" />
            <div className="art-cross cross-two" />
          </div>
          <div className="scroll-cue"><span /> SCROLL TO EXPLORE</div>
        </section>

        <section className="signal-strip" aria-label="Professional focus">
          <div className="shell signal-inner">
            <span>PRODUCT THINKING</span><i />
            <span>FULL-STACK ENGINEERING</span><i />
            <span>AI-POWERED WORKFLOWS</span><i />
            <span>REAL-WORLD SYSTEMS</span>
          </div>
        </section>

        <section className="section shell" id="work" aria-labelledby="work-title">
          <div className="section-heading">
            <div><p className="eyebrow">SELECTED WORK <span className="eyebrow-divider">/</span> 2026</p><h2 id="work-title">Built to be <span className="gradient-text">useful.</span></h2></div>
            <p className="section-aside">A selection of software projects exploring business operations, digital infrastructure and practical product engineering.</p>
          </div>
          <div className="project-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.number}>
                <div className="project-visual" aria-hidden="true">
                  <span className="project-number">{project.number}</span>
                  <div className="project-glyph"><span /><span /><span /></div>
                  <span className="project-open">↗</span>
                </div>
                <div className="project-meta">{project.type}</div>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <div className="tag-list">{project.stack.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <a className="text-link" href={project.href} target="_blank" rel="noreferrer">{project.label} <span aria-hidden="true">↗</span></a>
              </article>
            ))}
          </div>
          <p className="section-note">Selected public work. Project scope and availability are described accurately; private repositories are not linked.</p>
        </section>

        <section className="approach-section" id="approach" aria-labelledby="approach-title">
          <div className="shell approach-layout">
            <div className="approach-intro"><p className="eyebrow">HOW I THINK <span className="eyebrow-divider">/</span> ENGINEERING</p><h2 id="approach-title">Beyond the<br /><span className="gradient-text">interface.</span></h2><p>Good software is more than a polished screen. It should solve a real problem, respect its users and remain dependable as it grows.</p></div>
            <div className="capability-list">
              {capabilities.map(([number, title, description]) => (
                <article className="capability" key={number}><span className="capability-number">{number}</span><div><h3>{title}</h3><p>{description}</p></div><span className="capability-arrow" aria-hidden="true">↗</span></article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-section shell" id="about" aria-labelledby="about-title">
          <div className="about-index">A LITTLE ABOUT ME <span>— 001</span></div>
          <div className="about-copy"><h2 id="about-title">Curious by nature.<br /><span className="gradient-text">Builder by choice.</span></h2><p>I&apos;m a second-year Bachelor of Science in Computer Science student at Mwenge Catholic University (MWECAU), based in Moshi, Kilimanjaro, Tanzania. I enjoy taking ideas from problem discovery through implementation, testing and delivery.</p><a className="text-link" href="https://github.com/johncharlessarwi-dot" target="_blank" rel="noreferrer">Explore my GitHub <span aria-hidden="true">↗</span></a></div>
          <div className="about-stamp"><span>MADE IN</span><strong> MOSHI</strong><span>KILIMANJARO · TZ</span></div>
        </section>

        <section className="contact-band">
          <div className="shell contact-inner"><p className="eyebrow">HAVE A GOOD PROBLEM? <span className="eyebrow-divider">/</span> LET&apos;S BUILD</p><h2>Let&apos;s make<br /><span className="gradient-text">something matter.</span></h2><a className="button button-primary" href="mailto:johncharlessarwi@gmail.com">Tell me what you&apos;re building <span aria-hidden="true">↗</span></a></div>
        </section>
      </main>

      <footer className="site-footer shell">
        <Link className="wordmark" href="/" aria-label="Back to top"><span className="wordmark-mark">JS</span><span>JOHN<span className="accent">.DEV</span></span></Link>
        <p>John Charles Sarwi · Software Developer · Moshi, Tanzania</p>
        <div><a href="https://github.com/johncharlessarwi-dot" target="_blank" rel="noreferrer">GitHub ↗</a><a href="mailto:johncharlessarwi@gmail.com">Email ↗</a></div>
        <small>© {new Date().getFullYear()} JOHN ONLINE SERVICES AND APPLICATIONS</small>
      </footer>
    </>
  );
}
