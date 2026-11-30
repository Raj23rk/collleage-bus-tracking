import { useEffect, useRef, useState } from 'react';
import { Play, Square, Navigation, Radio } from 'lucide-react';
import api from '../services/api';
import LiveBusMap from '../components/LiveBusMap';

export default function DriverDashboard() {
  const [profile, setProfile] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const watchRef = useRef(null);
  const simRef = useRef(null);

  const loadProfile = async () => {
    const res = await api.get('/drivers/me');
    setProfile(res.data);
  };

  useEffect(() => {
    loadProfile();
    return () => {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
      if (simRef.current) clearInterval(simRef.current);
    };
  }, []);

  const bus = profile?.driver?.busId;
  const stops = profile?.stops || [];
  const activeTrip = profile?.activeTrip;

  const handleStartTrip = async () => {
    try {
      await api.post('/trips/start', { busId: bus._id });
      setStatusMsg('Trip started! You can now share live GPS or simulate movement.');
      loadProfile();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to start trip');
    }
  };

  const handleEndTrip = async () => {
    try {
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
      if (simRef.current) clearInterval(simRef.current);
      setGpsActive(false);
      setSimulating(false);
      await api.post('/trips/end', { busId: bus._id });
      setStatusMsg('Trip completed.');
      loadProfile();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to end trip');
    }
  };

  const toggleLiveGps = () => {
    if (gpsActive) {
      navigator.geolocation.clearWatch(watchRef.current);
      setGpsActive(false);
      return;
    }
    if (!navigator.geolocation) {
      setStatusMsg('Geolocation is not supported by this browser.');
      return;
    }
    setGpsActive(true);
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        await api
          .post('/location/update', {
            busId: bus._id,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 30,
          })
          .catch(() => {});
        loadProfile();
      },
      (err) => {
        setStatusMsg(`GPS permission error: ${err.message}. Try "Simulate Route GPS" below.`);
        setGpsActive(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const toggleSimulate = () => {
    if (simulating) {
      clearInterval(simRef.current);
      setSimulating(false);
      return;
    }
    if (stops.length === 0) return;
    setSimulating(true);
    let idx = 0;
    const sendPoint = async () => {
      const stop = stops[idx % stops.length];
      const [lng, lat] = stop.location.coordinates;
      const jitterLat = lat + (Math.random() - 0.5) * 0.002;
      const jitterLng = lng + (Math.random() - 0.5) * 0.002;
      await api
        .post('/location/update', {
          busId: bus._id,
          lat: jitterLat,
          lng: jitterLng,
          speed: 32,
          heading: 45,
        })
        .catch(() => {});
      idx += 1;
      loadProfile();
    };
    sendPoint();
    simRef.current = setInterval(sendPoint, 3000);
  };

  if (!profile) {
    return <div className="p-6 text-sm text-slate-500">Loading driver dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Driver Trip &amp; GPS Control</h1>
          <p className="text-sm text-slate-500">
            Assigned Bus: <span className="font-semibold text-slate-800">{bus?.busNumber || 'None'}</span> •{' '}
            {bus?.routeId?.routeName || 'No route'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!activeTrip ? (
            <button
              onClick={handleStartTrip}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Start Trip</span>
            </button>
          ) : (
            <>
              <button
                onClick={toggleLiveGps}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                  gpsActive ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white'
                }`}
              >
                <Navigation className="w-4 h-4" />
                <span>{gpsActive ? 'Stop Device GPS' : 'Share Device GPS'}</span>
              </button>
              <button
                onClick={toggleSimulate}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                  simulating ? 'bg-purple-700 text-white' : 'bg-slate-900 text-white'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>{simulating ? 'Stop Simulation' : 'Simulate Route GPS'}</span>
              </button>
              <button
                onClick={handleEndTrip}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>End Trip</span>
              </button>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm">
          {statusMsg}
        </div>
      )}

      {bus && <LiveBusMap buses={[bus]} stops={stops} height="430px" />}
    </div>
  );
}
