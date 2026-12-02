import {
  useEffect,
  useState,
  type FormEvent,
  type CSSProperties,
} from 'react';
import { supabase } from './lib/supabase';

function App() {
  const [user, setUser] = useState<any>(null);
  const [databaseRole, setDatabaseRole] = useState<string | null>(null);

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [myVehicles, setMyVehicles] = useState<any[]>([]);
  const [adminVehicles, setAdminVehicles] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);

  const [subscription, setSubscription] = useState<any>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);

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
  const [condition, setCondition] = useState('Foreign Used');
  const [fuelType, setFuelType] = useState('Petrol');
  const [transmission, setTransmission] = useState('Automatic');
  const [drivetrain, setDrivetrain] = useState('FWD');
  const [images, setImages] = useState<File[]>([]);

  const [search, setSearch] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');
  const [filterFuel, setFilterFuel] = useState('all');
  const [filterTransmission, setFilterTransmission] = useState('all');
  const [filterDrivetrain, setFilterDrivetrain] = useState('all');
  const [filterCondition, setFilterCondition] = useState('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const accountRole = user?.user_metadata?.role;
  const isAdmin = databaseRole === 'admin';
  const isSeller = accountRole === 'seller' || accountRole === 'dealer';

  async function loadVehicles() {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (!error && data) setVehicles(data);
    if (error) setMessage(error.message);
  }

  async function loadMyVehicles() {
    if (!user) {
      setMyVehicles([]);
      return;
    }

    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) setMyVehicles(data);
  }

  async function loadSubscription() {
    if (!user || !isSeller) {
      setSubscription(null);
      return;
    }

    setSubscriptionLoading(true);

    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      setMessage('Subscription: ' + error.message);
      setSubscription(null);
    } else {
      setSubscription(data);
    }

    setSubscriptionLoading(false);
  }

  async function loadAdminData() {
    if (!isAdmin) return;

    const [usersResult, vehiclesResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    if (usersResult.error) {
      setMessage('Users: ' + usersResult.error.message);
    } else {
      setAdminUsers(usersResult.data || []);
    }

    if (vehiclesResult.error) {
      setMessage('Admin listings: ' + vehiclesResult.error.message);
    } else {
      setAdminVehicles(vehiclesResult.data || []);
    }
  }

  const filteredVehicles = vehicles.filter(vehicle => {
    const searchText = search.toLowerCase().trim();
    const vehicleText =
      `${vehicle.make} ${vehicle.model} ${vehicle.year}`.toLowerCase();

    return (
      vehicleText.includes(searchText) &&
      (vehicle.location || '').toLowerCase().includes(filterLocation.toLowerCase().trim()) &&
      (filterType === 'all' || vehicle.listing_type === filterType) &&
      (!minPrice || Number(vehicle.price) >= Number(minPrice)) &&
      (!maxPrice || Number(vehicle.price) <= Number(maxPrice)) &&
      (!minYear || Number(vehicle.year) >= Number(minYear)) &&
      (!maxYear || Number(vehicle.year) <= Number(maxYear)) &&
      (filterFuel === 'all' || vehicle.fuel_type === filterFuel) &&
      (filterTransmission === 'all' || vehicle.transmission === filterTransmission) &&
      (filterDrivetrain === 'all' || vehicle.drivetrain === filterDrivetrain) &&
      (filterCondition === 'all' || vehicle.condition === filterCondition)
    );
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    loadVehicles();

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRole() {
      if (!user) {
        setDatabaseRole(null);
        setAdminUsers([]);
        setAdminVehicles([]);
        return;
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!cancelled) {
        setDatabaseRole(error ? null : data?.role ?? null);
      }
    }

    loadRole();

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    loadMyVehicles();
    loadSubscription();
  }, [user, databaseRole]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    } else {
      setAdminUsers([]);
      setAdminVehicles([]);
    }
  }, [isAdmin]);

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

        setMessage(
          data.session
            ? 'Registration successful! You are now logged in.'
            : 'Registration successful! Please check your email.'
        );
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
    setDatabaseRole(null);
    setSubscription(null);
    setMessage('You have logged out.');
  }

  async function addVehicle(e: FormEvent) {
    e.preventDefault();

    if (!user) {
      setMessage('Please log in first.');
      return;
    }

    if (!isSeller) {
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
        condition,
        fuel_type: fuelType,
        transmission,
        drivetrain,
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
      setCondition('Foreign Used');
      setFuelType('Petrol');
      setTransmission('Automatic');
      setDrivetrain('FWD');

      await loadVehicles();
      await loadMyVehicles();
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

  function startEditing(vehicle: any) {
    setEditingId(vehicle.id);

    setEditForm({
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      price: vehicle.price,
      mileage: vehicle.mileage || '',
      location: vehicle.location,
      seller_phone: vehicle.seller_phone || '',
      description: vehicle.description || '',
      condition: vehicle.condition || 'Foreign Used',
      fuel_type: vehicle.fuel_type || 'Petrol',
      transmission: vehicle.transmission || 'Automatic',
      drivetrain: vehicle.drivetrain || 'FWD',
    });
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setMessage('');

    const { error } = await supabase
      .from('vehicles')
      .update({
        make: editForm.make,
        model: editForm.model,
        year: Number(editForm.year),
        price: Number(editForm.price),
        mileage: editForm.mileage ? Number(editForm.mileage) : null,
        location: editForm.location,
        seller_phone: editForm.seller_phone,
        description: editForm.description,
        condition: editForm.condition,
        fuel_type: editForm.fuel_type,
        transmission: editForm.transmission,
        drivetrain: editForm.drivetrain,
      })
      .eq('id', editingId)
      .eq('seller_id', user.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Vehicle updated successfully!');
      setEditingId(null);
      await loadVehicles();
      await loadMyVehicles();
    }

    setLoading(false);
  }

  async function changeStatus(id: string, status: string) {
    setLoading(true);

    const { error } = await supabase
      .from('vehicles')
      .update({ status })
      .eq('id', id)
      .eq('seller_id', user.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Vehicle status updated.');
      await loadVehicles();
      await loadMyVehicles();
    }

    setLoading(false);
  }

  async function deleteVehicle(id: string) {
    if (!window.confirm('Are you sure you want to delete this vehicle listing?')) {
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', id)
      .eq('seller_id', user.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Vehicle deleted successfully.');
      await loadVehicles();
      await loadMyVehicles();
    }

    setLoading(false);
  }

  async function adminChangeStatus(id: string, status: string) {
    if (!isAdmin) return;

    setLoading(true);

    const { error } = await supabase
      .from('vehicles')
      .update({ status })
      .eq('id', id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Admin: vehicle status updated.');
      await loadVehicles();
      await loadAdminData();
    }

    setLoading(false);
  }

  async function adminDeleteVehicle(id: string) {
    if (!isAdmin) return;

    if (!window.confirm('Admin: permanently delete this vehicle listing?')) {
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('Admin: vehicle listing deleted.');
      await loadVehicles();
      await loadAdminData();
    }

    setLoading(false);
  }

  function clearFilters() {
    setSearch('');
    setFilterLocation('');
    setFilterType('all');
    setMinPrice('');
    setMaxPrice('');
    setMinYear('');
    setMaxYear('');
    setFilterFuel('all');
    setFilterTransmission('all');
    setFilterDrivetrain('all');
    setFilterCondition('all');
  }

  const adminActive = adminVehicles.filter(v => v.status === 'active').length;
  const adminPaused = adminVehicles.filter(v => v.status === 'paused').length;
  const adminSold = adminVehicles.filter(v => v.status === 'sold').length;
  const adminRented = adminVehicles.filter(v => v.status === 'rented').length;

  const cardStyle: CSSProperties = {
    background: '#ffffff',
    color: '#071629',
    padding: '22px',
    borderRadius: '12px',
    border: '1px solid #e1e5eb',
    boxShadow: '0 3px 12px rgba(0,0,0,0.05)',
  };

  const goldButton: CSSProperties = {
    background: '#d5ad55',
    color: '#071629',
    padding: '10px 15px',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold',
    margin: '4px',
  };

  const subscriptionExpired =
    subscription &&
    subscription.status !== 'trialing' &&
    subscription.status !== 'active';

  const trialDaysRemaining = subscription?.trial_ends_at
    ? Math.max(
        0,
        Math.ceil(
          (new Date(subscription.trial_ends_at).getTime() - Date.now()) /
            86400000
        )
      )
    : 0;

  return (
    <div>
      <header className="navbar">
        <h2>FELIX MOTOR HUB</h2>

        <nav>
          <a href="#buy">Buy Cars</a>
          <a href="#rent">Rent Cars</a>
          <a href="#sell">Sell Your Car</a>
          {isAdmin && <a href="#admin">Admin Dashboard</a>}
          <a href="#account">{user ? 'My Account' : 'Login'}</a>
          {user && <button onClick={logout}>Logout</button>}
        </nav>
      </header>

      <main>
        {/* HOMEPAGE HERO */}
        <section
          className="hero"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '25px',
            padding: '55px 6%',
            minHeight: '420px',
            background: 'linear-gradient(120deg, #071629, #142e4c)',
            color: '#ffffff',
            overflow: 'hidden',
            borderRadius: '16px',
            margin: '25px auto',
          }}
        >
          <div style={{ flex: '1 1 300px', position: 'relative', zIndex: 2 }}>
            <p style={{
              color: '#d5ad55',
              fontWeight: 'bold',
              letterSpacing: '3px',
              fontSize: '13px',
            }}>
              KENYA'S CAR MARKETPLACE
            </p>

            <h1 style={{
              fontSize: 'clamp(34px, 5vw, 58px)',
              lineHeight: 1.12,
              margin: '20px 0',
              color: '#ffffff',
            }}>
              Find Your Next Car.
              <br />
              Sell or Rent With Ease.
            </h1>

            <p style={{
              color: '#d5dce5',
              fontSize: '17px',
              lineHeight: 1.7,
              maxWidth: '480px',
            }}>
              Discover quality vehicles from trusted sellers and dealers
              across Kenya. Your next drive starts here.
            </p>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              marginTop: '28px',
            }}>
              <a href="#buy" style={{
                display: 'inline-block',
                background: '#d5ad55',
                color: '#071629',
                padding: '15px 25px',
                borderRadius: '7px',
                textDecoration: 'none',
                fontWeight: 'bold',
              }}>
                Explore Cars
              </a>

              <a href="#sell" style={{
                display: 'inline-block',
                background: 'transparent',
                color: '#ffffff',
                padding: '14px 25px',
                border: '1px solid #d5ad55',
                borderRadius: '7px',
                textDecoration: 'none',
                fontWeight: 'bold',
              }}>
                List Your Car
              </a>
            </div>
          </div>

          <div style={{
            flex: '1 1 350px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            <img
              src="/felix-motor-hub-hero-car.png"
              alt="Felix Motor Hub featured car"
              style={{
                width: '100%',
                maxWidth: '650px',
                maxHeight: '360px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>
        </section>

        {/* ACCOUNT */}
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
              <p>
                Account type: {isAdmin ? 'Administrator' : accountRole || 'Buyer'}
              </p>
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

        {/* ADMIN DASHBOARD */}
        {isAdmin && (
          <section
            id="admin"
            style={{
              background: '#f1f4f8',
              color: '#071629',
              padding: '35px 5%',
              margin: '30px auto',
              borderRadius: '15px',
            }}
          >
            <div style={{
              background: '#071629',
              color: '#ffffff',
              padding: '25px',
              borderRadius: '12px',
              marginBottom: '25px',
            }}>
              <p style={{
                color: '#d5ad55',
                letterSpacing: '3px',
                fontWeight: 'bold',
              }}>
                FELIX MOTOR HUB
              </p>

              <h1 style={{ color: '#ffffff', marginBottom: '8px' }}>
                Admin Dashboard
              </h1>

              <p>Welcome, Administrator.</p>
              <p>Signed in as: {user?.email}</p>

              <button
                style={goldButton}
                onClick={loadAdminData}
                disabled={loading}
              >
                Refresh Dashboard
              </button>
            </div>

            <h2>Marketplace Overview</h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '15px',
              margin: '20px 0 35px',
            }}>
              <div style={cardStyle}>
                <p>Total Registered Users</p>
                <h1>{adminUsers.length}</h1>
              </div>

              <div style={cardStyle}>
                <p>Total Vehicle Listings</p>
                <h1>{adminVehicles.length}</h1>
              </div>

              <div style={cardStyle}>
                <p>Active Listings</p>
                <h1>{adminActive}</h1>
              </div>

              <div style={cardStyle}>
                <p>Paused Listings</p>
                <h1>{adminPaused}</h1>
              </div>

              <div style={cardStyle}>
                <p>Vehicles Sold</p>
                <h1>{adminSold}</h1>
              </div>

              <div style={cardStyle}>
                <p>Vehicles Rented</p>
                <h1>{adminRented}</h1>
              </div>
            </div>

            <h2>Registered Users ({adminUsers.length})</h2>

            <div style={{ overflowX: 'auto', marginBottom: '35px' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                background: '#ffffff',
                color: '#071629',
                minWidth: '500px',
              }}>
                <thead>
                  <tr style={{ background: '#071629', color: '#ffffff' }}>
                    <th style={{ padding: '13px', textAlign: 'left' }}>Name</th>
                    <th style={{ padding: '13px', textAlign: 'left' }}>Email</th>
                    <th style={{ padding: '13px', textAlign: 'left' }}>Joined</th>
                  </tr>
                </thead>

                <tbody>
                  {adminUsers.map(profile => (
                    <tr key={profile.id} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ padding: '13px' }}>
                        {profile.full_name || 'Not provided'}
                      </td>
                      <td style={{ padding: '13px' }}>
                        {profile.email || 'Not provided'}
                      </td>
                      <td style={{ padding: '13px' }}>
                        {profile.created_at
                          ? new Date(profile.created_at).toLocaleDateString()
                          : 'Not available'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {adminUsers.length === 0 && (
                <p>No registered user profiles found.</p>
              )}
            </div>

            <h2>Manage All Vehicle Listings ({adminVehicles.length})</h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '20px',
            }}>
              {adminVehicles.map(vehicle => (
                <article key={vehicle.id} style={cardStyle}>
                  {vehicle.image_urls?.[0] && (
                    <img
                      src={vehicle.image_urls[0]}
                      alt={`${vehicle.make} ${vehicle.model}`}
                      style={{
                        width: '100%',
                        height: '180px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                      }}
                    />
                  )}

                  <h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3>

                  <h3 style={{ color: '#bd8b2c' }}>
                    KSh {Number(vehicle.price).toLocaleString()}
                  </h3>

                  <p>Location: {vehicle.location}</p>
                  <p>Listing: {vehicle.listing_type}</p>
                  <p>Seller ID: {vehicle.seller_id}</p>
                  <p>Status: <strong>{vehicle.status}</strong></p>

                  <div style={{ marginTop: '12px' }}>
                    {vehicle.status !== 'active' && (
                      <button
                        style={goldButton}
                        onClick={() => adminChangeStatus(vehicle.id, 'active')}
                        disabled={loading}
                      >
                        Activate
                      </button>
                    )}

                    {vehicle.status === 'active' && (
                      <button
                        style={{ ...goldButton, background: '#e7a33e' }}
                        onClick={() => adminChangeStatus(vehicle.id, 'paused')}
                        disabled={loading}
                      >
                        Pause
                      </button>
                    )}

                    <button
                      style={{ ...goldButton, background: '#b91c1c', color: '#fff' }}
                      onClick={() => adminDeleteVehicle(vehicle.id)}
                      disabled={loading}
                    >
                      Delete Listing
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {adminVehicles.length === 0 && <p>No vehicle listings found.</p>}

            <div style={{
              ...cardStyle,
              marginTop: '35px',
              borderLeft: '5px solid #d5ad55',
            }}>
              <h2>Payments & Subscriptions</h2>
              <p>Subscription price: KSh 2,500 every 7 days.</p>
              <p>Free trial: 7 days.</p>
              <p>Paid sellers: unlimited vehicle listings.</p>
              <p>M-Pesa and Visa/Mastercard payments are not yet active.</p>
            </div>

            <div style={{
              ...cardStyle,
              marginTop: '20px',
              borderLeft: '5px solid #b91c1c',
            }}>
              <h2>User Account Management</h2>
              <p>
                User account suspension and deletion require a secure
                server-side administrative function. These controls are
                not enabled yet.
              </p>
            </div>
          </section>
        )}

        {/* SELLER DASHBOARD */}
        <section id="sell" className="seller">
          <h2>Seller Dashboard</h2>

          {!user ? (
            <p>Please log in to access your seller dashboard.</p>
          ) : !isSeller ? (
            <p>Your account is registered as a buyer. A seller or dealer account is required to list vehicles.</p>
          ) : (
            <>
              {/* SUBSCRIPTION PANEL */}
              <div style={{
                background: '#071629',
                color: '#ffffff',
                padding: '25px',
                borderRadius: '12px',
                margin: '25px auto',
                maxWidth: '650px',
              }}>
                <h2 style={{ color: '#d5ad55' }}>Seller Subscription</h2>

                {subscriptionLoading ? (
                  <p>Loading subscription...</p>
                ) : subscription ? (
                  <>
                    <p>
                      Status: <strong>{subscription.status}</strong>
                    </p>

                    <p>Subscription price: KSh 2,500</p>
                    <p>Billing period: Every 7 days</p>
                    <p>Free trial: 7 days</p>

                    {subscription.status === 'trialing' && (
                      <>
                        <p>
                          Trial ends: {
                            subscription.trial_ends_at
                              ? new Date(subscription.trial_ends_at).toLocaleString()
                              : 'Not available'
                          }
                        </p>

                        <p>
                          Trial days remaining: {trialDaysRemaining}
                        </p>

                        <p>Trial listing limit: 10 active vehicles.</p>
                      </>
                    )}

                    {subscription.status === 'active' && (
                      <>
                        <p>Listing allowance: Unlimited</p>
                        <p>
                          Paid subscription expires: {
                            subscription.current_period_end
                              ? new Date(subscription.current_period_end).toLocaleString()
                              : 'Not yet set'
                          }
                        </p>
                      </>
                    )}

                    {subscriptionExpired && (
                      <p style={{ color: '#ffaaaa' }}>
                        Your subscription has expired. Renew to publish active listings.
                      </p>
                    )}

                    <button
                      style={{
                        ...goldButton,
                        padding: '13px 22px',
                        marginTop: '12px',
                      }}
                      onClick={() => setMessage(
                        'Payment integration is not active yet. M-Pesa and card payments will be connected after payment provider setup.'
                      )}
                    >
                      Renew Subscription — KSh 2,500
                    </button>

                    <p style={{ fontSize: '12px', color: '#d5dce5' }}>
                      Payments are not yet connected. This button does not charge you.
                    </p>
                  </>
                ) : (
                  <>
                    <p>No subscription record was found for this account.</p>
                    <button
                      style={goldButton}
                      onClick={loadSubscription}
                    >
                      Retry Subscription
                    </button>
                  </>
                )}
              </div>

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
                  <input type="tel" placeholder="WhatsApp number (e.g. 0712345678)"
                    value={sellerPhone}
                    onChange={e => setSellerPhone(e.target.value)} required />
                </p>

                <p>
                  <label>Vehicle Condition</label>
                  <select value={condition} onChange={e => setCondition(e.target.value)}>
                    <option value="Brand New">Brand New</option>
                    <option value="Foreign Used">Foreign Used</option>
                    <option value="Local Used">Local Used</option>
                  </select>
                </p>

                <p>
                  <label>Fuel Type</label>
                  <select value={fuelType} onChange={e => setFuelType(e.target.value)}>
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                    <option value="Electric">Electric</option>
                  </select>
                </p>

                <p>
                  <label>Transmission</label>
                  <select value={transmission} onChange={e => setTransmission(e.target.value)}>
                    <option value="Automatic">Automatic</option>
                    <option value="Manual">Manual</option>
                    <option value="CVT">CVT</option>
                    <option value="DCT">DCT</option>
                  </select>
                </p>

                <p>
                  <label>Drivetrain</label>
                  <select value={drivetrain} onChange={e => setDrivetrain(e.target.value)}>
                    <option value="FWD">FWD</option>
                    <option value="2WD">2WD</option>
                    <option value="RWD">RWD</option>
                    <option value="AWD">AWD</option>
                    <option value="4WD">4WD</option>
                  </select>
                </p>

                <p>
                  <label>Listing Type</label>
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

              <hr />

              <h2>My Vehicle Listings ({myVehicles.length})</h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '20px',
              }}>
                {myVehicles.map(vehicle => (
                  <article key={vehicle.id} className="empty-listing"
                    style={{ border: '1px solid #ddd', padding: '16px', borderRadius: '12px' }}>

                    {vehicle.image_urls?.[0] && (
                      <img src={vehicle.image_urls[0]}
                        alt={`${vehicle.make} ${vehicle.model}`}
                        style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                    )}

                    <h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3>
                    <p>KSh {Number(vehicle.price).toLocaleString()}</p>
                    <p>Location: {vehicle.location}</p>
                    <p>Condition: {vehicle.condition || 'Not specified'}</p>
                    <p>Fuel: {vehicle.fuel_type || 'Not specified'}</p>
                    <p>Transmission: {vehicle.transmission || 'Not specified'}</p>
                    <p>Drivetrain: {vehicle.drivetrain || 'Not specified'}</p>
                    <p>Status: <strong>{vehicle.status}</strong></p>

                    {editingId === vehicle.id ? (
                      <form onSubmit={saveEdit}>
                        <input placeholder="Make" value={editForm.make}
                          onChange={e => setEditForm({ ...editForm, make: e.target.value })} required />

                        <input placeholder="Model" value={editForm.model}
                          onChange={e => setEditForm({ ...editForm, model: e.target.value })} required />

                        <input type="number" placeholder="Year" value={editForm.year}
                          onChange={e => setEditForm({ ...editForm, year: e.target.value })} required />

                        <input type="number" placeholder="Price" value={editForm.price}
                          onChange={e => setEditForm({ ...editForm, price: e.target.value })} required />

                        <input type="number" placeholder="Mileage" value={editForm.mileage}
                          onChange={e => setEditForm({ ...editForm, mileage: e.target.value })} />

                        <input placeholder="Location" value={editForm.location}
                          onChange={e => setEditForm({ ...editForm, location: e.target.value })} required />

                        <input placeholder="WhatsApp number" value={editForm.seller_phone}
                          onChange={e => setEditForm({ ...editForm, seller_phone: e.target.value })} />

                        <label>Condition</label>
                        <select value={editForm.condition}
                          onChange={e => setEditForm({ ...editForm, condition: e.target.value })}>
                          <option value="Brand New">Brand New</option>
                          <option value="Foreign Used">Foreign Used</option>
                          <option value="Local Used">Local Used</option>
                        </select>

                        <label>Fuel Type</label>
                        <select value={editForm.fuel_type}
                          onChange={e => setEditForm({ ...editForm, fuel_type: e.target.value })}>
                          <option value="Petrol">Petrol</option>
                          <option value="Diesel">Diesel</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                          <option value="Electric">Electric</option>
                        </select>

                        <label>Transmission</label>
                        <select value={editForm.transmission}
                          onChange={e => setEditForm({ ...editForm, transmission: e.target.value })}>
                          <option value="Automatic">Automatic</option>
                          <option value="Manual">Manual</option>
                          <option value="CVT">CVT</option>
                          <option value="DCT">DCT</option>
                        </select>

                        <label>Drivetrain</label>
                        <select value={editForm.drivetrain}
                          onChange={e => setEditForm({ ...editForm, drivetrain: e.target.value })}>
                          <option value="FWD">FWD</option>
                          <option value="2WD">2WD</option>
                          <option value="RWD">RWD</option>
                          <option value="AWD">AWD</option>
                          <option value="4WD">4WD</option>
                        </select>

                        <textarea placeholder="Description" value={editForm.description}
                          onChange={e => setEditForm({ ...editForm, description: e.target.value })} />

                        <button type="submit" disabled={loading}>Save Changes</button>
                        <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                      </form>
                    ) : (
                      <>
                        <button onClick={() => startEditing(vehicle)}>Edit Listing</button>

                        {vehicle.status === 'active' && (
                          <button onClick={() => changeStatus(vehicle.id, 'paused')}>
                            Pause Listing
                          </button>
                        )}

                        {vehicle.status === 'paused' && (
                          <button onClick={() => changeStatus(vehicle.id, 'active')}>
                            Reactivate Listing
                          </button>
                        )}

                        {vehicle.status === 'active' && (
                          <>
                            <button onClick={() => changeStatus(vehicle.id, 'sold')}>
                              Mark as Sold
                            </button>

                            <button onClick={() => changeStatus(vehicle.id, 'rented')}>
                              Mark as Rented
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => deleteVehicle(vehicle.id)}
                          style={{ background: '#b91c1c', color: '#fff' }}
                        >
                          Delete Listing
                        </button>
                      </>
                    )}
                  </article>
                ))}
              </div>

              {myVehicles.length === 0 && (
                <p>You have not listed any vehicles yet.</p>
              )}
            </>
          )}
        </section>

        {/* PUBLIC VEHICLE SEARCH */}
        <section id="buy" className="listings">
          <h2>Find Your Vehicle</h2>

          <div className="search-filters">
            <input type="text" placeholder="Search make or model..."
              value={search} onChange={e => setSearch(e.target.value)} />

            <input type="text" placeholder="Filter by location..."
              value={filterLocation} onChange={e => setFilterLocation(e.target.value)} />

            <select value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="all">All Listings</option>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </select>

            <input type="number" placeholder="Minimum price (KSh)"
              value={minPrice} onChange={e => setMinPrice(e.target.value)} />

            <input type="number" placeholder="Maximum price (KSh)"
              value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />

            <input type="number" placeholder="Year from"
              value={minYear} onChange={e => setMinYear(e.target.value)} />

            <input type="number" placeholder="Year to"
              value={maxYear} onChange={e => setMaxYear(e.target.value)} />

            <select value={filterFuel} onChange={e => setFilterFuel(e.target.value)}>
              <option value="all">All Fuel Types</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Plug-in Hybrid">Plug-in Hybrid</option>
              <option value="Electric">Electric</option>
            </select>

            <select value={filterTransmission}
              onChange={e => setFilterTransmission(e.target.value)}>
              <option value="all">All Transmissions</option>
              <option value="Automatic">Automatic</option>
              <option value="Manual">Manual</option>
              <option value="CVT">CVT</option>
              <option value="DCT">DCT</option>
            </select>

            <select value={filterDrivetrain}
              onChange={e => setFilterDrivetrain(e.target.value)}>
              <option value="all">All Drivetrains</option>
              <option value="FWD">FWD</option>
              <option value="2WD">2WD</option>
              <option value="RWD">RWD</option>
              <option value="AWD">AWD</option>
              <option value="4WD">4WD</option>
            </select>

            <select value={filterCondition}
              onChange={e => setFilterCondition(e.target.value)}>
              <option value="all">All Conditions</option>
              <option value="Brand New">Brand New</option>
              <option value="Foreign Used">Foreign Used</option>
              <option value="Local Used">Local Used</option>
            </select>

            <button type="button" onClick={clearFilters}>
              Clear All Filters
            </button>
          </div>

          <h2>Available Vehicles ({filteredVehicles.length})</h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '24px',
          }}>
            {filteredVehicles.map(vehicle => (
              <article key={vehicle.id} className="empty-listing"
                style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '16px' }}>

                {vehicle.image_urls?.[0] ? (
                  <img
                    src={vehicle.image_urls[0]}
                    alt={`${vehicle.make} ${vehicle.model}`}
                    style={{
                      width: '100%',
                      height: '210px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                    }}
                  />
                ) : (
                  <div style={{
                    height: '210px',
                    background: '#e9edf2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    Vehicle Photo
                  </div>
                )}

                <p>{vehicle.listing_type === 'sale' ? 'FOR SALE' : 'FOR RENT'}</p>
                <h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3>

                <h2 style={{ color: '#bd8b2c' }}>
                  KSh {Number(vehicle.price).toLocaleString()}
                  {vehicle.listing_type === 'rent' ? ' / day' : ''}
                </h2>

                <p>📍 {vehicle.location}</p>

                {vehicle.mileage && (
                  <p>🛣️ {Number(vehicle.mileage).toLocaleString()} km</p>
                )}

                <p>Condition: {vehicle.condition || 'Not specified'}</p>
                <p>Fuel: {vehicle.fuel_type || 'Not specified'}</p>
                <p>Transmission: {vehicle.transmission || 'Not specified'}</p>
                <p>Drivetrain: {vehicle.drivetrain || 'Not specified'}</p>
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
            <p>No vehicles match your search. Try changing your filters.</p>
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
