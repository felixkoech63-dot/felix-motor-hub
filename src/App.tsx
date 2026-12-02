import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from './lib/supabase';

function App() {
  const [user, setUser] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [myVehicles, setMyVehicles] = useState<any[]>([]);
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

  // Search filters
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

  const filteredVehicles = vehicles.filter(vehicle => {
    const searchText = search.toLowerCase().trim();

    const vehicleText =
      `${vehicle.make} ${vehicle.model} ${vehicle.year}`.toLowerCase();

    const matchesSearch = vehicleText.includes(searchText);

    const matchesLocation = (vehicle.location || '')
      .toLowerCase()
      .includes(filterLocation.toLowerCase().trim());

    const matchesType =
      filterType === 'all' || vehicle.listing_type === filterType;

    const matchesMinPrice =
      !minPrice || Number(vehicle.price) >= Number(minPrice);

    const matchesMaxPrice =
      !maxPrice || Number(vehicle.price) <= Number(maxPrice);

    const matchesMinYear =
      !minYear || Number(vehicle.year) >= Number(minYear);

    const matchesMaxYear =
      !maxYear || Number(vehicle.year) <= Number(maxYear);

    const matchesFuel =
      filterFuel === 'all' || vehicle.fuel_type === filterFuel;

    const matchesTransmission =
      filterTransmission === 'all' ||
      vehicle.transmission === filterTransmission;

    const matchesDrivetrain =
      filterDrivetrain === 'all' ||
      vehicle.drivetrain === filterDrivetrain;

    const matchesCondition =
      filterCondition === 'all' ||
      vehicle.condition === filterCondition;

    return (
      matchesSearch &&
      matchesLocation &&
      matchesType &&
      matchesMinPrice &&
      matchesMaxPrice &&
      matchesMinYear &&
      matchesMaxYear &&
      matchesFuel &&
      matchesTransmission &&
      matchesDrivetrain &&
      matchesCondition
    );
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

  useEffect(() => {
    loadMyVehicles();
  }, [user]);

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
            ?
