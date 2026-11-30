import { useEffect, useState } from 'react';
import { Bus, UserCheck, Route as RouteIcon, Plus } from 'lucide-react';
import api from '../services/api';

export default function FleetPage() {
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [busForm, setBusForm] = useState({ busNumber: '', registrationNumber: '', capacity: 48, routeId: '' });
  const [driverForm, setDriverForm] = useState({ name: '', email: '', licenseNumber: '', phone: '', busId: '' });
  const [routeForm, setRouteForm] = useState({ routeName: '', routeCode: '', startPoint: '', endPoint: '' });

  const loadAll = async () => {
    const [bRes, dRes, rRes] = await Promise.all([
      api.get('/buses'),
      api.get('/drivers'),
      api.get('/routes'),
    ]);
    setBuses(bRes.data);
    setDrivers(dRes.data);
    setRoutes(rRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addBus = async (e) => {
    e.preventDefault();
    await api.post('/buses', busForm);
    setBusForm({ busNumber: '', registrationNumber: '', capacity: 48, routeId: '' });
    loadAll();
  };

  const addDriver = async (e) => {
    e.preventDefault();
    await api.post('/drivers', driverForm);
    setDriverForm({ name: '', email: '', licenseNumber: '', phone: '', busId: '' });
    loadAll();
  };

  const addRoute = async (e) => {
    e.preventDefault();
    await api.post('/routes', routeForm);
    setRouteForm({ routeName: '', routeCode: '', startPoint: '', endPoint: '' });
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Fleet, Drivers &amp; Routes</h1>
        <p className="text-sm text-slate-500">Manage college buses, driver assignments, and route stops</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Buses */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Bus className="w-5 h-5 text-blue-600" />
            <span>Buses ({buses.length})</span>
          </div>
          <form onSubmit={addBus} className="space-y-2 text-xs">
            <input required placeholder="Bus No (e.g. BUS-03)" value={busForm.busNumber} onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Reg No (TN-09-CB-1003)" value={busForm.registrationNumber} onChange={(e) => setBusForm({ ...busForm, registrationNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <select value={busForm.routeId} onChange={(e) => setBusForm({ ...busForm, routeId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
              <option value="">Assign Route</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>{r.routeName}</option>
              ))}
            </select>
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Bus
            </button>
          </form>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {buses.map((b) => (
              <div key={b._id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                <div className="font-bold text-slate-900">{b.busNumber} • {b.registrationNumber}</div>
                <div className="text-slate-500">Route: {b.routeId?.routeName || 'Unassigned'}</div>
                <div className="text-slate-500">Driver: {b.driverId?.userId?.name || 'Unassigned'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Drivers */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            <span>Drivers ({drivers.length})</span>
          </div>
          <form onSubmit={addDriver} className="space-y-2 text-xs">
            <input required placeholder="Driver Name" value={driverForm.name} onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required type="email" placeholder="Driver Email" value={driverForm.email} onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="License Number" value={driverForm.licenseNumber} onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Phone Number" value={driverForm.phone} onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <select value={driverForm.busId} onChange={(e) => setDriverForm({ ...driverForm, busId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
              <option value="">Assign Bus</option>
              {buses.map((b) => (
                <option key={b._id} value={b._id}>{b.busNumber}</option>
              ))}
            </select>
            <button type="submit" className="w-full py-2 rounded-lg bg-emerald-600 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Driver
            </button>
          </form>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {drivers.map((d) => (
              <div key={d._id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                <div className="font-bold text-slate-900">{d.userId?.name}</div>
                <div className="text-slate-500">Phone: {d.phone} • Lic: {d.licenseNumber}</div>
                <div className="text-blue-600 font-semibold">Bus: {d.busId?.busNumber || 'Unassigned'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Routes */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <RouteIcon className="w-5 h-5 text-indigo-600" />
            <span>Routes ({routes.length})</span>
          </div>
          <form onSubmit={addRoute} className="space-y-2 text-xs">
            <input required placeholder="Route Name" value={routeForm.routeName} onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Route Code (e.g. RT-C3)" value={routeForm.routeCode} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Start Point" value={routeForm.startPoint} onChange={(e) => setRouteForm({ ...routeForm, startPoint: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="End Point" value={routeForm.endPoint} onChange={(e) => setRouteForm({ ...routeForm, endPoint: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Route
            </button>
          </form>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {routes.map((r) => (
              <div key={r._id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                <div className="font-bold text-slate-900">{r.routeCode} — {r.routeName}</div>
                <div className="text-slate-500">{r.startPoint} → {r.endPoint}</div>
                <div className="text-slate-400 mt-1">{r.stopIds?.length || 0} stops configured</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
