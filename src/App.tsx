import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from './lib/supabase';

function App() {
  const [user, setUser] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('buyer');

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2020');
  const [price, setPrice] = useState('');
  const [mileage, setMileage] = useState('');
  const [location, setLocation] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState('sale');
  const [images, setImages] = useState<File[]>([]);

  const [search, setSearch] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const accountRole = user?.user_metadata?.role;

  async function loadVehicles() {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (!error && data) setVehicles(data);
  }

  const filteredVehicles = vehicles.filter(vehicle => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      `${vehicle.make} ${vehicle.model} ${vehicle.year}`
        .toLowerCase()
        .includes(searchText);

    const matchesLocation = (vehicle.location || '')
      .toLowerCase()
      .includes(filterLocation.toLowerCase().trim());

    const matchesType =
      filterType === 'all' || vehicle.listing_type === filterType;

    const matchesPrice =
      !maxPrice || Number(vehicle.price) <= Number(maxPrice);

    return matchesSearch && matchesLocation && matchesType && matchesPrice;
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setUser(session?.user ?? null)
    );

    loadVehicles();

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleAccount(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              role,
            },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage('Registration successful! You are now logged in.');
        } else {
          setMessage('Registration successful! Please check your email and confirm your account.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        setMessage('Login successful!');
      }
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setMessage('You have logged out.');
  }

  async function addVehicle(e: FormEvent) {
    e.preventDefault();

    if (!user) {
      setMessage('Please log in first.');
      return;
    }

    if (accountRole !== 'seller' && accountRole !== 'dealer') {
      setMessage('Only seller and dealer accounts can list vehicles.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const imageUrls: string[] = [];

      for (const file of images) {
        const filePath =
          `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '-')}`;

        const { error: uploadError } = await supabase.storage
          .from('vehicle-images')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('vehicle-images')
          .getPublicUrl(filePath);

        imageUrls.push(data.publicUrl);
      }

      const { error } = await supabase.from('vehicles').insert({
        seller_id: user.id,
        make,
        model,
        year: Number(year),
        price: Number(price),
        mileage: mileage ? Number(mileage) : null,
        location,
        seller_phone: sellerPhone,
        description,
        listing_type: listingType,
        image_urls: imageUrls,
        status: 'active',
      });

      if (error) throw error;

      setMessage('Vehicle listed successfully!');
      setMake('');
      setModel('');
      setPrice('');
      setMileage('');
      setLocation('');
      setSellerPhone('');
      setDescription('');
      setImages([]);

      await loadVehicles();
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function whatsappLink(phone: string, vehicle: any) {
    let number = (phone || '').replace(/\D/g, '');

    if (number.startsWith('0')) {
      number = '254' + number.substring(1);
    }

    const text = encodeURIComponent(
      `Hello, I'm interested in your ${vehicle.year} ${vehicle.make} ${vehicle.model} listed on Felix Motor Hub. Is it still available?`
    );

    return `https://wa.me/${number}?text=${text}`;
  }

  return (
    <div>
      <header className="navbar">
        <h2>FELIX MOTOR HUB</h2>

        <nav>
          <a href="#buy">Buy Cars</a>
          <a href="#rent">Rent Cars</a>
          <a href="#sell">Sell Your Car</a>
          <a href="#account">{user ? 'My Account' : 'Login'}</a>
          {user && <button onClick={logout}>Logout</button>}
        </nav>
      </header>

      <main>
        <section className="hero">
          <p className="tagline">KENYA'S CAR MARKETPLACE</p>
          <h1>Find Your Next Car.<br />Sell or Rent With Ease.</h1>
          <p>Discover vehicles from sellers and dealers across Kenya.</p>

          <div className="hero-buttons">
            <a href="#buy" className="primary-btn">Explore Cars</a>
            <a href="#sell" className="secondary-btn">List Your Car</a>
          </div>
        </section>

        <section id="account" className="seller">
          <h2>
            {user
              ? 'My Account'
              : isRegistering
                ? 'Create Your Account'
                : 'Welcome Back'}
          </h2>

          {user ? (
            <div>
              <p>Logged in as: {user.email}</p>
              <p>Account type: {accountRole || 'Buyer'}</p>
              <button onClick={logout}>Logout</button>
            </div>
          ) : (
            <form onSubmit={handleAccount} style={{ maxWidth: '450px', margin: '20px auto' }}>
              {isRegistering && (
                <>
                  <p>
                    <input
                      placeholder="Full name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                    />
                  </p>

                  <p>
                    <select value={role} onChange={e => setRole(e.target.value)}>
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                      <option value="dealer">Dealer</option>
                    </select>
                  </p>
                </>
              )}

              <p>
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </p>

              <p>
                <input
                  type="password"
                  placeholder="Password (at least 6 characters)"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </p>

              <button type="submit" disabled={loading}>
                {loading ? 'Please wait...' : isRegistering ? 'Create Account' : 'Login'}
              </button>

              <p>
                {isRegistering ? 'Already have an account?' : "Don't have an account?"}
                {' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegistering(!isRegistering);
                    setMessage('');
                  }}
                >
                  {isRegistering ? 'Login' : 'Register'}
                </button>
              </p>
            </form>
          )}

          {message && <p>{message}</p>}
        </section>

        <section id="sell" className="seller">
          <h2>Seller Dashboard</h2>

          {!user ? (
            <p>Please log in to access your seller dashboard.</p>
          ) : accountRole !== 'seller' && accountRole !== 'dealer' ? (
            <p>Your account is registered as a buyer. A seller or dealer account is required to list vehicles.</p>
          ) : (
            <form onSubmit={addVehicle} style={{ maxWidth: '600px', margin: '20px auto' }}>
              <h3>Add a Vehicle</h3>

              <p>
                <input placeholder="Car make (e.g. Toyota)" value={make}
                  onChange={e => setMake(e.target.value)} required />
              </p>

              <p>
                <input placeholder="Car model (e.g. Crown Athlete)" value={model}
                  onChange={e => setModel(e.target.value)} required />
              </p>

              <p>
                <input type="number" placeholder="Year" value={year}
                  onChange={e => setYear(e.target.value)} required />
              </p>

              <p>
                <input type="number" placeholder="Price in KSh" value={price}
                  onChange={e => setPrice(e.target.value)} required />
              </p>

              <p>
                <input type="number" placeholder="Mileage in kilometres" value={mileage}
                  onChange={e => setMileage(e.target.value)} />
              </p>

              <p>
                <input placeholder="Location (e.g. Nairobi)" value={location}
                  onChange={e => setLocation(e.target.value)} required />
              </p>

              <p>
                <input
                  type="tel"
                  placeholder="WhatsApp number (e.g. 0712345678)"
                  value={sellerPhone}
                  onChange={e => setSellerPhone(e.target.value)}
                  required
                />
              </p>

              <p>
                <select value={listingType} onChange={e => setListingType(e.target.value)}>
                  <option value="sale">For Sale</option>
                  <option value="rent">For Rent</option>
                </select>
              </p>

              <p>
                <textarea placeholder="Describe the vehicle" value={description}
                  onChange={e => setDescription(e.target.value)} rows={5} />
              </p>

              <p>
                <label>Upload vehicle photos:</label>
                <input type="file" accept="image/jpeg,image/png,image/webp"
                  multiple onChange={e => setImages(Array.from(e.target.files || []))} />
              </p>

              <button type="submit" disabled={loading}>
                {loading ? 'Publishing...' : 'Publish Vehicle'}
              </button>
            </form>
          )}
        </section>

        <section id="buy" className="listings">
          <h2>Find Your Vehicle</h2>

          <div className="search-filters">
            <input
              type="text"
              placeholder="Search make or model..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <input
              type="text"
              placeholder="Filter by location..."
              value={filterLocation}
              onChange={e => setFilterLocation(e.target.value)}
            />

            <select value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="all">All Vehicles</option>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </select>

            <input
              type="number"
              placeholder="Maximum price (KSh)"
              value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)}
            />

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterLocation('');
                setFilterType('all');
                setMaxPrice('');
              }}
            >
              Clear Filters
            </button>
          </div>

          <h2>Available Vehicles ({filteredVehicles.length})</h2>

          <div className="vehicle-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '24px'
          }}>
            {filteredVehicles.map(vehicle => (
              <article
                key={vehicle.id}
                className="empty-listing"
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '12px',
                  padding: '16px',
                  background: '#fff',
                  overflow: 'hidden'
                }}
              >
                {vehicle.image_urls?.length > 0 ? (
                  <img
                    src={vehicle.image_urls[0]}
                    alt={`${vehicle.make} ${vehicle.model}`}
                    style={{
                      width: '100%',
                      height: '210px',
                      objectFit: 'cover',
                      borderRadius: '8px'
                    }}
                  />
                ) : (
                  <div style={{
                    height: '210px',
                    background: '#e9edf2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px'
                  }}>
                    Vehicle Photo
                  </div>
                )}

                <p style={{
                  display: 'inline-block',
                  background: vehicle.listing_type === 'sale' ? '#17365d' : '#16834a',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '12px'
                }}>
                  {vehicle.listing_type === 'sale' ? 'FOR SALE' : 'FOR RENT'}
                </p>

                <h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3>

                <h2 style={{ color: '#bd8b2c' }}>
                  KSh {Number(vehicle.price).toLocaleString()}
                  {vehicle.listing_type === 'rent' ? ' / day' : ''}
                </h2>

                <p>📍 {vehicle.location}</p>

                {vehicle.mileage && (
                  <p>🛣️ {Number(vehicle.mileage).toLocaleString()} km</p>
                )}

                <p>{vehicle.description}</p>

                {vehicle.seller_phone ? (
                  <a
                    href={whatsappLink(vehicle.seller_phone, vehicle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'block',
                      textAlign: 'center',
                      background: '#25D366',
                      color: '#fff',
                      padding: '12px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontWeight: 'bold',
                      marginTop: '15px'
                    }}
                  >
                    Contact Seller on WhatsApp
                  </a>
                ) : (
                  <p>Seller contact unavailable</p>
                )}
              </article>
            ))}
          </div>

          {filteredVehicles.length === 0 && (
            <p>No vehicles match your search.</p>
          )}
        </section>
      </main>

      <footer>
        <p>© 2026 Felix Motor Hub. All rights reserved.</p>
        <p>Buy • Sell • Rent Cars Across Kenya</p>
      </footer>
    </div>
  );
}

export default App;
