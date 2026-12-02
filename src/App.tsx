import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

function App() {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('buyer');
  const [user, setUser] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setUser(session?.user ?? null)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name, role },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (!data.session) {
          setMessage('Account created! Please check your email to confirm your account.');
        } else {
          setMessage('Account created successfully!');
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
    setMessage('You have logged out.');
  }

  return (
    <div>
      <header className="navbar">
        <h2>FELIX MOTOR HUB</h2>
        <nav>
          <a href="#buy">Buy Cars</a>
          <a href="#rent">Rent Cars</a>
          <a href="#account">My Account</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <p className="tagline">KENYA'S CAR MARKETPLACE</p>
          <h1>Find Your Next Car.<br />Sell or Rent With Ease.</h1>
          <p>Discover vehicles from sellers and dealers across Kenya.</p>
          <div className="hero-buttons">
            <a href="#buy" className="primary-btn">Explore Cars</a>
            <a href="#account" className="secondary-btn">Create Account</a>
          </div>
        </section>

        <section id="buy" className="listings">
          <h2>Explore Vehicles</h2>
          <p>Find your perfect car on Felix Motor Hub.</p>
          <div className="empty-listing">Car listings will appear here.</div>
        </section>

        <section id="account" className="seller">
          <h2>{user ? 'Your Account' : 'Join Felix Motor Hub'}</h2>

          {user ? (
            <div>
              <p>Welcome, {user.email}!</p>
              <button onClick={logout}>Logout</button>
            </div>
          ) : (
            <div style={{ maxWidth: '420px', margin: '20px auto' }}>
              <div>
                <button onClick={() => setMode('signup')}>Create Account</button>
                <button onClick={() => setMode('login')}>Login</button>
              </div>

              <form onSubmit={handleSubmit}>
                {mode === 'signup' && (
                  <>
                    <p>
                      <input
                        placeholder="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </p>

                    <p>
                      <select value={role} onChange={(e) => setRole(e.target.value)}>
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
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </p>

                <p>
                  <input
                    type="password"
                    placeholder="Password (at least 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </p>

                <button type="submit" disabled={loading}>
                  {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Login'}
                </button>
              </form>

              {message && <p>{message}</p>}
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>© 2026 Felix Motor Hub. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
