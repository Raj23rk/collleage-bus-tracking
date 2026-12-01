import { useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  CheckSquare,
  Phone,
  IdCard,
  X,
  Bus,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import StudentIdCard from '../components/StudentIdCard';

const STATUS_BADGE = {
  Boarded: 'bg-emerald-100 text-emerald-700',
  Waiting: 'bg-amber-100 text-amber-700',
  'Not Boarded': 'bg-slate-100 text-slate-600',
  'Dropped Off': 'bg-blue-100 text-blue-700',
};

export default function StudentsTrackingPage() {
  const [students, setStudents] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [search, setSearch] = useState('');
  const [filterBus, setFilterBus] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('Boarded');
  const [viewingCard, setViewingCard] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const emptyForm = {
    name: '',
    email: '',
    registerNumber: '',
    department: '',
    year: '',
    bloodGroup: '',
    dateOfBirth: '',
    gender: '',
    district: '',
    validFrom: '',
    photoUrl: '',
    parentName: '',
    parentMobile: '',
    parent2Name: '',
    parent2Mobile: '',
    staffName: '',
    staffNumber: '',
    routeId: '',
    busId: '',
    stopId: '',
  };
  const [form, setForm] = useState(emptyForm);
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    const params = {};
    if (filterBus) params.busId = filterBus;
    if (filterStatus) params.trackingStatus = filterStatus;
    if (search) params.search = search;

    const [sRes, rRes, bRes] = await Promise.all([
      api.get('/students', { params }),
      api.get('/routes'),
      api.get('/buses'),
    ]);
    setStudents(sRes.data);
    setRoutes(rRes.data);
    setBuses(bRes.data);
  };

  useEffect(() => {
    loadAll();
  }, [filterBus, filterStatus]);

  useEffect(() => {
    const socket = getSocket();
    const onUpdate = () => loadAll();
    socket.on('student:status', onUpdate);
    return () => socket.off('student:status', onUpdate);
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === students.length) setSelectedIds([]);
    else setSelectedIds(students.map((s) => s._id));
  };

  const applyBulkStatus = async () => {
    if (selectedIds.length === 0) return;
    await api.post('/students/status/bulk', {
      studentIds: selectedIds,
      trackingStatus: bulkStatus,
    });
    setMsg(`Updated ${selectedIds.length} student(s) to "${bulkStatus}"`);
    setSelectedIds([]);
    loadAll();
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/students', form);
      setShowAdd(false);
      setForm(emptyForm);
      setMsg('Student & Digital Bus Pass ID Card created!');
      loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create student');
    }
  };

  const selectedRoute = routes.find((r) => r._id === form.routeId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Multi-Student Tracking Status</h1>
          <p className="text-sm text-slate-500">
            Check multiple students&apos; boarding status, parent mobile, staff number, and bus pass IDs
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Student &amp; ID Card</span>
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-xs font-bold">✕</button>
        </div>
      )}

      {/* Filters & Bulk Status Check */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadAll()}
              placeholder="Search name, reg no, pass ID, parent mobile, staff number..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select
            value={filterBus}
            onChange={(e) => setFilterBus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Buses</option>
            {buses.map((b) => (
              <option key={b._id} value={b._id}>{b.busNumber}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Tracking Statuses</option>
            <option value="Boarded">Boarded</option>
            <option value="Waiting">Waiting</option>
            <option value="Not Boarded">Not Boarded</option>
            <option value="Dropped Off">Dropped Off</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CheckSquare className="w-4 h-4 text-blue-600" />
            <span>{selectedIds.length} student(s) selected for bulk status update</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="Boarded">Mark Boarded</option>
              <option value="Waiting">Mark Waiting</option>
              <option value="Dropped Off">Mark Dropped Off</option>
              <option value="Not Boarded">Mark Not Boarded</option>
            </select>
            <button
              onClick={applyBulkStatus}
              disabled={selectedIds.length === 0}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Update Selected
            </button>
            <button
              onClick={loadAll}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Student Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">
                <input
                  type="checkbox"
                  checked={students.length > 0 && selectedIds.length === students.length}
                  onChange={toggleAll}
                />
              </th>
              <th className="p-3.5">Student &amp; Pass ID</th>
              <th className="p-3.5">Bus &amp; Stop</th>
              <th className="p-3.5">Parent Mobile</th>
              <th className="p-3.5">Staff Number</th>
              <th className="p-3.5">Tracking Status</th>
              <th className="p-3.5 text-right">ID Card</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => (
              <tr key={s._id} className="hover:bg-slate-50/70">
                <td className="p-3.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(s._id)}
                    onChange={() => toggleSelect(s._id)}
                  />
                </td>
                <td className="p-3.5">
                  <div className="font-semibold text-slate-900">{s.userId?.name}</div>
                  <div className="text-xs text-slate-500">
                    {s.registerNumber} • <span className="font-mono text-blue-600">{s.busPassId}</span>
                  </div>
                </td>
                <td className="p-3.5 text-xs">
                  <div className="flex items-center gap-1 font-semibold text-slate-800">
                    <Bus className="w-3.5 h-3.5 text-blue-600" />
                    <span>{s.busId?.busNumber || 'Unassigned'}</span>
                    {s.busId?.activeTripId && (
                      <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500">{s.stopId?.stopName || 'No stop'}</div>
                </td>
                <td className="p-3.5 text-xs">
                  <div className="font-medium text-slate-800 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    <span>{s.parentMobile}</span>
                  </div>
                  <div className="text-slate-400">{s.parentName || 'Parent 1'}</div>
                  {s.parent2Mobile && (
                    <div className="mt-1 font-medium text-slate-700 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-blue-600" />
                      <span>{s.parent2Mobile}</span>
                      <span className="text-slate-400 font-normal">({s.parent2Name || 'Parent 2'})</span>
                    </div>
                  )}
                </td>
                <td className="p-3.5 text-xs">
                  <div className="font-medium text-slate-800">{s.staffNumber}</div>
                  <div className="text-slate-400">{s.staffName}</div>
                </td>
                <td className="p-3.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      STATUS_BADGE[s.trackingStatus] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {s.trackingStatus}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    onClick={() => setViewingCard(s)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer"
                  >
                    <IdCard className="w-3.5 h-3.5" />
                    <span>View Card</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View ID Card Modal */}
      {viewingCard && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="relative max-w-md w-full">
            <button
              onClick={() => setViewingCard(null)}
              className="no-print absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <StudentIdCard student={viewingCard} showPrintButton={true} />
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Create Student &amp; Bus Pass ID Card</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input required placeholder="Student Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required type="email" placeholder="Student Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="Register No" value={form.registerNumber} onChange={(e) => setForm({ ...form, registerNumber: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input placeholder="Year (e.g. 2nd Year)" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input type="date" title="Date of Birth" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option value="">Select Gender</option>
                <option value="FEMALE">FEMALE</option>
                <option value="MALE">MALE</option>
                <option value="OTHER">OTHER</option>
              </select>
              <input placeholder="District / City" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="Parent 1 Name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="Parent 1 Mobile" value={form.parentMobile} onChange={(e) => setForm({ ...form, parentMobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input placeholder="Parent 2 Name (Optional)" value={form.parent2Name} onChange={(e) => setForm({ ...form, parent2Name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input placeholder="Parent 2 Mobile (Optional)" value={form.parent2Mobile} onChange={(e) => setForm({ ...form, parent2Mobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input placeholder="Assigned Staff Name" value={form.staffName} onChange={(e) => setForm({ ...form, staffName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="Staff Contact Number" value={form.staffNumber} onChange={(e) => setForm({ ...form, staffNumber: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input type="date" title="Valid From" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input placeholder="Photo URL (Optional)" value={form.photoUrl} onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <select value={form.routeId} onChange={(e) => setForm({ ...form, routeId: e.target.value, stopId: '' })} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option value="">Select Route</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>{r.routeName}</option>
                ))}
              </select>
              <select value={form.busId} onChange={(e) => setForm({ ...form, busId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option value="">Select Bus</option>
                {buses.map((b) => (
                  <option key={b._id} value={b._id}>{b.busNumber}</option>
                ))}
              </select>
              <select value={form.stopId} onChange={(e) => setForm({ ...form, stopId: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option value="">Select Boarding Stop</option>
                {(selectedRoute?.stopIds || []).map((st) => (
                  <option key={st._id} value={st._id}>{st.stopName}</option>
                ))}
              </select>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold cursor-pointer">Create Student &amp; Pass</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
