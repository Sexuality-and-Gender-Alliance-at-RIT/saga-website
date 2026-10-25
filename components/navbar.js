class Navbar extends HTMLElement {
    // noinspection JSUnusedGlobalSymbols
    connectedCallback() {
        const currentPath = window.location.pathname;

        this.innerHTML = `
      <nav class="navbar">
        <div class="nav-container">
          <a href="/index.html" class="logo">Meow for headpats</a>

          <ul class="nav-links">
            <li><a href="/index.html" ${currentPath.endsWith('index.html') || currentPath === '/' ? 'aria-current="page" class="active"' : ''}>Home</a></li>
            <li><a href="/about.html" ${currentPath.includes('about.html') ? 'aria-current="page" class="active"' : ''}>About Us</a></li>
            <li><a href="/events.html" ${currentPath.includes('events.html') ? 'aria-current="page" class="active"' : ''}>Events</a></li>
            <li><a href="/contact.html" ${currentPath.includes('contact.html') ? 'aria-current="page" class="active"' : ''}>Contact</a></li>
          </ul>
        </div>
      </nav>
    `;
    }
}

customElements.define('site-navbar', Navbar);