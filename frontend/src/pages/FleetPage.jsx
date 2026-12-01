import { useEffect, useState } from 'react';
import { Bus, UserCheck, Route as RouteIcon, Plus, MapPin, Link2, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function FleetPage() {
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [busForm, setBusForm] = useState({
    busNumber: '',
    registrationNumber: '',
    capacity: '',
    routeId: '',
    driverId: '',
  });
  const [driverForm, setDriverForm] = useState({
    name: '',
    email: '',
    licenseNumber: '',
    phone: '',
    busId: '',
  });
  const [routeForm, setRouteForm] = useState({
    routeName: '',
    routeCode: '',
    startPoint: '',
    endPoint: '',
  });
  const [stopForm, setStopForm] = useState({
    routeId: '',
    stopName: '',
    sequence: '',
    lat: '',
    lng: '',
  });
  const [allocForm, setAllocForm] = useState({
    busId: '',
    driverId: '',
    routeId: '',
  });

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

  const notify = (msg) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const handleError = (err, fallback) => {
    setStatusMsg('');
    setErrorMsg(err.response?.data?.message || fallback);
  };

  const addBus = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...busForm,
        capacity: Number(busForm.capacity) || 48,
      };
      await api.post('/buses', payload);
      setBusForm({ busNumber: '', registrationNumber: '', capacity: '', routeId: '', driverId: '' });
      notify('Bus added successfully.');
      loadAll();
    } catch (err) {
      handleError(err, 'Failed to add bus');
    }
  };

  const addDriver = async (e) => {
    e.preventDefault();
    try {
      await api.post('/drivers', driverForm);
      setDriverForm({ name: '', email: '', licenseNumber: '', phone: '', busId: '' });
      notify('Driver added successfully.');
      loadAll();
    } catch (err) {
      handleError(err, 'Failed to add driver');
    }
  };

  const addRoute = async (e) => {
    e.preventDefault();
    try {
      await api.post('/routes', routeForm);
      setRouteForm({ routeName: '', routeCode: '', startPoint: '', endPoint: '' });
      notify('Route added successfully.');
      loadAll();
    } catch (err) {
      handleError(err, 'Failed to add route');
    }
  };

  const addStop = async (e) => {
    e.preventDefault();
    if (!stopForm.routeId) {
      setErrorMsg('Please select a route for the bus stop.');
      return;
    }
    const payload = {
      routeId: stopForm.routeId,
      stopName: stopForm.stopName,
      sequence: Number(stopForm.sequence) || 1,
      lat: Number(stopForm.lat),
      lng: Number(stopForm.lng),
      location: {
        type: 'Point',
        coordinates: [Number(stopForm.lng), Number(stopForm.lat)],
      },
    };
    try {
      try {
        await api.post(`/routes/${stopForm.routeId}/stops`, payload);
      } catch (firstErr) {
        if (firstErr.response?.status === 404) {
          await api.post('/stops', payload);
        } else {
          throw firstErr;
        }
      }
      setStopForm({ routeId: stopForm.routeId, stopName: '', sequence: '', lat: '', lng: '' });
      notify(`Bus stop "${payload.stopName}" added to route.`);
      loadAll();
    } catch (err) {
      handleError(err, 'Failed to add bus stop');
    }
  };

  const allocateBusDriver = async (e) => {
    e.preventDefault();
    if (!allocForm.busId || !allocForm.driverId) {
      setErrorMsg('Select both a Bus Number and a Driver Name.');
      return;
    }
    const payload = {
      busId: allocForm.busId,
      driverId: allocForm.driverId,
      ...(allocForm.routeId ? { routeId: allocForm.routeId } : {}),
    };
    try {
      try {
        await api.patch(`/buses/${allocForm.busId}`, payload);
      } catch (err1) {
        if (err1.response?.status === 404) {
          try {
            await api.put(`/buses/${allocForm.busId}`, payload);
          } catch (err2) {
            if (err2.response?.status === 404) {
              await api.post(`/buses/${allocForm.busId}/assign`, payload);
            } else {
              throw err2;
            }
          }
        } else {
          throw err1;
        }
      }
      const busObj = buses.find((b) => b._id === allocForm.busId);
      const drvObj = drivers.find((d) => d._id === allocForm.driverId);
      notify(`Allocated ${drvObj?.userId?.name || 'Driver'} to ${busObj?.busNumber || 'Bus'}.`);
      setAllocForm({ busId: '', driverId: '', routeId: '' });
      loadAll();
    } catch (err) {
      handleError(err, 'Failed to allocate bus and driver');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Fleet, Bus Stops &amp; Driver Allocation</h1>
        <p className="text-sm text-slate-500">
          Add bus stops, allocate bus numbers &amp; driver names, and manage college routes
        </p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{statusMsg}</span>
          </div>
          <button onClick={() => setStatusMsg('')} className="text-xs font-bold cursor-pointer">✕</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-xs font-bold cursor-pointer">✕</button>
        </div>
      )}

      {/* Quick Admin Allocation & Add Bus Stop Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Allocate Bus Number & Driver Name */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Link2 className="w-5 h-5 text-blue-600" />
            <span>Allocate Bus Number &amp; Driver Name</span>
          </div>
          <form onSubmit={allocateBusDriver} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Bus Number</label>
              <select
                required
                value={allocForm.busId}
                onChange={(e) => setAllocForm({ ...allocForm, busId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Select Bus Number</option>
                {buses.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.busNumber} ({b.registrationNumber})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Driver Name</label>
              <select
                required
                value={allocForm.driverId}
                onChange={(e) => setAllocForm({ ...allocForm, driverId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Select Driver Name</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.userId?.name || d.name} ({d.phone})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Assign Route (Optional)</label>
              <select
                value={allocForm.routeId}
                onChange={(e) => setAllocForm({ ...allocForm, routeId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Keep Existing / Select Route</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.routeCode} — {r.routeName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="sm:col-span-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span>Allocate Driver to Bus</span>
            </button>
          </form>
        </div>

        {/* Add Bus Stop */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <MapPin className="w-5 h-5 text-rose-600" />
            <span>Add Bus Stop to Route</span>
          </div>
          <form onSubmit={addStop} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Select Route</label>
              <select
                required
                value={stopForm.routeId}
                onChange={(e) => setStopForm({ ...stopForm, routeId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Choose Route</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.routeCode} — {r.routeName}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              placeholder="Stop Name (e.g. Main Gate)"
              value={stopForm.stopName}
              onChange={(e) => setStopForm({ ...stopForm, stopName: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Stop Sequence (e.g. 1)"
              value={stopForm.sequence}
              onChange={(e) => setStopForm({ ...stopForm, sequence: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Latitude (e.g. 12.9716)"
              value={stopForm.lat}
              onChange={(e) => setStopForm({ ...stopForm, lat: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Longitude (e.g. 80.1500)"
              value={stopForm.lng}
              onChange={(e) => setStopForm({ ...stopForm, lng: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bus Stop</span>
            </button>
          </form>
        </div>
      </div>

      {/* Buses, Drivers, Routes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Buses */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Bus className="w-5 h-5 text-blue-600" />
            <span>Buses ({buses.length})</span>
          </div>
          <form onSubmit={addBus} className="space-y-2 text-xs">
            <input required placeholder="Bus Number (e.g. BUS-03)" value={busForm.busNumber} onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Registration No" value={busForm.registrationNumber} onChange={(e) => setBusForm({ ...busForm, registrationNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input type="number" placeholder="Seat Capacity (e.g. 48)" value={busForm.capacity} onChange={(e) => setBusForm({ ...busForm, capacity: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <select value={busForm.routeId} onChange={(e) => setBusForm({ ...busForm, routeId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
              <option value="">Assign Route</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>{r.routeName}</option>
              ))}
            </select>
            <select value={busForm.driverId} onChange={(e) => setBusForm({ ...busForm, driverId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
              <option value="">Allocate Driver (Optional)</option>
              {drivers.map((d) => (
                <option key={d._id} value={d._id}>{d.userId?.name || d.name}</option>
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
                <div className="text-slate-600 font-medium">
                  Driver: {b.driverId?.userId?.name || 'Unassigned'}
                </div>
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

        {/* Routes & Stops */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <RouteIcon className="w-5 h-5 text-indigo-600" />
            <span>Routes &amp; Stops ({routes.length})</span>
          </div>
          <form onSubmit={addRoute} className="space-y-2 text-xs">
            <input required placeholder="Route Name" value={routeForm.routeName} onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Route Code" value={routeForm.routeCode} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="Start Point" value={routeForm.startPoint} onChange={(e) => setRouteForm({ ...routeForm, startPoint: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <input required placeholder="End Point" value={routeForm.endPoint} onChange={(e) => setRouteForm({ ...routeForm, endPoint: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
            <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Route
            </button>
          </form>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {routes.map((r) => (
              <div key={r._id} className="p-2.5 rounded-xl bg-slate-50 text-xs space-y-1">
                <div className="font-bold text-slate-900">{r.routeCode} — {r.routeName}</div>
                <div className="text-slate-500">{r.startPoint} → {r.endPoint}</div>
                <div className="text-slate-600 font-semibold">{r.stopIds?.length || 0} stops configured</div>
                {r.stopIds?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {r.stopIds.map((st) => (
                      <span key={st._id} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] text-slate-700">
                        #{st.sequence} {st.stopName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
