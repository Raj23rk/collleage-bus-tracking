import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, QrCode, Activity, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import LiveBusMap from '../components/LiveBusMap';

export default function AdminDashboard() {
  const [buses, setBuses] = useState([]);
  const [students, setStudents] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [scanners, setScanners] = useState([]);
  const [scanLogs, setScanLogs] = useState([]);

  const loadData = async () => {
    const [bRes, sRes, rRes, scRes, logRes] = await Promise.all([
      api.get('/buses'),
      api.get('/students'),
      api.get('/routes'),
      api.get('/scanners'),
      api.get('/scanners/logs'),
    ]);
    setBuses(bRes.data);
    setStudents(sRes.data);
    setRoutes(rRes.data);
    setScanners(scRes.data);
    setScanLogs(logRes.data);
  };

  useEffect(() => {
    loadData();
    const socket = getSocket();

    const onLoc = (payload) => {
      setBuses((prev) =>
        prev.map((b) =>
          b._id === payload.busId
            ? {
                ...b,
                latestLocation: {
                  lat: payload.lat,
                  lng: payload.lng,
                  speed: payload.speed,
                  heading: payload.heading,
                  recordedAt: payload.recordedAt,
                },
              }
            : b
        )
      );
    };

    const onTrip = () => loadData();
    const onStudentStatus = () => loadData();

    socket.on('bus:location', onLoc);
    socket.on('trip:status', onTrip);
    socket.on('student:status', onStudentStatus);
    return () => {
      socket.off('bus:location', onLoc);
      socket.off('trip:status', onTrip);
      socket.off('student:status', onStudentStatus);
    };
  }, []);

  const activeTripsCount = buses.filter((b) => b.activeTripId).length;
  const boardedCount = students.filter((s) => s.trackingStatus === 'Boarded').length;
  const allStops = routes.flatMap((r) => r.stopIds || []);

  const stats = [
    { label: 'Active Trips', value: `${activeTripsCount} / ${buses.length}`, icon: Activity, color: 'bg-blue-50 text-blue-600' },
    { label: 'Students Boarded', value: `${boardedCount} / ${students.length}`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Buses', value: buses.length, icon: Bus, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Active Scanners', value: scanners.length, icon: QrCode, color: 'bg-amber-50 text-amber-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transport Command Dashboard</h1>
          <p className="text-sm text-slate-500">Live fleet map, active trips, and student boarding status</p>
        </div>
        <Link
          to="/scanner"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <QrCode className="w-4 h-4" />
          <span>Scan Student QR</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">{s.label}</div>
                <div className="text-2xl font-bold text-slate-900">{s.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900">Live Fleet Map</h2>
            <span className="text-xs text-slate-500">Real-time Socket.IO updates</span>
          </div>
          <LiveBusMap buses={buses} stops={allStops} height="430px" />
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col">
          <h2 className="font-bold text-slate-900 mb-3">Recent QR Pass Scans</h2>
          {scanLogs.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">
              No pass scans yet. Go to QR Pass Scanner to scan a student pass and auto-start tracking.
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[390px]">
              {scanLogs.slice(0, 10).map((log) => (
                <div key={log._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{log.studentId?.userId?.name || log.busPassId}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px]">
                      {log.action}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-1">
                    {log.busId?.busNumber || 'Bus'} • {log.scannerName}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      Parents Notified
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                      Staff Notified
                    </span>
                    {log.trackingStarted && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                        ⚡ Live Tracking Started
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {new Date(log.scannedAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
