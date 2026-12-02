
function App() {
  return (
    <div>
      <header className="navbar">
        <h2>FELIX MOTOR HUB</h2>
        <nav>
          <a href="#buy">Buy Cars</a>
          <a href="#rent">Rent Cars</a>
          <a href="#sell">Sell Your Car</a>
          <a href="#login">Login</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <p className="tagline">KENYA'S CAR MARKETPLACE</p>
          <h1>Find Your Next Car.<br />Sell or Rent With Ease.</h1>
          <p>
            Discover cars for sale and rent from sellers
            and dealers across Kenya.
          </p>
          <div className="hero-buttons">
            <a href="#buy" className="primary-btn">Explore Cars</a>
            <a href="#sell" className="secondary-btn">List Your Car</a>
          </div>
        </section>

        <section id="buy" className="listings">
          <h2>Explore Vehicles</h2>
          <p>Find your perfect car on Felix Motor Hub.</p>
          <div className="empty-listing">
            Car listings will appear here.
          </div>
        </section>

        <section id="sell" className="seller">
          <h2>Have a car to sell or rent?</h2>
          <p>Create an account and list your vehicles.</p>
          <a href="#login" className="primary-btn">Get Started</a>
        </section>
      </main>

      <footer>
        <p>© 2026 Felix Motor Hub. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
