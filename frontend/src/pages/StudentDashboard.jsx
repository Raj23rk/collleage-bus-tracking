import { useEffect, useState } from 'react';
import { Bus, Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import LiveBusMap from '../components/LiveBusMap';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [liveLoc, setLiveLoc] = useState(null);
  const [stopEtas, setStopEtas] = useState([]);

  const loadProfile = async () => {
    const res = await api.get('/students/me');
    setData(res.data);
    if (res.data.student?.busId?._id) {
      const locRes = await api.get(`/location/${res.data.student.busId._id}`);
      setLiveLoc(locRes.data.latestLocation);
      setStopEtas(locRes.data.stopEtas || []);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (!data?.student?.busId?._id) return;
    const busId = data.student.busId._id;
    const socket = getSocket();
    socket.emit('join:bus', busId);

    const onLoc = (payload) => {
      if (payload.busId === busId) {
        setLiveLoc({
          lat: payload.lat,
          lng: payload.lng,
          speed: payload.speed,
          recordedAt: payload.recordedAt,
        });
        if (payload.stopEtas) setStopEtas(payload.stopEtas);
      }
    };

    const onTrip = () => loadProfile();
    const onStudent = () => loadProfile();

    socket.on('bus:location', onLoc);
    socket.on('trip:status', onTrip);
    socket.on('student:status', onStudent);

    return () => {
      socket.emit('leave:bus', busId);
      socket.off('bus:location', onLoc);
      socket.off('trip:status', onTrip);
      socket.off('student:status', onStudent);
    };
  }, [data?.student?.busId?._id]);

  if (!data) {
    return <div className="p-6 text-sm text-slate-500">Loading your bus tracker...</div>;
  }

  const { student, stops } = data;
  const busWithLive = student.busId
    ? { ...student.busId, latestLocation: liveLoc || student.busId.latestLocation }
    : null;

  const myStopEta = stopEtas.find((e) => e.stopId === student.stopId?._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Bus Tracking</h1>
          <p className="text-sm text-slate-500">
            Welcome, {student.userId?.name} ({student.registerNumber})
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
          Boarding Status: {student.trackingStatus}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Bus className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Assigned Bus</div>
            <div className="font-bold text-slate-900">
              {student.busId?.busNumber || 'Unassigned'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">ETA to {student.stopId?.stopName || 'Stop'}</div>
            <div className="font-bold text-slate-900">
              {myStopEta ? `${myStopEta.etaMinutes} mins (${myStopEta.distanceKm} km)` : 'Waiting for GPS'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Staff / Parent Linked</div>
            <div className="font-bold text-slate-900 text-xs">{student.staffNumber}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-slate-200">
          <LiveBusMap
            buses={busWithLive ? [busWithLive] : []}
            stops={stops}
            height="420px"
          />
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Route Stops &amp; ETA</span>
          </div>
          <div className="space-y-2.5">
            {stops.map((stop) => {
              const eta = stopEtas.find((e) => e.stopId === stop._id);
              const isMine = stop._id === student.stopId?._id;
              return (
                <div
                  key={stop._id}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                    isMine ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      #{stop.sequence} {stop.stopName}
                    </div>
                    {isMine && (
                      <span className="text-[10px] font-semibold text-blue-600">
                        Your Boarding Stop
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-slate-700">
                    {eta ? `${eta.etaMinutes} min` : '--'}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Pass ID: {student.busPassId} ({student.passStatus})</span>
          </div>
        </div>
      </div>
    </div>
  );
}
